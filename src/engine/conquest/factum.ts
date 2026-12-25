// Conquest: a war of the player's own making (R741). Its age, its country, who fights whom and who holds which half of it,
// the silver, the length, the towns, what wins it, what can be seen, and whether it begins as things stood or is dealt anew.
// All of it, with its dice, is in a code of eleven letters, and the code is the war's name in a save: whoever has the code has
// the same war. Nothing here is asked of a war that was not made. A code comes from outside: every part of it is looked at.
import { FIRST, lendWar, MAKER, warOf, type Chief, type Kind, type Place, type Side, type Start, type War, type WarId } from '../../data/conquest';
import { passesOf } from '../../data/conquest/passes';
import { nextRandom, shuffle } from '../rng';
import type { GameState } from '../types';
import { openWar } from './begin';
import { FAIR } from './factumFair';
import { countryAt, folkOf, landsOf, LANDS, MADE_AGES, menOf, type Bare, type People } from './factumMaps';
import { handOver } from './foe';
import { WORTH } from './proelium';
import { seatOf } from './rules';
import { CAP, held, other, placeOf, shortOf, worthOf, type Conquest, type Level, type Who } from './state';
import { TWISTS, type Twist } from './twists';

export type Win = 'seat' | 'most' | 'all';
/** What is chosen on the page. Everything is a small number, and has its bounds in PARTS. */
export interface Factum { age: number; land: number; /** which two of the peoples of that age: 0 and 1, 0 and 2, 1 and 2 */ pair: number; /** the second of the two holds the first half of the country */ flip: number; /** the half that moves first */ first: number; silver: number; long: number; towns: number; win: number; /** all of him is seen */ clear: number; /** dealt anew, and not as it stood */ dealt: number; seed: number; /** which of his officers leads the first and the second of the two, where it is not the great man himself (R767): 1 is the first of them */ lead0?: number; lead1?: number }
const PARTS: readonly (readonly [keyof Factum, number])[] = [['lead0', 8], ['lead1', 8], ['age', 16], ['land', 32], ['pair', 4], ['flip', 2], ['first', 2], ['silver', 4], ['long', 4], ['towns', 4], ['win', 4], ['clear', 2], ['dealt', 2], ['seed', 1 << 18]];
export const LONG = [12, 18, 24] as const, CHEST = [3, 9, 18] as const, WINS: readonly Win[] = ['seat', 'most', 'all'];
export const PAIRS: readonly (readonly [number, number])[] = [[0, 1], [0, 2], [1, 2]];
export const pairsOf = (age: number): number => (MADE_AGES[age].peoples.length > 2 ? 3 : 1);
/** Can this war be made? Every part within its bounds, and the country as old as the age. */
export function sound(f: Factum): boolean {
  if (!PARTS.every(([k, n]) => { const v = f[k] ?? 0; return Number.isInteger(v) && v >= 0 && v < n; })) return false;
  return f.age < MADE_AGES.length && f.land < LANDS.length && landsOf(f.age).includes(f.land) && f.pair < pairsOf(f.age) && f.silver < CHEST.length && f.long < LONG.length && f.towns < 3 && f.win < WINS.length && ([0, 1] as const).every((k) => (k ? f.lead1 : f.lead0) === undefined || (k ? f.lead1! : f.lead0!) <= officersOf(f, k).length);
}

