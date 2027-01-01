// A siege played at the wall (R732): three places on it, the wall to the left, the gate and the wall to the right, and two
// orders in a turn. A turn is some days. The general outside brings up rams, towers and mines, closes the ring, keeps their
// heads down with his engines, storms, or sends a herald; the captain inside sallies, throws fire, digs against the mine, builds
// behind the breach and crowds the threatened place. Either can be the player. Neither knows what the other means to do
// (engine/mensMuri.ts has the other's mind).
// This file is the game alone: it wants nothing of GameState but the dice (`rng`), and knows nothing of careers or wars.
// engine/pugna.ts sets it up from a life; the screen is ui/siegeGame.tsx.
//
// How it hangs together: a ram is quick, burns well, and once it has touched the wall they expect no mercy. A tower is slow
// and lets men walk over. A mine is slower and throws a whole wall down, if they do not find it. Ladders are at hand and cost
// blood. Hunger costs nothing but time, and time is what the man outside has not got. Every work wants guarding, and there are
// two orders for all of it (tests/r732.test.ts).
import { dawn, noted, report, show, think, weigh, answers, type InPlan, type OutPlan } from './mensMuri';
import { pick, type Mind, type Wits } from './mens';
import { clamp, rand } from './rng';

export type Dice = Parameters<typeof rand>[0];
export type Side = 'out' | 'in';
export type Work = 'ram' | 'tower' | 'mine';
export type OutAct = Work | 'shoot' | 'guard' | 'storm' | 'ring' | 'herald' | 'scout' | 'own';
export type InAct = 'sally' | 'fire' | 'counter' | 'mend' | 'man' | 'ration' | 'treat' | 'scout' | 'own';
/** An order: `at` is the place on the wall, or -1 for what concerns the whole town. */
export interface Move { at: number; act: OutAct | InAct }
export interface Post { /** what is left of the wall */ wall: number; /** the men on it */ men: number; work?: { kind: Work; done: number; hp: number }; /** the wall has come down here once */ fell?: boolean }
export type Site = 'plain' | 'rock' | 'harbour';
/** how the other side goes about it: the first four hold a town, the rest attack one */
export type Way = 'bold' | 'stubborn' | 'cunning' | 'many' | 'romans' | 'host' | 'punic';
export interface Host { men: number; heart: number; q: number }
export interface Beat { /** what each place on the wall lost, in men and in stone */ posts: number[]; walls: number[]; /** what the army outside lost */ army: number; works: number[]; says: string[]; stormed: number[]; burnt: number[] }

export interface Obsidio {
  turn: number; of: number; side: Side; site: Site; way: Way;
  /** how often the officers see to a place that has no order (R880) */ own?: number;
  posts: Post[]; out: Host; in: Host;
  /** turns of corn left in the town, and how far the ring round it is closed */
  food: number; ring: number;
  /** a ram has touched the wall: by the custom of war there is no mercy to be asked for after it */
  touched?: boolean; asked: number; refused: number; truce?: boolean; treated?: boolean;
  plan: Move[];
  /** where they came out last, and the turn: the works sleep in their arms there for a while */
  sallied?: { at: number; on: number };
  /** ...and the same for every place, so that whoever goes from one door to the next is waited for at all of them (R747) */
  went?: (number | null)[];
  eye: boolean; voice: number;
  /** Conquest: the men that either side had when it began, where they were not full armies (R736) */
  from?: { out: number; in: number };
  /** the town does not expect him yet */
  surprise?: boolean;
  /** Conquest: a wall that falls open on the last turn gives the man outside one turn more, once (R744) */
  grace?: true;
  fate?: 'lost';
  done: Partial<Record<OutAct | InAct, number>>;
  last?: Beat;
  over?: 'won' | 'lost'; how?: 'stormed' | 'terms' | 'yielded' | 'broke' | 'time';
  /** who the other one is, what he means to do, and what can be seen of it (R743, engine/mensMuri.ts) */
  mind?: Mind;
  /** Conquest's great battles (R738): the one thing that this siege has of its own, what it counts, and what its places are called */
  rule?: string; mark?: Record<string, number>; names?: string[];
}
/** What a siege with a thing of its own changes (engine/conquest/pugnae.ts). A life has none of it. */
export interface OwnRule { step?(o: Obsidio, outs: readonly Move[], ins: readonly Move[], b: Beat, die: () => number): void; moves?(o: Obsidio, at: number, side: Side, list: Move[]): Move[]; plan?(s: Dice, o: Obsidio): void; after?(s: Dice, o: Obsidio, moves: readonly Move[], b: Beat): void; worth?(o: Obsidio, moves: readonly Move[]): number; /** how much more the staff's plain man wants an order for it, when he tries the day in his head (R747) */ wants?(o: Obsidio, m: Move): number }
export const OWN: Record<string, OwnRule> = {};

