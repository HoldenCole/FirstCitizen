// The Rostra on the screen (engine/turba.ts, R730): the crowd with its temper over it, the man on the platform, and what he can
// still speak of. A thing is picked, the parts of the crowd show what it would do, and then it is said.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { CrowdAct, GameState, Oratio, Person, Theme } from '../engine/types';
import { canvassOf, close, foeOf, menFor, sitDown, type Ended } from '../engine/oratio';
import { COLD, heatAfter, hisCrowd, hisHeat, HOT, lookCrowd, moodOf, riotAt, sumOf, THEMES, unheard, utter } from '../engine/turba';
import { benchName, benchSaid } from '../engine/oratioNames';
import { DO, DOWN, HELP, hisNoise, LEAVE, MOOD, RIOT, SCALE, SPEAK, willShout, youSaid } from '../data/turbaWords';
import { SETTLE } from '../data/oratioWords';
import { player, shortName } from '../engine/util';
import { PEOPLE, rostra, squareBack, squareOf, type Square } from './turbaArt';
import { Modal, Portrait } from './common';
import { Clock, gain, pc100, Someone, still, usePhone } from './oratio';
import { lastBy, moveFocus, setBy, typing } from './keys';
import { play } from './sound';
import { store } from './store';

const pct = (x: number) => `${Math.round(x * 100)}%`;
const sign = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}`;
const facesOf = (n: number) => `${sign(n)} ${Math.abs(n) === 1 ? 'face' : 'faces'}`;
const DEEDS = ['story', 'hush', 'answer', 'throw'] as const;

/** The people, and the man on the platform. */
export function CrowdSheet({ s, o, square, heat, heckler, busy, children }: { s: GameState; o: Oratio; square: Square; heat: number; heckler?: number; busy?: boolean; children?: preact.ComponentChildren }) {
  const back = useMemo(() => squareBack(square), [square]), front = useMemo(() => rostra(square), [square]), view = `0 0 ${square.w} ${square.h}`, foe = foeOf(s, o)!, riot = !!o.crowd?.riot && !busy, mood = riot ? 'riot' : moodOf(heat);
  // cold, the edges of the crowd thin out
  const gone = Math.min(5, (o.crowd?.left ?? 0) * 1.4);
  return (
    <div class={`or-hall tb-hall tb-${mood}`} style={{ '--or-w': square.w, '--or-h': square.h }}>
      <div class="or-sheet">
        <svg viewBox={view} aria-hidden="true" dangerouslySetInnerHTML={{ __html: back }} />
        <svg viewBox={view} class="or-people" aria-hidden="true">
          <g dangerouslySetInnerHTML={{ __html: PEOPLE }} />
          {o.benches.map((b, i) => <g key={i}>{square.parts[i].men.map((m, j) => {
            const yes = b.x * 12, v = j * 7 % 12 + 1 <= yes - 0.4 ? 1 : j * 7 % 12 >= yes + 0.4 ? -1 : 0, up = riot || (v > 0 && heat >= 45) || (v >= 0 && heat >= HOT), away = 11 - (j * 5 % 12) < gone;
            return <g key={j} class={`tb-man ${v > 0 ? 'with' : v < 0 ? 'off' : 'even'} ${away ? 'away' : ''}`} style={{ transform: `translate(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px)` }}><g class="tb-sway" style={{ animationDelay: `-${m.beat}ms` }}><g transform={`scale(${(m.flip ? -m.k : m.k).toFixed(3)} ${m.k.toFixed(3)})`}><use href={`#tb-${m.look}${up ? 'u' : 'd'}`} /></g></g></g>;
          })}
            {heckler === i && <g class="tb-heckler" style={{ transform: `translate(${square.parts[i].x}px, ${square.parts[i].y - 34 * square.k}px)` }}><g transform={`scale(${square.parts[i].men[0].flip ? -square.k * 0.95 : square.k * 0.95} ${square.k * 0.95})`}><use href="#tb-1u" /></g></g>}</g>)}
          <g dangerouslySetInnerHTML={{ __html: front }} />
          <Someone s={s} p={foe} x={square.foe[0]} y={square.foe[1]} k={square.k * 0.92} flip arm="fold" cls="or-foe" />
          <Someone s={s} p={player(s)} x={square.you[0]} y={square.you[1] - 8} k={square.k} arm={busy ? 'up' : 'out'} cls="or-you" />
        </svg>
        {children}
      </div>
    </div>
  );
}
/** Their temper, cold on the left and a riot on the right; where a word would take it is marked before it is said. */
function Heat({ heat, next, bad, his }: { heat: number; next?: number; bad?: number; his?: number }) {
  return (
    <div class="tb-heat" role="img" aria-label={`Their temper: ${heat} of 100, ${MOOD[moodOf(heat)]}`}>
      <div class="tb-scale"><i class="tb-now" style={{ width: `${heat}%` }} />{[COLD, 45, HOT, 88].map((x) => <s key={x} style={{ left: `${x}%` }} />)}
        {next !== undefined && <u class={next >= HOT + 6 ? 'hot' : ''} style={{ left: `${next}%` }} />}{bad !== undefined && bad !== next && <u class="bad" style={{ left: `${bad}%` }} />}
        {next === undefined && his !== undefined && his !== heat && <u class="his" style={{ left: `${his}%` }} />}</div>
      <div class="tb-names">{SCALE.map((x, i) => <span key={x} style={{ width: `${[COLD, 45 - COLD, HOT - 45, 88 - HOT, 12][i]}%` }}>{x}</span>)}</div>
    </div>
  );
}

