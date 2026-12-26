// Conquest: a commander of the player's own (R740). He goes from war to war: beside the great man of the first as his legate,
// with an army of his own in the next, and then in command. He grows by what he does, is wounded, and can fall; then his son
// goes on, or an officer who served him. This file is the house and its men, between the wars; in a war he is duxWar.ts.
//
// A house is plain JSON under a key of its own (ui/conquestDuxKeep.ts) with a small die of its own. It is no part of a war
// and none of a life: a war without a commander has no `dux`, and nothing here is asked.
import { WARS, type Gift, type War, type WarId } from '../../data/conquest';
import { rand } from '../rng';
import type { FoeLook } from '../stage';
import { AGNOMEN, COGNOMEN, FOREIGN, NOMEN, PRAENOMEN } from './duxNames';
import { sideOf, type Lesson, type Level, type Who } from './state';
import type { Way } from './duxWays';
import type { Letter } from './duxRoad';

export type People = FoeLook;
export type Role = 0 | 1 | 2;
/** What a wound leaves, for good: each takes something from how he fights. */
export type ScarId = 'eye' | 'leg' | 'hand' | 'face';
export interface Scar { k: ScarId; at: string }
export interface Son { name: string; born: number; gift: Gift; /** he fell beside his father */ fell?: string }
/** A face: the line of the blood, and which of its three men (ui/looks.ts); the years do the rest. */
export type Face = [number, number];
export interface Man {
  name: string; people: People; born: number; face: Face; gift: Gift;
  /** what he was to the man before him */ kin?: 'son' | 'officer' | 'blood'; /** ...and how many generations lie between */ gens?: number;
  ways: Way[]; /** what his battles have taught him, the newest last (R745) */ knows?: Lesson[]; scars: Scar[]; /** the names he took, and the places they are from */ names: { at: string; name?: string }[];
  /** what he is given in his next war */ role: Role; son?: Son; died?: { at: string; war: WarId; year: number };
}
/** What stays of a war. */
export interface Past {
  seed: number; war: WarId; me: Who; level: Level; man: number; role: Role; year: number; age: number;
  how: 'won' | 'lost' | 'left'; fell?: string; turns: number; bands: number; hisBands: number; battles: [number, number]; took: string[]; downs: number;
  /** standards that he brought home, and what he was called after it */ standards: string[]; name?: string; way?: Way;
  /** where he himself fought, and how it went; the bands of a name that his side lost; the towns that took his word; the leaders whom he struck down */ fought: { at: string; won: boolean }[]; gone: number; gates: number; duels: number; /** he beat the man who had beaten his father */ paid?: true;
}
/** One of the other side whom he has met. */
export interface Foe { name: string; people: People; gift: Gift; born: number; /** he ran from him; he beat him; he was let go; he was kept */ how: 'fled' | 'beat' | 'freed' | 'kept'; at: string; year: number; man: number; /** a man of history, who can only come again himself */ real?: true }
export interface House {
  v: 1; seed: number; rng: number; men: Man[]; now: number; wars: Past[]; foes: Foe[];
  /** what the last war left for the next: silver, and old bands by their names */ silver: number; old: string[];
  /** three ways to choose from, after a war; and the letters that lie on the table (duxRoad.ts) */ pick?: Way[]; /** those of them that he has truly done */ shown?: Way[]; letters?: Letter[]; /** the war (its seed) that one of them is in now */ away?: number; /** wars that were fought without them, and what a letter has said before */ passed?: WarId[]; told?: string[];
  /** what he was asked in the last war, so that it is not asked again at once */ asked?: string[];
  /** how the house stood when he set out, until the war is in earnest: a war that is given up before that costs him nothing, and wins him no other letters either (R833) */ before?: { seed: number; rng: number; silver: number; old: string[]; letters?: Letter[]; passed?: House['passed']; now: number; men: Man[] };
  /** war after war (R776): the man who comes again, as he is to be met in the next war */ sworn?: { name: string; gift: Gift; face: Face; people: People; born: number; how?: Foe['how']; at: string; hunts?: true }; /** ...and he who stays at home this time */ absent?: string;
  /** how he drew up his men: who has met him remembers it (line.ts) */ habit?: import('./line').Shape[];
}