/** turns before a work is ready */
export const READY: Record<Work, number> = { ram: 1, tower: 3, mine: 4 };
export const readyIn = (o: Obsidio, w: Work): number => READY[w] + (o.site === 'rock' && w !== 'mine' ? 1 : 0);
export const isReady = (o: Obsidio, i: number): boolean => { const w = o.posts[i].work; return !!w && w.done >= readyIn(o, w.kind); };
export const BREACH = 25;
/** the corn that is spared by cutting the bread */
export const SPARED = 0.9;
/** what a storm over an open breach does to a full guard */
const HIT = 34;
export const ringFull = (o: Obsidio): number => (o.site === 'harbour' ? 3 : 2);
/** how the men come up at a place: over ladders, across a tower, through a breach */
export function access(o: Obsidio, i: number): number {
  const p = o.posts[i];
  if (p.wall <= BREACH) return 1;
  return Math.max(0.4 + 0.3 * (1 - p.wall / 100), p.work?.kind === 'tower' && isReady(o, i) ? 0.88 : 0);
}
const force = (h: Host): number => h.q * (0.45 + 0.55 * clamp(h.men, 0, 130) / 100) * (0.6 + 0.4 * h.heart / 100);
const nerve = (h: Host): number => h.q * (0.6 + 0.4 * h.heart / 100);
const other = (x: Side): Side => (x === 'out' ? 'in' : 'out');
/** Below this a post has nobody to spare: what few men do, who would come out or throw fire, is worth so much less (R747). */
export const FEW = 30;
const enough = (men: number): number => clamp(men / FEW, 0, 1);
/** While both sides keep a truce nobody comes out, throws fire or digs at the other's mine (R747): he who asked for it is bound by it too. */
const PEACE: readonly Move['act'][] = ['sally', 'fire', 'counter'];
/** A siege is told in rounds, and the map round it in turns: "their corn: 5 rounds" is of this wall, "starves in 1 turn" is of the war (R747). */
export const rounds = (k: number): string => `${k} round${k === 1 ? '' : 's'}`;
/** The rounds that the corn in the town will last, as the ring stands. */
export const cornFor = (o: Obsidio, ring = o.ring): number => Math.ceil(o.food / eats({ ...o, ring }));
/** What a day of corn is worth in a turn: without a ring they carry it in by night. */
export const eats = (o: Obsidio): number => 0.35 + 0.65 * Math.min(1, o.ring / ringFull(o));
/** The chance that they open the gate to a herald. */
export function yieldOdds(o: Obsidio): number {
  const open = o.posts.filter((p) => p.wall <= BREACH).length;
  return clamp((58 - o.in.heart) / 75 + (o.food <= 0 ? 0.25 : o.food <= 1.5 ? 0.1 : 0) + open * 0.08 - (o.touched ? 0.12 : 0) - o.refused * 0.05 + (o.side === 'out' ? (o.voice - 10) * 0.01 : 0), 0.02, 0.9);
}
/** The chance that the man outside gives the town some days to think. */
export const treatOdds = (o: Obsidio): number => clamp(0.45 + (o.side === 'in' ? (o.voice - 10) * 0.025 : 0) - (o.touched ? 0.1 : 0), 0.2, 0.75);

const NAMES = ['the left wall', 'the gate', 'the right wall'];
export const postName = (i: number): string => NAMES[i] ?? 'the town';
export const nameOf = (o: Obsidio, i: number): string => o.names?.[i] ?? postName(i);
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const WORKS: Record<Work, string> = { ram: 'the ram', tower: 'the tower', mine: 'the mine' };