// —— the code ——
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', SIGNS = 11;
const sum = (n: bigint): bigint => { let h = 0x1f3n; for (let x = n; x > 0n; x >>= 5n) h = (h * 33n + (x & 31n) + 7n) & 0xffffn; return (h ^ (h >> 8n)) & 0xffn; };
/** Mixes the letters, so that two wars that differ in one thing do not look the same; done twice, it is undone. */
const mix = (n: bigint, s: bigint): bigint => { let k = s * 0x9e3779b1n + 0x5bd1n, out = 0n; for (let i = 0n; i < 47n; i += 8n) { k = (k * 1103515245n + 12345n) & 0xffffffffn; out |= ((k >> 16n) & 0xffn) << i; } return n ^ (out & ((1n << 47n) - 1n)); };
export function codeOf(f: Factum): string {
  let n = 0n; for (const [k, m] of PARTS) n = n * BigInt(m) + BigInt(f[k] ?? 0);
  const s = sum(n); let x = (mix(n, s) << 8n) | s, t = ''; for (let i = 0; i < SIGNS; i++) { t = LETTERS[Number(x & 31n)] + t; x >>= 5n; }
  return `${t.slice(0, 4)}-${t.slice(4, 8)}-${t.slice(8)}`;
}
/** Reads a code as people write it: small letters, no dashes, an O for a nought. Undefined if it is not a war. */
export function readCode(text: string): Factum | undefined {
  if (typeof text !== 'string' || text.length > 40) return undefined;
  const t = text.toUpperCase().replace(/[\s\-–—.]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); if (t.length !== SIGNS) return undefined;
  let x = 0n; for (const q of t) { const i = LETTERS.indexOf(q); if (i < 0) return undefined; x = (x << 5n) | BigInt(i); }
  const s = x & 0xffn; let n = mix(x >> 8n, s); if (n >> 47n || sum(n) !== s) return undefined;
  const f = {} as Factum; for (const [k, m] of [...PARTS].reverse()) { f[k] = Number(n % BigInt(m)); n /= BigInt(m); }
  if (!f.lead0) delete f.lead0; if (!f.lead1) delete f.lead1;
  return sound(f) ? f : undefined;
}
const SIGN = 'm-';
export const isMade = (id: string): boolean => id.startsWith(SIGN);
export const idOf = (f: Factum): WarId => (SIGN + codeOf(f)) as WarId;
export const factumOf = (id: string): Factum | undefined => { const f = isMade(id) ? readCode(id.slice(SIGN.length)) : undefined; return f && idOf(f) === id ? f : undefined; };

// —— what a war is called ——
const peoplesOf = (f: Factum): [People, People] => { const p = MADE_AGES[f.age].peoples, [a, b] = PAIRS[f.pair]; return f.flip ? [p[b], p[a]] : [p[a], p[b]]; };
/** Who could lead a side besides the man by whom it is called: his officers in that year. */
export const officersOf = (f: Factum, k: Who): Chief[] => menOf(peoplesOf(f)[k], MADE_AGES[f.age].year).chiefs.slice(0, 7);
const leadOf = (f: Factum, k: Who): number => (k ? f.lead1 : f.lead0) ?? 0;
/** the war as it was fought, in its own country and with the sides where they stood */
export const isReal = (f: Factum): boolean => LANDS[f.land].real === f.age && f.pair === 0 && !f.flip && !f.lead0 && !f.lead1;
export const manOf = (f: Factum, side: Who): string => peoplesOf(f)[side].man;
export function titleOf(f: Factum): string {
  if (isReal(f) && !f.dealt) return warOf(LANDS[f.land].of as WarId).name;
  // an officer who leads gives it his name, else the one who is farther from home
  const k = f.lead1 ? 1 : f.lead0 ? 0 : undefined; if (k !== undefined) return `${shortOf(officersOf(f, k)[leadOf(f, k) - 1].name)} ${LANDS[f.land].where}`;
  return `${MADE_AGES[f.age].peoples[f.pair === 1 ? 2 : 1].man} ${LANDS[f.land].where}`;
}

// —— the sides ——
const roll = (seed: number): GameState => ({ rng: Math.imul(seed + 1, 0x9e3779b1) | 0 }) as unknown as GameState;
/** Men in the order in which this people comes together, until they are as strong as they must be. */
function bands(mix: readonly Kind[], least: number): [Kind, number][] {
  const n: Partial<Record<Kind, number>> = {}; let p = 0, all = 0;
  for (let i = 0; all < CAP && least - p > 0.35; i++) { const k = mix[i % mix.length]; n[k] = (n[k] ?? 0) + 1; p += WORTH[k]; all++; }
  return (Object.entries(n) as [Kind, number][]);
}
function sideFor(f: Factum, k: Who, at: string[], big: boolean): Side {
  const p = peoplesOf(f)[k], both = peoplesOf(f), s = warOf(p.from).sides[p.side], y = MADE_AGES[f.age].year, own = menOf(p, y), led = leadOf(f, k), m = led ? { general: own.chiefs[led - 1], chiefs: own.chiefs.filter((_x, i) => i !== led - 1) } : own, civil = both[0].roman && both[1].roman;
  const { say: _s, armies: _a, folk: _f, ...rest } = s, second = p.mix.slice().sort((a, b) => Number(b === 'foot') - Number(a === 'foot')), chiefs: Chief[] = m.chiefs, need = big ? [7.2, 5] : [6, 3.4];
  const armies: Start[] = at.map((x, i) => ({ at: x, chief: (i ? chiefs[i - 1] ?? m.general : m.general).name, units: bands(i ? ['foot', 'foot', 'horse', ...second] : p.mix, need[i]) }));
  return { ...rest, ...(civil && s.name === 'Rome' ? { name: p.man, people: `${p.man}'s` } : {}), general: m.general, chiefs, armies, silver: CHEST[f.silver], ships: 0, say: '' };
}

