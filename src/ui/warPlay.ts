// How a turn of a battle is shown (R737): the lines close, fight, thin and part again, in about three seconds, and a press ends
// it. Nothing here decides anything: the turn is done already, and this is only the picture of it. `useShow` holds the moment;
// `meeting` says where each body goes.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Acies, Body, FoePlan, Order } from '../engine/acies';
import type { Plan } from './fieldArt';

/** the moments of a turn, and how long each lasts */
export const MOMENTS = [['close', 760], ['fight', 700], ['bleed', 720], ['part', 760]] as const;
export type Moment = (typeof MOMENTS)[number][0];
export const SHOW_MS = MOMENTS.reduce((t, [, k]) => t + k, 0);
/** whether pictures move at all: the player's own wish, the machine's, or a page nobody looks at (tests) */
export const moves = (): boolean => typeof document !== 'undefined' && typeof matchMedia === 'function' && document.documentElement.dataset.still === undefined && !matchMedia('(prefers-reduced-motion: reduce)').matches && document.visibilityState !== 'hidden';

export interface Show<T> { now?: Moment; was?: T; nth: number; begin: (was: T) => void; /** ends it; true if there was anything to end */ skip: () => boolean }
export function useShow<T>(): Show<T> {
  const [s, set] = useState<{ i: number; was?: T; nth: number }>({ i: -1, nth: 0 }), live = useRef(s); live.current = s;
  useEffect(() => { if (s.i < 0) return; const t = setTimeout(() => set((o) => (o.i + 1 < MOMENTS.length ? { ...o, i: o.i + 1 } : { i: -1, nth: o.nth })), MOMENTS[s.i][1]); return () => clearTimeout(t); }, [s.i, s.nth]);
  const skip = () => { if (live.current.i < 0) return false; set((o) => ({ i: -1, nth: o.nth })); return true; };
  // a press anywhere but on a button, and any key that does nothing else, is a wish to see the end of it
  useEffect(() => { if (s.i < 0) return; const f = (e: Event) => { if (!(e.target as HTMLElement | null)?.closest?.('button')) skip(); }; document.addEventListener('pointerdown', f); return () => document.removeEventListener('pointerdown', f); }, [s.i >= 0]);
  return { now: s.i < 0 ? undefined : MOMENTS[s.i][0], was: s.was, nth: s.nth, begin: (was) => { if (moves()) set((o) => ({ i: 0, was, nth: o.nth + 1 })); }, skip };
}

/** a picture in which nothing happens yet */
export const IDLE = { nth: 0, begin: (): void => undefined, skip: (): boolean => false };

/** how the field stood before the turn, and what both sides did in it */
export interface Before { mine: Body[]; foe: Body[]; plan: FoePlan[]; orders: Order[]; reserve: boolean; foeReserve: boolean; second?: number; tusks: number; tuskAt?: number[] }
export const before = (a: Acies, orders: readonly Order[]): Before => ({ mine: a.mine.map((b) => ({ ...b })), foe: a.foe.map((b) => ({ ...b })), plan: a.plan.map((p) => ({ ...p })), orders: orders.map((o) => ({ ...o })), reserve: a.reserve, foeReserve: a.foeReserve, ...(a.second !== undefined ? { second: a.second } : {}), tusks: a.tusks ?? 0, ...(a.tuskAt ? { tuskAt: [...a.tuskAt] } : {}) });
export interface At { x: number; y: number }
/** the space between two lines that fight: from the middle of the one to the middle of the other */
export const touch = (p: Plan): number => p.bh * 0.98 + 14;
const COMES = new Set(['press', 'charge', 'close', 'beasts']), HOLDS_OFF = new Set(['shoot', 'feign', 'rest']);
/** Where each body stands when the lines have closed. The two never pass through one another, and nobody leaves his lane but who wheels or rides round. */
export function meeting(p: Plan, w: Before): { mine: At[]; foe: At[]; /** where they touch */ met: boolean[]; /** the long way round: the place that they ride through first (R755) */ via: (At | undefined)[] } {
  const n = w.mine.length, yM = (i: number) => p.my - w.mine[i].pos * p.step, yF = (i: number) => p.fy + w.foe[i].pos * p.step, met: boolean[] = [], via: (At | undefined)[] = [];
  const mine = w.mine.map((_b, i): At => ({ x: p.cx(i), y: yM(i) })), foe = w.foe.map((_b, i): At => ({ x: p.cx(i, true), y: yF(i) }));
  for (let i = 0; i < n; i++) {
    const my = w.orders.find((o) => o.lane === i && ['press', 'hold', 'give', 'wheel', 'stand'].includes(o.act)), act = my?.act ?? 'stand', his = w.plan[i]?.act ?? 'stand', up = w.mine[i].up && w.foe[i].up, gap = touch(p); met[i] = false;
    if (!up) { if (w.mine[i].up && act === 'press') mine[i].y -= p.step * 1.6; if (w.foe[i].up && COMES.has(his)) foe[i].y += p.step * 1.6; continue; }
    if (act === 'give' && !COMES.has(his)) { mine[i].y += p.step * 1.4; continue; }
    if (HOLDS_OFF.has(his) && act !== 'press') { if (his !== 'shoot') foe[i].y -= p.step * 0.9; continue; }
    if (his === 'flank' && act !== 'press') continue;
    if (act === 'wheel') continue;
    // whoever goes, goes all the way; when both go, or neither, they meet between
    const free = Math.max(0, mine[i].y - foe[i].y - gap), k = act === 'press' ? (COMES.has(his) ? 0.5 : 0.9) : COMES.has(his) ? 0.08 : act === 'hold' ? 0.12 : 0.45, giving = act === 'give' ? p.step * 1.6 : 0;
    mine[i].y += giving - free * (giving ? 0 : k); foe[i].y = mine[i].y - gap; met[i] = true;
  }
  for (const o of w.orders) if (o.act === 'wheel' && o.to !== undefined && w.foe[o.to]?.up && w.mine[o.lane].up) { const s = o.to > o.lane ? -1 : 1; if (Math.abs(o.to - o.lane) > 1) { via[o.lane] = { x: p.cx(o.lane, true), y: p.fy - p.bh * 1.05 }; mine[o.lane] = { x: foe[o.to].x + s * p.bw * 0.2, y: foe[o.to].y - p.bh * 0.82 }; continue; } mine[o.lane] = { x: foe[o.to].x + s * p.bw * 0.66, y: foe[o.to].y + p.bh * 0.55 }; }
  w.plan.forEach((q, i) => { if ((q.act === 'flank' || q.act === 'close') && q.to !== undefined && w.foe[i].up && w.mine[q.to]?.up && q.to !== i) { const s = q.to < i ? 1 : -1; foe[i] = { x: mine[q.to].x + s * p.bw * 0.78, y: mine[q.to].y - p.bh * (q.act === 'flank' ? 0.1 : 0.6) }; } });
  return { mine, foe, met, via };
}

/** What a battle has of its own (OwnWords in ui/fieldGame.tsx), under the men and over them. While a turn is fought it stays as it was
 *  before the turn: the engine is a turn ahead of the picture. */
export function useOwn<P, G>(own: { under?: (p: P) => string; over?: (p: P, given: G) => string } | undefined, p: P, given: G, none: G, now: Moment | undefined): { under: string; over: string } {
  const kept = useRef({ under: '', over: '' });
  if (!now || now === 'part') { kept.current = { under: own?.under?.(p) ?? '', over: own?.over?.(p, none) ?? '' }; return { under: kept.current.under, over: own?.over?.(p, given) ?? '' }; }
  return kept.current;
}
