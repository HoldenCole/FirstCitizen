// The named rival candidate's state, read by the election model (kept apart from engine/rivalCands.ts
// so elections.ts needs nothing that imports it back).
import type { GameState, Person } from './types';

/** His campaign's weight in his score. */
export function rivalPush(s: GameState, p: Person): number {
  const r = s.player.candidacy?.rival;
  return r && r.id === p.id && !r.withdrawn ? r.push : 0;
}

/** Has he stood down? */
export function rivalWithdrawn(s: GameState, id: string): boolean {
  if (s.machinae?.out?.[id] === s.year) return true; // your plot made him stand down (machinae.ts)
  const c = s.player.candidacy;
  if (c && s.sflags.friendWithdrew === id && s.flags.friendWithdrewYear === c.year) return true; // a sworn friend stood aside (friendRace.ts)
  const r = c?.rival;
  return !!r && r.id === id && !!r.withdrawn;
}
