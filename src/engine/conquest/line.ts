// Conquest: how an army stands on the morning of a battle (R736). Each band has a place in the line, or behind it; the enemy
// general has drawn up his own men for a design of his own; and the ground is that of the place on the map.
// The staff's odds move with every band. A default line is worth exactly what the map said, so that a man who never touches
// it loses nothing, and one who looks at the enemy's line finds something better. After five battles he knows your habits.
import { ANY, LAYS, type Lay } from '../../data/conquest/fields';
import type { Kind } from '../../data/conquest';
import type { Acies, Land } from '../acies';
import type { Aid, Design, Kin, Prize } from '../consilia';
import { capped, pick, shares } from '../mens';
import { clamp, rand } from '../rng';
import type { GameState } from '../types';
import { stands, stood } from './wits';
import { force, foeOf, garrisonMen, power } from './proelium';
import { armiesOf, green, greenAt, near, other, placeOf, shortOf, sideOf, war, type Army, type Conquest, type Fight, type Unit, type Who } from './state';

export type Shape = 'even' | 'left' | 'right' | 'wings' | 'deep' | 'back';
export const SHAPES: readonly Shape[] = ['even', 'left', 'right', 'wings', 'deep', 'back'];
/** Behind the line. */
export const REAR = 5;
/** Where each band stands: 0 to 4 from the left wing to the right, or behind. */
export interface Line { at: number[]; shape: Shape | 'own' }
/** `d` is what he means to do with it: only `at` and `as` can be seen, and they fit more than one thing. `may` is all that they fit, with how likely each is (R743). */
export interface FoeLine { at: number[]; d: Design; lane: number; as?: Shape; may?: { d: Design; lane: number; w: number }[]; /** nobody can see him for dust */ dust?: true; /** it may be this instead: he cannot be seen well enough */ or?: { d: Design; lane: number }; /** he has seen you do this before */ knows?: true }

const ORDER: Record<Shape, { foot: number[]; horse: number[]; light: number[]; beasts: number[]; keep: (n: number) => number }> = {
  even: { foot: [2, 1, 3], horse: [0, 4], light: [2, 1, 3], beasts: [2, 1], keep: (n) => (n > 3 ? 1 : 0) },
  left: { foot: [1, 2, 1, 3, 0], horse: [0, 0, 4], light: [1, 2, 0], beasts: [1, 0], keep: (n) => (n > 3 ? 1 : 0) },
  right: { foot: [3, 2, 3, 1, 4], horse: [4, 4, 0], light: [3, 2, 4], beasts: [3, 4], keep: (n) => (n > 3 ? 1 : 0) },
  wings: { foot: [1, 3, 2, 0, 4], horse: [0, 4], light: [1, 3, 2], beasts: [1, 3], keep: (n) => (n > 4 ? 1 : 0) },
  deep: { foot: [2, 2, 1, 3], horse: [0, 4], light: [2, 2, 1], beasts: [2, 2], keep: (n) => (n > 4 ? 1 : 0) },
  back: { foot: [2, 1, 3], horse: [0, 4], light: [2, 1, 3], beasts: [2, 1], keep: (n) => Math.max(1, Math.round(n * 0.4)) },
};
const isFoot = (k: Kind): boolean => k === 'foot' || k === 'guard';
/** An army drawn up in one of the common ways. */
export function arrange(units: readonly Unit[], shape: Shape): number[] {
  const o = ORDER[shape], at = units.map(() => 2), idx = (f: (u: Unit) => boolean) => units.map((_u, i) => i).filter((i) => f(units[i])).sort((x, y) => power(units[y]) - power(units[x]) || x - y);
  const foot = idx((u) => isFoot(u.k)), keep = Math.min(foot.length - 1, o.keep(foot.length));
  const line = foot.slice(0, foot.length - Math.max(0, keep));
  foot.forEach((i, n) => { at[i] = n < line.length ? o.foot[n % o.foot.length] : REAR; });
  for (const k of ['horse', 'light', 'beasts'] as const) idx((u) => u.k === k).forEach((i, n) => { at[i] = o[k][n % o[k].length]; });
  return at;
}
/** The name of each on its button, and what it is good against (tests/r745.test.ts holds these words to the numbers below). */
export const SHAPE: Record<Shape, [string, string]> = {
  even: ['An even line', 'never far wrong'], left: ['Lean left', 'good if he comes there; thin right'], right: ['Lean right', 'good if he comes there; thin left'],
  wings: ['Strong ends', 'good if his ends are strong, or he has dug in'], deep: ['A deep middle', 'good if he strikes beside it'], back: ['Keep men back', 'good against a trap or a rush; fewer dead'],
};
export const SEES = 5;