/** One turn's work of both sides, done upon `o`; the dice are 1 for what is to be expected of it. Heralds are not in it. */
export function step(o: Obsidio, moves: readonly Move[], theirs: readonly Move[], die: () => number = () => 1): Beat {
  const outs = o.side === 'out' ? moves : theirs, ins = (o.side === 'in' ? moves : theirs).filter((m) => !o.truce || !PEACE.includes(m.act)), n = o.posts.length;
  const b: Beat = { posts: Array(n).fill(0), walls: Array(n).fill(0), army: 0, works: Array(n).fill(0), says: [], stormed: [], burnt: [] };
  const has = (l: readonly Move[], at: number, act: string) => l.some((m) => m.at === at && m.act === act);
  const fo = force(o.out), ni = nerve(o.in);
  // men crowd to a place before anything falls on it
  for (const m of ins) if (m.act === 'man') o.posts.forEach((p, j) => { if (j !== m.at) { const k = Math.min(13, Math.max(0, p.men - 15)); p.men -= k; o.posts[m.at].men += k; } });
  if (ins.some((m) => m.act === 'ration')) { o.food += SPARED; o.in.heart -= 4; }
  if (o.truce) { b.says.push('Both sides keep the truce'); }
  const go = o.truce ? [] : outs;
  if (go.some((m) => m.act === 'ring')) { o.ring = Math.min(ringFull(o), o.ring + 1); if (o.ring === ringFull(o)) b.says.push('The ring is closed'); }
  for (const m of go) if (m.act === 'ram' || m.act === 'tower' || m.act === 'mine') o.posts[m.at].work ??= { kind: m.act, done: 0, hp: 100 };
  o.posts.forEach((p, i) => {
    const shot = has(go, i, 'shoot'), guard = has(go, i, 'guard'), w = p.work;
    const men0 = p.men, wall0 = p.wall;
    if (shot) { p.men -= 9 * fo * die(); if (p.wall > BREACH) p.wall -= 3; }
    // out at the gate by night, among the works
    if (has(ins, i, 'sally')) {
      const k = ni * die() * (0.55 + 0.45 * Math.min(1.2, men0 / 100)) * enough(men0) * (1 - 0.12 * o.ring) * (watched(o, i) ? 0.4 : 1);
      if (guard) { p.men -= 17 * die() * fo; o.in.heart -= 5; o.out.heart += 4; b.army += 3 * k; if (w) hurt(o, i, 14 * k, b); b.says.push(`${o.side === 'out' ? 'Your men' : 'They'} were waiting for the sally at ${nameOf(o, i)}`); } else {
        p.men -= (watched(o, i) ? 11 : 7) * die(); o.out.heart -= (w ? 4 : 2.5) * k; b.army += (w ? 3 : 4) * k; o.in.heart += watched(o, i) ? 0 : 2; if (w) hurt(o, i, 58 * k, b); else b.says.push(o.side === 'out' ? `Their sally at ${nameOf(o, i)} catches your men in their tents` : `The sally at ${nameOf(o, i)} catches them in their tents`);
      }
    } else if (guard) b.army += 0.5;
    if (has(ins, i, 'fire') && w && w.kind !== 'mine') hurt(o, i, (w.kind === 'tower' ? 44 : 38) * ni * enough(men0) * die() * (shot ? 0.45 : 1) * (guard ? 0.7 : 1), b);
    if (has(ins, i, 'counter') && w?.kind === 'mine') { p.men -= 4; hurt(o, i, 58 * ni * enough(men0) * die() * (guard ? 0.5 : 1), b); }
    // the works go on by themselves
    if (p.work && !o.truce) {
      const x = p.work, was = isReady(o, i);
      x.done = Math.min(readyIn(o, x.kind), x.done + 1);
      if (x.kind === 'ram' && was) { p.wall -= (i === 1 ? 27 : 21) * (0.4 + 0.6 * x.hp / 100) * (0.75 + 0.25 * o.out.q) * die(); o.touched = true; }
      if (x.kind === 'tower' && was) p.men -= 4 * fo * die();
      if (!was && isReady(o, i)) {
        if (x.kind === 'mine') { p.wall -= 88; delete p.work; o.touched = true; o.in.heart -= 7; o.out.heart += 5; b.says.push(`The mine is fired, and ${nameOf(o, i)} comes down`); } else b.says.push(`${cap(WORKS[x.kind])} is up to ${nameOf(o, i)}`);
      }
    }
    if (has(ins, i, 'mend') && !has(go, i, 'storm')) { const top = i === 1 ? 70 : 100; if (p.wall < top) p.wall = Math.min(top, Math.max(p.wall, 0) + 26 * (shot ? 0.5 : 1) * (0.7 + 0.3 * o.in.q)); }
    if (p.wall <= BREACH && !p.fell) { p.fell = true; o.in.heart -= 6; o.out.heart += 5; if (!b.says.some((x) => x.includes('comes down'))) b.says.push(`There is a breach at ${nameOf(o, i)}`); }
    p.wall = clamp(p.wall, 0, 100); b.walls[i] = Math.round(wall0 - p.wall);
    if (has(go, i, 'storm')) {
      const a = access(o, i), stand = Math.max(0, p.men) / 100 * ni, manned = has(ins, i, 'man') ? 0.78 : 1;
      const hit = HIT * a * fo * die() * manned * (shot ? 1.12 : 1) * (o.surprise && o.turn === 1 ? 1.5 : 1), cost = (29 - 14 * a) * (0.35 + 0.65 * stand) * die() * (shot ? 0.7 : 1);
      p.men -= hit; b.army += cost; o.out.heart -= cost * 0.75; o.in.heart -= hit * 0.16; b.stormed.push(i);
      if (p.men > 0) b.says.push(o.side === 'out' && has(ins, i, 'man') ? `They ran men to ${nameOf(o, i)}: your storm is thrown back` : `The storm at ${nameOf(o, i)} is thrown back`);
    }
    b.posts[i] = Math.max(0, Math.round(men0 - p.men));
    if (!has(go, i, 'storm')) p.men = Math.max(p.men, 6);
  });
  for (const m of ins) if (m.act === 'sally') { o.sallied = { at: m.at, on: o.turn }; if (!Array.isArray(o.went)) o.went = Array<number | null>(n).fill(null); o.went[m.at] = o.turn; }
  if (o.rule) OWN[o.rule]?.step?.(o, go, ins, b, die);
  o.out.men = clamp(o.out.men - b.army, 0, 130);
  if (o.truce) o.truce = false;
  // bread
  o.food = Math.max(0, o.food - eats(o));
  if (o.food <= 0) { o.in.heart -= 11; for (const p of o.posts) p.men -= p.men > 14 ? 7 : 0; if (o.food <= 0 && !b.says.some((x) => x.includes('starv'))) b.says.push('The town is starving'); }
  o.out.heart -= 2.5;
  o.in.heart = clamp(o.in.heart, 0, 100); o.out.heart = clamp(o.out.heart, 0, 100);
  b.army = Math.round(b.army);
  return b;
}
export function hurt(o: Obsidio, i: number, k: number, b: Beat): void {
  const w = o.posts[i].work; if (!w) return;
  w.hp -= k; b.works[i] += Math.round(k);
  if (w.hp > 0) return;
  delete o.posts[i].work; b.burnt.push(i); o.out.heart -= 5; o.in.heart += 5;
  b.says.push(w.kind === 'mine' ? `The mine at ${nameOf(o, i)} is found, and flooded` : `${cap(WORKS[w.kind])} at ${nameOf(o, i)} is burnt`);
}

