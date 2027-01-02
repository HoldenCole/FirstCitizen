// The praetors, aediles, tribunes and quaestors whom the books name (data/magistratus.ts, R901): found among the living or made
// before the elections that seat them, as the consuls are (engine/fasti.ts). sflags.mag_<year> keeps them by office
// ("praetor:id,id|aedile:id"). A man held elsewhere, dead or exiled leaves his seat to the elections.
import type { Faction, GameState, Person } from './types';
import { BEFORE, MAGISTRATUS, type MagOffice } from '../data/magistratus';
import { figureOf, figuresNamed } from '../data/contemporaries';
import { gensOf } from '../data/names';
import { fastiOnRails, freeName } from './fasti';
import { makePerson } from './newgame';
import { randInt } from './rng';
import { addYears, newId, yearsBetween } from './util';
import { OFFICES } from '../data/offices';

/** How old a man usually was in each office, and how long before it he had been quaestor. */
const USUAL: Record<MagOffice, { age: [number, number]; before: number; dignitas: number }> = {
  quaestor: { age: [30, 32], before: 0, dignitas: 15 }, tribune_plebs: { age: [32, 37], before: 4, dignitas: 45 },
  aedile: { age: [35, 39], before: 6, dignitas: 60 }, praetor: { age: [39, 45], before: 9, dignitas: 90 },
};
const seats = (s: GameState, year: number): [string, string[]][] => (s.sflags[`mag_${year}`] ?? '').split('|').filter(Boolean).map((x) => { const [o, ids] = x.split(':'); return [o, ids.split(',').filter(Boolean)]; });
/** History gave him this office in the year that the elections of `electionYear` fill. */
export const magSeat = (s: GameState, id: string, office: string, electionYear: number): boolean => fastiOnRails(s) && seats(s, addYears(electionYear, 1)).some(([o, ids]) => o === office && ids.includes(id));
export const magMen = (s: GameState, office: string, year: number): Person[] => (fastiOnRails(s) ? seats(s, year).filter(([o]) => o === office).flatMap(([, ids]) => ids).map((id) => s.people[id]).filter((p): p is Person => !!p && p.alive && !p.exiled && p.id !== s.playerId) : []);

/** The men whom history has in some other office in the year `year`, or in the year after it: they take nothing else before it. */
export const magElse = (s: GameState, office: string, year: number): Set<string> => new Set(fastiOnRails(s) ? [...seats(s, year).filter(([o]) => o !== office), ...seats(s, addYears(year, 1))].flatMap(([, ids]) => ids).filter((id) => !magMen(s, office, year).some((p) => p.id === id)) : []);

interface Name { praenomen: string; nomen: string; cognomen?: string; born?: number; plain: boolean }
function read(entry: string): Name {
  const [name, born] = entry.replace(/^!/, '').split('@'), [praenomen, nomen, cognomen] = name.split('|');
  return { praenomen, nomen, cognomen: cognomen || undefined, born: born ? Number(born) : undefined, plain: entry.startsWith('!') };
}

function mint(s: GameState, n: Name, office: MagOffice, year: number): Person {
  const u = USUAL[office], word = n.cognomen?.split(' ')[0], low = n.plain || office === 'tribune_plebs';
  const houses = Object.values(s.families).filter((f) => !f.isPlayer && f.nomen === n.nomen && !(low && f.patrician));
  let fam = houses.find((f) => f.cognomen === word) ?? houses.find((f) => !f.cognomen);
  if (!fam) {
    const g = gensOf(n.nomen, year);
    fam = { id: newId(s, 'f'), nomen: n.nomen, cognomen: word, patrician: !low && !!g?.patrician, prestige: g ? Math.round(g.prestige * 0.8) : 25, wealth: g?.wealth ?? 250_000, faction: (g?.faction ?? 'moderates') as Faction, relation: randInt(s, -10, 10) };
    s.families[fam.id] = fam;
  }
  const r = () => randInt(s, 6, 12);
  const p = makePerson(s, {
    familyId: fam.id, gender: 'm', birthYear: n.born ?? addYears(year, -randInt(s, ...u.age)), praenomen: n.praenomen, nomen: n.nomen, cognomen: n.cognomen, faction: fam.faction,
    stats: { oratory: r(), martial: r(), intrigue: r(), stewardship: r(), learning: r() }, ambition: 0.8, keepName: true,
  });
  p.opinion = fam.relation + randInt(s, -10, 10);
  const past = BEFORE[`${n.praenomen}|${n.nomen}|${n.cognomen ?? ''}`]?.filter(([, y]) => y < year) ?? (u.before ? [['quaestor', addYears(year, -u.before)] as [string, number]] : []);
  p.offices.push(...past.map(([o, y]) => ({ office: o, year: y })));
  p.senator = past.some(([o]) => OFFICES[o]?.senator);
  p.dignitas = u.dignitas + past.reduce((a, [o]) => a + (o === 'quaestor' ? 0 : OFFICES[o]?.dignitas ?? 0), 0);
  if (!fam.headId || !s.people[fam.headId]?.alive) fam.headId = p.id;
  return p;
}

function find(s: GameState, n: Name, office: MagOffice, year: number): Person | undefined {
  const his = (p: Person) => p.praenomen === n.praenomen && p.nomen === n.nomen && (p.cognomen ?? '') === (n.cognomen ?? '');
  const living = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && his(p) && !s.families[p.familyId]?.isPlayer && p.id !== s.playerId);
  const old = (p: Person) => yearsBetween(p.birthYear, year), [least] = USUAL[office].age;
  const fate = (p: Person) => [...(figureOf(p)?.held ?? []), ...(figureOf(p)?.fate ?? [])].some(([o, y]) => o === office && y === year);
  // father and son of one name: the one whose life has this office in it, and no aedile who has been consul
  const real = living.find((p) => p.hist && fate(p)) ?? living.find((p) => p.hist && old(p) >= 20 && (office === 'praetor' || !p.offices.some((o) => o.office === 'consul'))) ?? living.find((p) => s.sflags[`fastiMan_${p.id}`]);
  if (real) return real;
  // a famous man of that name who has yet to come to Rome (data/interludes.ts) is not made twice
  if (figuresNamed(n.praenomen, n.nomen, n.cognomen, s.sflags.scenario).some((f) => !f.ruler && f.born <= year - 20 && (f.dies ?? f.born + 80) >= year)) return undefined;
  const plain = living.find((p) => !p.hist && !p.exiled && !((n.plain || office === 'tribune_plebs') && s.families[p.familyId]?.patrician) && old(p) >= least && old(p) <= USUAL[office].age[1] + 8);
  if (plain) return plain;
  freeName(s, n);
  return mint(s, n, office, year);
}

/** Find, or make, the recorded men of `year`. Asked once: a man lost since then is not replaced. */
export function prepareMagistrates(s: GameState, year: number): void {
  if (s.sflags[`mag_${year}`] !== undefined) return;
  const taken = new Set((s.sflags[`fasti_${year}`] ?? '').split(','));
  s.sflags[`mag_${year}`] = Object.entries(MAGISTRATUS[year]).map(([office, list]) => `${office}:${list.map((e) => {
    const p = find(s, read(e), office as MagOffice, year);
    if (!p || taken.has(p.id)) return '';
    taken.add(p.id);
    if (!p.hist && s.sflags[`fastiMan_${p.id}`] === undefined) s.sflags[`fastiMan_${p.id}`] = String(year);
    return p.id;
  }).filter(Boolean).join(',')}`).join('|');
}
