// Named contemporaries at runtime: fame at the polls in the years history gave them, and deaths
// that history recorded, with high odds rather than certainty.
import { CONTEMPORARIES, type Figure } from '../data/contemporaries';
import type { GameState, Person } from './types';
import { chance } from './rng';
import { addYears, log, shortName } from './util';
import { killPerson } from './family';

const INDEX: Record<string, Figure> = Object.fromEntries(Object.values(CONTEMPORARIES).flat().map((f) => [f.key, f]));

export const figureOf = (p: Person | undefined): Figure | undefined => (p?.hist ? INDEX[p.hist] : undefined);

/** True if history gave this man this office in the year after an election held in `electionYear`. */
export function fated(p: Person, office: string, electionYear: number): boolean {
  const f = figureOf(p);
  const y = addYears(electionYear, 1);
  return !!f?.fate?.some(([o, yr]) => o === office && yr === y);
}

/** Living famous men of the current game. */
export function contemporaries(s: GameState): Person[] {
  return Object.values(s.people).filter((p) => p.hist && !s.families[p.familyId]?.isPlayer);
}

/** January: deaths that history recorded come with high odds. */
export function contemporariesYearly(s: GameState): void {
  for (const p of contemporaries(s)) {
    if (!p.alive) continue;
    const f = figureOf(p)!;
    if (f.dies === s.year && chance(s, 0.75)) {
      const logged = p.dignitas > 150 || s.families[p.familyId].headId === p.id;
      killPerson(s, p, f.death ? `, ${f.death}` : '');
      if (!logged) log(s, `${shortName(p)} has died${f.death ? `, ${f.death}` : ''}.`, 'politics');
    }
  }
}

/** Mortality multiplier: famous men usually live to the year history gave them. */
export function fameMortality(s: GameState, p: Person): number {
  const f = figureOf(p);
  if (!f || f.dies === undefined) return 1;
  return s.year < f.dies ? 0.35 : 1;
}
