// The state of the player's life abroad that other modules must touch without the scenes: what an embassy in hand
// keeps, what dies with the man when his heir takes the house, and the exile he is in. Registers no events, so that
// engine/family.ts (which must not import a module that registers events) can call it; the scenes are engine/abroad.ts.
import type { GameState } from './types';

/** The flags an embassy in hand keeps (cleared when it ends, or when the player dies). */
export const MISSION_FLAGS = ['abroadFrom', 'abroadImp', 'abroadAudienceAt', 'abroadReturnAt', 'abroadQueued', 'abroadDone', 'abroadWaited', 'abroadAtt', 'abroadYou', 'abroadDig'];

/** End the embassy in hand, whatever its state. */
export function clearMission(s: GameState): void {
  delete s.sflags.abroadMission;
  for (const k of MISSION_FLAGS) delete s.flags[k];
}

/** The player's present exile, keyed to its start: the month (year × 12 + month) in which the module that keeps the
 *  record `key` first saw him in exile. Its term is read from whichever record holds it (s.flags.exileUntil, set by the
 *  courts, a withdrawal or a flight; or the man's own exiledUntil): a recall that shortens the term is the same exile,
 *  a later term than the one last seen is a new sentence. Undefined, and the record cleared, when he is not in exile.
 *  Call it every month before any early return, so that the end of one exile is seen before the next begins. */
export function exileStart(s: GameState, key: string): number | undefined {
  const pc = s.people[s.playerId];
  const at = `${key}At`, to = `${key}To`;
  if (!pc?.exiled) { delete s.flags[at]; delete s.flags[to]; return undefined; }
  const term = pc.exiledUntil ?? s.flags.exileUntil;
  const seen = s.flags[to];
  if (s.flags[at] === undefined || (term !== undefined && seen !== undefined && term > seen)) s.flags[at] = s.year * 12 + s.month;
  if (term !== undefined) s.flags[to] = term;
  else delete s.flags[to];
  return s.flags[at];
}

/** When the player dies and his heir takes the house: the letters he sent to kings, the wars that cost him his name at
 *  a court (engine/foreign.ts), the embassy in hand and the refuge die with him. The courts remember the son at half his
 *  father's regard; a guest-friend abroad passes to the heir, as hospitium passed from father to son. Called by
 *  engine/family.ts on succession; it touches nothing else. */
export function abroadSuccession(s: GameState): void {
  for (const k of Object.keys(s.flags)) if (k.startsWith('abroadLetter_')) delete s.flags[k];
  for (const k of Object.keys(s.sflags)) if (k.startsWith('fwy_')) delete s.sflags[k];
  clearMission(s);
  delete s.flags.abroadRefuge;
  delete s.flags.abroadExileAt;
  delete s.flags.abroadExileTo;
  for (const f of Object.values(s.foreign ?? {})) if (f.you !== undefined) f.you = Math.round(f.you / 2);
}