export const die = (h: { rng: number }): never => h as never;
export const roll = (h: { rng: number }): number => rand(die(h));
export const draw = <T>(h: { rng: number }, l: readonly T[]): T => l[Math.floor(roll(h) * l.length)];
export const mix = (seed: number, t: string): number => { let x = seed ^ 2166136261; for (const q of t) x = Math.imul(x ^ q.charCodeAt(0), 16777619); return x | 0; };
/** Years between two years: there is none called nought. */
export const between = (a: number, b: number): number => b - a - (a < 0 && b > 0 ? 1 : 0) + (a > 0 && b < 0 ? 1 : 0);
export const plus = (y: number, n: number): number => { const r = y + n; return y < 0 && r >= 0 ? r + 1 : y > 0 && r <= 0 ? r - 1 : r; };
export const ageIn = (m: { born: number }, year: number): number => between(m.born, year);
export const manOf = (h: House): Man => h.men[h.now];
/** Nobody under this commands anything. */
export const GROWN = 18, OLD = 60;

const GIFTS: Gift[] = ['horse', 'foot', 'walls', 'march', 'store', 'voice'];
/** The faces of Italy, as the game shares them out (ui/looks.ts): ten bloodlines of the twelve. */
const LINES = [0, 1, 2, 3, 5, 6, 7, 9, 10, 11];
const nameFor = (h: { rng: number }, p: People, not: readonly string[], house?: string): string => {
  for (let i = 0; i < 40; i++) { const n = p === 'romans' ? `${draw(h, PRAENOMEN)} ${house ?? `${draw(h, NOMEN)} ${draw(h, COGNOMEN)}`}` : draw(h, FOREIGN[p]); if (!not.some((x) => x === n || (p !== 'romans' && x.split(' ')[0] === n))) return n; }
  return p === 'romans' ? `${PRAENOMEN[0]} ${house ?? 'Vibius Celer'}` : FOREIGN[p][0];
};
/** The name that a Roman's sons have after him, without what he was called after a war. */
export const houseName = (m: Man): string => m.name.split(' ').slice(1, 3).join(' ');
const plain = (m: Pick<Man, 'name'>): string => m.name;
/** The word he goes by: on the map, and wherever there is little room. */
export const short = (n: string): string => { const l = n.split(' '); return l[2] ?? l[0]; };
export const first = (n: string): string => n.split(' ')[0];

function begot(h: { rng: number }, m: Man, not: readonly string[]): Son { return { name: m.people === 'romans' ? nameFor(h, 'romans', not, houseName(m)) : nameFor(h, m.people, not), born: plus(m.born, 21 + Math.floor(roll(h) * 12)), gift: draw(h, GIFTS) }; }
/** A man out of nothing: the dice make him, and one press each makes another name or another face. */
export function newHouse(seed: number, w: War, me: Who, names = 0, faces = 0): House {
  const people = w.sides[me].look, h: House = { v: 1, seed, rng: mix(seed, people), men: [], now: 0, wars: [], foes: [], silver: 0, old: [] };
  const age = 23 + Math.floor(roll(h) * 9), gift = draw(h, GIFTS), n = { rng: mix(seed + names * 7919, `${people}~name`) }, f = { rng: mix(seed + faces * 104729, `${people}~face`) }, taken = [...w.sides[0].chiefs, ...w.sides[1].chiefs, w.sides[0].general, w.sides[1].general].map((x) => x.name);
  const m: Man = { name: nameFor(n, people, taken), people, born: plus(w.year, -age), face: [draw(f, LINES), Math.floor(roll(f) * 3)], gift, ways: [], scars: [], names: [], role: 0 };
  m.son = begot(h, m, [m.name]); h.men.push(m);
  return h;
}