// —— the ground ——
const LAND: Record<string, Land> = { o: 'open', r: 'rise', c: 'crag', w: 'wood', f: 'ford', m: 'marsh', b: 'bridge' };
const hash = (t: string): number => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return Math.abs(h); };
export interface Site { land: Land[]; prize?: Prize }
/** The field near a place, as you see it: the man who comes up to it looks at it from the other side. */
export function siteOf(c: Conquest, at: string, attack: boolean): Site {
  const p = placeOf(c, at), l: Lay = LAYS[at] ?? ANY[p.ground][hash(at) % 3], land = [...l[0]].map((x) => LAND[x]), k = l[1]?.[0], lane = Number(l[1]?.[1]);
  const mine = attack ? land.reverse().map((x): Land => (x === 'rise' ? 'crag' : x === 'crag' ? 'rise' : x)) : land;
  if (k === 'f' && !['ford', 'bridge'].includes(mine[attack ? 4 - lane : lane])) mine[attack ? 4 - lane : lane] = 'ford'; // where there is a crossing there is water
  return { land: mine, ...(k ? { prize: { lane: attack ? 4 - lane : lane, k: k === 'h' ? 'hill' as const : k === 'f' ? 'ford' as const : 'camp' as const } } : {}) };
}

// —— how his people, and yours, fight ——
export function kinOf(c: Conquest, side: Who, u: Unit): Kin | undefined {
  const st = u.name ? undefined : sideOf(c, side).style;
  if (u.k === 'horse') return /Numid|Moor/.test(u.name ?? sideOf(c, side).units.horse ?? '') ? 'swift' : /[Mm]ailed|Cappadoc|Armenian|Sarmat/.test(u.name ?? sideOf(c, side).units.horse ?? '') ? 'mailed' : undefined;
  if (u.k === 'guard' || u.vet >= 2) return 'steady';
  if (u.k !== 'foot') return undefined;
  if (st === 'romans' || (st === undefined && /Legion|legion|Gabinius/.test(u.name ?? ''))) return 'drill';
  if (st === 'pikes') return 'pike';
  if (st === 'host' || st === 'slaves' || st === 'hillmen' || st === 'punic' || /Gaul|Gala|Reman/.test(u.name ?? '')) return 'wild';
  return undefined;
}
const SUIT: Partial<Record<Land, Partial<Record<Kind, number>>>> = { wood: { horse: 0.55, beasts: 0.5, light: 0.7 }, marsh: { horse: 0.65, beasts: 0.6, foot: 0.85, guard: 0.85 }, crag: { horse: 0.8, beasts: 0.6, light: 1.2 }, rise: { light: 1.4, beasts: 0.8 }, ford: { horse: 0.9, beasts: 0.8 }, ditch: { horse: 0.6, beasts: 0.5, light: 1.4 } };
/** What stands at each part of the line, and behind it. */
export function mass(units: readonly Unit[], at: readonly number[], land?: readonly Land[]): number[] {
  const out = [0, 0, 0, 0, 0, 0]; units.forEach((u, i) => { const l = at[i] ?? 2; out[l] += power(u) * (l < REAR && land ? SUIT[land[l]]?.[u.k] ?? 1 : 1); }); return out;
}
/** What each design wants of men to be a match for a common line, so that the odds are the odds whichever it is (tests/r736.test.ts). */
const FAIR: Record<Design, number> = { line: 1, envelop: 1, oblique: 1.07, wedge: 1.04, feign: 1.1, ditch: 0.87, rush: 1, harass: 1 };
const LENT = 0.45;
/** How much deeper a part of the line stands than it would in a common line of the same men: 1 is the same. */
export function depths(units: readonly Unit[], at: readonly number[], land?: readonly Land[]): number[] {
  const m = mass(units, at, land), d = mass(units, arrange(units, 'even'), land);
  return m.map((x, i) => clamp(Math.pow((x + LENT) / (d[i] + LENT), 0.55), 0.6, 1.55));
}

