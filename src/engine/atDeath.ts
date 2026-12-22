// What is written down when the head of the house dies, or gives it up, before his heir takes his place: the systems that
// have a line to say (engine/libertusKin.ts, engine/parvusOrbis.ts) put it here, since engine/family.ts may not read
// the files that hold scenes. Rolls no dice.
import type { GameState } from './types';

export const atDeath: ((s: GameState) => void)[] = [];
