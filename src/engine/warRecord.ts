// R510: a war on the map is one history records, or one the dice raised in this game, and its hover says which, in the
// same words for Rome's wars and the wars beyond the frontier.
//  - A war between two powers beyond the frontier (engine/foreignWars.ts) is history's when the window of its quarrel's
//    years that holds its first year is dated (data/rivalries.ts `dated`): Raphia's war of 217 BC, Burebista's on the
//    Boii, the wars the sources date. The undated windows only allow a war, which the dice then raise.
//  - Rome's war is history's when it is one of the great wars of data/histwars.ts (War.hist), or under the emperors one
//    of the record of attested wars (data/limesRecord.ts, engine/military.ts recordOf: R500, from 27 BC the wars on the
//    map are history's). A frontier war, a rising or a slave war the dice raised, or one the house moved itself
//    (engine/bellum.ts declareWar), is this game's.
// Pure: reads the war and the save, rolls nothing.
import type { ForeignWar, GameState, War } from './types';
import { RIVALRIES } from '../data/rivalries';
import { warWindow } from './foreignWars';
import { recordOf } from './military';

/** History's own war beyond the frontier: the window of its quarrel that holds its first year is dated. */
export function foreignWarRecorded(w: ForeignWar): boolean {
  return !!warWindow(RIVALRIES.find((r) => r.id === w.id), w)?.dated;
}
/** History's own war of Rome's: one of data/histwars.ts, or one of the record of attested wars under the emperors. */
export function romeWarRecorded(s: GameState, w: War): boolean {
  return !!w.hist || !!recordOf(s, w);
}
/** The words the map gives each kind, in every war's hover and in its legend. */
export const WAR_RECORDED = 'a war history records';
export const WAR_ROLLED = 'a war of this game, not in the annals';
export const warRecordWords = (recorded: boolean): string => (recorded ? WAR_RECORDED : WAR_ROLLED);
