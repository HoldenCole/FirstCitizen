// The fasti. Romans did not number their years: they named them after the two consuls ("in the consulship of
// Messalla and Piso"), and a man's highest hope was that a year would carry his name for ever.
import type { GameState } from './types';
import { shortName } from './util';

/** "the consulship of X and Y", with the player first if he is one of them. */
export function consulship(s: GameState): string {
  const ids = (s.magistrates.consul ?? []).filter((id) => s.people[id]);
  if (!ids.length) return '';
  if (ids.includes(s.playerId)) {
    const other = ids.find((id) => id !== s.playerId);
    return other ? `your consulship, with ${shortName(s.people[other])}` : 'your consulship';
  }
  return `the consulship of ${ids.map((id) => shortName(s.people[id])).join(' and ')}`;
}
