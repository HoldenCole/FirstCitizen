// What a bride brought with her: flags dos_<her id>, noted at the wedding (engine/family.ts marry, engine/senexNuptiae.ts).
// Whoever sends her home reads it: a dowry goes back whole, so a marriage made and ended for the money earns nothing.
import type { GameState } from './types';

export function recordDowry(s: GameState, wifeId: string, sum: number): void {
  if (sum > 0) s.flags[`dos_${wifeId}`] = Math.round(sum);
  else delete s.flags[`dos_${wifeId}`];
}
/** The dowry she brought, or 0 if none was noted. */
export const dowryBrought = (s: GameState, wifeId: string | undefined): number => (wifeId ? s.flags[`dos_${wifeId}`] ?? 0 : 0);
