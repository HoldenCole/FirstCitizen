// Conquest: war after war (R753). One commander of the player's own, and his bands with him, go from one short war into the next,
// in the same age and against the same peoples; the other side is stronger each time, and the road ends with the first war that is
// lost. It is a thing of its own beside the campaign: nothing here touches the war that lies on the first page, or the houses in
// the hall. Everything is in one plain object, with its dice, so that nothing can be asked twice for a better answer.
import { warOf, type Gift, type Kind, type WarId } from '../../data/conquest';
import { rand, shuffle } from '../rng';
import { openWar } from './begin';
import { ageIn, die, manOf, newHouse, plus, type House, type Man } from './dux';
import { choose as learn, comeHome, enlist } from './duxRoad';
import { duxArmy } from './duxWar';
import type { Way } from './duxWays';
import { dealOne, factumOf, idOf, officersOf, pairsOf, PAIRS, type Factum } from './factum';
import { landsOf, LANDS, MADE_AGES } from './factumMaps';
import { foretell, handOver } from './foe';
import { offered } from './rules';
import { look } from './sight';
import { carry, meetSworn, NOTES, writeNote, type Next, type Note, type LetterId, type Sworn } from './sworn';
import { armiesOf, CAP, held, other, placeOf, sideOf, type Conquest, type Level, type Strat, type Unit, type Who } from './state';

/** What a war that was won gives for the next one: one of three. */
export type Spoil = 'chest' | 'old' | 'horse' | 'officer' | 'ambush' | 'night' | 'gate' | 'walls' | 'friends' | 'second';
export const SPOILS: Record<Spoil, { name: string; say: string }> = {
  chest: { name: 'His war chest', say: '7 silver more at the start of the next war' },
  old: { name: 'Two old bands', say: 'veterans, who join your army' },
  horse: { name: 'His horsemen', say: 'two bands of horse, who join your army' },
  officer: { name: 'An officer', say: 'he rides beside you, with a gift of his own' },
  ambush: { name: 'A place for an ambush', say: 'you hold an ambush when the war begins' },
  night: { name: 'Guides for the night', say: 'you hold a night march when the war begins' },
  gate: { name: 'A friend inside', say: 'you hold a bribed gate when the war begins' },
  walls: { name: 'Masons', say: 'one band more on each of your walls' },
  friends: { name: 'A good name', say: 'the towns of neither side lean to you' },
  second: { name: 'Two bands for the other army', say: 'foot, for the officer who is not with you' },
};
/** A war that can be the next. The harder one has more men on the other side, and pays twice. */
export interface Offer { war: WarId; me: Who; seed: number; hard?: true }
export interface Mark { name: string; gift: Gift; age: number; people: number; wars: number; battles: number; bands: number }
export interface Run {
  v: 1; seed: number; rng: number; /** of MADE_AGES, and which of its peoples is his */ age: number; people: number; house: House;
  /** wars won, and battles, places and bands of the other side in all of them */ wars: number; battles: number; lost: number; taken: number; bands: number;
  /** the bands that go with him */ units: Unit[]; /** what he has for the next war */ with: Spoil[];
  /** to be chosen: what he takes (as many times as `picks`), and where he goes */ spoils?: Spoil[]; picks?: number; offers?: Offer[]; now?: Offer; war?: Conquest; over?: true; /** the men he has fought (R767) */ met?: string[];
  /** the man who comes again, the letter on the table, those that were read, what came of the last answer and what it has done to the next war; silver that comes back if that is won; how it went between the two in the last war (R776) */
  foe?: Sworn; note?: Note; read?: LetterId[]; said?: { text: string; good?: true }; next?: Next; due?: number; last?: 'ran' | 'beat'; dared?: true;
}