// —— who goes ——
const roman = (p: People): boolean => p === 'romans';
/** Can this house be in that war, on that side: none of them fights against his own people, and nobody goes back in time. */
export const canServe = (h: House, w: War, me: Who): boolean => { const last = h.wars[h.wars.length - 1]; return roman(w.sides[me].look) === roman(h.men[0].people) && (!last || between(last.year, w.year) > 0) && (!last || w.id !== last.war) && (h.wars.length > 0 || (ageIn(manOf(h), w.year) >= GROWN && ageIn(manOf(h), w.year) <= OLD)); }; // whose first war was given up has left nobody behind him: he goes himself, or not at all (R769)
/** The man of this house who is there in the year of that war: himself, his son, the officer who served him, or somebody of his blood. */
export function whoGoes(h: House, w: War, me: Who): Man {
  const last = manOf(h), y = w.year, r = { rng: mix(h.seed, `${w.id}${h.now}`) }, people = w.sides[me].look; if (!h.wars.length) return last;
  // a man of the other side goes on under whoever fights Rome next: Hannibal did
  const same = roman(people) ? 'romans' as const : people;
  if (!last.died && ageIn(last, y) <= OLD) return last;
  const son = last.son, names = h.men.map(plain), alive = son && !son.fell && (!last.died || between(son.born, last.died.year) >= 0), age = son ? ageIn(son, y) : 0, some = last.ways.slice(0, 1);
  const face = (kin: boolean): Face => (kin ? [last.face[0], (last.face[1] + 1 + Math.floor(roll(r) * 2)) % 3] : [draw(r, LINES), Math.floor(roll(r) * 3)]);
  const make = (name: string, born: number, gift: Gift, kin: Man['kin'], role: Role, gens?: number): Man => { const m: Man = { name, people: same, born, face: face(kin !== 'officer'), gift, kin, ...(gens ? { gens } : {}), ways: some, scars: [], names: [], role }; m.son = begot(r, m, [...names, name]); return m; };
  if (alive && son && age >= GROWN && age <= OLD) return make(son.name, son.born, son.gift, 'son', last.role > 0 ? 1 : 0);
  const lived = last.died ? between(last.died.year, y) : 99;
  if (last.died && lived < 16) return make(nameFor(r, same, names), plus(y, -(25 + Math.floor(roll(r) * 14))), draw(r, GIFTS), 'officer', Math.max(0, last.role - 1) as Role);
  const old = 24 + Math.floor(roll(r) * 11), born = plus(y, -old), gens = Math.max(2, Math.round(between(last.born, born) / 31));
  return make(roman(same) && last.people === 'romans' ? nameFor(r, 'romans', names, houseName(last)) : nameFor(r, same, names), born, draw(r, GIFTS), 'blood', last.role > 0 ? 1 : 0, gens);
}
/** ...and he is the head of the house from now on. */
export function send(h: House, w: War, me: Who): Man { const m = whoGoes(h, w, me); if (m !== manOf(h)) { h.men.push(m); h.now = h.men.length - 1; } return m; }

// —— who he is, in a line ——
const KIN = ['', 'son', 'grandson', 'great-grandson'];
export const kinWord = (m: Man, before?: Man): string | undefined => (!m.kin || !before ? undefined : m.kin === 'officer' ? `once an officer of ${short(before.name)}` : m.kin === 'son' ? `son of ${first(before.name)}` : KIN[m.gens ?? 2] ? `${KIN[m.gens ?? 2]} of ${first(before.name)}` : `${m.gens} generations after ${first(before.name)}`);
/** What he is known for: the last place he took, or his worst scar. */
export const fame = (m: Man): string | undefined => { const n = m.names[m.names.length - 1]; return n ? (n.name ? `called ${n.name}` : `who took ${n.at.replace(/^The /, 'the ')}`) : m.scars.length ? SCARS[m.scars[m.scars.length - 1].k].been.replace('#', m.scars[m.scars.length - 1].at) : undefined; };
export const whoLine = (h: House, m: Man, year: number): string => { const i = h.men.indexOf(m), before = h.men[i >= 0 ? i - 1 : h.now]; return [`${ageIn(m, year)} years old`, fame(m) ?? kinWord(m, before)].filter(Boolean).join(', '); };
export const SCARS: Record<ScarId, { been: string; say: string }> = {
  eye: { been: 'who lost an eye at #', say: 'One eye: he goes into the line once a battle' },
  leg: { been: 'lame since #', say: 'Lame: he climbs no wall and boards no ship' },
  hand: { been: 'with a stiff hand from #', say: 'A stiff hand: he strikes worse in the line' },
  face: { been: 'scarred at #', say: 'Every enemy knows his face, and comes for him' },
};
/** What he is given to command, told of the war that he goes to. */
export const ROLE = (w: War, me: Who, r: Role): string => { const g = w.sides[me].general.name; return r === 2 ? `in command, in place of ${g}` : r === 1 ? 'with an army of his own' : `legate to ${g}`; };
/** Spartacus is Spartacus: nobody commands in his place. */
export const roleIn = (w: War, me: Who, r: Role): Role => (w.id === 'spartacus' && me === 1 ? Math.min(1, r) as Role : r);
/** What a Roman is called after a place that he took from strangers, while there was a republic to call him so. */
export const calledAfter = (w: War, me: Who, place: string): string | undefined => (roman(w.sides[me].look) && !roman(w.sides[me === 0 ? 1 : 0].look) && w.year < 0 && w.id !== 'spartacus' ? AGNOMEN[place] : undefined);
export { WARS, sideOf };