// —— the country ——
type Net = Record<string, string[]>;
const netOf = (m: Bare): Net => { const n: Net = Object.fromEntries(Object.keys(m.places).map((k) => [k, []])); for (const [a, b] of [...m.roads, ...m.lanes]) { n[a].push(b); n[b].push(a); } return n; };
const far = (n: Net, from: string): Record<string, number> => { const d: Record<string, number> = { [from]: 0 }, q = [from]; for (let k = q.shift(); k !== undefined; k = q.shift()) for (const x of n[k]) if (d[x] === undefined) { d[x] = d[k] + 1; q.push(x); } return d; };
const seat = (m: Bare, w: Who): string => Object.keys(m.places).find((k) => m.places[k].rank === 'seat' && m.places[k].of === w)!;
/** what a half of a country is worth to have: its silver, and the towns that are counted at the end */
const weight = (p: Place): number => p.worth + 1.5;
const mass = (m: Bare, w: 0 | 1 | 2): number => Object.values(m.places).reduce((n, p) => n + (p.of === w ? weight(p) : 0), 0);
/** Does everything that a side holds hang together, or have bread of its own? */
const whole = (m: Bare, n: Net, w: Who): boolean => { const own = Object.keys(m.places).filter((k) => m.places[k].of === w), q = own.filter((k) => k === seat(m, w) || m.places[k].feeds === w), got = new Set(q); for (let k = q.shift(); k; k = q.shift()) for (const x of n[k]) if (!got.has(x) && m.places[x].of === w) { got.add(x); q.push(x); } return got.size === own.length; };
/** Neither half is much the richer: a town on the border of the greater one stands aside, or goes over. */
function even(m: Bare, n: Net, year: number): void {
  for (let i = 0; i < 6; i++) {
    const d = mass(m, 0) - mass(m, 1), gap = Math.abs(d); if (gap <= 1.5) return; const rich: Who = d > 0 ? 0 : 1, poor = other(rich), free = Object.values(m.places).filter((p) => p.of === 2).length;
    // what is left between them when a town goes over, or stands aside, or one that was nobody's joins the poorer half
    const l: { k: string; to: 0 | 1 | 2; left: number }[] = [], touches = (k: string): boolean => n[k].some((x) => m.places[x].of === poor);
    for (const [k, p] of Object.entries(m.places)) {
      if (p.rank === 'seat' || p.feeds !== undefined) continue; const x = weight(p);
      if (p.of === rich && touches(k)) l.push({ k, to: poor, left: Math.abs(gap - 2 * x) }); if (p.of === rich && free < 4) l.push({ k, to: 2, left: Math.abs(gap - x) }); if (p.of === 2 && free > 1 && touches(k)) l.push({ k, to: poor, left: Math.abs(gap - x) });
    }
    const holds = (x: { k: string; to: 0 | 1 | 2 }): boolean => { const p = m.places[x.k], was = p.of; p.of = x.to; const ok = whole(m, n, 0) && whole(m, n, 1); p.of = was; return ok; }, one = l.filter((x) => x.left < gap && holds(x)).sort((x, y) => x.left - y.left || (x.k < y.k ? -1 : 1))[0]; if (!one) return;
    const p = m.places[one.k]; p.of = one.to; if (p.of === 2) { if (!p.sends) Object.assign(p, folkOf(p, year)); } else { delete p.folk; delete p.sends; delete p.look; delete p.style; }
  }
}
/** Two new seats far from each other, and round each a country that grew from it; what neither came to is nobody's. */
function deal(m: Bare, n: Net, s: GameState, year: number): void {
  const keys = Object.keys(m.places), was = structuredClone(m.places), good = keys.filter((k) => m.places[k].rank !== 'open' || m.places[k].worth > 1), third = Math.min(4, Math.max(1, Math.round(keys.length / 5.5))); let best: { v: number; of: Record<string, 0 | 1 | 2>; seats: [string, string] } | undefined;
  for (let t = 0; t < 40; t++) {
    const [a, b] = shuffle(s, good), d = far(n, a), away = d[b] ?? 99; if (away > 50) continue;
    const of: Record<string, 0 | 1 | 2> = { [a]: 0, [b]: 1 }, worth = [4.5, 4.5], left = new Set(keys.filter((k) => k !== a && k !== b));
    while (left.size > third) {
      const w: Who = worth[0] <= worth[1] ? 0 : 1, l = (x: Who) => [...left].filter((k) => n[k].some((q) => of[q] === x)); let side = w, can = l(w); if (!can.length) { side = other(w); can = l(side); } if (!can.length) break;
      const near = far(n, side ? b : a), foe = far(n, side ? a : b), k = can.sort((x, y) => near[x] - foe[x] - (near[y] - foe[y]) || (x < y ? -1 : 1))[Math.floor(nextRandom(s) * Math.min(3, can.length))]; of[k] = side; worth[side] += Math.min(2, was[k].worth) + 1.5; left.delete(k);
    }
    for (const k of left) of[k] = 2;
    const v = Math.abs(worth[0] - worth[1]) * 2 + Math.max(0, 3 - away) * 4 + (left.size === third ? 0 : 3) + (n[a].some((x) => of[x] === 1) || n[b].some((x) => of[x] === 0) ? 2 : 0) + nextRandom(s) * 3; if (!best || v < best.v) best = { v, of, seats: [a, b] };
  }
  if (!best) return;
  for (const k of keys) {
    const p: Place = m.places[k], x = best.seats.indexOf(k); delete p.feeds; delete p.men; p.of = best.of[k];
    if (x >= 0) { p.rank = 'seat'; p.worth = 3; } else if (p.rank === 'seat') { p.rank = 'walls'; p.worth = 2; }
    if (p.of === 2) { if (!p.sends) Object.assign(p, { ...folkOf(p, year), ...(p.folk ? { folk: p.folk } : {}) }); } else { delete p.folk; delete p.sends; delete p.look; delete p.style; }
  }
}
/** Where the two armies of a side stand: the general in front, though never before the other's gate, and the second not beside him. */
function posts(m: Bare, n: Net, w: Who, s: GameState): string[] {
  const home = seat(m, w), foe = far(n, seat(m, other(w))), own = Object.keys(m.places).filter((k) => m.places[k].of === w), front = own.filter((k) => n[k].some((x) => m.places[x].of !== w) && ((foe[k] ?? 9) >= 2 || k === home)), all = front.length ? front : own.filter((k) => (foe[k] ?? 9) >= 2);
  const by = (l: string[]) => shuffle(s, l), one = by(all)[0] ?? seat(m, w), rest = by(own.filter((k) => k !== one && ((foe[k] ?? 9) >= 2 || k === home))), d = far(n, one);
  return [one, rest.find((k) => d[k] >= 2) ?? rest[0] ?? own.find((k) => k !== one)!].filter(Boolean);
}
const rich = (m: Bare, how: number): void => { for (const p of Object.values(m.places)) p.worth = how === 0 ? Math.max(1, p.worth - 1) : how === 2 ? p.worth + 1 : p.worth; };