/** They came out here a turn or two ago, and the men at the works have not forgotten it. */
export const watched = (o: Obsidio, i: number): boolean => { const on = Array.isArray(o.went) ? o.went[i] : o.sallied?.at === i ? o.sallied.on : null; return typeof on === 'number' && o.turn - on <= 2 && o.turn > on; };

// —— the orders ——
export function movesFor(o: Obsidio, at: number, side: Side = o.side): Move[] {
  const p = o.posts[at], out: Move[] = [];
  if (!p || o.over) return out;
  if (side === 'out') {
    if (!p.work && p.wall > BREACH) { out.push({ at, act: 'ram' }, { at, act: 'tower' }); if (o.site === 'plain') out.push({ at, act: 'mine' }); }
    out.push({ at, act: 'storm' }, { at, act: 'shoot' }, { at, act: 'guard' });
    if (o.ring < ringFull(o)) out.push({ at: -1, act: 'ring' });
    if (o.asked < 0 || o.asked < o.turn - 1) out.push({ at: -1, act: 'herald' });
  } else {
    out.push({ at, act: 'man' }, { at, act: 'sally' });
    if (p.work?.kind === 'mine' && seesMine(o, at)) out.push({ at, act: 'counter' });
    if (p.work && p.work.kind !== 'mine') out.push({ at, act: 'fire' });
    if (p.wall < (at === 1 ? 60 : 88)) out.push({ at, act: 'mend' });
    out.push({ at: -1, act: 'ration' });
    if (!o.treated) out.push({ at: -1, act: 'treat' });
  }
  if (side === o.side && o.mind && !(o.mind.look && o.mind.look.until > o.turn)) out.push({ at: -1, act: 'scout' });
  if (o.rule) return OWN[o.rule]?.moves?.(o, at, side, out) ?? out;
  return out;
}
/** A mine is not seen from the wall until it is well on, but by a man who knows what to look for. */
export const seesMine = (o: Obsidio, i: number): boolean => { const w = o.posts[i].work; return o.side === 'out' || w?.kind !== 'mine' || o.eye || w.done >= 2; };
export const ORDERS = 2;
export const movesLeft = (given: readonly Move[]): number => ORDERS - given.length;
export const same = (x: Move, y: Move): boolean => x.at === y.at && x.act === y.act;
/** Adds an order; the oldest is dropped when there are too many. Only one work can be begun at a place. */
export function giveMove(given: readonly Move[], m: Move): Move[] {
  const work = (x: Move) => x.act === 'ram' || x.act === 'tower' || x.act === 'mine';
  const rest = given.filter((x) => !same(x, m) && !(work(x) && work(m) && x.at === m.at));
  while (rest.length >= ORDERS) rest.shift();
  return [...rest, m];
}