const ri = (r: { rng: number }, n: number): number => Math.floor(rand(die(r)) * n);
/** The countries that are small enough for a short war, by how many places they have. */
const SMALL = 12;
const small = (age: number): number[] => landsOf(age).filter((l) => typeof LANDS[l].of === 'number');
/** Where a man who was no Roman could have made war: Vercingetorix was met in Cilicia, against Pompey (R765). Two Romans fight each other wherever there is a road. */
const HAUNTS: Partial<Record<WarId, readonly string[]>> = { mithridates: ['Thrace', 'Cilicia'], spartacus: ['Thrace', 'The Rhone'], dacia: ['The Danube', 'Moesia', 'Thrace'], aurelian: ['Syria', 'Cilicia', 'The Nile'] };
/** The small countries in which these two can meet, and the pairs of an age that can meet in more than one. */
const between = (age: number, pair: number): number[] => { const ps = PAIRS[pair].map((i) => MADE_AGES[age].peoples[i]); return small(age).filter((l) => ps.every((p) => p.roman || (HAUNTS[p.from] ?? []).includes(LANDS[l].name))); };
const pairsOn = (age: number): number[] => PAIRS.slice(0, pairsOf(age)).flatMap((_p, i) => (between(age, i).length > 1 ? [i] : []));
export const landsOn = between;
/** The ages with a road in them: more than one small country, and somebody to fight. */
export const AGES_ON = MADE_AGES.flatMap((_a, i) => (pairsOn(i).length ? [i] : []));
const of = (r: Run, last?: number): Factum => {
  const f = dealOne(ri(r, 2 ** 31)), own = PAIRS.flatMap((p, i) => (i < pairsOf(r.age) && p.includes(r.people) ? [i] : [])), fit = own.filter((i) => pairsOn(r.age).includes(i)) /* a road that was begun before R765 may have none */, pairs = fit.length ? fit : own, pair = pairs[ri(r, pairs.length)], all = fit.length ? between(r.age, pair) : small(r.age), fresh = all.filter((x) => x !== last), l = fresh.length ? fresh : all;
  return { ...f, age: r.age, land: l[ri(r, l.length)], pair, long: 0, silver: 1, towns: 1, win: ri(r, 3) ? 1 : 0, clear: 0, dealt: 1 };
};
const sideIn = (f: Factum, people: number): Who => { const [a] = PAIRS[f.pair]; return ((a === people) === !f.flip ? 0 : 1) as Who; };
/** Who leads the other side (R767). In most ages there is one people to fight, and every war was against the same man: now his officers come first, each once before one comes again, and he himself is met in the harder war, by a throw of the dice after the first and always after the second. */
function lead(r: Run, f: Factum, hard: boolean, not?: string): Factum {
  const he = other(sideIn(f, r.people)), l = officersOf(f, he), key = he ? 'lead1' : 'lead0', great = hard && (r.wars >= 2 || (r.wars === 1 && ri(r, 2) === 0)); if (great || !l.length) return f;
  const all = l.map((x, i) => [x.name, i + 1] as const), free = all.filter(([n]) => n !== not), fresh = free.filter(([n]) => !(r.met ?? []).includes(n)), from = fresh.length ? fresh : free.length ? free : all;
  return { ...f, [key]: from[ri(r, from.length)][1] };
}
const foeOf = (f: Factum, he: Who): string => warOf(idOf(f)).sides[he].general.name;
/** Two wars to choose from, in two countries, neither of them the one that he comes from. */
function deal(r: Run): Offer[] {
  const last = r.now ? factumOf(r.now.war)?.land : undefined, a = of(r, last); let b = of(r, last); for (let i = 0; i < 12 && b.land === a.land; i++) b = of(r, i < 6 ? last : undefined); // where there are but two countries, the other choice is to stay
  const one = lead(r, a, false), two = lead(r, b, true, foeOf(one, other(sideIn(one, r.people))));
  return [one, two].map((f, i) => ({ war: idOf(f), me: sideIn(f, r.people), seed: ri(r, 2 ** 31), ...(i ? { hard: true as const } : {}) }));
}
export function newRun(seed: number, names = 0, faces = 0): Run {
  const s = { rng: seed | 0 }, age = AGES_ON[ri(s, AGES_ON.length)], who = [...new Set(pairsOn(age).flatMap((i) => PAIRS[i]))], people = who[ri(s, who.length)], r = { v: 1, seed, rng: s.rng, age, people, wars: 0, battles: 0, lost: 0, taken: 0, bands: 0, units: [], with: [] } as unknown as Run;
  r.offers = deal(r); const o = r.offers[0]; r.house = newHouse(seed, warOf(o.war), o.me, names, faces); manOf(r.house).role = 2; return r;
}
export const manIn = (r: Run): Man => manOf(r.house);
export const yearOf = (r: Run): number => plus(MADE_AGES[r.age].year, r.wars);
/** How hard the war is that he goes into: the second is fought as the first, and then nobody makes mistakes for him any more. */
export const levelIn = (r: Run, o: Offer): Level => (r.wars + (o.hard ? 1 : 0) >= 2 ? 'hard' : 'even');
/** Bands that the other side has over what such a war begins with, and silver. */
export const moreIn = (r: Run, o: Offer): number => r.wars + (o.hard ? 2 : 0);
/** Whom he fights there. */
export const foeIn = (o: Offer): string => warOf(o.war).sides[other(o.me)].general.name;

