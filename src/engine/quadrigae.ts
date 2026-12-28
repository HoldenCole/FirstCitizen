// The races, played from the seats (R723). A few drivers, each with a name, a horse that leads his team and one way of
// driving, live on from race to race in GameState.circus: they win, grow old, sell out, retire and die, and what you have
// found out about them stays found out. A race is seven laps, and in each of them there is time for one thing: watch one
// team closely, put a mark on it, sell what you hold, signal your own man, or shout.
// What the crowd offers is not the truth. Its odds are run from what the benches see and believe: they know the names, the
// places and a shaking wheel, and they do not know a man's way of driving, how much wind his horses have left, or what he has
// been paid. That difference is the game; the man with the tablets keeps a tenth.
// Sources: seven laps, eggs from 174 BC (Livy 41.27) and dolphins from 33 BC (Dio 49.43); horses bred in Sicily, Campania
// and Apulia (Pliny, Natural History 8.162; Strabo 6.3.9); the four companies (Tertullian, On the Shows 9; circus.ts); the
// team that waits, the one that leads all the way, the one that comes from behind (occupavit et vicit, successit et vicit,
// eripuit et vicit: the ways of winning on the stone of Diocles, CIL 6.10048); drivers who drive others into the wall
// (Sidonius 23.307-427); Scorpus (Martial 10.50, 10.53), Crescens the Moor of the Blues (CIL 6.10050), Diocles (CIL 6.10048),
// Eutychus of the Greens (Suetonius, Caligula 55).
import type { GameState, Person } from './types';
import { colourOf, setColour, star, endStar, caesarNow, type Colour } from './circus';
import * as fx from './effects';
import { nemesisHead } from './houses';
import { bestFriend, steady } from './intima';
import { isWard } from './childState';
import { inRomeNow } from './presence';
import { chance, clamp, pick, rand, randInt } from './rng';
import { inUse } from '../data/datedThings';
import { addOpinion, age, log, player, shortName } from './util';

export const LAPS = 7;
/** marks a man may lay in one day */
export const MARKS = 4;
export const HOUSE = 0.9;
export const SELL = 0.86;
export const BACKING = 3000;
export const KNOWN = 3;

/** How a man drives, if nobody tells him otherwise. */
export type Way = 'late' | 'front' | 'post' | 'wide' | 'rough';
export const WAYS: Way[] = ['late', 'front', 'post', 'wide', 'rough'];
export type Go = 'hold' | 'run' | 'whip';
export type Post = 'even' | 'cut' | 'wide' | 'foul';
export interface Plan { go: Go; post: Post; /** whom he means to drive into the wall */ at?: number }
export type Company = Colour | 'campania' | 'sicilia' | 'etruria' | 'apulia';

export interface Driver {
  id: number; name: string; co: Company; born: number; since: number; wins: number;
  /** 1 to 5: the hands, and the horses at their best */
  hand: number; speed: number;
  way: Way;
  /** the horse on the inside, and the year it was foaled */
  horse: string; foaled: number;
  /** how much you have seen of him: at KNOWN you know his way */
  sure: number; seen: number;
}
export interface Stable { /** the last year that was told */ y: number; n: number; men: Driver[]; /** what has changed since you were last here */ news: string[]; /** the driver you have put your name behind */ mine?: number; day?: Day }

export interface Team { who: number; x: number; wind: number; /** 0 sound, 1 cracked and not yet seen, 2 shaking */ wheel: 0 | 1 | 2; next: Plan; did?: Plan; /** what came of it in the last lap */ hit?: 'fouled' | 'struck' | 'spent'; out?: number; sold?: boolean; /** the lap at which you last looked at him closely, and his wind then */ eye?: number; saw?: number }
export interface Bet { t: number; stake: number; pays: number }
export interface Day {
  y: number; m: number; great: boolean; phase: 'cloth' | 'before' | 'run' | 'over';
  /** laps run */ lap: number;
  teams: Team[];
  /** what the crowd gives each of them, in shares of one */
  odds: number[];
  bets: Bet[]; laid: number; unit: number; nuts?: boolean;
  says: string[];
  /** the teams whose cloth you wear */
  cheer?: Company;
  front?: boolean; shouts: number; net: number;
  foe?: { id: string; t: number; /** what you lose to him, and what you win */ wager?: number; wins?: number };
  first?: number; end?: { text: string; learnt: string[]; order: number[] };
}

// ————— the companies —————
const AGES: { from: number; cos: Company[] }[] = [{ from: 14, cos: ['green', 'blue', 'red', 'white'] }, { from: -77, cos: ['red', 'white'] }, { from: -9999, cos: ['campania', 'sicilia', 'etruria', 'apulia'] }];
export const companies = (year: number): Company[] => (inUse('greens', year) ? AGES[0] : inUse('reds', year) ? AGES[1] : AGES[2]).cos;
const CO_NAME: Record<Company, string> = { green: 'the Greens', blue: 'the Blues', red: 'the Reds', white: 'the Whites', campania: 'the Campanians', sicilia: 'the Sicilians', etruria: 'the Etruscans', apulia: 'the Apulians' };
export const coName = (c: Company): string => CO_NAME[c];
export const isColourCo = (c: Company): c is Colour => c === 'green' || c === 'blue' || c === 'red' || c === 'white';
/** the enemy of a colour */
const AGAINST: Record<string, Company> = { green: 'blue', blue: 'green', red: 'white', white: 'red' };

