// Who stands in a province on Rome's business, or on his own (R586). It knows no events, so that engine/dayTell.ts can ask it.
import type { GameState } from './types';
import { isCaptive } from './captiveState';
import { fastiOnRails } from './fasti';
import { isAlive } from './timeline';
import { onTrip } from './mercatorState';
import { age, player } from './util';

const free = (s: GameState): boolean => { const p = player(s); return !!p?.alive && !p.exiled && !isCaptive(s) && s.princepsId !== s.playerId && age(s, p) >= 16; };
/** The province he stands in, in command, in a post, on a staff or in the ranks; none in Italy. */
export function postOf(s: GameState): string | undefined {
  if (!free(s)) return undefined;
  const p = s.player.soldier?.province ?? s.player.command?.province ?? s.player.post?.province ?? s.player.staffPost?.province;
  return p === 'italia' ? undefined : p;
}
/** A merchant away with his cargo. */
export const trader = (s: GameState): boolean => free(s) && onTrip(s);
/** The death of Caesar reaches him where he is (engine/statio.ts hg_st_ides): not in Italy, nor with the armies waiting in Macedonia. */
export const hearsIdes = (s: GameState): boolean => { const p = postOf(s); return p ? p !== 'macedonia' && p !== 'gallia_cisalpina' : trader(s); };
/** And that of Tiberius Gracchus, in Scipio's camp before Numantia (hg_st_numantia). */
export const hearsGracchus = (s: GameState): boolean => postOf(s) === 'hispania_citerior' && fastiOnRails(s) && isAlive(s, 'aemilianus');
/** The great days that he will live at his post, and that no letter tells him of besides. */
export const LIVED_AT_POST: Record<string, (s: GameState) => boolean> = {
  id_ides: hearsIdes,
  gr_capitol: hearsGracchus,
};