export function Rostra({ s, o, settle, finish }: { s: GameState; o: Oratio; settle: () => void; finish: (s: GameState, e: Ended | undefined, o?: Oratio, foe?: Person) => void }) {
  const phone = usePhone(), square = useMemo(() => squareOf(phone), [phone]), c = o.crowd!, foe = foeOf(s, o)!, last = c.last;
  const [sel, setSel] = useState<CrowdAct>(), top = useRef<HTMLDivElement>(null), all = useMemo(() => [...c.themes], []); // the places on the board keep still
  const [beat, setBeat] = useState<{ at: number; step: 0 | 1 | 2 }>({ at: o.turn, step: 2 }), step = beat.at === o.turn ? beat.step : 2, busy = step < 2;
  useEffect(() => { if (!busy) return; const t = setTimeout(() => setBeat({ at: o.turn, step: (step + 1) as 1 | 2 }), step ? 1150 : 60); return () => clearTimeout(t); }, [step, o.turn]);
  const shown: Oratio = { ...o, benches: o.benches.map((b, i) => ({ ...b, x: !last || step === 2 ? b.x : c.riot ? Math.max(b.x, b.x0) : step === 1 ? b.x - (last.hd?.[i] ?? 0) : b.x - (last.hd?.[i] ?? 0) - last.d[i] })) };
  const before = useRef(c.heat), heat = !last || step === 2 ? c.heat : step === 1 ? Math.max(0, Math.min(100, before.current + last.heat)) : before.current;
  const w = busy ? undefined : c.will, l = sel && !unheard(o, sel) ? lookCrowd(s, o, sel) : undefined, after = sel && l ? heatAfter(s, o, sel) : undefined, worse = sel && l && l.p < 1 ? heatAfter(s, o, sel, false) : undefined;
  const focus = (to: string) => { if (lastBy() !== 'pointer') setTimeout(() => top.current?.querySelector<HTMLElement>(to)?.focus({ preventScroll: true }), 30); };
  const done = (a = sel) => { if (busy || !a) return; const was = c.heat; if (!utter(s, a)) return; before.current = was; setSel(undefined); setBeat({ at: o.turn, step: still() ? 2 : 0 }); play(c.last!.ok ? 'choose' : 'fail'); focus('.tb-say:not(:disabled)'); store.commit(); };
  const same = (a?: CrowdAct, b?: CrowdAct) => !!a && !!b && a.do === b.do && a.on === b.on;
  const pick = (a: CrowdAct) => { if (busy || unheard(o, a)) return; if (same(a, sel)) { done(a); return; } setSel(a); focus('.or-next .primary'); };
  const down = () => { if (busy) return; if (o.turn === 1) settle(); else { sitDown(s); store.commit(); } };
  const leave = () => { const was = structuredClone(o), e = close(s); finish(s, e, was, foe); };
  const live = useRef({ pick, down, leave, all, clear: () => setSel(undefined) }); live.current = { pick, down, leave, all, clear: () => setSel(undefined) };
  useEffect(() => {
    top.current?.closest<HTMLElement>('.modal')?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || document.querySelectorAll('.modal').length > 1) return;
      const a = live.current, i = '1234567890'.indexOf(e.key), n = a.all.length;
      if (e.key === 'Escape') { a.clear(); return; }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); moveFocus(e.key === 'ArrowLeft' ? 'left' : 'right'); return; }
      if (e.key.length !== 1 || i < 0 || i >= n + DEEDS.length) return;
      e.preventDefault(); setBy('keys'); a.pick(i < n ? { do: 'speak', on: a.all[i] } : { do: DEEDS[i - n] });
    };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, []);
  useEffect(() => { if (!o.over || busy) return; const t = setTimeout(() => live.current.leave(), still() ? 0 : c.riot ? 2100 : 1100); return () => clearTimeout(t); }, [o.over, busy]);

  const heads = o.benches.reduce((a, b) => a + b.n, 0), faces = shown.benches.reduce((a, b) => a + menFor(b), 0), hit = w ? hisCrowd(s, o) : [], said = (i?: number) => (i === undefined ? '' : benchSaid(s, o.benches[i]));
  const risk = riotAt(after ?? Math.max(0, Math.min(100, c.heat + hisHeat(w) - 5))), say = (a: CrowdAct, i: number, name: string, used: boolean) => {
    const why = used ? 'said' : unheard(o, a), x = why ? undefined : lookCrowd(s, o, a), n = x ? Math.round(sumOf(o, x.win) * heads) : 0;
    return <button key={i} type="button" class={`btn opt tb-say ${same(a, sel) ? 'on' : ''}`} disabled={!!why || !!o.over} aria-pressed={same(a, sel)} onClick={() => pick(a)}><kbd class="key">{(i + 1) % 10}</kbd><span class="or-name">{name}</span><span class="or-use">{why ?? <>{x!.p < 1 ? `${pct(x!.p)}, ` : ''}{a.do === 'speak' ? `${facesOf(n)}, ` : ''}<em class={x!.heat > 0 ? 'hot' : 'cool'}>{x!.heat > 0 ? 'heat' : 'cools'} {sign(x!.heat)}</em></>}</span></button>;
  };
  return (
    <Modal size="stage">
      <div class="or or-contio tb" ref={top} data-step={step}>
        <div class="tb-top"><span class="tb-count"><b>{faces}</b> of {heads} faces are friendly</span><Heat heat={heat} next={after} bad={worse} his={w ? Math.max(0, Math.min(100, c.heat + hisHeat(w) - 5)) : undefined} /><span class={`tb-risk ${risk > 0 ? 'bad' : ''}`}>{busy ? '' : risk > 0 ? `Riot ${pct(risk)}` : MOOD[moodOf(heat)]}</span></div>
        <CrowdSheet s={s} o={shown} square={square} heat={heat} heckler={busy && step === 0 ? undefined : c.heckler} busy={busy}>
          {o.benches.map((b, i) => {
            const q = square.parts[i], see = l ? l.win[i] : 0, his = !l ? hit[i] ?? 0 : 0, f = !last ? 0 : step === 1 ? last.d[i] : step === 2 ? last.hd?.[i] ?? 0 : 0, liked = sel?.on ? THEMES[sel.on].likes.includes(i) : false;
            return (
              <div key={i} class={`tb-part ${liked ? 'on' : ''} ${w?.at === i ? 'aimed' : ''}`} style={{ left: pc100((q.x - q.w / 2) / square.w), width: pc100(q.w / square.w), top: pc100(q.y / square.h) }}>
                <span class="or-lab"><b>{benchName(s, b)}</b><span class="or-n">{menFor(shown.benches[i])} of {b.n}<i>, {b.seen ? `want ${SPEAK[c.wish[i]].want}` : 'want something'}</i></span></span>
                {Math.abs(see) > 0.004 && <span class={`tb-see ${see > 0 ? 'up' : 'down'}`}>{gain(b.n, see, false)}</span>}
                {his < -0.004 && <span class="tb-see down">{gain(b.n, his, false)}</span>}
                {Math.abs(f) > 0.004 && <span key={`${o.turn}${step}`} class={`or-fly ${f > 0 ? 'up' : 'down'}`} aria-hidden="true">{gain(b.n, f, false)}</span>}
              </div>
            );
          })}
        </CrowdSheet>
        <div class="or-foot tb-foot">
          <div class="or-side"><Portrait p={player(s)} s={s} /><div><b>You</b><div class="or-clock"><Clock left={(o.of - o.turn + 1) / o.of} /><span>{o.turn > o.of ? 'The day is over' : o.turn === o.of ? 'Last word' : `Turn ${o.turn} of ${o.of}`}</span></div></div></div>
          <div class="or-mid">
            <p class="or-tell" aria-live="polite">{last && step >= 1 ? <><span class={last.ok ? 'good' : 'bad'}>{youSaid(last.me, last.ok)}.</span> {step === 2 && last.him && <span>{hisNoise(last.him, said(last.him.at))}. </span>}{step === 2 && c.riot ? <b>{RIOT}</b> : step === 2 && last.left ? <i>{LEAVE}</i> : null}</> : HELP.map((h) => <span key={h}>{h} </span>)}</p>
            <div class="tb-says">{all.map((t: Theme, i) => say({ do: 'speak', on: t }, i, SPEAK[t].name, !c.themes.includes(t)))}</div>
            <div class="tb-says deeds">{DEEDS.map((k, i) => say({ do: k }, all.length + i, DO[k].name, false))}</div>
            <p class="or-next">
              {sel && l ? <><button type="button" class="btn primary" onClick={() => done()}>{sel.do === 'speak' ? 'Say it' : DO[sel.do].name}</button><span>{sel.do === 'speak' ? `${pct(l.p)}: ${facesOf(Math.round(sumOf(o, l.win) * heads))}` : DO[sel.do].use}{risk > 0 ? `; then a riot, ${pct(risk)}` : ''}</span></>
                : !o.over && <button type="button" class="btn tb-down" onClick={down}>{o.turn === 1 ? SETTLE : DOWN}{o.turn > 1 && <small>{c.heat >= HOT - 8 ? 'they carry you home' : `canvass ${sign(canvassOf(o)) || '0'}`}</small>}</button>}
            </p>
          </div>
          <div class="or-side or-him"><Portrait p={foe} s={s} /><div><b>{shortName(foe)}</b>{w && <p class="or-will">{willShout(w, said(w.at))}</p>}</div></div>
        </div>
      </div>
    </Modal>
  );
}
