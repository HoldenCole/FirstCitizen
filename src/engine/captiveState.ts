// Is the player a prisoner of war? A leaf over the types, so that the roots of the engine (engine/whoNow.ts) can ask it.
import type { GameState } from './types';

/** A prisoner of war, held by an enemy (engine/captivitas.ts, engine/arcCannae.ts): his months are his captor's. */
export const isCaptive = (s: GameState): boolean => (!!s.sflags.capt && s.sflags.captId === s.playerId) || !!s.flags.cannaeCaptive;
