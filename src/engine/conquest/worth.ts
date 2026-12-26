// What the turn that is over was worth to him (R789). It was said how well the signs had been read, and beside it stood a chance that had
// fallen by thirty: two buyers took that for a game that contradicts itself. Now the turn is played again, with other dice, some with his
// orders and some without: what lies between the two is what the orders were worth, what lies between that and what really came is luck, and
// the rest is where the day was going anyhow. The three add up to what the chance moved by. Measured over whole fights of a man who answers
// what he sees: orders that suited what they did are worth 11 to 19 points a turn, the others about nothing (docs/CONQUEST.md, R789).
// Asked only of a turn that is over; it moves no dice of the war, and nothing of the turn that comes is told by it.
import { ordersFor, ordersLeft, takeTurn as fieldTurn, type Acies, type Order } from '../acies';
import { signalsFor, signalsLeft, takeTurn as seaTurn, type Navalia, type Signal } from '../navalia';
import { movesFor, movesLeft, takeTurn as wallTurn, type Move, type Obsidio } from '../obsidio';
import type { GameState } from '../types';
import { roughly } from './augur';
import type { Teller, Told } from './tale';

type Ground = Acies | Obsidio | Navalia;
type Given = Order | Move | Signal;
export type Place = 'field' | 'wall' | 'sea';
/** in points of the chance: the orders together, the luck, and what would have come without any order; and each order by itself */
export interface Sum { orders: number; luck: number; rest: number; none?: true; each: [at: number, n: number][] }
/** how often the turn is played again, and how often the day is then thought to its end */
const AGAIN = 16, ENDS = 16;
interface Held { f: Teller; k: Place; t: number; x: Ground; was: string; l: readonly Given[]; chance: () => number; sets: { l: readonly Given[]; got: number; n: number }[]; sum?: Sum; seek?: Generator<void, void> }
let held: Held | undefined, asking = false;
/** the turn is only being tried: whoever keeps the chance of the turn in his head reckons it anew */
export const trying = (): boolean => asking;
const at = (o: Given): number => ('lane' in o ? o.lane : o.at);
/** Before the turn is played. */
export function keepTurn(f: Teller, k: Place, x: Ground, l: readonly Given[], chance: () => number): void {
  if (held && !held.sum && held.f === f) finish(held); // he was quicker than the reckoning
  held = { f, k, t: x.turn, x, was: JSON.stringify(x), l: [...l], chance, sets: [{ l: [...l], got: 0, n: 0 }, ...(l.length ? [{ l: [], got: 0, n: 0 }] : []), ...(l.length > 1 ? l.map((o) => ({ l: l.filter((q) => q !== o), got: 0, n: 0 })) : [])] };
}
/** the battle as it stood then, in the place of the battle that is; and everything back as it was */
function then<T>(h: Held, ask: () => T): T {
  const live = h.x as unknown as Record<string, unknown>, now = { ...live }, clear = (): void => { for (const k of Object.keys(live)) delete live[k]; };
  clear(); Object.assign(live, JSON.parse(h.was)); asking = true; try { return ask(); } finally { asking = false; clear(); Object.assign(live, now); }
}
function once(h: Held, l: readonly Given[], n: number): number {
  return then(h, () => {
    const s = { rng: 5501 + n * 77731 } as unknown as GameState, x = h.x; if (!l.length && h.l.length) delete (x as Acies).man; // a move of the whole line that he had begun is his order too
    if (h.k === 'field') fieldTurn(s, x as Acies, l as Order[]); else if (h.k === 'sea') seaTurn(s, x as Navalia, l as Signal[]); else wallTurn(s, x as Obsidio, l as Move[]);
    return x.over ? (x.over === 'won' ? 100 : 0) : roughly(ENDS, h.chance) * 100;
  });
}
const round = (n: number): number => Math.round(n) + 0; // no minus nought
/** What each did alone, and of what they did only together an equal share to each (for two orders that is their Shapley value): so they add up, to the point. */
function parts(alone: number[], whole: number): number[] {
  const share = (whole - alone.reduce((p, n) => p + n, 0)) / alone.length, l = alone.map((n) => round(n + share)), top = l.reduce((p, n, i) => (Math.abs(n) > Math.abs(l[p]) ? i : p), 0); l[top] += whole - l.reduce((p, n) => p + n, 0); return l;
}
const toldOf = (h: Held) => h.f.told?.find((t) => t.t === h.t);
/** One small step of the reckoning, a few thousandths of a second; true when it is done. */
function step(h: Held): boolean {
  if (h.sum) return true; const l = h.x.over ? h.sets.slice(0, 2) : h.sets /* of the last turn only the whole is asked */, q = l.reduce((p, c) => (c.n < p.n ? c : p)); if (q.n < AGAIN) { q.got += once(h, q.l, q.n); q.n++; if (l.some((c) => c.n < AGAIN)) return false; }
  const t = toldOf(h); if (!t) return true; const v = h.sets.map((c) => (c.n ? c.got / c.n : 0)), own = v[0], none = v[1] ?? v[0], orders = h.l.length ? round(own - none) : 0, luck = round(t.b - own);
  h.sum = { orders, luck, rest: t.b - t.a - orders - luck, ...(h.l.length ? {} : { none: true as const }), each: h.x.over ? [] : h.l.length > 1 ? parts(h.l.map((_o, i) => own - v[i + 2]), orders).map((n, i): [number, number] => [at(h.l[i]), n]) : h.l.map((o): [number, number] => [at(o), orders]) }; t.sum = [h.sum.orders, h.sum.luck, h.sum.rest]; return true;
}
const finish = (h: Held): void => { while (!step(h)); };
const heldOf = (f: Teller): Held | undefined => (held?.f === f && held.t === f.told?.[f.told.length - 1]?.t ? held : undefined);
/** for the page, which does a little at a time while the lines still move */
export const workOn = (f: Teller): boolean => { const h = heldOf(f); return !h || (step(h) && seek(h)); };
/** What the turn that is over was worth. `now`: it is reckoned to the end if it has not been. After a reload only the three figures are left. */
export function sumOf(f: Teller, now = false): Sum | undefined {
  const h = heldOf(f), t = f.told?.[f.told.length - 1]; if (h) { if (now) finish(h); if (h.sum) return h.sum; return undefined; }
  return t?.sum ? { orders: t.sum[0], luck: t.sum[1], rest: t.sum[2], each: [] } : undefined;
}
/** Of a whole day: what his orders were worth in it, and his luck. Not told if a turn of it was never reckoned. */
export function sumOfDay(f: Teller): { orders: number; luck: number; rest: number } | undefined {
  const h = heldOf(f); if (h) finish(h); const l = f.told ?? []; if (!l.length || l.some((t) => !t.sum)) return undefined;
  return { orders: l.reduce((n, t) => n + t.sum![0], 0), luck: l.reduce((n, t) => n + t.sum![1], 0), rest: l.reduce((n, t) => n + t.sum![2], 0) };
}
/** The orders of that turn with this one among them: only if there was a hand free for it, or else in the place of the weakest of his. */
function tries(h: Held, place: number, act: string): Given[][] {
  const rest = h.l.filter((o) => at(o) !== place);
  const [can, free] = then(h, () => (h.k === 'field' ? [ordersFor(h.x as Acies, place), ordersLeft(h.x as Acies, rest as Order[])] : h.k === 'sea' ? [signalsFor(h.x as Navalia, place), signalsLeft(rest as Signal[])] : [movesFor(h.x as Obsidio, place), movesLeft(rest as Move[])]) as [Given[], number]);
  const weak = free > 0 ? undefined : [...rest].sort((p, q) => (h.sum!.each.find(([i]) => i === at(p))?.[1] ?? 0) - (h.sum!.each.find(([i]) => i === at(q))?.[1] ?? 0))[0], base = rest.filter((o) => o !== weak);
  return can.filter((o) => o.act === act && at(o) === place).map((o) => [...base, o]);
}
/** Would another order there have done more, and by how much? Told for the order that the table names. Asked when he opens the table. */
export function moreBy(f: Teller, place: number, act: string): number | undefined {
  const h = heldOf(f); if (!h) return undefined; finish(h); const own = h.sets[0].got / AGAIN, l = tries(h, place, act); if (!l.length) return undefined;
  return Math.round(Math.max(...l.map((o) => { let n = 0; for (let i = 0; i < AGAIN; i++) n += once(h, o, i); return n / AGAIN; })) - own);
}
/** from here on an order that was not given is spoken of */
export const MISSED = 8;
/** The order that would have done most more in the turn that is over (R823), a small step at a time. It is kept with the turn, for the evening. */
function* missing(h: Held): Generator<void, void> {
  const t = toldOf(h), rows = h.f.rows?.t === h.t ? h.f.rows.l : []; if (!t) return; const own = h.sets[0].got / AGAIN; let best: Told['miss'];
  for (const [place, , , act] of rows) { if (!act) continue; for (const o of tries(h, place, act)) { let n = 0; for (let i = 0; i < AGAIN; i++) { n += once(h, o, i); yield; } const more = Math.round(n / AGAIN - own); if (more >= MISSED && more > (best?.[2] ?? 0)) best = [place, act, more]; } }
  if (best) t.miss = best;
}
const seek = (h: Held): boolean => { h.seek ??= missing(h); return !!h.seek.next().done; };
/** What he let slip in the turn that is over; and the dearest of the whole day. */
export const missOf = (f: Teller): Told['miss'] => (heldOf(f) ? f.told?.[f.told.length - 1]?.miss : undefined);
export function missOfDay(f: Teller): Told | undefined { const h = heldOf(f); if (h) { finish(h); while (!seek(h)); } return (f.told ?? []).filter((t) => t.miss).sort((p, q) => q.miss![2] - p.miss![2])[0]; }
