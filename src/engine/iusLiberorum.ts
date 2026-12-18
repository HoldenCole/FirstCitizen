// The right of three children. Augustus' marriage laws (the lex Julia of 18 BC and the lex Papia Poppaea of AD 9)
// punished the unmarried and the childless and rewarded fathers: a man with three children born in wedlock was
// preferred in the ballot for office and in the choice of provinces, could stand a year early for each child, and
// took the fasces first among the consuls; the childless could not inherit in full (Tacitus, Annals 2.51; 15.19).
import type { GameState } from './types';
import { age, player } from './util';

/** Living children of the player's own body. */
export const liberi = (s: GameState): number => (player(s).childrenIds ?? []).filter((id) => s.people[id]?.alive).length;

/** The vote-tally line: + for fathers of three under the laws, − for the childless and unmarried after the lex Papia. */
export function iusLiberorumPart(s: GameState): [string, number] | undefined {
  if (s.year < -18) return undefined;
  const n = liberi(s);
  if (n >= 3) return [`Father of ${n} (ius liberorum)`, 2];
  if (s.year >= 9 && n === 0 && age(s, player(s)) >= 25) return ['Childless, under the lex Papia', player(s).spouseId ? -1 : -2];
  return undefined;
}