// —— the war ——
/** The rule of its own that a made war has: the river, the raven, silver among Romans; and what wins it. */
function twistFor(f: Factum): Twist {
  const l = LANDS[f.land], both = peoplesOf(f), base: Twist | undefined = isReal(f) && !f.dealt ? TWISTS[l.of as WarId] : l.of === 'dacia' ? TWISTS.dacia : both[0].roman && both[1].roman ? TWISTS.four : undefined, win = WINS[f.win];
  const last = (c: Conquest): Who => { const d = held(c, 0).length - held(c, 1).length || worthOf(c, 0) - worthOf(c, 1) || c.silver[0] - c.silver[1]; return d > 0 ? 0 : 1; }, t: Twist = { say: '', ...base, last };
  if (win === 'most') return t;
  const seatName = (c: Conquest, w: Who): string => placeOf(c, seatOf(c, w)).name, n = (c: Conquest): number => Object.keys(c.towns).length;
  return win === 'seat' ? { ...t, goal: (c, w) => `${c.turn < 7 ? `Hold ${seatName(c, other(w))} on any turn from 7 to ${c.of}` : `Take ${seatName(c, other(w))} before turn ${c.of + 1}`}, and keep ${seatName(c, w)}`, masters: (c, w) => c.towns[seatOf(c, other(w))].owner === w, edge: (c, w) => seatOf(c, other(w)) }
    : { ...t, goal: (c) => `Take all ${n(c)} places, or hold more after turn ${c.of}`, masters: (c, w) => held(c, w).length === n(c), edge: (c, w) => (held(c, w).length === n(c) - 1 ? Object.keys(c.towns).find((k) => c.towns[k].owner !== w) : undefined) };
}
/** The map, the men and the rule of a war that was made. The same spec gives the same war, on any machine. */
export function makeWar(f: Factum): War {
  const a = MADE_AGES[f.age], l = LANDS[f.land], id = idOf(f), real = isReal(f) && !f.dealt, s = roll(f.seed), m = countryAt(f.land, a.year, passesOf), n = netOf(m), src = typeof l.of === 'string' ? warOf(l.of) : undefined;
  const common = { id, name: titleOf(f), year: a.year, season: a.season, of: LONG[f.long], age: a.of, weaker: 1 as const, ...(f.clear ? { clear: true as const } : {}), ...(f.first !== undefined ? { first: f.first as Who } : {}) };
  let sides: [Side, Side];
  if (real) { rich(m, f.towns); const plus = [-6, 0, 9][f.silver]; sides = src!.sides.map((x) => ({ ...structuredClone(x), silver: Math.max(1, x.silver + plus) })) as [Side, Side]; }
  else {
    // how a country is cut in two, and where the armies lie in it, is one of those that were tried and found fair to both
    const dealt = !!f.dealt || FAIR.stood[f.land] < 0, cut = roll(dealt ? FAIR.dealt[f.land][f.seed % FAIR.dealt[f.land].length] : FAIR.stood[f.land]);
    if (dealt && !m.crossings) deal(m, n, cut, a.year); else { if (!m.crossings) even(m, n, a.year); for (const p of Object.values(m.places)) delete p.men; }
    const big = Object.keys(m.places).length > 10, starts = ([0, 1] as const).map((w) => posts(m, n, w, cut)); rich(m, f.towns);
    sides = ([0, 1] as const).map((w) => sideFor(f, w, starts[w], big)) as [Side, Side];
    const sea = m.lanes.length ? 3 : 0; for (const x of sides) x.ships = sea;
    if (f.dealt) for (const x of sides) { const l2 = shuffle(s, [...x.chiefs]); x.chiefs = l2; if (x.armies[1] && l2[0]) x.armies[1].chief = l2[0].name; }
  }
  const thirds = Object.values(m.places).filter((p) => p.of === 2).map((p) => p.folk ?? p.name);
  return { ...common, frame: m.frame, bare: m.bare, places: m.places, roads: m.roads, lanes: m.lanes, passes: m.passes ?? [], ...(m.crossings ? { crossings: m.crossings } : {}), sides, third: thirds.join(', ') } as War;
}
MAKER.make = (id) => { const f = factumOf(id); if (!f) return undefined; const w = makeWar(f); TWISTS[w.id] = twistFor(f); lendWar(w); return w; };

