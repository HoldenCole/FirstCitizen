// Where Sulla is, once he has marched on Rome (engine/republicBeats.ts keeps the dates): in the East against Mithridates
// from the autumn of 88 BC until he comes back to the Colline Gate in November 82, and after that master of Rome and then
// a private man, who never took another province (Appian, Civil Wars 1.57-104). Pure, with no imports of the engine.
import type { GameState, Person } from './types';

/** He is with his army in Greece and Asia: he holds no receptions in Rome and leads nobody else's war. */
export const sullaInTheEast = (s: GameState, p: Person | undefined): boolean => p?.hist === 'sulla' && !!s.flags.sb_march && !s.flags.sb_colline && s.year >= -88 && s.year <= -82;
/** Cinna's Rome has made him a public enemy: it sends him no officers, and no man there asks to serve under him (R601). */
export const sullaOutlawed = (s: GameState, p: Person | undefined): boolean => sullaInTheEast(s, p) && !!s.flags.sb_cinna;
/** He draws no province by lot: he is in the East, or he has been dictator and is done with commands. */
export const sullaTakesNoProvince = (s: GameState, p: Person | undefined): boolean => sullaInTheEast(s, p) || (p?.hist === 'sulla' && !!s.flags.sb_colline);
