// Which of the scenes that any life may open with this life keeps for later (R575). A leaf: the modules that own those scenes
// ask it (tieLetter.ts, religion.ts, coniunx.ts, tiroPatronus.ts, libertus.ts, novicius.ts), and engine/primordia.ts fills it in,
// at the end of the first month of the first life. Kept in s.sflags.primHold: "megalesia:24|near:31", the month from which
// each may come. A life that has no such list (an old save, an heir) waits for nothing.
import type { GameState } from './types';

const holdOf = (s: GameState, key: string): number | undefined => {
  const x = (s.sflags.primHold ?? '').split('|').find((y) => y.startsWith(`${key}:`));
  return x === undefined ? undefined : Number(x.slice(key.length + 1));
};
/** It was put off at the start of this life, whether or not its time has come since. */
export const putOff = (s: GameState, key: string): boolean => holdOf(s, key) !== undefined;
/** It is not to come yet. */
export const waits = (s: GameState, key: string): boolean => s.stats.monthsPlayed < (holdOf(s, key) ?? 0);
