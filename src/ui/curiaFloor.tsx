// The floor of the House on the screen (engine/curiaFloor.ts, R730): six groups, one behind another, and every man of them on
// your side of the floor, on his, or between. Press a group and what you do there; the men who are won get up and walk over.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { FloorAct, GameState, Oratio, Person } from '../engine/types';
import { close, foeOf, friend, menFor, sitDown, type Ended } from '../engine/oratio';
import { duskAfter, envoy, hisFloor, hoursOf, lookFloor, shut, step as walk, sumOf, wonAlready } from '../engine/curiaFloor';
import { benchName, benchSaid } from '../engine/oratioNames';
import { COSTS, DO, ENDS, GIVE, HELP, heWalked, HOME, VOTE, WITH_YOU, WANTS, willWalk, youWalked } from '../data/curiaFloorWords';
import { SETTLE } from '../data/oratioWords';
import { player, shortName } from '../engine/util';
import { floorOf, floorBack, MEN_DEFS, standingMan, type FloorRoom } from './curiaFloorArt';
import { Modal, Portrait } from './common';
import { gain, pc100, Someone, still, Strokes, Tally, usePhone } from './oratio';
import { lastBy, moveFocus, setBy, typing } from './keys';
import { play } from './sound';
import { store } from './store';

const pct = (x: number) => `${Math.round(x * 100)}%`;
const DEEDS = ['ask', 'argue', 'give', 'send', 'friend', 'calls'] as const;
const VIA = ['stake', 'talk'] as const;
const some = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}`;

/** The floor and everybody on it. */
export function FloorSheet({ s, o, room, year, me, him, act, children }: { s: GameState; o: Oratio; room: FloorRoom; year: number; me: number; him: number; act?: boolean; children?: preact.ComponentChildren }) {
  const back = useMemo(() => floorBack(room, year), [room]), foe = foeOf(s, o)!, view = `0 0 ${room.w} ${room.h}`;
  return (
    <div class="or-hall" style={{ '--or-w': room.w, '--or-h': room.h }}>
      <div class="or-sheet">
        <svg viewBox={view} aria-hidden="true" dangerouslySetInnerHTML={{ __html: back }} />
        <svg viewBox={view} class="or-people" aria-hidden="true">
          <g dangerouslySetInnerHTML={{ __html: MEN_DEFS }} />
          {o.benches.map((b, i) => {
            const y = room.lanes[i], spots = room.places(b, i), p = b.man && s.people[b.man.id], st = b.man?.st;
            return (
              <g key={i}>
                {spots.map((m, j) => <g key={j} class={`or-man fl-man ${m.side > 0 ? 'with' : m.side < 0 ? 'off' : 'even'}`} style={{ transform: `translate(${m.x.toFixed(1)}px, ${(y + m.y).toFixed(1)}px) scale(${room.k})`, transitionDelay: `${(j * 71) % 480}ms` }}><use href={`#${standingMan(i * 17 + j, year)}`} /></g>)}
                {p && <Someone s={s} p={p} x={st === 'won' ? room.won : st === 'lost' ? room.lost : room.mid} y={y + 3} k={room.k * 1.12} flip={st !== 'lost'} arm={st === 'won' ? 'out' : 'fold'} cls={`or-known ${st}`} />}
                {i === me && <Someone s={s} p={player(s)} x={room.mid - room.apart} y={y + 5} k={room.k * 1.2} arm={act ? 'out' : 'fold'} cls="or-you" />}
                {i === him && <Someone s={s} p={foe} x={room.mid + room.apart} y={y + 5} k={room.k * 1.2} flip arm="out" cls="or-foe" />}
              </g>
            );
          })}
        </svg>
        {children}
      </div>
    </div>
  );
}