// —— the field ——
export interface Setup {
  /** the chance that the engine gives the day: the two sides are weighed so that a sound general wins about as often */
  p: number; side: Side; way: Way; site?: Site;
  /** turns of corn in the town (4 to 8), and turns before the besieger must go or relief comes (8 to 12) */
  food?: number; of?: number;
  /** what he and they bring, 100 a full army */
  men?: number; foeMen?: number;
  /** how good the wall is (100), and a gate that somebody has been paid to leave ill shut */
  wall?: number; bribed?: boolean; surprise?: boolean;
  /** the ring is dug already, in part */
  ring?: number;
  eye?: boolean; voice?: number; fate?: 'lost';
  /** what is known of the other one, and what he knows of you */
  mind?: Wits;
}
/** What each way of war and each site is worth in the hands of this game, beside a plain siege: the scales are set by it. */
export const EVEN: Record<Side, Record<Site, number>> = { out: { plain: 2.86, rock: 2.7, harbour: 2.74 }, in: { plain: 2.18, rock: 2.52, harbour: 2.25 } };
export const EVEN_WAY: Record<Way, number> = { bold: 1.06, stubborn: 1.26, cunning: 0.93, many: 0.88, romans: 1.07, host: 1.39, punic: 0.92 };
const SLOPE = 0.26;
export function newObsidio(s: Dice, u: Setup): Obsidio {
  const site = u.site ?? 'plain', p = clamp(u.p, 0.05, 0.95), luck = rand(s) + rand(s) + rand(s) - 1.5;
  const q = clamp(EVEN[u.side][site] * EVEN_WAY[u.way] * Math.exp(-Math.log(p / (1 - p)) * SLOPE + luck * 0.14), 0.45, 9);
  const mine: Host = { men: u.men ?? 100, heart: 82, q: 1 }, foe: Host = { men: u.foeMen ?? 100, heart: 82, q };
  const garrison = (u.side === 'in' ? mine : foe).men, wall = u.wall ?? 100;
  const o: Obsidio = {
    turn: 1, of: u.of ?? 10, side: u.side, site, way: u.way,
    posts: [0, 1, 2].map((i) => ({ wall: Math.round(clamp((i === 1 ? 70 : 100) * wall / 100 - rand(s) * 10, BREACH + 1, 100)), men: Math.round(garrison * (0.88 + rand(s) * 0.24)) })),
    out: u.side === 'out' ? mine : foe, in: u.side === 'in' ? mine : foe,
    food: (u.food ?? 5) + Math.round((rand(s) - 0.5) * 4) / 2, ring: Math.min(u.ring ?? 0, site === 'harbour' ? 3 : 2), asked: -1, refused: 0, plan: [], eye: !!u.eye, voice: u.voice ?? 10, done: {},
    ...(u.surprise ? { surprise: true } : {}), ...(u.fate ? { fate: u.fate } : {}),
  };
  // the watch at the gate has been paid: it stands open, and half of them are looking the other way
  if (u.bribed) { const x = o.posts[1]; x.wall = 12; x.fell = true; x.men = Math.round(x.men * 0.6); }
  if (u.way === 'many') { o.food = Math.max(2, o.food - 1); for (const x of o.posts) x.men = Math.round(x.men * 1.14); }
  if (o.surprise && u.side === 'out') for (const x of o.posts) x.men = Math.round(x.men * 0.8);
  dawn(s, o, u.mind); planFoe(s, o);
  return o;
}

