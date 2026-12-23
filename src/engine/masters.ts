// What a young man can see of the great before he chooses one (R595). A leaf: magnus.ts and tiroPatronus.ts fill it, and
// actions.ts, which neither of them may be imported by, reads it.
import type { GameState, Person } from './types';

export const MASTERS: { seen: (s: GameState, men: Person[]) => string[]; followed: (s: GameState) => Record<string, number> } = { seen: (_s, men) => men.map(() => ''), followed: () => ({}) };
