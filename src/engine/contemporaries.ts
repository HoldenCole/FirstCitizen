// Named contemporaries at runtime: deaths that history recorded come with high odds, not certainty.
// (Lookups and the election and mortality hooks live in data/contemporaries.ts, to avoid import cycles.)
import { figureOf } from '../data/contemporaries';
import type { GameState, Person } from './types';
import { chance } from './rng';
import { log, shortName } from './util';
import { killPerson } from './family';

export { figureOf };

/** The famous men of the current game, living and dead. */
export function contemporaries(s: GameState): Person[] {
  return Object.values(s.people).filter((p) => p.hist && !s.families[p.familyId]?.isPlayer);
}

/** Deaths that history recorded: about three in four come in their year, at some month of it. */
export function contemporariesMonthly(s: GameState): void {
  for (const p of contemporaries(s)) {
    if (!p.alive) continue;
    const f = figureOf(p)!;
    if (f.dies === s.year && chance(s, 0.11)) {
      const logged = p.dignitas > 150 || s.families[p.familyId].headId === p.id;
      killPerson(s, p, f.death ? `, ${f.death}` : '');
      if (!logged) log(s, `${shortName(p)} has died${f.death ? `, ${f.death}` : ''}.`, 'politics');
    }
  }
}
