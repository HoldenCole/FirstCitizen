// Players for the floor of the House (engine/curiaFloor.ts, R730).
import { callVote, duskAfter, hisFloor, lookFloor, step, sumOf, ways, walks } from '../engine/curiaFloor';
import { close, share, type Ended } from '../engine/oratio';
import type { FloorAct, GameState } from '../engine/types';
import { ownDice } from './oratioBots';

export type Walker = (s: GameState, dice: () => number) => FloorAct | 'vote' | undefined;
export const anyWay: Walker = (s, dice) => { const m = ways(s, s.oratio!), ks = [...new Set(m.map((x) => x.do))], n = ks.length + 1, k = Math.floor(dice() * n); if (k === ks.length) return s.oratio!.floor!.hours >= 3 && dice() < 0.5 ? 'vote' : m[Math.floor(dice() * m.length)]; const of = m.filter((x) => x.do === ks[k]); return of[Math.floor(dice() * of.length)]; };
/** What a stroke is worth, in parts of the House, to one who counts the hours, where the other man goes, and what it opens. */
export function wayWorth(s: GameState, a: FloorAct): number {
  const o = s.oratio!, f = o.floor!, l = lookFloor(s, o, a), b = a.at === undefined ? undefined : o.benches[a.at], n = o.benches.reduce((x, q) => x + q.n, 0);
  let v = l.p * sumOf(o, l.win) + (1 - l.p) * sumOf(o, l.lose);
  v += sumOf(o, hisFloor(s, o, f.will, walks(a) ? a.at! : f.me)) - (l.hours > 1 ? 0.016 : 0);
  if (walks(a) && f.will?.k === 'offer' && f.will.at === a.at) v += 0.01;
  const left = o.of - f.hours - l.hours;
  if (a.do === 'ask' && b) v += left >= 1 ? (0.18 * b.n) / n * Math.min(1, (1 - b.x) / 0.3) : 0;
  if (a.do === 'give') v += left >= 1 ? 0.012 : 0;
  if (f.will?.k === 'call') v += a.do === 'talk' ? l.p * 0.05 : 0;
  // what has been won is half lost if they are sent home, and half saved if it was lost
  return v - duskAfter(o, l.hours) * (share(o) - o.benches.reduce((x, q) => x + q.n * q.x0, 0) / n) / 2;
}
export const goodWay: Walker = (s) => {
  const o = s.oratio!, f = o.floor!, best = ways(s, o).map((m) => ({ m, v: wayWorth(s, m) })).sort((a, b) => b.v - a.v)[0];
  return !best || (best.v <= 0 && f.hours >= 2 && share(o) > o.benches.reduce((x, q) => x + q.n * q.x0, 0) / o.benches.reduce((x, q) => x + q.n, 0)) ? 'vote' : best.m;
};
/** One trick: always argue, always give, always where he goes, always call the vote as soon as it is ahead, always the biggest group. */
export const WALK_TRICKS = ['argue', 'give', 'follow', 'early', 'biggest'] as const;
export const onlyWay = (k: (typeof WALK_TRICKS)[number]): Walker => (s) => {
  const o = s.oratio!, f = o.floor!, all = ways(s, o), best = (list: FloorAct[]) => list.map((m) => ({ m, v: wayWorth(s, m) })).sort((a, b) => b.v - a.v)[0]?.m;
  if (f.hours >= o.of) return 'vote';
  if (k === 'early') return f.hours >= 2 ? 'vote' : best(all);
  const big = o.benches.map((b, i) => ({ v: b.n * (1 - b.x), i })).sort((a, b) => b.v - a.v)[0].i;
  const mine = k === 'argue' ? all.filter((m) => m.do === 'argue') : k === 'give' ? all.filter((m) => m.do === 'give' || m.do === 'ask') : k === 'follow' ? all.filter((m) => walks(m) && m.at === (f.will?.at ?? f.me)) : all.filter((m) => m.at === big);
  return best(mine) ?? { do: 'talk' };
};
export function walkOut(s: GameState, who: Walker, seed = 1, seen?: (a: FloorAct | 'vote') => void): Ended | undefined {
  const dice = ownDice(seed);
  for (let i = 0; i < 20 && s.oratio && !s.oratio.over; i++) { const m = who(s, dice); if (!m) break; seen?.(m); if (m === 'vote' ? !callVote(s) : !step(s, m)) break; }
  return close(s);
}