// ————— the drivers —————
const NAMES = ['Hierax', 'Anicetus', 'Polynices', 'Callidromus', 'Fuscus', 'Aquilo', 'Lucidus', 'Florus', 'Pyrrhus', 'Corax', 'Nicephorus', 'Thallus', 'Victor', 'Celer', 'Hilarus', 'Phosphorus', 'Epaphras', 'Musclosus', 'Dareus', 'Lupus', 'Syrus', 'Menander', 'Olympus', 'Paris', 'Rapax', 'Priscus', 'Liber', 'Faustus', 'Helenus', 'Eros'];
const HORSES = ['Tuscus', 'Hirpinus', 'Passerinus', 'Pompeianus', 'Delicatus', 'Cotynus', 'Ingenuus', 'Glaucus', 'Arbustus', 'Ferox', 'Polydoxus', 'Andraemon', 'Abigeius', 'Galata', 'Memnon', 'Aether', 'Daedalus', 'Advola', 'Candidus', 'Sagitta', 'Ballista', 'Romulus', 'Volucer', 'Silvanus'];
/** Men who really drove, in their years: each comes in for a man of his colour. */
const REAL: { name: string; co: Colour; from: number; to: number; born: number; way: Way; horse: string }[] = [
  { name: 'Eutychus', co: 'green', from: 37, to: 41, born: 12, way: 'front', horse: 'Volucer' },
  { name: 'Scorpus', co: 'green', from: 84, to: 95, born: 69, way: 'late', horse: 'Andraemon' },
  { name: 'Crescens', co: 'blue', from: 115, to: 124, born: 102, way: 'post', horse: 'Circius' },
  { name: 'Diocles', co: 'white', from: 122, to: 127, born: 104, way: 'late', horse: 'Pompeianus' },
  { name: 'Diocles', co: 'green', from: 128, to: 130, born: 104, way: 'late', horse: 'Pompeianus' },
  { name: 'Diocles', co: 'red', from: 131, to: 146, born: 104, way: 'late', horse: 'Cotynus' },
];
/** Names that belong to the drivers and the horses of the emperors' time (Martial 7.7, 11.1; CIL VI 10048, 10056): in the Republic another is said for each. */
const OLD: Record<string, string> = { Musclosus: 'Philo', Dareus: 'Dama', Paris: 'Nicias', Epaphras: 'Sosia', Phosphorus: 'Stichus', Tuscus: 'Etruscus', Hirpinus: 'Samnis', Passerinus: 'Ocior', Pompeianus: 'Ater', Delicatus: 'Albus', Cotynus: 'Rutilus', Ingenuus: 'Durus', Andraemon: 'Cyllarus', Abigeius: 'Xanthus', Advola: 'Aquila', Sagitta: 'Fulmen', Volucer: 'Ventus', Silvanus: 'Niger' };
const saidThen = (s: GameState, x: string): string => (s.year < 0 ? OLD[x] ?? x : x);
/** The races of a year: a few days of games under the Republic, and dozens under the emperors. */
const racesOf = (s: GameState, n: number): number => (s.year < 0 ? Math.max(1, Math.round(n / 8)) : n);
const other = (s: GameState, pool: string[], had: string[]): string => { const free = pool.filter((x) => !had.includes(saidThen(s, x))); return saidThen(s, pick(s, free.length ? free : pool)); };
function newDriver(s: GameState, st: Stable, co: Company, young: boolean): Driver {
  const count = (w: Way) => st.men.filter((d) => d.way === w).length, few = Math.min(...WAYS.map(count));
  const old = young ? randInt(s, 17, 20) : randInt(s, 18, 30), years = old - 16, hand = young ? randInt(s, 1, 4) : randInt(s, 1, 5);
  return { id: st.n++, name: other(s, NAMES, st.men.map((d) => d.name)), co, born: s.year - old, since: s.year - years, wins: racesOf(s, years * (4 + hand * 7) + randInt(s, 0, 20)), hand, speed: randInt(s, 1, 5), way: pick(s, WAYS.filter((w) => count(w) === few)), horse: other(s, HORSES, st.men.map((d) => d.horse)), foaled: s.year - randInt(s, 5, 11), sure: 0, seen: 0 };
}
/** what a horse of that age is worth: best from six to ten */
export const horseNow = (d: Driver, year: number): number => { const a = year - d.foaled; return clamp(d.speed - (a < 6 ? 1 : a > 10 ? (a - 10) * 0.8 : 0), 0, 5); };
/** how sure the hand is in this year of his life */
export const handNow = (d: Driver, year: number): number => { const a = year - d.born; return clamp(d.hand - (a < 19 ? 1 : a > 32 ? (a - 32) * 0.4 : 0), 0.5, 5); };

