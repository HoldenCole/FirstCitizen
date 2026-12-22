// A death risk must say what it means. When the head of the house dies with no son, brother or kinsman to take his
// place, the game is over (family.ts playerDies ends it when currentHeir finds no one), so a hint that offers a chance
// of the player's death says so. Kept in its own file because util.ts cannot import family.ts (family imports util).
import type { GameState } from './types';
import { currentHeir } from './family';

/** The words a death-risk hint adds when no one would inherit: playerDies would end the game. */
export const NO_HEIR_NOTE = ' (no heir: your house ends with you)';

/** For a hint that carries a chance of the player's death: NO_HEIR_NOTE when he has no heir, else nothing. It only
 *  reads the state, so it is safe in hint(). */
export function heirNote(s: GameState): string {
  return currentHeir(s) ? '' : NO_HEIR_NOTE;
}

/** The same for a death as a public enemy (family.ts playerDies `hostis`): an heir pays for it. */
export function hostisNote(s: GameState): string {
  return currentHeir(s) ? ', and the treasury takes a quarter of your estate from your heir' : NO_HEIR_NOTE;
}
