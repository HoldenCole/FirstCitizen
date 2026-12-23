// What this house has heard already (R710). The man who dies is a different man each time, and so what is said at his grave,
// how he ended and what his heir finds in the desk must be other words than the last time. Unlike told.ts, whose memory is
// one man's, this one passes with the house: a list per matter of the lines used (sflags.dom_<matter>). When all that fit
// are used up, the one heard longest ago comes back. No dice: the choice is read from the seed and the number of the head.
import type { GameState } from './types';
import { markHeard, newFirst } from './told';
import { steady } from './intima';

const usedOf = (s: GameState, key: string): number[] => (s.sflags[`dom_${key}`] ?? '').split(',').filter(Boolean).map(Number);
/** One of `fits` that this house has not had, and if it may be one that no earlier game of this player had. Remembered. */
export function houseLine(s: GameState, key: string, fits: number[]): number {
  if (!fits.length) return 0;
  const used = usedOf(s, key), fresh = fits.filter((i) => !used.includes(i));
  let i: number;
  if (fresh.length) { const rest = newFirst(s, `dom_${key}`, fresh); i = rest[Math.floor(steady(s.seed, key, s.player.generation, used.length) * rest.length)]; }
  else i = [...fits].sort((a, b) => used.lastIndexOf(a) - used.lastIndexOf(b))[0];
  s.sflags[`dom_${key}`] = [...used.filter((x) => x !== i), i].join(',');
  markHeard(s, `dom_${key}`, fits, i);
  return i;
}
/** …of a whole list. */
export const houseTurn = (s: GameState, key: string, n: number): number => houseLine(s, key, Array.from({ length: n }, (_x, i) => i));
