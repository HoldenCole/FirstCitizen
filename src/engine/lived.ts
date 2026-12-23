// One clock for a battle (R610). A day of a great war may have scenes of its own for the man who stood in it: the hinge days
// (engine/hingeDays.ts) and the officers' days (engine/ducisLatere.ts). They say here for whom they tell it, and
// engine/histwars.ts then gives him no other: no line of odds, and no common battle beside it. The result comes after the last
// scene (engine/sceneDate.ts holdOutcome). A leaf: it imports nothing that runs.
import type { GameState } from './types';

export interface Lived {
  who: (s: GameState) => boolean;
  /** the scenes tell the day whichever way it went; without it, only as history went */
  both?: boolean;
  /** the scenes that engine/histwars.ts puts before him when the day has been fought, for a day the calendar does not bring;
   *  each may bring the next (hingeDays.ts Choice.then) */
  scenes?: (s: GameState, good: boolean) => string[];
}
/** By the war's id and the chapter's: "gaul.alesia". */
export const LIVED: Record<string, Lived> = {};

/** The chapters that are no battle: a peace, a law, a dinner, a punishment, a march. */
export const NOT_FOUGHT: ReadonlySet<string> = new Set([
  'numantia.treaty', 'numantia.discipline', 'numantia.wall', 'servile.king', 'jugurtha.gold', 'jugurtha.bocchus', 'cimbri.respite', 'mithridates.vespers',
  'mithridates.dardanus', 'lucullus.mutiny', 'hannibal.delay', 'social.asculum', 'social.citizenship', 'spartacus.decimation', 'sertorius.perperna',
  'gaul.britannia', 'carrhae.desert', 'dacia.bridge', 'parthia2.armenia',
]);
