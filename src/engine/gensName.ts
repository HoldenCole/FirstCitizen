// A Roman woman's name is her father's gens: Antonia is of the Antonii, wherever she married. A wife lives in her
// husband's household, but a widow or a divorced wife goes back under her father's hand (or her brother's), and it is
// her own house that gives her again in marriage (Treggiari, Roman Marriage, 1991, ch. 1 and 15). Pure helpers, no events.
import type { Family, GameState, Person } from './types';
import { femaleName } from '../data/names';

/** The house she was born in: her father's, or the house that bears her name. Never the player's own. */
export function houseOfBirth(s: GameState, w: Person): Family | undefined {
  const f = w.fatherId ? s.people[w.fatherId] : undefined;
  const byFather = f ? s.families[f.familyId] : undefined;
  if (byFather && !byFather.isPlayer) return byFather;
  const left = w.bornIn ? s.families[w.bornIn] : undefined;
  if (left && !left.isPlayer) return left;
  // the first house of her name, as the divorce in engine/family.ts sends her home
  return Object.values(s.families).find((x) => !x.isPlayer && femaleName(x.nomen) === w.nomen);
}

/** "Fabius Maximus": a house as the lists name it. */
export const houseName = (f: Family): string => f.nomen + (f.cognomen ? ' ' + f.cognomen : '');

/** The house that would give her in marriage, and the name to show for it: her own house when she bears its name; a
 *  widow living in her late husband's house goes back to the house of her birth; with none in the lists, she is
 *  offered from her husband's house, and the list says so. */
export function matchHouse(s: GameState, w: Person): { fam: Family; label: string; moves: boolean } {
  const own = s.families[w.familyId];
  if (w.gender !== 'f' || femaleName(own.nomen) === w.nomen) return { fam: own, label: houseName(own), moves: false };
  const birth = houseOfBirth(s, w);
  if (birth) return { fam: birth, label: houseName(birth), moves: true };
  return { fam: own, label: `${houseName(own)} (widow of the house)`, moves: false };
}