// —— the other side ——
/** Two orders of his, by his plan, by what he makes of you and by the dice: `m` is left out for a man who has only his people's way. */
export function planBy(s: Dice, o: Obsidio, plan: OutPlan | InPlan, at: number, on: number, m?: Mind): Move[] {
  const side = other(o.side), all = dedupe([0, 1, 2].flatMap((i) => movesFor(o, i, side))), out: Move[] = [];
  for (let k = 0; k < ORDERS; k++) {
    const can = all.filter((x) => !out.some((y) => same(x, y) || (x.at === y.at && x.at >= 0 && side === 'out' && !(pair(x, y) || pair(y, x))))), bag: Record<string, number> = {};
    can.forEach((x, i) => { const v = side === 'in' ? wishIn(o, x, out) : wishOut(o, x, out); bag[i] = v <= 0 ? 0 : v ** 1.7 * weigh(o, x, plan, at, on) * (m ? answers(o, m, x) : 1); });
    const i = pick(s, bag); if (i !== undefined) out.push(can[Number(i)]);
  }
  return out;
}
/** What the other side will do next turn. It is made before your orders, and is not shown: only what can be seen of it is. */
export function planFoe(s: Dice, o: Obsidio): void {
  const m = o.mind ?? dawn(s, o);
  think(s, o, m, 1 - tide(o));
  o.plan = planBy(s, o, m.plan as OutPlan | InPlan, m.at, m.on, m);
  if (o.rule) OWN[o.rule]?.plan?.(s, o);
  show(s, o, m);
}
/** what can be done at one place in one turn by the men outside: the engines cover a storm, or a watch over a work */
const pair = (x: Move, y: Move): boolean => x.act === 'shoot' && (y.act === 'storm' || y.act === 'guard');
const dedupe = (l: Move[]): Move[] => l.filter((x, i) => l.findIndex((y) => same(x, y)) === i);
/** how near a work is to doing its harm */
const near = (o: Obsidio, i: number): number => { const w = o.posts[i].work; return w ? 0.35 + 0.65 * w.done / readyIn(o, w.kind) : 0; };
function wishIn(o: Obsidio, m: Move, had: readonly Move[]): number {
  const w = o.way, p = o.posts[m.at], bold = w === 'bold' ? 1.6 : w === 'cunning' ? 1.1 : w === 'stubborn' ? 0.5 : 0.9;
  const open = p ? access(o, m.at) >= 0.8 : false, twice = had.some((x) => x.at === m.at) ? 0.45 : 1;
  switch (m.act) {
    case 'sally': return (p.work ? 2.2 * near(o, m.at) : 0.35) * bold * (p.men < 35 ? 0.3 : 1) * twice;
    case 'fire': return 2.1 * near(o, m.at) * (w === 'cunning' ? 1.4 : w === 'many' ? 1.2 : 1) * twice;
    case 'counter': return o.posts[m.at].work!.done >= 1 ? 2.4 * near(o, m.at) * (w === 'cunning' ? 1.7 : w === 'bold' ? 0.7 : 1) : 0.2;
    case 'mend': return (p.wall <= BREACH + 10 ? 2.4 : p.wall < 60 ? 1 : 0.15) * (w === 'stubborn' ? 1.5 : 1) * twice;
    case 'man': return (open ? 2.6 : p.men < 45 ? 1.6 : 0.4) * (p.men > 130 ? 0.2 : 1) * (w === 'many' || w === 'stubborn' ? 1.3 : 1) * twice;
    case 'ration': return o.food < 3 && o.ring ? 0.9 : 0.05;
    default: return 0;
  }
}
function wishOut(o: Obsidio, m: Move, had: readonly Move[]): number {
  const w = o.way, p = o.posts[m.at], a = p ? access(o, m.at) : 0, works = o.posts.filter((x) => x.work).length, late = o.turn / o.of;
  switch (m.act) {
    case 'ram': return (works < 2 ? 1.6 : 0.3) * (m.at === 1 ? 1.4 : 1) * (w === 'host' ? 0.8 : 1) * (late > 0.7 ? 0.3 : 1);
    case 'tower': return (works < 2 ? 1.2 : 0.2) * (w === 'romans' ? 1.4 : w === 'host' ? 0.3 : 1) * (late > 0.6 ? 0.1 : 1);
    case 'mine': return (works < 2 ? 1 : 0.2) * (w === 'punic' ? 1.9 : w === 'host' ? 0.1 : 1) * (late > 0.5 ? 0.1 : 1);
    case 'storm': return p.men < 30 ? 4 : a >= 0.85 ? 3 * (1.5 - p.men / 200) : (w === 'host' ? (o.turn <= 2 || p.men < 70 ? 1.2 : 0.4) : 0.15) * (p.men < 70 ? 1.6 : 1) * (o.out.men < 60 ? 0.3 : 1) * (late > 0.8 ? 2 : 1);
    case 'shoot': return had.some((x) => x.act === 'storm' && x.at === m.at) ? 2.2 : 0.5 + (p.work ? 0.7 : 0) + (a > 0.8 ? 0.8 : 0);
    case 'guard': return (p.work ? 1.5 * near(o, m.at) * (w === 'romans' ? 1.4 : w === 'host' ? 0.7 : 1) : 0.05) * (watched(o, m.at) ? 0.5 : 1);
    case 'ring': return (o.turn <= 3 ? 1.3 : 0.3) * (w === 'romans' ? 1.4 : w === 'host' ? 0.5 : 1);
    default: return 0;
  }
}

/** One turn. */
/** One order for the whole siege is enough: the officers do the plain thing beside it, by what can be seen, and never a storm or a sally. */
export function officers(o: Obsidio, given: readonly Move[]): Move | undefined {
  if (given.length !== 1 || o.fate) return undefined; const m = given[0], out = o.side === 'out', all = [0, 1, 2].flatMap((i) => movesFor(o, i)).filter((x) => !same(x, m)), get = (act: Move['act'], at?: number) => all.find((x) => x.act === act && (at === undefined || x.at === at));
  if (out) {
    const w = [0, 1, 2].filter((i) => o.posts[i].work).sort((x, y) => o.posts[y].work!.done - o.posts[x].work!.done), hole = [0, 1, 2].filter((i) => access(o, i) >= 0.6).sort((x, y) => o.posts[x].men - o.posts[y].men)[0];
    return m.act === 'storm' ? get('shoot', m.at) : hole !== undefined ? get('shoot', hole) : w.length ? (m.act === 'guard' ? get('shoot', w[0]) : get('guard', m.act === 'shoot' && w.length > 1 && w[0] === m.at ? w[1] : w[0])) : get('shoot', m.at >= 0 ? m.at : 1) ?? get('ring');
  }
  const low = [0, 1, 2].sort((x, y) => o.posts[x].wall - o.posts[y].wall)[0], at = [0, 1, 2].filter((i) => o.posts[i].work && seesMine(o, i)).sort((x, y) => o.posts[y].work!.done - o.posts[x].work!.done)[0]; // of a mine that nobody has seen they know nothing either
  return (o.posts[low].wall < 60 ? get('mend', low) ?? get('man', low) : undefined) ?? (at !== undefined ? get('fire', at) ?? get('counter', at) ?? get('man', at) : undefined) ?? get('man', low);
}
/** In a life and in Practice (R880) the officers see to one place more, where no order came, and do there what is plainly called for. Who knows what that is stands above this file
 *  (conquest/augur.ts), and hands it in. */
