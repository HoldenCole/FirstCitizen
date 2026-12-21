// A boy at the head of the house. When a father dies young his heir may be eight: he has a guardian, not a legion,
// and no side in a civil war offers him an army or asks him to march (rate44 ck_vet defect 4, R528). A Roman was liable
// for service from his seventeenth year (Gellius 10.28, after Tubero), and took the toga of manhood about then: until he
// has taken it, scenes of war and command are closed to him. Pure, so the war code and family.ts can read it.
import type { GameState } from './types';
import { age, player, shortName } from './util';
import { TOGA_AGE } from './childState';

export const GROWN = TOGA_AGE;
export const tooYoung = (s: GameState): boolean => age(s, player(s)) < GROWN;
/** The reason a scene of war or command is closed to a boy, or null for a grown man. */
export const tooYoungWhy = (s: GameState): string | null =>
  (tooYoung(s) ? `${shortName(player(s))} is ${age(s, player(s))}: a boy marches with no one, and his guardian keeps the house out of the war.` : null);