// —— his design ——
const LIKES: Record<string, [Design, number][]> = {
  punic: [['envelop', 3.4], ['oblique', 2.2], ['feign', 1.8], ['line', 1.5], ['wedge', 1]], host: [['rush', 3.2], ['wedge', 2.2], ['feign', 1.6], ['oblique', 1.4], ['line', 1.2]], riders: [['feign', 3], ['harass', 3], ['envelop', 2], ['oblique', 1.2], ['line', 0.8]], mailed: [['harass', 3], ['wedge', 2.4], ['oblique', 1.8], ['envelop', 1.2], ['line', 1.2]],
  pikes: [['line', 2.6], ['oblique', 2.6], ['wedge', 1.7], ['envelop', 1], ['feign', 0.8]], hillmen: [['feign', 3], ['rush', 2.2], ['line', 1.4], ['oblique', 1.2], ['envelop', 1]], romans: [['line', 2.6], ['oblique', 2.6], ['wedge', 1.6], ['envelop', 1.1], ['feign', 0.7]], slaves: [['rush', 2.8], ['wedge', 2], ['line', 1.3], ['oblique', 1.2], ['feign', 1]],
};
/** Where men tell against each design, and where they are wasted: the left wing, the left, the middle, the right, the right wing, and
 *  behind the line. For a design with a side to it, that side is on the left here. A crescent wants you in its middle; a line that comes
 *  with one wing is thin on the other; a wedge has two bare sides; behind a flight somebody waits; a ditch has two ends; and a rush
 *  has one breath, which is best spent on men who stand deep, with others behind them. */
export const WANTS: Record<Design, readonly number[]> = {
  line: [0.2, 0, 0.1, 0, 0.2, 0.1], envelop: [1, 0.3, -1, 0.3, 1, 0.3], oblique: [0.9, 1, 0.1, -0.7, -0.9, 0.5], wedge: [-0.4, 1, 0.1, 1, -0.4, 0.8],
  feign: [0.7, -0.3, -0.5, -0.3, 0.7, 1], ditch: [1, -0.2, -0.9, -0.2, 1, -0.2], rush: [-0.7, 0.2, 0.8, 0.2, -0.7, 0.9], harass: [1, 0, -0.5, 0, 1, -0.2],
};
const wants = (d: Design, lane: number): readonly number[] => { const w = WANTS[d]; return d === 'oblique' && lane === 4 ? [w[4], w[3], w[2], w[1], w[0], w[5]] : d === 'wedge' ? [0, 1, 2, 3, 4].map((i) => (i === lane ? w[2] : Math.abs(i - lane) === 1 ? w[1] : w[0])).concat(w[5]) : w; };
/** What your line is worth against his, beside a common line: in the same coin as the men in it (proelium.ts SLOPE). `TELLS` is what the
 *  whole army would gain by standing where it is wanted, `HOLE` what a gap in the line costs. */
