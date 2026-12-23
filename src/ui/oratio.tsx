// The game of words on the screen (engine/oratio.ts, R718): the room with its benches, you and the man against you on the
// floor, what you can do underneath and what he is about to do beside him. Pick a thing and a bench; the benches move.
import { trySample } from './sample';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { GameState, Oratio, OrKind, Person } from '../engine/types';
import { act, aimOf, barred, blow, close, foeOf, foregone, friend, look, menFor, moves, openCourt, playable, settleCourt, settleCuria, sitDown, stale, standing, supportNow, VOICE, share, type Ended } from '../engine/oratio';
import { benchName, benchSaid } from '../engine/oratioNames';
import { COST, EAR, HELP, hisDeed, leaning, meaning, MOVE, SETTLE, WAY, yourDeed } from '../data/oratioWords';
import { projectedVotes } from '../engine/senate';
import { inHouse } from '../engine/curiaDay';
import { cleanPending } from '../engine/events';
import { ACTIONS } from '../engine/actions';
import { player, shortName } from '../engine/util';
import { backdrop, ballot, drawing, minds, PEOPLE, roomOf } from './oratioArt';
import { citizen, type Drape } from './stageFigures';
import { colours } from './stageKit';
import { meOf } from './stageMe';
import { Modal, Portrait } from './common';
import { CourtFloor } from './causa';
import { CuriaFloor, FloorSheet } from './curiaFloor';
import { floorOf } from './curiaFloorArt';
import { wonAlready } from '../engine/curiaFloor';
import { Facts } from './factList';
import { readResult } from './facts';
import { lastBy, moveFocus, setBy, typing } from './keys';
import { play } from './sound';
import { store } from './store';

const pct = (x: number) => `${Math.round(x * 100)}%`;
export const still = (): boolean => document.documentElement.hasAttribute('data-still') || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
const heads = (o: Oratio) => o.benches.reduce((a, b) => a + b.n, 0);

/** What is still to be read of a day that is over. */
export interface OratioEnd { game: GameState; e: Ended; o?: Oratio; foe?: Person; year: number }

/** Whether such a day is on the table: one being played, one to be opened, or the end of one. */
export function onFloor(s: GameState): boolean {
  if (store.oratioEnd && store.oratioEnd.game !== s) store.oratioEnd = undefined;
  if (store.oratioEnd) return true;
  if (s.gameOver) return false;
  if (stale(s)) delete s.oratio;
  return !!s.oratio || playable(s);
}

export function OratioWindow({ s }: { s: GameState }) {
  // a trial opens by itself when its day comes; whoever wants it settled has it settled
  useEffect(() => {
    if (!store.oratioEnd && s.oratio && wonAlready(s.oratio) && !store.sample) { picture(s); return; }
    if (store.oratioEnd || s.oratio || !playable(s)) return;
    if (store.prefs.games === 'quick') settle(s); else if (foregone(s)) picture(s); else { openCourt(s); play('event'); }
    store.commit();
  });
  const end = store.oratioEnd;
  if (end) return <Over s={s} end={end} />;
  return !s.oratio ? null : s.oratio.k === 'court' ? <CourtFloor s={s} o={s.oratio} settle={() => settle(s)} finish={finish} /> : s.oratio.k === 'curia' ? <CuriaFloor s={s} o={s.oratio} settle={() => settle(s)} finish={finish} /> : <Floor s={s} o={s.oratio} />;
}

function finish(s: GameState, e: Ended | undefined, o?: Oratio, foe?: Person): void {
  cleanPending(s);
  if (e) store.oratioEnd = { game: s, e, year: s.year, ...(o ? { o } : {}), ...(foe ? { foe } : {}) };
  if (e) play(e.won ? 'good' : 'bad');
  store.commit();
}
/** A case that cannot well be lost is not played: the benches are seen once, with what they said. */
function picture(s: GameState): void {
  const o = structuredClone(s.oratio ?? openCourt(s)), foe = o && foeOf(s, o);
  settle(s);
  if (store.oratioEnd && o && foe) { Object.assign(store.oratioEnd, { o, foe }); store.emit(); }
}
/** The same odds as before there was a game of it. */
function settle(s: GameState): void {
  const o = s.oratio, foe = o && foeOf(s, o);
  if (o?.k === 'contio') { delete s.oratio; const text = ACTIONS.find((a) => a.id === 'speech_rostra')!.run(s); finish(s, { k: 'contio', won: /\+/.test(text), text, yours: 0, all: 0, after: [] }); return; }
  if (o?.k === 'curia') { delete s.oratio; const r = settleCuria(s, o.side!); finish(s, { k: 'curia', won: r.quality === 'triumph' || r.quality === 'success', text: r.text, yours: 0, all: 0, after: [] }); return; }
  finish(s, settleCourt(s), undefined, foe);
}

