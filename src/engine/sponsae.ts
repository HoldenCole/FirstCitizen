// Whom a young man may marry (R728). A house does not leave its daughters at home till thirty-seven to be asked for by a boy of
// eighteen. While he is free and young there are always a few women of eighteen to twenty-four who could be asked for, from
// houses that he knows; where the city has too few, one comes up to Rome from her family's farm. No luck of the game is
// spent on it: the dice stand where they stood.
import type { Family, GameState, Person } from './types';
import { bloodKin } from './family';
import { clericHouse } from '../data/contemporaries';
import { makePerson } from './newgame';
import { femaleName } from '../data/names';
import { steady } from './intima';
import { WED_AGE, age, player } from './util';

export const YOUNG_MAN = 30, YOUNG_BRIDE = 24;
const ENOUGH = 4;
/** You have met: something has passed between you that she remembers. */
export const metBefore = (s: GameState, p: Person): boolean => !!p.opMods?.length || !!p.deeds?.some((d) => d.to === s.playerId) || p.inner?.to === s.playerId;
/** A house he knows: a man of it has had something to do with him, or the two houses are on good terms. */
export const knownHouse = (s: GameState, f: Family): boolean => f.relation >= 10 || Object.values(s.people).some((p) => p.familyId === f.id && p.alive && p.gender === 'm' && (metBefore(s, p) || !!s.player.friends?.includes(p.id)));
const free = (s: GameState, me: Person, p: Person): boolean => p.alive && p.gender === 'f' && !p.spouseId && !p.betrothedTo && !p.exiled && p.vestal === undefined && p.familyId !== s.playerFamilyId && !bloodKin(p, me) && age(s, p) >= WED_AGE && age(s, p) <= YOUNG_BRIDE;

/** At the turn of the month: enough young women whose houses would hear him. */
export function bringBrides(s: GameState): void {
  const me = player(s), old = age(s, me);
  if (!me.alive || me.gender !== 'm' || me.spouseId || me.betrothedTo || me.exiled || old < WED_AGE || old > YOUNG_MAN) return;
  const now = Object.values(s.people).filter((p) => free(s, me, p) && !clericHouse(s.families[p.familyId])), want = ENOUGH - now.length;
  if (want <= 0) return;
  const fits = Object.values(s.families).filter((f) => !f.isPlayer && !clericHouse(f) && f.relation > -20 && !now.some((p) => p.familyId === f.id) && Object.values(s.people).some((p) => p.familyId === f.id && p.alive && p.gender === 'm' && !p.exiled));
  const at = (f: Family): number => steady(f.id, s.year, 'bride') + (knownHouse(s, f) ? 2 : 0);
  // not all of one party
  const list: Family[] = [];
  for (const f of fits.sort((a, b) => at(b) - at(a))) if (list.length < want && (list.filter((x) => x.faction === f.faction).length < 2)) list.push(f);
  const rng = s.rng;
  for (const f of list) {
    const years = WED_AGE + 1 + Math.floor(steady(f.id, s.year, 'bride-age') * (YOUNG_BRIDE - WED_AGE - 1));
    s.rng = Math.floor(steady(f.id, s.year, 'bride-self') * 2 ** 31) | 0;
    let y = s.year - years; if (y <= 0 && s.year > 0) y -= 1;
    makePerson(s, { familyId: f.id, gender: 'f', birthYear: y, birthMonth: 0, nomen: femaleName(f.nomen), faction: f.faction });
  }
  s.rng = rng;
}