const TELLS = 0.24, HOLE = 0.03;
export function edgeOf(units: readonly Unit[], at: readonly number[], site: Site, foe: Pick<FoeLine, 'd' | 'lane'>): number {
  const land = foe.d === 'ditch' ? ditched(site.land) : site.land, w = wants(foe.d, foe.lane), all = Math.max(0.5, units.reduce((n, u) => n + power(u), 0));
  const worth = (l: readonly number[]) => { const m = mass(units, l, land), bare = mass(units, l); return m.reduce((n, v, i) => n + (v / all) * (1 + w[i] + (site.prize?.lane === i ? 0.25 : 0)), 0) * TELLS - [1, 2, 3].filter((i) => bare[i] < 0.3).length * HOLE; };
  return clamp(worth(at) - worth(arrange(units, 'even')), -0.09, 0.09);
}
export const ditched = (land: readonly Land[]): Land[] => land.map((l, i) => (i > 0 && i < 4 ? 'ditch' : l));
/** The dice of one morning: they are its own, so that looking twice shows the same line, and the war's dice are not touched. */
const morning = (c: Conquest, f: Fight, salt: number): GameState => ({ rng: (c.seed * 31 + c.turn * 977 + hash(f.at) * 13 + f.mine * 7 + (f.foe ?? 0) * 101 + salt) | 0 }) as unknown as GameState;
const laneFor = (s: GameState, d: Design, site: Site): number => (d === 'oblique' ? (site.land[0] === 'marsh' || site.land[0] === 'wood' ? 4 : site.land[4] === 'marsh' || site.land[4] === 'wood' ? 0 : rand(s) < 0.5 ? 0 : 4) : d === 'wedge' ? 1 + Math.floor(rand(s) * 3) : d === 'feign' ? 1 + Math.floor(rand(s) * 3) : 2);
/** How he may draw up for each: a line hides what it is for as often as it can. For a design with a side to it, 'left' is that side. */
const DRAWN: Record<Design, Partial<Record<Shape, number>>> = {
  line: { even: 0.5, left: 0.12, right: 0.12, wings: 0.12, deep: 0.14 }, envelop: { wings: 0.6, even: 0.4 }, oblique: { left: 0.62, even: 0.2, wings: 0.18 }, wedge: { deep: 0.6, even: 0.4 },
  feign: { deep: 0.4, even: 0.3, wings: 0.3 }, ditch: { even: 0.7, wings: 0.15, deep: 0.15 }, rush: { even: 0.45, deep: 0.35, left: 0.1, right: 0.1 }, harass: { wings: 0.5, even: 0.3, left: 0.1, right: 0.1 },
};
const shapeOdds = (d: Design, lane: number): Partial<Record<Shape, number>> => (d === 'oblique' && lane === 4 ? { right: DRAWN.oblique.left, even: DRAWN.oblique.even, wings: DRAWN.oblique.wings } : DRAWN[d]);
/** the lanes that a design may fall on */
const lanesOf = (d: Design): number[] => (d === 'oblique' ? [0, 4] : d === 'wedge' || d === 'feign' ? [1, 2, 3] : [2]);
/** His men, as such a line stands. */
function lined(units: readonly Unit[], as: Shape, lane: number): number[] { return as === 'deep' ? arrange(units, 'deep').map((x) => (x === 2 ? lane : x === lane ? 2 : x)) : arrange(units, as); }
/** His men in the places that his design wants. */
function draw(units: readonly Unit[], d: Design, lane: number): number[] {
  if (d === 'oblique') return arrange(units, lane === 0 ? 'left' : 'right');
  if (d === 'envelop') return arrange(units, 'wings');
  if (d === 'wedge') return arrange(units, 'deep').map((x) => (x === 2 ? lane : x === lane ? 2 : x));
  return arrange(units, d === 'rush' ? 'even' : 'even');
}
/** What you have done most, if it is most of what you do. */
export function habitOf(c: Conquest): Shape | undefined {
  const h = stood(c).slice(-6); if (h.length < 5) return undefined;
  const best = SHAPES.map((s) => [s, h.filter((x) => x === s).length] as const).sort((x, y) => y[1] - x[1])[0]; return best[1] >= 4 ? best[0] : undefined;
}
/** The two lines, when armies meet: his design, seen from yours, and your men in a common line. */
export function drawUp(c: Conquest, f: Fight): void {
  if (f.kind !== 'field' || f.line) return;
  const s = morning(c, f, 5), me = c.armies.find((a) => a.id === f.mine), him = c.armies.find((a) => a.id === f.foe), site = siteOf(c, f.at, f.attack), mine = me?.units ?? garrisonMen(c.towns[f.at].garr), his = him?.units ?? garrisonMen(f.garr ?? 1);
  const st = f.foe === undefined ? foeOf(c, f).style : sideOf(c, other(c.me)).style, habit = c.level === 'easy' ? undefined : habitOf(c), hp = his.filter((u) => u.k === 'horse').length, seesMe = !!him && habit && rand(s) < (c.level === 'hard' ? 0.9 : 0.6);
  const against = seesMe ? arrange(mine, habit) : undefined;
  /** where he would come, if he knows how you stand: the side of his design that is worst for you */
  const sharp = (d: Design): { lane: number; v: number } => (d === 'oblique' ? [0, 4] : d === 'wedge' || d === 'feign' ? [1, 2, 3] : [2]).map((x) => ({ lane: x, v: edgeOf(mine, against!, site, { d, lane: x }) })).sort((x, y) => x.v - y.v)[0];
  const like = (d: Design): number => (d === 'ditch' ? (f.attack && site.prize?.k !== 'ford' ? 1 : 0) : (d === 'envelop' || d === 'harass') && !hp && st !== 'riders' ? 0.3 : 1) * (against ? Math.exp(-sharp(d).v * 50) : 1);
  const dug = f.attack && rand(s) < (st === 'romans' ? 0.24 : st === 'riders' || st === 'mailed' ? 0.05 : 0.14) * like('ditch'), bag = dug ? { ditch: 1 } : capped(Object.fromEntries((LIKES[st] ?? LIKES.romans).map(([x, w]) => [x, w * like(x)]))), d = (pick(s, bag) ?? 'line') as Design, side = laneFor(s, d, site), lane = against ? sharp(d).lane : side;
  const as = (pick(s, shapeOdds(d, lane)) ?? 'even') as Shape, deep = d === 'wedge' || d === 'feign' ? lane : 1 + Math.floor(rand(s) * 3);
  f.line = { at: arrange(mine, 'even'), shape: 'even' };
  f.his = { at: lined(his, as, deep), d, lane, as, ...(seesMe ? { knows: true as const } : {}) };
  // without riders or light men to look at him, there is dust
  const eyes = (l: readonly Unit[]) => l.reduce((n, u) => n + (u.k === 'horse' ? 1 : u.k === 'light' ? 0.7 : 0), 0);
  if (him && !dug && eyes(mine) + 0.5 < eyes(his) && c.level !== 'easy') f.his.dust = true;
  // what the staff can make of it: every design that would look like this, as likely as it is with his people; that he has heard of you is his secret
  const may: NonNullable<FoeLine['may']> = [], fair = capped(Object.fromEntries((LIKES[st] ?? LIKES.romans).map(([x, w]) => [x, w * ((x === 'envelop' || x === 'harass') && !hp && st !== 'riders' ? 0.3 : 1)])));
  if (dug) may.push({ d, lane, w: 1 }); else for (const [x, w] of Object.entries(shares(fair)) as [Design, number][]) for (const l of lanesOf(x)) { const v = w / lanesOf(x).length * (f.his.dust ? 1 : (shapeOdds(x, l)[as] ?? 0) * (as === 'deep' ? (x === 'wedge' || x === 'feign' ? (l === deep ? 1 : 0) : 1 / 3) : 1)); if (v > 0) may.push({ d: x, lane: l, w: v }); }
  const sum = may.reduce((n, x) => n + x.w, 0); f.his.may = may.map((x) => ({ ...x, w: Math.round((x.w / sum) * 1000) / 1000 }));
}
/** Your men drawn up in one of the common ways. */
export function shapeLine(c: Conquest, f: Fight, shape: Shape): void { if (!f.line || f.a) return; f.line = { at: arrange(menOf(c, f), shape), shape }; }
/** One band goes to another place. */
export function moveBand(c: Conquest, f: Fight, i: number, to: number): void {
  if (!f.line || f.a || i < 0 || i >= f.line.at.length || to < 0 || to > REAR) return;
  f.line.at[i] = to; const u = menOf(c, f), key = f.line.at.join(); f.line.shape = SHAPES.find((s) => arrange(u, s).join() === key) ?? 'own';
}
export const menOf = (c: Conquest, f: Fight): Unit[] => c.armies.find((a) => a.id === f.mine)?.units ?? garrisonMen(c.towns[f.at].garr);
/** What the way he stands is worth to you, over a common line. Where he cannot be seen well it is one design or the other, with even chances. */
export function lineEdge(c: Conquest, f: Fight, /** as it is, and not as it can be seen */ really = false): [edge: number, share: number][] {
  if (!f.line || !f.his) return [[0, 1]];
  const site = siteOf(c, f.at, f.attack), u = menOf(c, f), h = f.his, l = really ? [{ ...h, w: 1 }] : h.may ?? (h.or ? [{ ...h, w: 0.5 }, { ...h.or, w: 0.5 }] : [{ ...h, w: 1 }]), sum = l.reduce((n, x) => n + x.w, 0);
  return l.map((x) => [edgeOf(u, f.line!.at, site, x), x.w / sum]);
}
/** The dust settles: it was the one or the other. */
export function clear(c: Conquest, f: Fight): void {
  if (!f.his?.or) return;
  if (rand(morning(c, f, 91)) < 0.5) { const u = c.armies.find((a) => a.id === f.foe)?.units ?? [], { d, lane } = f.his.or; f.his = { at: draw(u, d, lane), d, lane }; } else delete f.his.or;
}
/** He remembers how you stood. */
export function remember(c: Conquest, f: Fight): void { if (f.kind === 'field' && f.line && f.foe !== undefined) stands(c, f.line.shape === 'own' ? 'even' : f.line.shape); }