/** The stable as it is this year: made at the first race, and afterwards brought up to date by the years that have passed. */
export function stable(s: GameState): Stable {
  let st = s.circus;
  if (!st) {
    st = s.circus = { y: s.year, n: 1, men: [], news: [] };
    const cos = companies(s.year); for (let i = 0; i < 8; i++) st.men.push(newDriver(s, st, cos[i % cos.length], false));
    // the driver he backed when the races were only told is the man he backs now
    const col = colourOf(s), name = star(s);
    if (name && col && col !== 'none') { const d = st.men.find((x) => x.co === col); if (d) { d.name = name; d.born = s.year - (s.flags.circusStarAge ?? 20) - (s.year - (s.flags.circusStarSince ?? s.year)); d.wins = s.flags.circusStarWins ?? d.wins; d.sure = KNOWN; if (s.flags.circusStarPatron) st.mine = d.id; endStar(s); } }
  }
  const far = s.year - st.y; if (far > 0) { st.news = []; for (let i = Math.min(far, 40); i > 0; i--) aYear(s, st, s.year - i + 1); }
  st.y = s.year; seatReal(s, st);
  return st;
}
function goes(s: GameState, st: Stable, d: Driver, why: string): void {
  st.men = st.men.filter((x) => x !== d); if (d.seen || st.mine === d.id) st.news.push(`${d.name} ${why}`);
  if (st.mine === d.id) delete st.mine;
  const nu = newDriver(s, st, d.co, true); st.men.push(nu); st.news.push(`${nu.name}, ${s.year - nu.born}, drives for ${coName(nu.co)}`);
}
function aYear(s: GameState, st: Stable, y: number): void {
  const cos = companies(y);
  // when the companies change, the men change their cloth: the Greens and the Blues are raised out of the Reds and the Whites
  if (!cos.includes(st.men[0].co)) { const n: Partial<Record<Company, number>> = {}; for (const d of st.men) { const i = AGES[2].cos.includes(d.co) ? AGES[2].cos.indexOf(d.co) % 2 : (d.co === 'red' ? 0 : 1) + (((n[d.co] = (n[d.co] ?? 0) + 1) % 2) ? 0 : 2); d.co = cos.length === 2 ? cos[i % 2] : (['red', 'white', 'green', 'blue'] as Company[])[i]; } st.news.push(cos.length === 2 ? 'They drive for the Reds and the Whites now' : 'The Greens and the Blues have stables of their own'); }
  for (const d of [...st.men]) {
    const a = y - d.born; d.wins += racesOf(s, Math.round((3 + d.hand * 6) * (0.6 + rand(s) * 0.8)));
    if (chance(s, 0.045)) goes(s, st, d, `died at the post, ${a} years old`);
    else if (a >= 38 || (a > 30 && chance(s, 0.18))) goes(s, st, d, `has given up the reins, rich, at ${a}`);
    else if (y - d.foaled > 13) { const was = d.horse; d.horse = other(s, HORSES, st.men.map((x) => x.horse)); d.foaled = y - randInt(s, 4, 6); d.speed = randInt(s, 1, 5); if (d.seen) st.news.push(`${was} is out to grass. ${d.name} has ${d.horse}`); }
  }
}
function seatReal(s: GameState, st: Stable): void {
  for (const r of REAL) {
    const now = s.year >= r.from && s.year <= r.to, has = st.men.find((d) => d.name === r.name);
    if (now && has && has.co !== r.co) { const d = st.men.find((x) => x.co === r.co)!; d.co = has.co; has.co = r.co; }
    else if (now && !has) { const d = st.men.find((x) => x.co === r.co && x.id !== st.mine); if (d) { Object.assign(d, { name: r.name, born: r.born, since: r.from, way: r.way, horse: r.horse, foaled: s.year - 7, hand: 5, speed: 4, wins: 60 + (s.year - r.from) * 110, sure: 0, seen: 0 }); st.news.push(`${r.name} drives for ${coName(r.co)}`); } }
    else if (!now && has && s.year > r.to && !REAL.some((x) => x.name === r.name && s.year >= x.from && s.year <= x.to)) goes(s, st, has, r.name === 'Scorpus' ? 'is dead at twenty-six' : r.name === 'Crescens' ? 'is dead at twenty-two' : 'drives no more');
  }
}
export const driver = (s: GameState, t: Team): Driver => s.circus!.men.find((d) => d.id === t.who)!;
export const known = (d: Driver): boolean => d.sure >= KNOWN;
export const SAY_WAY: Record<Way, string> = { late: 'waits, and comes at the end', front: 'goes from the gate, and tires', post: 'shaves the post at every turn', wide: 'swings wide, and seldom falls', rough: 'drives others into the wall' };

