// A state put straight into the years after the Ides: Caesar has been killed on the day, or nothing of those years is told (R584).
import type { GameState } from '../src/engine/types';

export function idesFell(s: GameState): GameState {
  for (const p of Object.values(s.people)) if (p.hist === 'caesar') { p.alive = false; p.deathYear = -44; }
  return s;
}