// —— help on the road ——
export const COMES_ON = 4;
/** An army of the same side in the next place, by road, that has not fought: it is there on the fourth turn. */
export function helper(c: Conquest, side: Who, at: string, not?: number): Army | undefined {
  if (green(c) && at === greenAt(c)) return undefined; // a legate's first fight is his, and theirs (R806)
  const l = near(c, at).filter((n) => !n.sea).map((n) => n.to);
  return armiesOf(c, side).filter((a) => a.id !== not && l.includes(a.at) && !a.struck && a.units.length > 1).sort((x, y) => force(y, 0, 'field').mid - force(x, 0, 'field').mid)[0];
}
/** ...and what that is worth to the first, in the staff's coin. */
export const aidEdge = (c: Conquest, a: Army | undefined, at: string): number => { if (!a) return 0; const h = helper(c, a.side, at, a.id); if (!h) return 0; const p = (x: Army) => x.units.reduce((n, u) => n + power(u), 0); return 0.055 * clamp(p(h) / Math.max(1, p(a)), 0.3, 1.1); };
/** ...in a battle on the road, and before the walls of a seat, where a war ends: there the two armies storm together (R777). */
export const aidFor = (c: Conquest, a: Army | undefined, at: string, kind: 'field' | 'siege' | 'sea'): number => (kind === 'field' || (kind === 'siege' && placeOf(c, at).rank === 'seat') ? aidEdge(c, a, at) * (kind === 'siege' ? AT_SEAT : 1) : 0);
const AT_SEAT = 1.6;
/** For the map: who would help him there; before the seat of the other side, that somebody could. Twelve words at the most. */
export function besideSay(c: Conquest, a: Army, at: string, /** there is an army that he can see: one that he cannot see is not given away */ field: boolean): string | undefined {
  const p = placeOf(c, at), t = c.towns[at], seat = p.rank === 'seat'; if (!seat && !field || (t.owner === a.side && !field)) return undefined;
  const h = helper(c, a.side, at, a.id); if (h) return `${shortOf(h.chief.name)} stands beside it, and helps${field ? ' from the fourth turn' : ''}.`;
  return seat && t.owner === other(a.side) && armiesOf(c, a.side).length > 1 ? 'A second army of yours beside it would help.' : undefined;
}
/** From which end of the line it comes: the way that the road runs. */
const endOf = (c: Conquest, from: string, at: string): number => { const w = war(c).places; return w[from].at[0] <= w[at].at[0] ? 0 : 4; };

