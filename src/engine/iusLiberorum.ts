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

/** The lex Papia's caduca: from AD 9 a man of 25 to 59 with no child could take only half of a legacy from outside his
 *  kin, and an unmarried one nothing; the forfeit went to the treasury. Returns the share he keeps (0, 0.5 or 1). */
export function inheritShare(s: GameState): number {
  if (s.year < 9 || liberi(s) > 0) return 1;
  const a = age(s, player(s));
  if (a < 25 || a >= 60) return 1;
  return player(s).spouseId ? 0.5 : 0;
}

/** Apply the caduca to a legacy: the sum kept, and a clause for the effect text when the treasury takes a share. */
export function caduca(s: GameState, sum: number): { kept: number; note: string } {
  const sh = inheritShare(s);
  const kept = Math.round((sum * sh) / 100) * 100;
  if (sh === 1) return { kept, note: '' };
  return { kept, note: `the lex Papia sends ${(sum - kept).toLocaleString()} denarii to the treasury, because you are ${sh === 0 ? 'unmarried and childless' : 'childless'}` };
}

/** A hint clause for a legacy offered to a man the law will shear. */
export const caducaHint = (s: GameState): string => {
  const sh = inheritShare(s);
  return sh === 1 ? '' : sh === 0 ? ' (under the lex Papia, unmarried and childless, you would keep none of it)' : ' (under the lex Papia, childless, you would keep half)';
};
