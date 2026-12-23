// Players for the game of words (engine/oratio.ts, R718): one that does anything it may, one that thinks a turn ahead with only
// what the window shows, and one that has a single trick. tests/r718.test.ts sets them against each other.
import { act, aimOf, blow, close, look, open, PLEAS, type Ended } from '../engine/oratio';
import type { GameState, OrKind } from '../engine/types';

type Move = { k: OrKind; at?: number };
export type Speaker = (s: GameState, dice: () => number) => Move | undefined;
/** dice of the bot's own, so that what it picks does not lean on the game's */
export const ownDice = (seed: number) => { let x = (seed * 7919 + 13) >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; };

export const anything: Speaker = (s, dice) => { const m = open(s, s.oratio!), ks = [...new Set(m.map((x) => x.k))], k = ks[Math.floor(dice() * ks.length)], of = m.filter((x) => x.k === k); return of[Math.floor(dice() * of.length)]; };

/** What a move promises, in parts of the room, counting his stroke and the voice it takes. */
export function worth(s: GameState, m: Move): number {
  const o = s.oratio!, l = look(s, o, m.k, m.at), n = o.benches.reduce((a, b) => a + b.n, 0), sum = (d: number[]) => o.benches.reduce((a, b, i) => a + b.n * d[i], 0) / n;
  const his = sum(blow(s, o)), left = o.of - o.turn;
  let ev = l.p * sum(l.win) + (1 - l.p) * sum(l.lose) + his * (l.stops ? 1 - l.p : l.soften ? l.p * l.soften + 1 - l.p : 1);
  if (m.k === 'hold') { const b = o.benches[m.at!]; if (o.next?.at === m.at || o.next?.at === undefined) ev -= (blow(s, o)[m.at!] * b.n) / n; }
  // a voice is worth something while there are turns to use it in
  ev -= Math.min(l.voice, o.full - o.voice > 0 ? 9 : l.voice < 0 ? 0 : 9) * (left > 0 ? (o.voice < left * 1.2 + 1 ? 0.016 : 0.006) : 0);
  if (m.k === 'man' && !o.benches[m.at!].man!.seen) ev += left > 0 ? 0.02 : 0;
  if (m.k === 'law' && !o.benches[m.at!].proof) ev += l.p * 0.0035 * left;
  if (m.k === 'advocate') ev += left >= 2 ? 0.02 * (left - 1) : -1;
  if (m.k === 'purse') ev -= 0.02;
  return ev;
}
export const thinking: Speaker = (s) => open(s, s.oratio!).map((m) => ({ m, v: worth(s, m) })).sort((a, b) => b.v - a.v)[0]?.m;
/** One trick, aimed as well as it can be; when it cannot be done, he gets his breath back or does nothing in particular. */
export const only = (k: OrKind): Speaker => (s) => {
  const all = open(s, s.oratio!), mine = all.filter((m) => m.k === k), rest = mine.length ? mine : all.filter((m) => m.k === 'hold');
  return rest.map((m) => ({ m, v: worth(s, m) })).sort((a, b) => b.v - a.v)[0]?.m;
};
export const TRICKS: OrKind[] = [...PLEAS, 'answer', 'hold', 'man', 'stake'];

/** Play out what is open and close it. `seen` hears of every move. */
export function playOut(s: GameState, who: Speaker, seed = 1, seen?: (m: Move) => void): Ended | undefined {
  const dice = ownDice(seed);
  for (let i = 0; i < 20 && s.oratio && !s.oratio.over; i++) { const m = who(s, dice); if (!m || (aimOf(m.k) === 'bench' && m.at === undefined) || !act(s, m.k, m.at)) break; seen?.(m); }
  return close(s);
}