/** What the two lines, the ground, the hour and the roads make of the field (called by proelium.ts setField, when the bodies are there). */
export function dress(c: Conquest, f: Fight, a: Acies): void {
  if (f.kind !== 'field' || !f.line || !f.his) return;
  clear(c, f);
  const me = c.armies.find((x) => x.id === f.mine), him = c.armies.find((x) => x.id === f.foe), site = siteOf(c, f.at, f.attack), his = him?.units ?? garrisonMen(f.garr ?? 1), mine = menOf(c, f), h = f.his, foeSide = other(c.me);
  a.land = h.d === 'ditch' ? ditched(site.land) : site.land;
  if (site.prize) a.prize = { ...site.prize };
  if (h.d !== 'line' && h.d !== 'harass') a.design = { d: h.d, at: h.lane };
  if (h.d === 'ditch') a.must = true;
  const put = (l: Acies['mine'], units: readonly Unit[], at: readonly number[], side: Who | undefined, foe: boolean) => {
    const x = depths(units, at), m = mass(units, at);
    l.forEach((b, i) => {
      const here = units.filter((_u, k) => at[k] === i).sort((p, q) => power(q) - power(p)), ride = here.filter((u) => u.k === 'horse').reduce((n, u) => n + power(u), 0);
      b.q *= x[i]; b.deep = x[i]; b.str = clamp(b.str * (0.55 + 0.45 * x[i]), 45, 110);
      if (here.length && !(foe && (a.style === 'riders' || a.style === 'mailed'))) { if (ride * 2 > m[i]) b.horse = true; else delete b.horse; }
      const lead = here.find((u) => (b.horse ? u.k === 'horse' : isFoot(u.k))) ?? here[0], kin = lead && side !== undefined ? kinOf(c, side, lead) : undefined;
      if (kin && !(kin === 'pike' && foe && a.style === 'pikes')) b.kin = kin;
    });
  };
  for (const b of a.foe) b.q *= FAIR[h.d];
  put(a.mine, mine, f.line.at, c.me, false); put(a.foe, his, h.at, him ? foeSide : undefined, true);
  // men kept back, or not
  const kept = (at: readonly number[]) => at.filter((x) => x === REAR).length, common = arrange(mine, 'even'), k = kept(f.line.at), k0 = kept(common);
  if (k !== k0) { a.reserve = k > 0; if (k > 1 && k > k0) a.spare = true; }
  // the slingers and the elephants are where they were put
  const count = (units: readonly Unit[], at: readonly number[], kind: Kind) => [0, 1, 2, 3, 4].map((i) => units.filter((u, n) => u.k === kind && at[n] === i).length);
  const shot = count(mine, f.line.at, 'light'), tusk = count(mine, f.line.at, 'beasts'), sum = (l: number[]) => l.reduce((n, v) => n + v, 0);
  delete a.volleys; delete a.tusks; if (sum(shot)) { a.volleys = sum(shot); a.shotAt = shot; } if (sum(tusk)) { a.tusks = sum(tusk); a.tuskAt = tusk; }
  if (h.d === 'oblique') { a.late = [0, 0, 0, 0, 0]; const far = 4 - h.lane; a.late[far] = 2; a.late[far === 0 ? 1 : 3] = 2; }
  // and the roads
  const mh = me && helper(c, c.me, f.at, me.id), fh = him && helper(c, foeSide, f.at, him.id), aid: Aid = { on: COMES_ON, ...(mh ? { mine: { lane: endOf(c, mh.at, f.at), name: mh.chief.name } } : {}), ...(fh ? { foe: { lane: endOf(c, fh.at, f.at), name: fh.chief.name } } : {}) };
  if (mh || fh) a.aid = aid;
  if (f.night) { a.night = true; a.blind = true; a.wet = true; }
}
/** His line for a design that is given (the great battles, the tests and the scripts want it). */
export function drawFor(c: Conquest, f: Fight, d: Design, lane = d === 'oblique' ? 0 : 2): FoeLine { return { at: draw(c.armies.find((a) => a.id === f.foe)?.units ?? garrisonMen(f.garr ?? 1), d, lane), d, lane }; }