/** The sheet for the room there is. */
export function usePhone(): boolean {
  const see = () => typeof innerWidth === 'number' && innerWidth <= 720;
  const [p, set] = useState(see);
  useEffect(() => { const f = () => set(see()); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  return p;
}
interface Beat { at: number; step: 0 | 1 | 2 }

function Floor({ s, o }: { s: GameState; o: Oratio }) {
  const phone = usePhone(), room = useMemo(() => roomOf(o, s.year, phone), [o.k, phone, s.year, o.benches.length]);
  const foe = foeOf(s, o)!, pc = player(s);
  const [k, setK] = useState<OrKind>(), [aim, setAim] = useState<number>(), top = useRef<HTMLDivElement>(null);
  // first what you did is seen, and then what he did
  const [beat, setBeat] = useState<Beat>({ at: o.turn, step: 2 }), last = o.last[0];
  const step = beat.at === o.turn ? beat.step : 2;
  useEffect(() => { if (step >= 2) return; const t = setTimeout(() => setBeat({ at: o.turn, step: (step + 1) as 1 | 2 }), step ? 1150 : 60); return () => clearTimeout(t); }, [step, o.turn]);
  const seenX = (i: number): number => { const b = o.benches[i]; return !last || step === 2 ? b.x : step === 1 ? b.x - (last.hd?.[i] ?? 0) : b.x - (last.hd?.[i] ?? 0) - last.d[i]; };
  const shown = o.benches.map((b, i) => ({ ...b, x: seenX(i) })), as: Oratio = { ...o, benches: shown };
  const busy = step < 2, acts = moves(o), it = busy ? last?.his : o.next, threat = !busy && it ? blow(s, o) : [];

  const done = (kind: OrKind, at?: number) => {
    if (busy || !act(s, kind, at)) return;
    setK(undefined); setAim(undefined);
    setBeat({ at: o.turn, step: still() ? 2 : 0 });
    lead('.or-do:not(:disabled)');
    play(s.oratio!.last[0].ok ? 'choose' : 'fail');
    store.commit();
  };
  /** for the keys and the pad: the light goes to what comes next, the bench after the thing and the thing after the bench */
  const lead = (to: string) => { if (lastBy() !== 'pointer') setTimeout(() => top.current?.querySelector<HTMLElement>(to)?.focus({ preventScroll: true }), 30); };
  /** a thing is picked: done at once if it has only one mark, else it waits for its bench */
  const pick = (kind: OrKind) => {
    if (busy || barred(s, o, kind)) return;
    const a = aimOf(kind);
    if (a === 'foe' || a === 'room') { if (k === kind) done(kind); else { setK(kind); setAim(undefined); lead('.or-next .primary'); } return; }
    if (aim !== undefined && !barred(s, o, kind, aim)) done(kind, aim); else { setK(k === kind ? undefined : kind); lead('.or-bench.can'); }
  };
  const bench = (i: number) => {
    if (busy) return;
    if (k && (aimOf(k) === 'bench' || aimOf(k) === 'man')) { if (!barred(s, o, k, i)) done(k, i); return; }
    setAim(aim === i ? undefined : i);
  };
  const live = useRef({ pick, acts, over: !!o.over, leave: () => {} });
  const leave = () => { const was = structuredClone(o), e = close(s); finish(s, e, was, foe); };
  live.current = { pick, acts, over: !!o.over, leave };
  useEffect(() => {
    top.current?.closest<HTMLElement>('.modal')?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || document.querySelectorAll('.modal').length > 1) return;
      const i = '1234567890'.indexOf(e.key), a = live.current;
      if (e.key === 'Escape') { setK(undefined); setAim(undefined); return; }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); moveFocus(e.key === 'ArrowLeft' ? 'left' : 'right'); return; }
      if (e.key.length === 1 && i >= 0 && a.acts[i]) { e.preventDefault(); setBy('keys'); a.pick(a.acts[i]); }
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, []);
  // the last word has been said: the benches are seen as they stand, and then they vote
  useEffect(() => { if (!o.over || busy) return; const t = setTimeout(() => live.current.leave(), still() ? 0 : 900); return () => clearTimeout(t); }, [o.over, busy]);

  const say = (i?: number) => (i === undefined ? '' : benchSaid(s, o.benches[i]));
  const man = last?.at !== undefined && o.benches[last.at].man, line1 = last && yourDeed(last.k, last.ok, o.k, say(last.at), man ? shortName(s.people[man.id]) : '', !!last.read, man ? man.way : undefined);
  const line2 = last?.his && step === 2 ? hisDeed(last.his, say(last.his.at), !!last.stopped, last.k === 'wit' && last.ok) : '';
  const l = k && (aimOf(k) === 'foe' || aimOf(k) === 'room') ? look(s, o, k) : undefined;
  return (
    <Modal size="stage">
      <div class={`or or-${o.k}`} ref={top} data-step={step}>
        <Tally s={s} o={as} />
        <Hall s={s} o={as} room={room} foe={foe} step={step} walk={busy && step < 2 ? last?.at : aim}>
          {o.benches.map((b, i) => {
            const kind = k && (aimOf(k) === 'bench' || aimOf(k) === 'man') ? k : undefined, no = kind ? barred(s, o, kind, i) : null, see = kind && !no ? look(s, o, kind, i) : undefined;
            const f = last && step >= 1 ? (step === 1 ? last.d[i] : last.hd?.[i] ?? 0) : 0, m = b.man && s.people[b.man.id], q = room.blocks[i], hit = threat[i] ?? 0;
            return (
              <button key={i} type="button" class={`or-bench ${aim === i ? 'on' : ''} ${kind ? (no ? 'no' : 'can') : ''}`} disabled={!!o.over} aria-disabled={busy || !!no} onClick={() => bench(i)}
                style={{ left: pc100((q.x - q.w / 2) / room.w), width: pc100(q.w / room.w), top: pc100((q.y - q.h) / room.h), height: pc100((q.h + (phone ? 84 : 108)) / room.h), paddingTop: pc100((q.h + 8) / room.w) }}>
                <span class="or-lab">
                  <b>{q.one && m ? shortName(m) : benchName(s, b)}</b>
                  <span class="or-n">{q.one ? leaning(shown[i].x) : `${menFor(shown[i])} of ${b.n}`}{b.seen && <i>, {q.one ? EAR[b.ear][o.k].replace(/^want/, 'wants') : EAR[b.ear][o.k]}</i>}</span>
                  {m && b.man && (!q.one || b.man.seen || b.man.st !== 'open') && <span class={`or-m ${b.man.st}`}>{q.one ? 'He' : shortName(m)}{b.man.st === 'won' ? ' is yours' : b.man.st === 'lost' ? ' is lost' : b.man.seen ? ` ${WAY[b.man.way]}` : ''}</span>}
                  {see ? <span class="or-see">{see.p < 1 ? pct(see.p) : 'sure'} <em>{gain(b.n, see.win[i], q.one)}</em>{kind === 'man' && b.man?.seen && COST[b.man.way] ? <small> {COST[b.man.way]}</small> : null}</span> : no ? <span class="or-why">{no}</span> : null}
                  {!busy && hit < -0.004 && <span class="or-hit">{gain(b.n, hit, q.one)}</span>}
                </span>
                {Math.abs(f) > 0.004 && <span key={`${o.turn}${step}`} class={`or-fly ${f > 0 ? 'up' : 'down'}`} aria-hidden="true">{gain(b.n, f, q.one)}</span>}
              </button>
            );
          })}
        </Hall>
        <div class="or-foot">
          <div class="or-side">
            <Portrait p={o.adv && o.advocate && s.people[o.advocate] ? s.people[o.advocate] : pc} s={s} />
            <div><b>{o.advocate && s.people[o.advocate] ? `${shortName(s.people[o.advocate])}, for you` : 'You'}</b>
              <div class="or-voice" role="img" aria-label={`Voice ${o.voice} of ${o.full}`}><span>Voice</span><Strokes n={o.voice} of={o.full} /></div>
              <div class="or-clock"><Clock left={(o.of - o.turn + 1) / o.of} /><span>{o.turn > o.of ? 'The water is out' : o.turn === o.of ? 'Last turn' : `Turn ${o.turn} of ${o.of}`}</span></div>
            </div>
          </div>
          <div class="or-mid">
            <p class="or-tell" aria-live="polite">{last && step >= 1 ? <><span class={last.ok ? 'good' : 'bad'}>{line1}.</span> {line2 && <span>{line2}.</span>}</> : HELP.map((h) => <span key={h}>{h} </span>)}</p>
            <div class="opts or-does">
              {acts.map((a, i) => {
                const why = barred(s, o, a), c = a === 'man' ? undefined : look(s, o, a, 0), v = VOICE[a] ?? 0, room1 = aimOf(a) === 'room' || aimOf(a) === 'foe', fr = a === 'friend' ? friend(s, o) : undefined;
                const price = c?.money ? `${(-c.money).toLocaleString('en-US')} denarii` : c?.influence ? `${-c.influence} influence` : '';
                return (
                  <button key={a} type="button" class={`btn opt or-do ${k === a ? 'on' : ''}`} aria-pressed={k === a} disabled={!!why || !!o.over} onClick={() => pick(a)}>
                    <kbd class="key">{(i + 1) % 10}</kbd>
                    <span class="or-name">{fr ? `Let ${shortName(fr)} speak` : MOVE[a].name[o.k]}{room1 && !why && look(s, o, a).p < 1 && <em> {pct(look(s, o, a).p)}</em>}</span>
                    <span class="or-use">{why ?? (price ? `${MOVE[a].use.split(',')[0]}: ${price}` : MOVE[a].use)}</span>
                    {v !== 0 && <span class="or-cost" aria-label={v > 0 ? `takes ${v} voice` : `gives ${-v} voice`}>{v > 0 ? <Strokes n={v} of={v} /> : `+${-v}`}</span>}
                  </button>
                );
              })}
            </div>
            <p class="or-next">
              {l && k ? <><button type="button" class="btn primary" onClick={() => done(k)}>{MOVE[k].name[o.k]}</button><span>{l.p < 1 ? `${pct(l.p)}: ` : ''}{promise(o, l.win)}{l.p < 1 && l.lose.some((x) => x < 0) ? `; else ${promise(o, l.lose)}` : ''}</span></>
                : k ? <span>{aimOf(k) === 'man' ? 'Which man?' : 'Which of them?'}</span> : aim !== undefined ? <span>What will you do to {say(aim)}?</span> : null}
              {!k && !o.over && <button type="button" class="linkish" onClick={() => { if (busy) return; if (o.turn === 1) settle(s); else { sitDown(s); store.commit(); } }}>{o.turn === 1 ? SETTLE : o.k === 'contio' ? 'Step down now' : 'Sit down: let them vote now'}</button>}
            </p>
          </div>
          <div class="or-side or-him">
            <Portrait p={foe} s={s} />
            <div><b>{shortName(foe)}</b>
              {it && !busy && <p class="or-will">{meaning(it, o.k, say(it.at))}</p>}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
export const pc100 = (x: number) => `${(x * 100).toFixed(2)}%`;
/** men won or lost; for one man alone, how far he moves */
export function gain(n: number, d: number, one: boolean): string { const v = one ? Math.round(d * 100) : Math.round(d * n); return v ? `${v > 0 ? '+' : '−'}${Math.abs(v)}` : d > 0 ? '+½' : '−½'; }
function promise(o: Oratio, d: number[]): string { const m = d.reduce((a, x, i) => a + x * o.benches[i].n, 0), few = heads(o) <= 10; return few ? `${m < 0 ? '−' : '+'}${Math.abs(Math.round((m / heads(o)) * 100))}% of the room` : `${m < 0 ? '−' : '+'}${Math.abs(Math.round(m))} men`; }

export const Strokes = ({ n, of }: { n: number; of: number }) => <svg class="or-strokes" width={of * 8} height="14" viewBox={`0 0 ${of * 8} 14`} aria-hidden="true">{Array.from({ length: of }, (_, i) => <path key={i} d={`M ${i * 8 + 5} 1 L ${i * 8 + 3} 13`} class={i < n ? 'full' : 'gone'} />)}</svg>;
/** the water clock that measures a speech */
export const Clock = ({ left }: { left: number }) => (
  <svg class="or-water" width="18" height="24" viewBox="0 0 18 24" aria-hidden="true"><path class="w" d={`M ${2 + (1 - left) * 4} ${3 + (1 - left) * 15} H ${16 - (1 - left) * 4} L 12 18.5 H 6 Z`} /><path d="M 1.5 1.5 H 16.5 L 12 18.5 H 6 Z M 9 19 V 23" /></svg>
);

/** How it stands, as one line across the top: yours from the left, and the middle marked. */
export function Tally({ s, o }: { s: GameState; o: Oratio }) {
  let x = share(o), left: string, right = '';
  if (o.k === 'curia' && s.senate.motion) {
    const m = { ...s.senate.motion, support: supportNow(o, s.senate.motion.support) }, [yes, no] = inHouse(m, projectedVotes(s, m)), mine = o.side === 'for' ? yes : no, his = o.side === 'for' ? no : yes;
    x = mine / Math.max(1, mine + his); left = `${mine} would vote with you`; right = `${his} against`;
  } else if (o.k === 'court') { left = heads(o) > 10 ? `${o.benches.reduce((a, b) => a + menFor(b), 0)} of ${heads(o)} are with you` : 'If they judged now'; right = `${pct(standing(o))} to win`; }
  else { left = `${o.benches.reduce((a, b) => a + menFor(b), 0)} of ${heads(o)} faces are friendly`; }
  return <div class="or-tally"><span>{left}</span><div class="or-beam" aria-hidden="true"><i style={{ width: pc100(x) }} /></div><span>{right}</span></div>;
}

/** The room: what keeps still on one sheet, the people on another. */
export function Hall({ s, o, room, foe, step, walk, children }: { s: GameState; o: Oratio; room: ReturnType<typeof roomOf>; foe: Person; step: number; walk?: number; children?: preact.ComponentChildren }) {
  const back = useMemo(() => backdrop(o, room, s.year), [room]), last = o.last[0], view = `0 0 ${room.w} ${room.h}`;
  const mid = room.w / 2, gap = 34 * room.k; // each keeps to his own half of the floor
  const go = (to: number | undefined, home: number) => { if (to === undefined || o.k === 'court') return home; const x = home + (room.blocks[to].x - home) * 0.4; return home < mid ? Math.min(x, mid - gap) : Math.max(x, mid + gap); };
  // a jury and a board write their votes, A to acquit and C to condemn; the people shout theirs and a judge speaks his
  const tab: ['A' | 'C', 'A' | 'C'] | undefined = o.k !== 'court' || room.blocks[0].men[0].look[0] === 'c' || o.benches[0].alone ? undefined : s.player.trial?.playerRole === 'prosecutor' ? ['C', 'A'] : ['A', 'C'];
  const hisAt = step >= 2 ? o.next?.at : last?.his?.at;
  return (
    <div class="or-hall" style={{ '--or-w': room.w, '--or-h': room.h }}>
      <div class="or-sheet">
        <svg viewBox={view} aria-hidden="true" dangerouslySetInnerHTML={{ __html: back }} />
        <svg viewBox={view} class="or-people" aria-hidden="true">
          <g dangerouslySetInnerHTML={{ __html: PEOPLE }} />
          {o.benches.map((b, i) => {
            const q = room.blocks[i], ms = minds(b, q), order = q.men.map((_, j) => j).sort((x, y) => q.men[x].y - q.men[y].y);
            return <g key={i}>{order.map((j) => { const m = q.men[j], v = ms[j]; const vote = !tab ? undefined : v > 0.2 ? tab[0] : v < -0.2 ? tab[1] : ''; return <g key={j} class={`or-man ${v > 0.2 ? 'with' : v < -0.2 ? 'off' : 'even'}`} style={{ transform: `translate(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px) rotate(${(v * -9).toFixed(1)}deg) scale(${m.k.toFixed(3)})`, transitionDelay: `${(j * 53) % 420}ms` }}><use href={`#${drawing(m.look, v, s.year)}`} />{vote !== undefined && <g transform="translate(1 -29)"><g key={vote} class="or-vote" dangerouslySetInnerHTML={{ __html: ballot(vote) }} /></g>}</g>; })}
              {b.man && s.people[b.man.id] && !q.one && <Someone s={s} p={s.people[b.man.id]} x={q.x + q.w * 0.36} y={q.y + 3} k={room.k * 0.8} flip={b.man.st !== 'lost'} arm={b.man.st === 'won' ? 'out' : 'fold'} cls={`or-known ${b.man.st}`} />}
              {b.hold && <path class="or-guard" d={`M ${q.x - q.w * 0.42} ${q.y + 8} H ${q.x + q.w * 0.42}`} />}</g>;
          })}
          <Someone s={s} p={player(s)} x={go(walk, room.you[0])} y={room.you[1]} k={room.k} arm={step < 2 || walk !== undefined ? 'out' : 'fold'} cls="or-you" />
          <Someone s={s} p={foe} x={go(hisAt, room.foe[0])} y={room.foe[1]} k={room.k} flip arm={step === 2 && o.next?.k === 'storm' ? 'up' : 'out'} cls="or-foe" />
        </svg>
        {children}
      </div>
    </div>
  );
}
export function Someone({ s, p, x, y, k, flip, arm, cls }: { s: GameState; p: Person; x: number; y: number; k: number; flip?: boolean; arm: Drape['arm']; cls: string }) {
  const me = useMemo(() => meOf(s, p), [p.id, s.year, store.prefs.portraits]);
  const art = useMemo(() => citizen({ own: { hair: me.hair, beard: me.beard }, border: me.rank === 'border', stripe: me.rank === 'stripe', arm }), [me, arm]);
  return <g class={cls} style={{ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` }}>{cls === 'or-you' && <path class="or-mine" d={`M ${-26 * k} 4 C ${-8 * k} 9 ${12 * k} 9 ${28 * k} 3`} />}<g transform={`scale(${flip ? -k : k} ${k})`} style={colours(me)} dangerouslySetInnerHTML={{ __html: art }} /></g>;
}

/** the first sentences of what is told, thirty words of it at the most */
function opening(t: string): string { let out = ''; for (const x of t.match(/[^.!?]+[.!?]*["”’)]*\s*/g) ?? []) { if (out && (out + x).split(/\s+/).length > 31) break; out += x; } return out.trim(); }
const TITLE = { court: ['Acquitted', 'Condemned'], curia: ['They heard you', 'They heard him'], contio: ['They liked you', 'They were not moved'] } as const;
/** What came of it. */
function Over({ s, end }: { s: GameState; end: OratioEnd }) {
  const { e, o, foe } = end, phone = usePhone(), room = useMemo(() => (o && !o.floor ? roomOf(o, end.year, phone) : undefined), [o, phone]), lanes = useMemo(() => (o?.floor ? floorOf(o, phone) : undefined), [o, phone]);
  const read = readResult(e.text), first = opening(read.prose);
  const go = () => { store.oratioEnd = undefined; if (store.sample) store.setGame(undefined); else store.emit(); };
  useEffect(() => { document.querySelector('.modal-stage')?.scrollTo(0, 0); document.querySelector<HTMLElement>('.or-on')?.focus({ preventScroll: true }); }, []);
  const word = e.k !== 'court' ? TITLE[e.k][e.won ? 0 : 1] : e.won ? 'You win the case' : 'The case is lost';
  return (
    <Modal size={o ? 'stage' : undefined}>
      <div class={`or or-${e.k} or-over`}>
        {o?.floor && lanes && <FloorSheet s={s} o={o} room={lanes} year={end.year} me={o.floor.me} him={o.floor.him} />}
        {o && !o.floor && room && foe && <Hall s={s} o={o} room={room} foe={foe} step={2} />}
        <div class="or-end">
          <h2 class={e.won ? 'good' : 'bad'}>{word}</h2>
          {e.all > 10 && <p class="or-count">{e.k === 'court' ? `${e.yours} of ${e.all} voted for you` : e.k === 'curia' ? `${e.yours} of ${e.all} would now vote with you` : `${e.yours} of ${e.all} faces are friendly`}</p>}
          {first && <p>{first}</p>}
          {read.facts.length > 0 && <Facts facts={read.facts} />}
          {e.after.length > 0 && <ul class="or-after">{e.after.map((x) => <li key={x}>{x}</li>)}</ul>}
          <button type="button" class="btn primary or-on" data-first onClick={go}>{store.sample ? 'Back to the title' : 'Continue'}</button>
          {store.sample && <button type="button" class="btn" onClick={() => trySample(store.sample!)}>Once more</button>}
        </div>
      </div>
    </Modal>
  );
}
