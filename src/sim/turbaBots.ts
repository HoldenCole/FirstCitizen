// Players for the Rostra (engine/turba.ts, R730).
import { carried, heatAfter, hisCrowd, lookCrowd, riotAt, sayings, stepDown, sumOf, utter, COLD, force, HOT } from '../engine/turba';
import { close, share, type Ended } from '../engine/oratio';
import type { CrowdAct, GameState } from '../engine/types';
import { ownDice } from './oratioBots';

export type Crier = (s: GameState, dice: () => number) => CrowdAct | 'down' | undefined;
export const anyCry: Crier = (s, dice) => { const m = sayings(s.oratio!), ks = [...new Set(m.map((x) => x.do))], k = Math.floor(dice() * (ks.length + 0.5)); if (k >= ks.length) return s.oratio!.turn > 3 ? 'down' : m[0]; const of = m.filter((x) => x.do === ks[k]); return of[Math.floor(dice() * of.length)]; };
const won = (s: GameState) => { const o = s.oratio!, n = o.benches.reduce((a, b) => a + b.n, 0); return share(o) - o.benches.reduce((a, b) => a + b.n * b.x0, 0) / n; };
/** What a saying is worth to one who watches the heat: the faces, what the next word will be worth, and what a riot would cost. */
export function cryWorth(s: GameState, a: CrowdAct): number {
  const o = s.oratio!, c = o.crowd!, l = lookCrowd(s, o, a), left = o.of - o.turn, up = heatAfter(s, o, a), down = heatAfter(s, o, a, false);
  const end = (heat: number) => (left > 0 ? (force(Math.min(heat, HOT)) - 0.9) * 0.035 * Math.min(3, left) : 0) - (heat < COLD ? 0.035 : 0) - riotAt(heat) * (Math.max(0, won(s)) * 0.65 + 0.05) + (heat >= HOT - 8 ? 0.02 : 0);
  let v = l.p * (sumOf(o, l.win) + end(up)) + (1 - l.p) * (sumOf(o, l.lose) + end(down));
  if (c.heckler !== undefined && (a.do === 'answer' || a.do === 'throw')) v += (a.do === 'answer' ? l.p : 1) * 0.006 * Math.min(4, left + 1);
  return v + sumOf(o, hisCrowd(s, o));
}
export const goodCry: Crier = (s) => {
  const o = s.oratio!, best = sayings(o).map((m) => ({ m, v: cryWorth(s, m) })).sort((a, b) => b.v - a.v)[0];
  return !best || (o.turn > 2 && best.v < (carried(o) ? 0.028 : -0.01)) ? 'down' : best.m;
};
/** One trick: only speak, always warm them first, keep them quiet, step down early, never step down. */
export const CRY_TRICKS = ['speak', 'story', 'hush', 'early', 'hottest'] as const;
export const onlyCry = (k: (typeof CRY_TRICKS)[number]): Crier => (s) => {
  const o = s.oratio!, all = sayings(o), best = (list: CrowdAct[]) => list.map((m) => { const l = lookCrowd(s, o, m); return { m, v: sumOf(o, l.win) * l.p + (k === 'hottest' ? l.heat : 0) }; }).sort((a, b) => b.v - a.v)[0]?.m, talk = all.filter((m) => m.do === 'speak');
  if (k === 'early' && o.turn > 3) return 'down';
  if (k === 'story' && o.turn % 2) return { do: 'story' };
  if (k === 'hush' && o.crowd!.heat >= 45) return { do: 'hush' };
  return k === 'hottest' ? best(all.filter((m) => m.do !== 'answer')) : best(talk) ?? 'down';
};
export function cryOut(s: GameState, who: Crier, seed = 1, seen?: (a: CrowdAct | 'down') => void): Ended | undefined {
  const dice = ownDice(seed);
  for (let i = 0; i < 20 && s.oratio && !s.oratio.over; i++) { const m = who(s, dice); if (!m) break; seen?.(m); if (m === 'down') stepDown(s); else if (!utter(s, m)) break; }
  return close(s);
}