// —— a hand of cards ——
/** All of it by the dice: any age, any country that stood in it, anybody against anybody of his time. */
export function dealOne(seed: number): Factum {
  const s = { rng: seed | 0 } as { rng: number }, r = (n: number): number => Math.floor(nextRandom(s) * n), of = (p: number[]): number => { let x = nextRandom(s); for (let i = 0; i < p.length; i++) if ((x -= p[i]) < 0) return i; return p.length - 1; };
  const age = r(MADE_AGES.length), l = landsOf(age), land = l[r(l.length)], big = typeof LANDS[land].of === 'string' && LANDS[land].of !== FIRST.id;
  return { age, land, pair: r(pairsOf(age)), flip: r(2), first: r(2), silver: of([0.25, 0.5, 0.25]), long: big ? of([0.1, 0.4, 0.5]) : of([0.5, 0.4, 0.1]), towns: of([0.25, 0.5, 0.25]), win: of(big ? [0.35, 0.6, 0.05] : [0.35, 0.45, 0.2]), clear: of([0.8, 0.2]), dealt: of([0.35, 0.65]), seed: r(1 << 18) };
}
/** ...and one thing of it changed, so that what depends on it still holds together. */
export function change(f: Factum, x: Partial<Factum>): Factum {
  const n = { ...f, ...x }, l = landsOf(n.age); if (!l.includes(n.land)) { const real = l.find((i) => LANDS[i].real === n.age); n.land = real ?? l[0]; } if (n.pair >= pairsOf(n.age)) n.pair = 0; return n;
}
/** The war is begun. The dice are the code's, so that a friend finds the same one; fought again, it has dice of its own. */
export function beginMade(f: Factum, me: Who, level: Level, seed = Math.imul(f.seed + 11, 48271) & 0x7fffffff): Conquest {
  const c = openWar(idOf(f), me, level, seed); if (f.first !== me) handOver(c); return c;
}
/** The great war of the same men: into its years leads the door to a life, and never into a war that was not. */
export const homeOf = (w: War): War => { const f = factumOf(w.id); return f ? warOf(peoplesOf(f)[0].from) : w; };
