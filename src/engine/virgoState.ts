// The vow of a virgin dedicated to Christ (the scenes are in virgoSacra.ts), kept here where every marriage scene can see it
// without importing the scenes themselves.
import type { GameState, Person } from './types';

/** veiled in a community, vowed at home, gave way and married, ran to the altar and was veiled against her father's will */
export const VEILED = 1;
export const AT_HOME = 2;
export const GAVE_WAY = 3;
export const FLED = 4;
export const vowKey = (id: string) => `virgo_${id}`;

/** A girl who has taken the veil (in a community, at home, or at the altar) is not to be offered in marriage. */
export function veiled(s: GameState, p: Person): boolean {
  const v = s.flags[vowKey(p.id)];
  return v === VEILED || v === AT_HOME || v === FLED;
}
