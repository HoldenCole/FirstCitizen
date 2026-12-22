// What a bride brought with her: flags dos_<her id>, noted at the wedding (engine/family.ts marry, engine/senexNuptiae.ts).
// Whoever sends her home reads it: a dowry goes back whole, so a marriage made and ended for the money earns nothing.
import type { GameState, Person } from './types';
import { houseOfBirth } from './gensName';

export function recordDowry(s: GameState, wifeId: string, sum: number): void {
  if (sum > 0) s.flags[`dos_${wifeId}`] = Math.round(sum);
  else delete s.flags[`dos_${wifeId}`];
}
/** Her dowry, one sum wherever it is spoken of (the divorce window, her family's claims, the funeral): what was noted at
 *  the wedding; for a marriage without the note (made before the game began, or with no sum named), what engine/dos.ts first reckoned it at, else 4% of her house's
 *  wealth, at least 2,000, as engine/family.ts#marriageCandidates offers it. */
export function dowryOfWife(s: GameState, w: Person): number {
  const noted = s.flags[`dos_${w.id}`];
  if (noted) return noted;
  if (s.sflags.dosWife === w.id && s.flags.dosSum) return s.flags.dosSum;
  if (s.flags.dosClaimSum && (s.sflags.dosClaim ?? '').split('|')[1] === w.id) return s.flags.dosClaimSum; // already being claimed
  return Math.round(Math.max(2000, (houseOfBirth(s, w)?.wealth ?? 0) * 0.04) / 100) * 100;
}
/** Her dowry has gone home already (a husband who sent it back at the funeral): nobody comes to claim it again. */
export function dowrySettled(s: GameState, wifeId: string): void {
  if (s.sflags.dosWife === wifeId) { delete s.sflags.dosWife; delete s.sflags.dosHusband; delete s.flags.dosSum; }
  if (/^(death|stip)\|/.test(s.sflags.dosClaim ?? '') && s.sflags.dosClaim.split('|')[1] === wifeId) {
    delete s.sflags.dosClaim;
    for (const k of ['dosClaimSum', 'dosClaimKids', 'dosClaimAt', 'dosClaimFault']) delete s.flags[k];
  }
}
