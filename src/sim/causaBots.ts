// Players for the court (engine/causa.ts, R730): one that does anything it may, one that weighs what the window shows, and one
// for each single trick.
import { BREAKS, held, hisBlow, laid, lookAt, plead, strokes, sumOf } from '../engine/causa';
import { close, type Ended } from '../engine/oratio';
import type { GameState, ProofAct } from '../engine/types';
import { ownDice } from './oratioBots';

export type Pleader = (s: GameState, dice: () => number) => ProofAct | undefined;
/** any kind of stroke, and then any one of that kind */
export const anyPlea: Pleader = (s, dice) => { const m = strokes(s, s.oratio!), ks = [...new Set(m.map((x) => x.do))], k = ks[Math.floor(dice() * ks.length)], of = m.filter((x) => x.do === k); return of[Math.floor(dice() * of.length)]; };
/** What a stroke is worth, in parts of the room, to one who counts what is on the table and what he still holds. */
export function pleaWorth(s: GameState, a: ProofAct): number {
  const o = s.oratio!, l = lookAt(s, o, a), left = o.of - o.turn, mine = o.mine!, his = o.his!, blow = sumOf(o, hisBlow(s, o)), have = held(mine).length;
  let v = l.p * sumOf(o, l.win) + (1 - l.p) * sumOf(o, l.lose);
  if (a.do === 'object') v += l.p * -blow * (o.it?.do === 'lay' ? (left ? 0.75 : 1) : 0.9);
  if (a.do === 'question') v -= left > 0 && o.voice <= 1 ? 0.004 : 0;
  if (a.do === 'listen') v -= 0.004;
  const c = a.c === undefined ? undefined : mine[a.c];
  if (c && a.do === 'lay') {
    // what he may do to it in two turns, what it gains if he does not, and the biggest is kept for the end
    const known = his.some((x) => !x.st && x.seen && BREAKS[x.of] === c.of), hidden = his.filter((x) => !x.st && !x.seen).length, risk = c.of === 'quiet' || left <= 0 ? 0 : (known ? 0.4 : 0.09 * hidden) + (left > 1 ? 0.12 : 0.06), win = l.p * sumOf(o, l.win);
    v += win * (left >= 2 ? (1 - risk) * 0.25 : 0) - win * risk;
    if (left > 0 && c.f === Math.max(...held(mine).map((i) => mine[i].f)) && have <= left + 1) v -= win * 0.25;
    if (c.k === 'advocate') v += left * 0.006;
    if (c.k === 'purse') v -= 0.02;
  }
  if (c && a.do === 'answer') v -= have <= left + 1 && left > 0 ? c.f * 0.004 : 0;
  // what is not broken now will be believed
  const on = a.on === undefined ? undefined : his[a.on];
  if (on && left >= 1) v += l.p * -sumOf(o, on.d ?? []) * (o.turn >= (on.at ?? 0) + 2 ? 0.3 : 0.1);
  return v;
}
export const goodPlea: Pleader = (s) => strokes(s, s.oratio!).map((m) => ({ m, v: pleaWorth(s, m) })).sort((a, b) => b.v - a.v)[0]?.m;
/** One trick, aimed as well as it can be: always the biggest proof, always questions, always an objection, always his proofs broken. */
export const PLEA_TRICKS = ['biggest', 'smallest', 'question', 'object', 'answer'] as const;
export const onlyPlea = (k: (typeof PLEA_TRICKS)[number]): Pleader => (s) => {
  const all = strokes(s, s.oratio!), mine = s.oratio!.mine!, by = (list: ProofAct[], f: (a: ProofAct) => number) => [...list].sort((a, b) => f(b) - f(a))[0], lay = all.filter((a) => a.do === 'lay');
  const did = k === 'biggest' ? by(lay, (a) => mine[a.c!].f) : k === 'smallest' ? by(lay, (a) => -mine[a.c!].f) : by(all.filter((a) => a.do === k), (a) => pleaWorth(s, a));
  return did ?? by(lay, (a) => mine[a.c!].f) ?? all[0];
};
export function pleadOut(s: GameState, who: Pleader, seed = 1, seen?: (a: ProofAct) => void): Ended | undefined {
  const dice = ownDice(seed);
  for (let i = 0; i < 20 && s.oratio && !s.oratio.over; i++) { const m = who(s, dice); if (!m || !plead(s, m)) break; seen?.(m); }
  return close(s);
}
export { laid };