const best = (l: readonly Unit[]): Unit[] => [...l].sort((a, b) => b.vet - a.vet || Number(!!b.title) - Number(!!a.title) || b.men - a.men);
const band = (k: Kind, vet = 0): Unit => ({ k, men: 100, vet });
/** Into the next war: he leads the army of his side, with his own bands in it. */
export function set(r: Run, i: number): Conquest | undefined {
  const o = r.offers?.[i]; if (!o || r.war || r.over || r.spoils || r.note || r.house.pick?.length) return undefined;
  const f = factumOf(o.war)!, c = openWar(o.war, o.me, levelIn(r, o), o.seed), h = r.house, he = other(o.me); r.now = o; delete r.offers; r.met = [...(r.met ?? []), foeIn(o)].slice(-12);
  const count = (): number => armiesOf(c, he).reduce((n, x) => n + x.units.length, 0), bands = count();
  c.run = r.wars + 1; manOf(h).role = 2; delete r.said; delete r.last; delete r.dared;
  const w = r.foe; if (w && !r.next?.away) h.sworn = { name: w.name, gift: w.gift, face: w.face, people: w.people, born: w.born, at: w.at, ...(w.how === 'none' ? {} : { how: w.how }), ...(w.dare || r.next?.hunts || ri(r, 5) < 2 ? { hunts: true as const } : {}) }; else { delete h.sworn; if (w) h.absent = w.name; }
  enlist(c, h); delete h.sworn; delete h.absent; const a = duxArmy(c)!;
  // the man who is looking for him brings nobody whom the others would not have had: how many there are is counted below
  for (let n = count() - bands; n > 0; n--) { const plain = (q: { units: Unit[] }): number => q.units.findIndex((u) => u.k === 'foot' && !u.vet), x = armiesOf(c, he).filter((q) => q.units.length > 2 && plain(q) >= 0).sort((p, q) => q.units.length - p.units.length)[0]; if (!x) break; x.units.splice(plain(x), 1); }
  // his own bands stand where strangers would have stood; if he has more of them, all come
  if (r.units.length) { const rest = a.units.filter((u) => u.title); a.units = [...rest, ...r.units.map((u) => ({ ...u, men: Math.max(u.men, 85) }))].slice(0, CAP); for (const u of warOf(o.war).sides[o.me].armies[0].units.flatMap(([k, n]) => Array.from({ length: n }, () => band(k))).slice(a.units.length)) a.units.push(u); }
  const add = (u: Unit): void => { if (a.units.length < CAP) a.units.push(u); else { const j = a.units.findIndex((x) => !x.vet && !x.title && x.k === 'foot'); if (j >= 0) a.units[j] = u; } }, has = sideOf(c, o.me).units;
  for (const s of r.with) {
    if (s === 'chest') c.silver[o.me] += 7; else if (s === 'old') { add(band('foot', 2)); add(band('foot', 2)); } else if (s === 'horse') { const k = has.horse ? 'horse' as const : 'foot' as const; add(band(k, 1)); add(band(k)); }
    else if (s === 'officer') { const x = offered(c, o.me)[0]; if (x?.gift && !a.aide) { a.aide = { name: x.name, gift: x.gift }; c.hired.push(x.name); } } else if (s === 'walls') { for (const k of held(c, o.me)) if (placeOf(c, k).rank !== 'open') c.towns[k].garr++; }
    else if (s === 'friends') { for (const k of Object.keys(c.towns)) if (c.towns[k].owner === 2) (c.lean ??= {})[k] = o.me; } else if (s === 'second') { const b = armiesOf(c, o.me).find((x) => x !== a); if (b) for (let j = 0; j < 2 && b.units.length < CAP; j++) b.units.push(band('foot')); } else c.strat[o.me] = s as Strat;
  }
  r.with = [];
  // what the letter has changed (R776)
  let less = 0; delete r.due;
  carry(r, { silver: (n) => { c.silver[o.me] = Math.max(0, c.silver[o.me] + n); }, mine: (k, n) => { const b = armiesOf(c, o.me).find((x) => x !== a) ?? a; for (let j = 0; j < n; j++) { const u = band(k === 'horse' && !has.horse ? 'foot' : k); if (a.units.length < CAP) a.units.push(u); else if (b.units.length < CAP) b.units.push(u); } for (let j = n; j < 0; j++) { const x = armiesOf(c, o.me).filter((q) => q.units.length > 3).sort((p, q) => Number(p === a) - Number(q === a) || q.units.length - p.units.length)[0], i = x ? x.units.findIndex((u) => u.k === 'foot' && !u.vet && !u.title) : -1; if (x) x.units.splice(i < 0 ? x.units.length - 1 : i, 1); } },
    theirs: (n) => { less = -n; }, thin: () => { for (const k of held(c, he)) if (c.towns[k].garr > 1) c.towns[k].garr--; }, health: (n) => { a.chief.health = Math.min(a.chief.health, n); }, lair: (s) => { c.strat[he] = s; } });
  // ...and the other side has heard of him: each war is harder than the one before
  const l = armiesOf(c, he); let n = moreIn(r, o); c.silver[he] += 2 * n; n -= less;
  for (; n < 0; n++) { const x = [...l].sort((p, q) => q.units.length - p.units.length)[0], j = x.units.findIndex((u) => u.k === 'foot' && !u.vet); if (x.units.length < 3) break; x.units.splice(j < 0 ? 0 : j, 1); }
  for (let j = 0; n > 0 && j < 40; j++) { const x = l[j % l.length]; if (x.units.length < CAP) { x.units.push(band('foot')); n--; } else { const u = x.units.find((q) => !q.vet); if (u) { u.vet = 1; n--; } } }
  if (f.first !== c.me) handOver(c); else foretell(c); look(c); r.war = c; return c;
}
/** The war is decided: what it has given him, once. */
export function settleRun(r: Run): void {
  const c = r.war; if (!c || c.phase !== 'over') return; const won = c.won === c.me, h = r.house, a = duxArmy(c) ?? armiesOf(c, c.me).sort((x, y) => y.units.length - x.units.length)[0];
  comeHome(h, c); const dared = r.foe?.dare, met = meetSworn(r, c.dux); if (r.foe) { delete r.foe.dare; r.foe.born = plus(r.foe.born, -1); } if (met) r.last = met; else delete r.last; delete h.letters; h.told = []; r.battles += c.tally.won; r.lost += c.tally.lost; r.taken += c.tally.taken; r.bands += c.tally.hisBands; delete r.war;
  if (!won) { r.over = true; delete h.pick; delete h.shown; return; }
  r.wars++; r.units = best(a?.units ?? []).slice(0, CAP).map(({ k, men, vet, title }) => ({ k, men, vet, ...(title ? { title } : {}) })); h.old = [];
  // a year goes by: the wars of an age are all told in its year, and it is the men who grow older
  for (const m of h.men) { m.born = plus(m.born, -1); if (m.son) m.son.born = plus(m.son.born, -1); if (m.died) m.died.year = plus(m.died.year, -1); }
  for (const x of h.foes) { x.born = plus(x.born, -1); x.year = plus(x.year, -1); } for (const x of h.wars) x.year = plus(x.year, -1);
  // who has fallen in the war that he won has somebody after him: an officer of his, or his son
  if (manOf(h).died) { delete h.pick; delete h.shown; }
  r.picks = r.now?.hard ? 2 : 1; if (dared && met === 'ran') { r.picks++; r.dared = true; } if (r.due) { (r.next ??= {}).mine = r.due; delete r.due; } r.spoils = shuffle(die(r), Object.keys(SPOILS) as Spoil[]).slice(0, r.picks + 2); r.offers = deal(r); writeNote(r);
}
export function takeSpoil(r: Run, s: Spoil): void { if (!r.spoils?.includes(s) || !r.picks) return; r.with.push(s); const one = 'ambush night gate'.includes(s); r.spoils = r.spoils.filter((x) => x !== s && !(one && 'ambush night gate'.includes(x)) /* one stratagem can be held */); if (--r.picks <= 0) { delete r.spoils; delete r.picks; } }
export function takeWay(r: Run, w: Way): void { learn(r.house, w); }
export const markOf = (r: Run): Mark => { const m = r.house.men[0]; return { name: m.name, gift: m.gift, age: r.age, people: r.people, wars: r.wars, battles: r.battles, bands: r.bands }; };
/** The best roads first: by wars, then by battles. */
export const ranked = (l: readonly Mark[]): Mark[] => [...l].sort((a, b) => b.wars - a.wars || b.battles - a.battles || b.bands - a.bands).slice(0, 5);
/** Looks at one that comes from the shelf. */
export function goodRun(x: unknown): x is Run {
  const r = x as Run; if (!r || r.v !== 1 || typeof r.rng !== 'number' || !Number.isInteger(r.wars) || !Array.isArray(r.units) || !Array.isArray(r.with) || !r.house?.men?.[r.house.now] || !AGES_ON.includes(r.age)) return false;
  if ((r.note && !(r.note.id in NOTES)) || (r.foe && (typeof r.foe.name !== 'string' || !Array.isArray(r.foe.face)))) return false;
  return (r.offers ?? []).every((o) => !!factumOf(o.war)) && (!r.now || !!factumOf(r.now.war)) && (!!r.war || !!r.over || !!r.offers?.length);
}
export { ageIn, SMALL };