// ————— the running of it —————
interface Runner { x: number; wind: number; wheel: 0 | 1 | 2; hand: number; horse: number; way?: Way; next: Plan; out?: number; sold?: boolean; did?: Plan; hit?: Team['hit'] }
const REACH = 2.6;
const COST: Record<Go, number> = { hold: 5, run: 12, whip: 24 };
const PACE: Record<Go, number> = { hold: -1.1, run: 0, whip: 1.9 };
/** What a man means to do in the lap that is coming (`lap` from 1). */
function plan(ts: Runner[], i: number, lap: number, r: () => number): Plan {
  const t = ts[i], left = LAPS - lap + 1; let go: Go = 'run', post: Post = 'even', at: number | undefined;
  const w = t.way, odd = r() < 0.1; // now and then a man drives like somebody else
  if (t.sold) return { go: lap > 2 ? 'hold' : 'run', post: 'wide' };
  if (odd || !w) { const k = r(); go = k < 0.22 ? 'hold' : k < 0.8 ? 'run' : 'whip'; }
  else if (w === 'late') go = lap <= 3 ? 'hold' : lap <= 4 ? 'run' : 'whip';
  else if (w === 'front') go = lap <= 2 || (lap === 3 && r() < 0.5) ? 'whip' : 'run';
  else if (w === 'post') post = 'cut';
  else if (w === 'wide') { post = 'wide'; if (left <= 2) go = 'whip'; }
  else if (r() < 0.75) { at = near(ts, i); if (at !== undefined) post = 'foul'; }
  if (t.wind < 10 && lap < LAPS) go = 'hold';
  if (left === 1 && t.wind >= 14) go = 'whip'; else if (left === 2 && t.wind > 44) go = 'whip'; else if (left > 2 && go === 'whip' && t.wind < 34) go = 'run';
  return at === undefined ? { go, post } : { go, post, at };
}
/** the nearest team he can reach: beside him or just in front */
function near(ts: Runner[], i: number): number | undefined {
  let best: number | undefined, d0 = REACH;
  ts.forEach((o, k) => { if (k === i || o.out !== undefined) return; const d = o.x - ts[i].x; if (d > -1.2 && Math.abs(d) < d0) { d0 = Math.abs(d); best = k; } });
  return best;
}
const KEEP = 0.82;
const bell = (r: () => number): number => (r() + r() + r() - 1.5) * 1.8; // spread about 0.9
/** the chance that he does not come round, in the lap that is coming, as far as his own driving goes */
export const fallOf = (hand: number, wheel: number, p: Plan): number => (p.post === 'cut' ? 0.05 - hand * 0.006 : p.post === 'wide' ? 0.003 : p.post === 'foul' ? 0.02 : 0.008) + (wheel === 2 ? 0.1 : wheel === 1 ? 0.03 : 0);
function lapRun(ts: Runner[], lap: number, r: () => number): void {
  const up = ts.filter((t) => t.out === undefined), was = ts.map((t) => t.x); let standing = up.length, first = Math.max(...up.map((t) => t.x));
  const down = ts.map((t) => (t.out === undefined ? fallOf(t.hand, t.wheel, t.next) : 0));
  for (const t of up) {
    const p = t.next; t.did = p; delete t.hit;
    let v = 0.14 * (t.hand - 3) + 0.14 * (t.horse - 3) + bell(r) + PACE[p.go];
    if (t.wind < COST[p.go]) { v = Math.min(v, bell(r) * 0.5) - 2.3; t.hit = 'spent'; }
    t.wind = Math.max(0, t.wind - COST[p.go]);
    if (p.post === 'cut') v += 0.35; else if (p.post === 'wide') v -= 0.1;
    if (t.wheel) v -= 0.25; if (t.wheel === 1 && lap >= 2 && r() < 0.4) t.wheel = 2;
    if (t.sold) v -= 0.5;
    if (t.x === first && lap > 1) v += 0.55; // clean sand, and the inside line
    // those behind have a wake to run in, and the ones in front go round what has fallen: a lead is worn away by a sixth
    t.x = first - (first - t.x) * KEEP + v;
  }
  ts.forEach((t, i) => {
    if (t.out !== undefined || t.next.post !== 'foul' || t.next.at === undefined) return;
    const o = ts[t.next.at]; if (o.out !== undefined || Math.abs(was[t.next.at] - was[i]) > REACH + 0.6) return;
    // a man who drops back, or goes round, is not there when the other pulls across
    if (o.next.go === 'hold' || o.next.post === 'wide') { t.x -= 0.5; return; }
    t.hit = 'struck'; o.hit = 'fouled'; o.x -= 1.7; down[t.next.at] += 0.07;
  });
  ts.forEach((t, i) => { if (t.out === undefined && standing > 1 && r() < down[i]) { t.out = lap; standing--; } });
}
/** who is in front of whom: those on the ground come last, the first to fall behind them all */
export const orderOf = (ts: { x: number; out?: number }[]): number[] => ts.map((_, i) => i).sort((a, b) => (ts[b].out ?? 99) - (ts[a].out ?? 99) || ts[b].x - ts[a].x);