export function CuriaFloor({ s, o, settle, finish }: { s: GameState; o: Oratio; settle: () => void; finish: (s: GameState, e: Ended | undefined, o?: Oratio, foe?: Person) => void }) {
  const phone = usePhone(), room = useMemo(() => floorOf(o, phone), [phone, o.mid]), f = o.floor!, foe = foeOf(s, o)!, pc = player(s), last = f.last;
  const [at, setAt] = useState(f.me), top = useRef<HTMLDivElement>(null);
  const [beat, setBeat] = useState<{ at: number; step: 0 | 1 | 2 }>({ at: o.turn, step: 2 }), step = beat.at === o.turn ? beat.step : 2, busy = step < 2;
  useEffect(() => { if (!busy) return; const t = setTimeout(() => setBeat({ at: o.turn, step: (step + 1) as 1 | 2 }), step ? 1200 : 60); return () => clearTimeout(t); }, [step, o.turn]);
  // what he did in one hour or in two, and the consul after him
  const his = (i: number) => (last?.his ?? []).reduce((a, h) => a + (h.d[i] ?? 0), 0);
  const shown: Oratio = { ...o, benches: o.benches.map((b, i) => ({ ...b, x: !last || step === 2 ? b.x : f.home ? b.x0 : step === 1 ? b.x - his(i) : b.x - his(i) - last.d[i] })) };
  const w = busy ? undefined : f.will, hit = w ? hisFloor(s, o) : [], lead = (i: number) => { const m = o.benches[i].man; return m && s.people[m.id] ? shortName(s.people[m.id]) : benchSaid(s, o.benches[i]); };
  const focus = (to: string) => { if (lastBy() !== 'pointer') setTimeout(() => top.current?.querySelector<HTMLElement>(to)?.focus({ preventScroll: true }), 30); };
  const doIt = (k: FloorAct['do']) => { const a: FloorAct = k === 'stake' || k === 'talk' ? { do: k } : { do: k, at }; if (busy || !walk(s, a)) return; setBeat({ at: o.turn, step: still() ? 2 : 0 }); play(f.last!.ok ? 'choose' : 'fail'); focus('.fl-lane.on'); store.commit(); };
  const go = (i: number) => { if (busy) return; setAt(i); focus('.fl-do:not(:disabled)'); };
  const vote = () => { if (busy) return; if (o.turn === 1) settle(); else { sitDown(s); store.commit(); } };
  const leave = () => { const was = structuredClone(o), e = close(s); finish(s, e, was, foe); };
  const live = useRef({ doIt, leave, at, go, vote }); live.current = { doIt, leave, at, go, vote };
  useEffect(() => {
    top.current?.closest<HTMLElement>('.modal')?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || document.querySelectorAll('.modal').length > 1) return;
      const a = live.current, i = '12345678'.indexOf(e.key), lane = document.activeElement?.classList.contains('fl-lane') || document.activeElement?.classList.contains('modal');
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && lane) { e.preventDefault(); setBy('keys'); const to = Math.max(0, Math.min(5, a.at + (e.key === 'ArrowUp' ? -1 : 1))); setAt(to); top.current?.querySelectorAll<HTMLElement>('.fl-lane')[to]?.focus({ preventScroll: true }); return; }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); moveFocus(e.key === 'ArrowLeft' ? 'left' : 'right'); return; }
      if (e.key.length === 1 && i >= 0) { e.preventDefault(); setBy('keys'); a.doIt([...DEEDS, ...VIA][i]); } else if (e.key === '9') { e.preventDefault(); a.vote(); }
    };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, []);
  useEffect(() => { if (!o.over || busy) return; const t = setTimeout(() => live.current.leave(), still() ? 0 : f.home || f.called ? 1900 : 1000); return () => clearTimeout(t); }, [o.over, busy]);

  const all = o.benches.reduce((a, b) => a + b.n, 0), few = (d: number[]) => Math.round(sumOf(o, d) * all), sun = duskAfter(o, 1);
  const line1 = last && youWalked(last.me, last.ok, last.me.at === undefined ? '' : lead(last.me.at), last.me.from === undefined ? '' : lead(last.me.from), last.me.at === undefined ? undefined : o.benches[last.me.at].man?.way);
  const words = (k: FloorAct['do']): { name: string; use: string; why: string | null } => {
    const a: FloorAct = k === 'stake' || k === 'talk' ? { do: k } : { do: k, at, ...(k === 'send' ? { from: envoy(o, at) } : {}) }, why = shut(s, o, a), m = o.benches[at].man, fr = k === 'friend' ? friend(s, o) : undefined;
    const name = k === 'give' && m?.seen ? GIVE[m.way] : k === 'send' && a.from !== undefined ? `Send ${lead(a.from)}` : fr ? `Let ${shortName(fr)} speak` : DO[k];
    if (why) return { name, use: why, why };
    const l = lookFloor(s, o, a), n = few(l.win), bad = few(l.lose), far = l.hours > 1 ? 'two hours' : '';
    const cost = k === 'give' && m ? COSTS[m.way] : k === 'calls' ? '10 influence' : k === 'argue' || k === 'stake' ? 'takes your voice' : k === 'friend' ? 'you will owe him' : k === 'talk' ? (w?.k === 'call' ? 'he cannot call the vote' : 'an hour goes by') : '';
    return { name, use: [k === 'talk' ? (l.p < 1 ? pct(l.p) : '') : `${l.p < 1 ? `${pct(l.p)}: ` : ''}${some(n)}${l.p < 1 && bad ? `, else ${some(bad)}` : ''}`, cost, far].filter(Boolean).join('; '), why };
  };
  const button = (k: FloorAct['do'], i: number) => { const x = words(k); return <button key={k} type="button" class="btn opt fl-do" disabled={!!x.why || !!o.over || busy} onClick={() => doIt(k)}><kbd class="key">{i + 1}</kbd><span class="or-name">{x.name}</span><span class="or-use">{x.use}</span></button>; };
  return (
    <Modal size="stage">
      <div class="or or-curia fl" ref={top} data-step={step}>
        <Tally s={s} o={shown} />
        <FloorSheet s={s} o={shown} room={room} year={s.year} me={f.me} him={busy && step < 2 ? f.him : w?.at ?? f.him} act={busy}>
          <span class="fl-side" style={{ left: pc100(room.left / room.w) }}>{ENDS.with}</span><span class="fl-side right" style={{ right: pc100(1 - room.right / room.w) }}>{ENDS.against}</span>
          {o.benches.map((b, i) => {
            const m = b.man, p = m && s.people[m.id], d = !last ? 0 : step === 1 ? last.d[i] : step === 2 && last ? his(i) : 0, x = hit[i] ?? 0, far = hoursOf(o, { do: 'argue', at: i }) > 1;
            return (
              <button key={i} type="button" class={`fl-lane ${at === i ? 'on' : ''} ${w?.at === i ? 'aimed' : ''}`} aria-pressed={at === i} disabled={!!o.over} onClick={() => go(i)} style={{ top: pc100((room.lanes[i] - room.tall) / room.h), height: pc100((room.tall + 6) / room.h) }}>
                <span class="fl-lab" style={phone ? {} : { width: pc100(room.label / room.w) }}><b>{p ? shortName(p) : benchName(s, b)}</b> <span class="fl-of">{p && <span class="fl-room">{benchName(s, b)}, </span>}{menFor(shown.benches[i])} of {b.n}</span> {m && <i class={m.st}>{m.st === 'won' ? (m.sent ? 'is yours' : 'is yours, and can be sent') : m.bought ? 'is his' : m.st === 'lost' ? 'will not look at you' : m.seen ? WANTS[m.way] : 'nobody knows what he wants'}</i>}</span>
                {!busy && x < -0.004 && <span class="fl-hit">{gain(b.n, x, false)}</span>}
                {!busy && at === i && far && <span class="fl-far">two hours’ walk</span>}
                {Math.abs(d) > 0.004 && <span key={`${o.turn}${step}`} class={`or-fly ${d > 0 ? 'up' : 'down'}`} aria-hidden="true">{gain(b.n, d, false)}</span>}
              </button>
            );
          })}
        </FloorSheet>
        <div class="or-foot fl-foot">
          <div class="or-side">
            <Portrait p={pc} s={s} />
            <div><b>You</b>
              <div class="or-voice" role="img" aria-label={`Voice ${o.voice} of ${o.full}`}><span>Voice</span><Strokes n={o.voice} of={o.full} /></div>
              <div class="fl-sun"><Sun gone={f.hours} of={o.of + 3} /><span>{sun > 0 ? `${pct(sun)} the day ends` : `Hour ${f.hours + 1}`}</span></div>
            </div>
          </div>
          <div class="or-mid">
            <p class="or-tell" aria-live="polite">{last && step >= 1 ? <><span class={last.ok ? 'good' : 'bad'}>{line1}.</span> {step === 2 && last.his.map((h, i) => <span key={i}>{heWalked(h, h.will.at === undefined ? '' : lead(h.will.at))}. </span>)}{step === 2 && f.home && <b>{HOME}.</b>}</> : wonAlready(o) ? WITH_YOU : HELP.map((h) => <span key={h}>{h} </span>)}</p>
            <div class="fl-does" aria-label={`With ${lead(at)}`}>{DEEDS.map(button)}</div>
            <div class="fl-does all">{VIA.map((k, i) => button(k, i + DEEDS.length))}
              <button type="button" class="btn opt fl-do fl-vote" disabled={!!o.over || busy} onClick={vote}><kbd class="key">9</kbd><span class="or-name">{o.turn === 1 && !wonAlready(o) ? SETTLE : VOTE}</span><span class="or-use">{wonAlready(o) ? 'one speech, and they walk' : o.turn === 1 ? 'one speech, and the old odds' : 'they walk as they stand now'}</span></button></div>
          </div>
          <div class="or-side or-him">
            <Portrait p={foe} s={s} />
            <div><b>{shortName(foe)}</b>{w && <p class="or-will">{willWalk(w, w.at === undefined ? '' : lead(w.at), w.at !== undefined && o.benches[w.at].man?.st === 'won')}</p>}</div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
/** the sun going down behind the roofs */
const Sun = ({ gone, of }: { gone: number; of: number }) => { const t = Math.min(1, gone / of), a = Math.PI * (0.35 + t * 0.62); return <svg class="fl-sky" width="44" height="22" viewBox="0 0 44 22" aria-hidden="true"><path d="M 2 20 H 42" /><path class="arc" d="M 4 20 A 18 17 0 0 1 40 20" /><circle cx={(22 - Math.cos(a) * 18).toFixed(1)} cy={(20 - Math.sin(a) * 17).toFixed(1)} r="4" /></svg>; };
