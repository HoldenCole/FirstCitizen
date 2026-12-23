// What has been told already (R537e). A long life meets the same kind of month many times; it should not read the same
// paragraph twice while the list has another. The memory is one number for each list (a bit for each line, in s.flags),
// and nothing is rolled: the line is chosen from the seed and the month, so a scene that begins to use this changes no
// other luck in the game. A new head of the house starts with everything untold
// (successionKeys.ts).
import type { GameState } from './types';
import { LOST_FROM, RACE_LOST, RACE_WON, WON_FROM } from '../data/toldTexts';

/** A line, or a line for certain years only: [first year, last year, words]. */
export type Line = string | [from: number, to: number, text: string];
const words = (l: Line): string => (typeof l === 'string' ? l : l[2]);
const inYears = (s: GameState, l: Line): boolean => typeof l === 'string' || (s.year >= l[0] && s.year <= l[1]);

/** How many lines one list may have (bits that a number keeps exactly). */
export const TOLD_MAX = 30;

const memory = (s: GameState, key: string): number => s.flags[`told_${key}`] ?? 0;
/** The lines among `fits` that this life has not heard yet. */
export const untold = (s: GameState, key: string, fits: number[]): number[] => { const m = memory(s, key); return fits.filter((i) => !(m & (1 << i))); };

/** The lines of `list` that no game of this player has told (all of them when every one was, or when no memory of other
 *  games was handed over: `GameState.heard`, which the page keeps between games). */
export function newFirst(s: GameState, key: string, list: number[]): number[] {
  const h = s.heard?.[key] ?? 0, rest = list.filter((i) => i >= TOLD_MAX || !(h & (1 << i)));
  return rest.length ? rest : list;
}

/** Line `i` of the list has been read: the next game takes another, and when all that fit are used up the list begins again. */
export function markHeard(s: GameState, key: string, fits: number[], i: number): void {
  if (!s.heard || i >= TOLD_MAX) return;
  const m = (s.heard[key] ?? 0) | (1 << i);
  s.heard[key] = fits.every((x) => m & (1 << x)) ? fits.reduce((a, x) => a & ~(1 << x), m) | (1 << i) : m;
}
/** Choose a line of the list that has not been told (the first of the rest when all have), and remember it. */
export function tellIndex(s: GameState, key: string, fits: number[]): number {
  if (!fits.length) return -1;
  let rest = untold(s, key, fits);
  let m = memory(s, key);
  if (!rest.length) {
    // all heard: begin again, but never with the one heard last
    const last = s.flags[`told_${key}_last`];
    for (const i of fits) m &= ~(1 << i);
    rest = fits.length > 1 ? fits.filter((i) => i !== last) : fits;
  }
  if (s.heard) {
    // told in another game: it waits until the rest of the list has been heard, and then the list begins again
    const old = s.heard[key] ?? 0, spent = rest.every((i) => old & (1 << i));
    rest = newFirst(s, key, rest);
    s.heard[key] = spent ? fits.reduce((m0, i) => m0 & ~(1 << i), old) : old;
  }
  let h = (s.seed ^ (s.stats.monthsPlayed * 7919)) >>> 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  const i = rest[((h ^ (h >>> 12)) >>> 0) % rest.length];
  s.flags[`told_${key}`] = m | (1 << i);
  s.flags[`told_${key}_last`] = i;
  if (s.heard) s.heard[key] |= 1 << i;
  return i;
}
/** The places in the list of the lines that belong to the year. */
export const ofYear = (s: GameState, list: Line[]): number[] => list.map((l, n) => (inYears(s, l) ? n : -1)).filter((n) => n >= 0);
/** For a scene whose words must not change while it is open: 0 for the words it has always had, or 1 + a place in `more`.
 *  Choose when the scene is queued, keep it in its ctx, and read it with `told`. */
export const tellMore = (s: GameState, key: string, more: Line[]): number => tellIndex(s, key, [0, ...ofYear(s, more).map((i) => i + 1)]);
/** The same, but the lines written for these years go before those that any year may have. */
export function tellAge(s: GameState, key: string, more: Line[]): number {
  const own = untold(s, key, ofYear(s, more).filter((i) => typeof more[i] !== 'string').map((i) => i + 1));
  return own.length ? tellIndex(s, key, own) : tellMore(s, key, more);
}
export const told = (first: string, more: Line[], n: string | number | undefined): string => (Number(n) > 0 && more[Number(n) - 1] ? words(more[Number(n) - 1]) : first);
/** The words of a line not told yet that belongs to the year. '' if none does. */
export function tell(s: GameState, key: string, list: Line[]): string {
  const i = tellIndex(s, key, ofYear(s, list));
  return i < 0 ? '' : words(list[i]);
}
/** How the race went for the colour backed ("the Greens"; "the favourite" where no colours race yet), and which line says it.
 *  `was` is its place at the last turn and `whole` that nobody has been wrecked before it: a line that they belie is left out. */
export function raceTale(s: GameState, won: boolean, who: string, was?: number): { text: string; n: number } {
  const many = !/favourite$/.test(who), key = won ? 'raceWon' : 'raceLost', list = won ? RACE_WON : RACE_LOST, from = won ? WON_FROM : LOST_FROM;
  const n = tellIndex(s, key, ofYear(s, list).filter((i) => was === undefined || !from[i] || from[i].includes(was)));
  return { n, text: words(list[n]).replace(/\[(\w+)\|(\w+)\]/g, (_m, a: string, b: string) => (many ? a : b)).replace(/(^|[.!?] )?\bWHO\b/g, (_m, a?: string) => (a === undefined ? who : a + who.charAt(0).toUpperCase() + who.slice(1))) };
}
export const raceLine = (s: GameState, won: boolean, who: string): string => raceTale(s, won, who).text;