export const STAFF: { moves?: (o: Obsidio) => Move[] } = {};
function staffed(s: Dice, o: Obsidio, given: readonly Move[]): Move[] {
  if (!o.own || !STAFF.moves || rand(s) >= o.own) return [];
  const l = STAFF.moves(o).find((m) => m.at >= 0 && m.act !== 'own' && !given.some((x) => x.at === m.at)); return l ? [l] : [];
}
export function takeTurn(s: Dice, o: Obsidio, moves: readonly Move[]): Beat {
  if (o.over && o.last) return o.last; // it is over: nobody takes orders any more
  const m0 = o.mind; if (m0) noted(o, m0, moves);
  const more = officers(o, moves), mind = staffed(s, o, moves), given = [...moves.slice(0, ORDERS), ...(more ? [more] : []), ...mind], die = () => 0.72 + rand(s) * 0.56, first: string[] = [];
  for (const m of given) o.done[m.act] = (o.done[m.act] ?? 0) + 1;
  if (given.some((m) => m.act === 'treat') && !o.treated) { o.treated = true; o.truce = rand(s) < treatOdds(o); if (!o.truce) first.push('He sends your envoys back unheard'); }
  const p = yieldOdds(o), asked = given.some((m) => m.act === 'herald');
  const b = step(o, given, o.plan, die);
  if (first.length) b.says.unshift(...first);
  o.last = b;
  settle(o);
  if (o.rule) OWN[o.rule]?.after?.(s, o, given, b);
  if (asked && !o.over) {
    o.asked = o.turn;
    if (o.fate !== 'lost' && rand(s) < p) { o.over = 'won'; o.how = 'terms'; b.says.push('They open the gate to your herald'); } else { o.refused++; o.in.heart = Math.min(100, o.in.heart + 3); b.says.push('They laugh at your herald from the wall'); }
  }
  if (m0) { if (given.some((m) => m.act === 'scout')) m0.look = { at: -1, until: o.turn + 2 }; else if (m0.look && m0.look.until <= o.turn) delete m0.look; delete m0.hear; }
  if (!o.over) { o.turn++; planFoe(s, o); if (m0 && given.some((m) => m.act === 'scout')) b.says.unshift(m0.hear = report(o, m0)); }
  return b;
}
function settle(o: Obsidio): void {
  const end = (who: Side, how: Obsidio['how']) => { o.over = who === o.side ? 'won' : 'lost'; o.how = how; };
  const breaks = o.out.men <= 35 || o.out.heart <= 0;
  if (o.fate === 'lost') { // the day is lost whatever is done: only the men are his to save
    if (o.side === 'out') { for (const p of o.posts) p.men = Math.max(p.men, 8); o.in.heart = Math.max(o.in.heart, 12); if (breaks) return end('in', 'broke'); if (o.turn >= o.of) end('in', 'time'); return; }
    if (o.posts.some((p) => p.men <= 0)) return end('out', 'stormed');
    if (o.in.heart <= 0 || o.turn >= o.of) end('out', 'yielded');
    return;
  }
  if (o.posts.some((p) => p.men <= 0)) return end('out', 'stormed');
  if (o.in.heart <= 0) return end('out', 'yielded');
  if (breaks) return end('in', 'broke');
  if (o.turn >= o.of && o.grace && o.last?.says.some((t) => /breach at|comes down/.test(t))) { o.of++; delete o.grace; o.last!.says.unshift('One round more, for the breach'); return; }
  if (o.turn >= o.of) end('in', 'time');
}
/** Which way it is going: 0 all theirs, 1 all yours. */
export function tide(o: Obsidio): number {
  const x = clamp(0.5 + (hope(o) - 0) / 160, 0.05, 0.95);
  return o.side === 'out' ? x : 1 - x;
}
/** The share of his men that he still has, and of theirs: what the war outside this file goes by. */
export function left(o: Obsidio): { mine: number; foe: number } {
  const town = clamp(o.posts.reduce((n, p) => n + Math.max(0, p.men), 0) / (3 * (o.from?.in ?? 100)), 0, 1), out = clamp(o.out.men / (o.from?.out ?? 100), 0, 1);
  return o.side === 'out' ? { mine: out, foe: town } : { mine: town, foe: out };
}