const dice = (seed: number): (() => number) => { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
function shares(ts: Runner[], lap: number, seed: number, n: number): number[] {
  const won = ts.map(() => 0), r = dice(seed);
  for (let k = 0; k < n; k++) {
    const go = ts.map((t) => ({ ...t }));
    for (let l = lap + 1; l <= LAPS; l++) { if (l > lap + 1 || go.some((t) => !t.next)) go.forEach((t, i) => { if (t.out === undefined) t.next = plan(go, i, l, r); }); lapRun(go, l, r); }
    won[orderOf(go)[0]]++;
  }
  return won.map((w) => w / n);
}
const runners = (s: GameState, d: Day): Runner[] => d.teams.map((t) => { const m = driver(s, t); return { x: t.x, wind: t.wind, wheel: t.wheel, hand: handNow(m, s.year), horse: horseNow(m, s.year), way: m.way, next: t.next, out: t.out, sold: t.sold }; });
const seedOf = (s: GameState, d: Day): number => Math.floor(steady(s.seed, d.y, d.m, d.lap, d.shouts, 'sand') * 4294967296);
/** What is true: for the tests, and for nobody on the benches. */
export const truth = (s: GameState, d: Day, n = 400): number[] => (d.lap >= LAPS ? d.teams.map((_, i) => (orderOf(d.teams)[0] === i ? 1 : 0)) : shares(runners(s, d), d.lap, seedOf(s, d) + 1, n));
/** What the benches believe: every man drives like any other, everybody's horses have run as hard as the laps are many, a
 *  wheel is sound until it shakes, and a great name is worth something. */
export function crowd(s: GameState, d: Day, n = 320): number[] {
  const r = dice(seedOf(s, d) + 2), ts = runners(s, d).map((t, i): Runner => ({ ...t, way: undefined, sold: undefined, hand: 3 + (t.hand - 3) * 0.75, horse: 3 + (t.horse - 3) * 0.6, wheel: t.wheel === 2 ? 2 : 0, wind: Math.max(0, 0.68 * d.teams[i].wind + 0.32 * (100 - 12 * d.lap)) }));
  ts.forEach((t, i) => { t.next = plan(ts, i, d.lap + 1, r); });
  const doubt = 0.05 + 0.006 * d.lap; // nobody on a bench is ever quite sure
  const p = shares(ts.map((t) => ({ ...t, next: undefined as unknown as Plan })), d.lap, seedOf(s, d) + 3, n), up = ts.filter((t) => t.out === undefined).length;
  return p.map((x, i) => (ts[i].out !== undefined ? 0 : (1 - doubt) * x + doubt / up));
}
/** What a mark brings back if he wins: a man who can count gets a shade more. */
export const pays = (s: GameState, d: Day, t: number): number => { const cut = HOUSE + Math.min(0.04, (player(s).stats.stewardship ?? 0) * 0.003); return Math.max(1.05, Math.round(clamp(cut / Math.max(0.02, d.odds[t]), 1.05, 20) * 10) / 10); };

// ————— the day —————
const GREAT = new Set([3, 6, 8, 10]); // the games of April, July, September and November
export const greatDay = (s: GameState): boolean => GREAT.has(s.month) && inUse('greens', s.year);
const unitOf = (m: number): number => [500, 250, 100, 50, 25, 10, 5].find((u) => u <= m / 40) ?? 5;
export const plays = (s: GameState): boolean => !!s.plays;
/** Takes his place in the Circus. One race day in a month. */
export function openCircus(s: GameState): Day {
  const st = stable(s), cos = companies(s.year), great = greatDay(s), men: Driver[] = [];
  // four gates, or all eight on a great day: the man he backs always runs
  for (const co of cos) { const l = st.men.filter((d) => d.co === co), n = great ? l.length : 4 / cos.length; const m = l.filter((d) => d.id === st.mine), rest = l.filter((d) => d.id !== st.mine); while (m.length < n && rest.length) m.push(rest.splice(randInt(s, 0, rest.length - 1), 1)[0]); men.push(...m.sort((a, b) => a.id - b.id)); }
  // the order of the gates is the order of the companies, so that a colour is always found in the same place
  const col = colourOf(s), cheer: Company | undefined = st.men.find((d) => d.id === st.mine)?.co ?? (col && col !== 'none' && cos.includes(col) ? col : undefined);
  const nuts = isWard(s), day: Day = { y: s.year, m: s.month, great, phase: isColourCo(cos[0]) && !cheer && col === undefined && !nuts ? 'cloth' : 'before', lap: 0, teams: men.map((d) => ({ who: d.id, x: 0, wind: 0, wheel: 0, next: { go: 'run', post: 'even' } })), odds: [], bets: [], laid: 0, unit: nuts ? 5 : unitOf(s.player.money), says: st.news.slice(-3), cheer, shouts: 0, net: 0 };
  if (nuts) day.nuts = true;
  st.news = [];
  for (const t of day.teams) { t.wind = Math.round(100 + (rand(s) - 0.5) * 34); t.wheel = chance(s, 0.1) ? 1 : 0; }
  if (chance(s, 0.08)) pick(s, day.teams.filter((t) => t.who !== st.mine)).sold = true; // it is not only you who pays drivers
  seatFoe(s, day);
  const ts = runners(s, day); day.teams.forEach((t, i) => { t.next = plan(ts, i, 1, () => rand(s)); });
  st.day = day; day.odds = crowd(s, day);
  s.flags.raceMonth = s.stats.monthsPlayed;
  return day;
}
function seatFoe(s: GameState, d: Day): void {
  delete d.foe; const p = d.nuts ? undefined : nemesisHead(s); if (!p || !inRomeNow(s, p)) return;
  const st = s.circus!, co = d.cheer ? AGAINST[d.cheer] ?? companies(s.year).find((c) => c !== d.cheer) : companies(s.year)[Math.floor(steady(p.id, 'co') * companies(s.year).length)];
  const l = d.teams.map((t, i) => ({ i, d: driver(s, t) })).filter((x) => x.d.co === co && x.d.id !== st.mine).sort((a, b) => b.d.wins - a.d.wins);
  if (l[0]) d.foe = { id: p.id, t: l[0].i };
}
export const foeMan = (s: GameState, d: Day): Person | undefined => (d.foe ? s.people[d.foe.id] : undefined);
/** the team you own a share in, in this race */
export const myTeam = (s: GameState, d: Day): number => d.teams.findIndex((t) => t.who === s.circus!.mine);
/** the best of the teams whose cloth you wear, as the benches see it */
export const cheered = (s: GameState, d: Day): number => { const mine = myTeam(s, d); if (mine >= 0) return mine; let b = -1; d.teams.forEach((t, i) => { if (driver(s, t).co === d.cheer && (b < 0 || d.odds[i] > d.odds[b])) b = i; }); return b; };

/** The cloth, once in a life. */
export function wear(s: GameState, co?: Company): void {
  const d = s.circus!.day!; if (d.phase !== 'cloth') return;
  if (co && isColourCo(co)) { setColour(s, co); d.cheer = co; } else setColour(s, 'none');
  d.phase = 'before'; seatFoe(s, d); d.says = [];
}

// ————— one thing before the race —————
export type Before = 'seen' | 'stables' | 'friend' | 'bribe' | 'wager' | 'back' | 'sit';
export interface Offer { k: Before; name: string; terms: string; odds?: number; why?: string; /** it is done to the team that is chosen */ team?: boolean }
const caesarHere = (s: GameState) => (s.princepsId === s.playerId ? undefined : caesarNow(s));
export const cheerOdds = (s: GameState): number => clamp(0.35 + s.player.popularity / 130, 0.2, 0.95);
export const friendTruth = (s: GameState): number => Math.min(0.92, 0.66 + (player(s).stats.intrigue ?? 0) * 0.02);
const m0 = (d: Day, n: number): string => `${n.toLocaleString('en-US')} ${d.nuts ? 'nuts' : 'den.'}`;
/** The enemy's terms: your man against his, at what the benches think of the two. */
export function wagerOf(s: GameState, d: Day): { stake: number; wins: number } {
  const a = d.odds[cheered(s, d)], b = d.odds[d.foe!.t], stake = d.unit * 2;
  return { stake, wins: Math.max(5, Math.round((stake * clamp(b / Math.max(0.01, a), 0.1, 5)) / 5) * 5) };
}
export function offers(s: GameState, d: Day, t: number): Offer[] {
  const st = s.circus!, man = driver(s, d.teams[t]), out: Offer[] = [], poor = (n: number): string | undefined => (s.player.money < n ? `Costs ${m0(d, n)}` : undefined), f = foeMan(s, d), cz = caesarHere(s);
  if (!d.nuts) out.push({ k: 'seen', name: 'Sit in front, and be seen', terms: `Popularity +2, else −1 and stress +2${cz && d.cheer && d.cheer !== cz.colour ? '. Caesar sees your cloth' : ''}`, odds: cheerOdds(s) });
  out.push({ k: 'stables', name: `See ${man.name}'s horses`, terms: d.nuts ? 'Their wind, the wheels, and his plan' : `${m0(d, d.unit)}: their wind, the wheels, and his plan`, why: d.nuts ? undefined : poor(d.unit), team: true });
  const fr = bestFriend(s); out.push({ k: 'friend', name: fr ? `Ask ${fr.praenomen && fr.praenomen !== player(s).praenomen ? fr.praenomen : fr.nomen} what he has heard` : 'Listen to the benches', terms: 'true. One word, about one team', odds: friendTruth(s) });
  if (!d.nuts && man.id !== st.mine) out.push({ k: 'bribe', name: `Pay ${man.name} to lose`, terms: `Costs ${m0(d, d.unit * 2).replace(/\.$/, '')}. If he talks, popularity −2`, odds: fx.checkChance(s, 'intrigue', 6), why: poor(d.unit * 2), team: true });
  if (f && d.foe && cheered(s, d) >= 0) { const w = wagerOf(s, d); out.push({ k: 'wager', name: `Take ${f.nomen}'s wager`, terms: `${driver(s, d.teams[cheered(s, d)]).name} before ${driver(s, d.teams[d.foe.t]).name}: win ${m0(d, w.wins)}, or lose ${m0(d, w.stake)}`, why: poor(w.stake) }); }
  if (!d.nuts && st.mine === undefined && (!isColourCo(man.co) || man.co === d.cheer)) out.push({ k: 'back', name: `Back ${man.name}`, terms: `${m0(d, BACKING)}: from now on he takes your signals`, why: poor(BACKING), team: true });
  return out;
}
const upper = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
export const windWord = (w: number, lap: number): string => { const x = w - (100 - 12 * lap); return w < 12 ? 'blown' : x > 12 ? 'very fresh' : x > 3 ? 'fresh' : x > -6 ? 'neither fresh nor tired' : x > -16 ? 'tired' : 'nearly blown'; };
export const planWord = (s: GameState, d: Day, p: Plan): string => { const a = p.go === 'hold' ? 'hold them back' : p.go === 'whip' ? 'use the whip' : 'let them run', b = p.post === 'cut' ? 'shave the post' : p.post === 'wide' ? 'swing wide' : p.post === 'foul' && p.at !== undefined ? `drive at ${driver(s, d.teams[p.at]).name}` : ''; return b ? `${a} and ${b}` : a; };
function look(s: GameState, d: Day, t: number): void { const x = d.teams[t]; x.eye = d.lap; x.saw = x.wind; driver(s, x).sure += 2; if (x.wheel === 1) d.says.push('There is a crack in the wheel'); }

/** The one thing he has time for before the gates open. */
export function before(s: GameState, k: Before, t: number): boolean {
  const st = s.circus!, d = st.day!; if (d.phase !== 'before') return false;
  const o = offers(s, d, t).find((x) => x.k === k); if (k !== 'sit' && (!o || o.why)) return false;
  const x = d.teams[t], man = driver(s, x), pay = (n: number) => { if (!d.nuts) { fx.money(s, -n); d.net -= n; } };
  d.says = [];
  if (k === 'seen') {
    d.front = true;
    if (chance(s, o!.odds!)) d.says.push(`They see you, and cheer. ${upper(fx.popularity(s, 2))}`); else d.says.push(`They see you, and hiss. ${fx.popularity(s, -1)}, ${fx.stress(s, 2)}`);
  } else if (k === 'stables') { pay(d.unit); look(s, d, t); man.sure += 1; d.says.unshift(`${man.horse} is ${windWord(x.wind, 0)}`); }
  else if (k === 'friend') {
    const real = chance(s, o!.odds!), l = d.teams.map((y, i) => ({ y, m: driver(s, y), i })).filter((y) => y.m.id !== st.mine);
    const bad = l.find((y) => y.y.sold) ?? l.find((y) => y.y.wheel) ?? l.find((y) => Math.abs(y.y.wind - 100) > 11) ?? l[0], who = real ? bad : pick(s, l.filter((y) => y !== bad));
    const what = real ? (who.y.sold ? 'sold' : who.y.wheel ? 'wheel' : who.y.wind > 111 ? 'fresh' : who.y.wind < 89 ? 'tired' : 'way') : pick(s, ['sold', 'wheel', 'fresh', 'tired']);
    d.says.push(what === 'sold' ? `"${who.m.name} has been paid to lose"` : what === 'wheel' ? `"There is a crack in ${who.m.name}'s wheel"` : what === 'fresh' ? `"${who.m.name}'s horses have never been so fresh"` : what === 'tired' ? `"${who.m.name}'s horses were coughing in the night"` : `"${who.m.name} ${SAY_WAY[who.m.way]}"`);
    if (what === 'way') who.m.sure = Math.max(who.m.sure, KNOWN);
  } else if (k === 'bribe') { pay(d.unit * 2); if (chance(s, o!.odds!)) { x.sold = true; d.says.push(`${man.name} takes the money, and looks at nobody`); } else d.says.push(`He takes the money, and tells everybody. ${fx.popularity(s, -2)}`); }
  else if (k === 'wager') { const w = wagerOf(s, d); d.foe!.wager = w.stake; d.foe!.wins = w.wins; d.says.push(`${shortName(foeMan(s, d)!)} smiles at you across the sand`); }
  else if (k === 'back') { pay(BACKING); st.mine = man.id; man.sure = Math.max(man.sure, KNOWN); if (!d.cheer) d.cheer = man.co; d.says.push(`${man.name} will look to you at every lap`); if (d.foe && d.teams[d.foe.t].who === man.id) seatFoe(s, d); } // he keeps the man he came for, unless that is the man you have bought (R849)
  const ts = runners(s, d); if (x.sold) x.next = plan(ts, t, 1, () => rand(s));
  d.phase = 'run'; d.odds = crowd(s, d);
  return true;
}

// ————— the laps —————
export type Sign = 'hold' | 'cut' | 'foul' | 'whip';
export type Act = { k: 'watch' | 'bet' | 'sell'; t: number } | { k: 'sign'; how: Sign } | { k: 'shout' };
export const held = (d: Day, t: number): { stake: number; back: number } => d.bets.reduce((a, b) => (b.t === t ? { stake: a.stake + b.stake, back: a.back + Math.round(b.stake * b.pays) } : a), { stake: 0, back: 0 });
export const saleOf = (d: Day, t: number): number => Math.round(held(d, t).back * d.odds[t] * SELL);
export function barAct(s: GameState, d: Day, a: Act): string | null {
  if (d.phase !== 'run') return 'Not now';
  if (a.k === 'shout') return null;
  if (a.k === 'sign') { const i = myTeam(s, d); if (i < 0 || d.teams[i].out !== undefined) return 'He is not on the sand'; return a.how === 'foul' && near(runners(s, d), i) === undefined ? 'Nobody is near enough' : a.how === 'whip' && d.teams[i].wind < COST.whip ? 'They have no wind for it' : null; }
  if (d.teams[a.t].out !== undefined && a.k !== 'sell') return 'Not now';
  if (a.k === 'bet') return d.laid >= MARKS ? `${MARKS} marks a day` : !d.nuts && s.player.money < d.unit ? 'You have no money left' : null;
  if (a.k === 'sell') return held(d, a.t).stake ? null : 'You hold nothing on him';
  return null;
}
/** One thing, and then the lap is run. */
export function lapWith(s: GameState, a: Act): boolean {
  const st = s.circus!, d = st.day!; if (barAct(s, d, a)) return false;
  d.says = [];
  const pay = (n: number) => { if (!d.nuts) fx.money(s, n); d.net += n; }, mine = myTeam(s, d);
  if (a.k === 'bet') { d.bets.push({ t: a.t, stake: d.unit, pays: pays(s, d, a.t) }); d.laid++; pay(-d.unit); }
  else if (a.k === 'sell') { pay(saleOf(d, a.t)); d.bets = d.bets.filter((b) => b.t !== a.t); }
  else if (a.k === 'shout') { if (d.shouts < 3) fx.stress(s, -1); d.shouts++; }
  else if (a.k === 'sign') { const p = d.teams[mine].next, foul = a.how === 'foul' ? near(runners(s, d), mine) : undefined; d.teams[mine].next = a.how === 'hold' ? { go: 'hold', post: 'even' } : a.how === 'whip' ? { go: 'whip', post: 'even' } : a.how === 'cut' ? { go: p.go, post: 'cut' } : { go: 'run', post: 'foul', at: foul }; }
  const ts = runners(s, d), wasUp = d.teams.map((t) => t.out === undefined), lead = orderOf(d.teams)[0], wasWheel = d.teams.map((t) => t.wheel); d.lap++;
  lapRun(ts, d.lap, () => rand(s));
  d.teams.forEach((t, i) => { const r = ts[i]; t.x = Math.round(r.x * 100) / 100; t.wind = r.wind; t.wheel = r.wheel; if (wasUp[i]) { t.did = r.did; if (r.hit) t.hit = r.hit; else delete t.hit; } if (r.out !== undefined) t.out = r.out; });
  // what everybody saw
  const name = (i: number) => driver(s, d.teams[i]).name, now = orderOf(d.teams)[0];
  d.teams.forEach((t, i) => { if (t.out === d.lap) d.says.push(`${name(i)} is down at the post, and on his feet`); });
  d.teams.forEach((t, i) => { if (t.hit === 'struck' && t.did?.at !== undefined) d.says.push(`${name(i)} pulls across ${name(t.did.at)}`); if (t.wheel === 2 && wasWheel[i] !== 2 && t.out === undefined) d.says.push(`${name(i)}'s wheel begins to shake`); });
  if (now !== lead && d.lap > 1 && d.teams[lead].out === undefined) d.says.push(`${name(now)} goes past ${name(lead)}`);
  if (d.lap >= LAPS) { finish(s, d); return true; }
  const after = runners(s, d), foeAt = d.foe && d.teams[d.foe.t].out === undefined ? d.foe.t : -1;
  d.teams.forEach((t, i) => { if (t.out === undefined) t.next = plan(after, i, d.lap + 1, () => rand(s)); });
  // the enemy has had a word with his driver about yours
  if (foeAt >= 0 && mine >= 0 && d.teams[mine].out === undefined && d.lap >= 2 && Math.abs(d.teams[foeAt].x - d.teams[mine].x) < REACH && chance(s, 0.4)) d.teams[foeAt].next = { ...d.teams[foeAt].next, post: 'foul', at: mine };
  if (a.k === 'watch' && d.teams[a.t].out === undefined) look(s, d, a.t);
  d.odds = crowd(s, d);
  return true;
}
/** The rest of it without you: nothing more is laid, sold or signalled. */
export function settleRace(s: GameState): void {
  const d = s.circus?.day; if (!d) return;
  if (d.phase === 'cloth') d.phase = 'before'; // the cloth is asked again another day
  if (d.phase === 'before') before(s, 'sit', 0);
  while (d.phase === 'run') lapWith(s, { k: 'shout' });
}

// ————— the end —————
function finish(s: GameState, d: Day): void {
  const st = s.circus!, order = orderOf(d.teams), w = order[0], man = driver(s, d.teams[w]), out: string[] = [], learnt: string[] = [], mine = myTeam(s, d); let calm = -3;
  d.phase = 'over'; d.first = w; man.wins++;
  const back = held(d, w).back; if (back) { if (!d.nuts) fx.money(s, back); d.net += back; }
  const f = foeMan(s, d), me = cheered(s, d);
  if (d.foe && f && me >= 0) {
    const ahead = order.indexOf(me) < order.indexOf(d.foe.t), g = d.foe.wager ?? 0;
    if (g) { const v = ahead ? d.foe.wins! : -g; fx.money(s, v); d.net += v; }
    calm += ahead ? (g ? -3 : -1) : g ? 2 : 0;
  }
  if (d.net && !d.nuts) out.unshift(`${d.net > 0 ? '+' : '−'}${Math.abs(d.net).toLocaleString('en-US')} denarii`);
  out.push(fx.stress(s, calm));
  const co = man.co, won = co === d.cheer;
  if (mine === w) out.push(fx.popularity(s, 2)); else if (won && !d.nuts) out.push(fx.popularity(s, 1));
  const cz = caesarHere(s), pr = s.princepsId ? s.people[s.princepsId] : undefined;
  if (cz && pr && d.front && d.cheer && won) { const v = cz.colour === d.cheer ? 3 : -3; addOpinion(pr, v, v > 0 ? 'you wore his colour, and it won' : 'your colour beat his'); out.push(`${shortName(pr)}'s opinion ${v > 0 ? '+3' : '−3'}`); }
  // what a day teaches: a man seen three times is a man known
  d.teams.forEach((t) => { const m = driver(s, t), was = known(m); m.seen++; m.sure++; if (known(m) && !was) learnt.push(`${m.name} ${SAY_WAY[m.way]}`); });
  // hard falls end some careers: nobody dies under your eyes
  d.teams.forEach((t) => { const m = driver(s, t); if (t.out !== undefined && chance(s, 0.07)) learnt.push(`${m.name} will not drive again`), st.news.push(`!${m.id}`); });
  d.end = { text: fx.join(...out.filter(Boolean)), learnt: learnt.slice(0, 3), order };
  const did = out.filter(Boolean);
  log(s, `The Circus: ${man.name} wins for ${coName(co)}.${did.length ? ` ${fx.join(...did)}` : ''}`, 'info');
}
/** The sand is empty. */
export function closeCircus(s: GameState): void {
  const st = s.circus; if (!st?.day) return;
  const lame = st.news.filter((x) => x.startsWith('!')).map((x) => Number(x.slice(1))); st.news = []; delete st.day;
  for (const id of lame) { const d = st.men.find((x) => x.id === id); if (d) goes(s, st, d, 'has not driven since his fall'); }
}
/** A day left open in a save of another month is over. */
export const staleDay = (s: GameState): boolean => { const d = s.circus?.day; return !!d && (d.y !== s.year || d.m !== s.month); };
/** what stands at the Circus on the map of the city */
export function circusNews(s: GameState): string | undefined {
  if (!plays(s) || s.flags.raceMonth === s.stats.monthsPlayed || age(s, player(s)) < 10) return undefined;
  const mine = s.circus?.men.find((d) => d.id === s.circus!.mine);
  return mine ? `${mine.name} drives today` : greatDay(s) ? 'Eight teams run today' : GREAT.has(s.month) && (s.month !== 6 || s.year > -212) ? 'The games are on, and they race today' : undefined;
}
