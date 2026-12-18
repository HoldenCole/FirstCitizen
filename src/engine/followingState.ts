// Your following. A consular with a name attracted younger senators who attached themselves to him as he had once
// to his own great man: they walked with him to the Senate, voted at his nod, and asked for his help in their own
// careers (Cicero's young men: Caelius, Curio, Dolabella). Pure helpers so elections and the UI can read them.
import type { GameState, Person } from './types';

const ids = (s: GameState) => (s.sflags.followers ?? '').split(',').filter(Boolean);
/** Your living followers. */
export const followers = (s: GameState): Person[] => ids(s).map((id) => s.people[id]).filter((p): p is Person => !!p?.alive && !p.exiled);
export const addFollower = (s: GameState, p: Person) => { s.sflags.followers = [...new Set([...ids(s), p.id])].join(','); };
export const dropFollower = (s: GameState, p: Person) => { s.sflags.followers = ids(s).filter((x) => x !== p.id).join(','); };
export const MAX_FOLLOWERS = 5;

/** The vote-tally line: each follower's clients walk for you. */
export function followingPart(s: GameState): [string, number] | undefined {
  const n = followers(s).length;
  return n ? [`Your following in the Senate (${n})`, Math.min(4, n)] : undefined;
}