// —— the men who play it, for the tests and for the balance ——
/** How it stands for the man outside, as he can judge it: the weakest place on the wall, their heart and corn, and his own men. */
function hope(o: Obsidio): number {
  const f = force(o.out), rest = o.of - o.turn;
  const need = o.posts.map((p, i) => {
    const w = p.work, now = access(o, i);
    let a = now;
    if (w?.kind === 'ram') { const wait = readyIn(o, 'ram') - w.done + Math.max(0, p.wall - BREACH) / ((i === 1 ? 27 : 21) * (0.4 + 0.6 * w.hp / 100)); a = now + (1 - now) * clamp(w.hp / 70, 0, 1) * clamp((rest - wait) / 3, 0, 1) * Math.max(0.2, 1 - wait * 0.13); } else if (w && !isReady(o, i)) { const wait = readyIn(o, w.kind) - w.done, will = w.kind === 'tower' ? 0.88 : 1; a = Math.max(a, now + (will - now) * clamp(w.hp / 100, 0, 1) * clamp((rest - wait) / 4, 0, 1) * (1 - wait * 0.1)); }
    return Math.max(0, p.men) / (HIT * a * Math.max(0.2, f)); // storms it would take
  });
  const best = Math.min(...need), next = [...need].sort((x, y) => x - y)[1] ?? best;
  if (o.posts.some((p) => p.men <= 0) || o.in.heart <= 0) return 400;
  if (o.out.men <= 35 || o.out.heart <= 0) return -400;
  const starve = Math.max(0, rest - o.food / Math.max(0.35, 0.35 + 0.65 * o.ring / ringFull(o))) * 11;
  return 62 - best * 26 - next * 5 + (o.out.men - 100) * 0.55 + (o.out.heart - 82) * 0.4 - (o.in.heart - 82) * 0.5 + Math.min(70, starve) * 0.55 - (rest < best ? 25 : 0) - o.turn * 1.5;
}
const copy = (o: Obsidio): Obsidio => ({ ...o, ...(Array.isArray(o.went) ? { went: [...o.went] } : {}), posts: o.posts.map((p) => ({ ...p, ...(p.work ? { work: { ...p.work } } : {}) })), out: { ...o.out }, in: { ...o.in }, done: {}, ...(o.mark ? { mark: { ...o.mark } } : {}) });
export function worth(o: Obsidio, moves: readonly Move[]): number {
  const c = copy(o), p = yieldOdds(o);
  if (moves.some((m) => m.act === 'treat')) c.truce = false;
  step(c, moves, o.plan);
  let v = hope(c);
  if (moves.some((m) => m.act === 'herald')) v += p > 0.12 ? p * Math.max(60, 170 - v) : -4;
  if (moves.some((m) => m.act === 'treat')) v -= treatOdds(o) * (o.plan.some((m) => m.act === 'storm') ? 24 : 9);
  return (o.side === 'out' ? v : -v) + (o.rule ? OWN[o.rule]?.worth?.(o, moves) ?? 0 : 0);
}
const allMoves = (o: Obsidio): Move[] => dedupe([0, 1, 2].flatMap((i) => movesFor(o, i)));
/** One who looks at what the other side is about to do. */
export function wiseMoves(o: Obsidio): Move[] {
  const all = allMoves(o); let best: Move[] = [], top = -Infinity;
  all.forEach((m, i) => { for (const q of all.slice(i + 1)) { const two = giveMove([m], q); if (two.length !== ORDERS) continue; const v = worth(o, two); if (v > top + 1e-9) { top = v; best = two; } } });
  return best;
}
/** One who points at the wall with his eyes shut. */
export function rashMoves(s: Dice, o: Obsidio): Move[] {
  let out: Move[] = []; const all = allMoves(o);
  for (let k = 0; k < ORDERS; k++) out = giveMove(out, all[Math.floor(rand(s) * all.length)]);
  return out;
}
/** What he can expect of an order beside those he has given already. */
export function foresee(o: Obsidio, given: readonly Move[], m: Move): { them: number; you: number; wall: number; work: number } {
  const run = (l: readonly Move[]) => { const c = copy(o); return step(c, l, o.plan); };
  const list = given.some((x) => same(x, m)) ? given : giveMove(given, m), a = run(list), b = run(list.filter((x) => !same(x, m)));
  const sum = (l: number[]) => l.reduce((n, x) => n + x, 0), i = m.at < 0 ? undefined : m.at;
  const posts = (x: Beat) => (i === undefined ? sum(x.posts) : x.posts[i]);
  const town = posts(a) - (m.act === 'storm' ? 0 : posts(b)), army = a.army - (m.act === 'storm' ? 0 : b.army);
  const r = Math.round;
  return o.side === 'out' ? { them: r(town), you: r(army), wall: r(sum(a.walls) - sum(b.walls)), work: r(sum(b.works) - sum(a.works)) } : { them: r(army), you: r(town), wall: r(sum(b.walls) - sum(a.walls)), work: r(sum(a.works) - sum(b.works)) };
}
/** The whole siege, by somebody's orders. */
export function playOut(s: Dice, o: Obsidio, moves: (s: Dice, o: Obsidio) => Move[]): Obsidio { while (!o.over) takeTurn(s, o, moves(s, o)); return o; }
