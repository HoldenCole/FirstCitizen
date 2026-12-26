// Conquest: the known world (R763). Five or six powers on one map from Britain to Media, and a battle for every country. It is
// the light game beside the ten wars: an army marches next door, fights once, and has the country or has not. Take the seats of
// the others, and keep your own. Every battle is a little war of the usual kind, lent for the day (stage), so
// that whatever a battle, a siege or a sea fight is elsewhere it is here too, by hand or settled. One plain object, with its dice.
// A power whose seat is taken moves it, once: only the second time does it fall (R769).
import { lendWar, type Kind, type Place, type Side, type War, type WarId } from '../../data/conquest';
import { BORDERS, CROSSINGS, eraOf, landIn, COUNTRIES, type Era, type Land, type Power } from '../../data/conquest/orbis';
import { clamp, rand } from '../rng';
import type { GameState } from '../types';
import { overnight } from './after';
import { COST, officer } from './proelium';
import { march, MOURNS, settleFight, storm, STRATS } from './rules';
import { CAP, type Army, type Conquest, type FightKind, type Leader, type Level, type Strat, type Unit } from './state';

export interface Host { id: number; /** whose it is */ p: number; at: string; units: Unit[]; chief: Leader; /** it has marched or fought this turn */ done?: true }
/** What a power is like in this game: dice, and never told. How much it dares, whom it cannot leave alone, and how it likes the sea. */
export interface Mood { bold: number; eye: number; sea: number }
export interface Realm { silver: number; ships: number; built?: number; trick?: Strat; hired: string[]; mood: Mood; /** the turn on which its seat fell, and to whom */ fell?: { turn: number; by: number }; /** it has had its silver this turn */ woke?: true; /** the last turn on which it lost a whole army: no new one for two turns, while it has another (rules.ts MOURNS) */ lost?: number; /** where its seat is now, if not where it was */ seat?: string; /** the turn on which it had to move it: the next one that is taken is the last */ moved?: number }
export interface Told { turn: number; p: number; at: string; from?: string; kind: 'march' | 'take' | 'hold' | 'fall' | 'word'; text: string; good?: boolean }
export interface Day { w: War; c: Conquest; a: number; d?: number; /** the men of the country, called together for the day */ levy?: true; from: string; to: string; ap: number; dp: number; kind: FightKind }
export interface Orbis {
  v: 1; era: string; seed: number; rng: number; me: number; level: Level; turn: number; /** -1 is nobody */ owner: Record<string, number>; garr: Record<string, number>; realms: Realm[]; hosts: Host[]; next: number;
  phase: 'mine' | 'theirs' | 'over'; queue: number[]; won?: boolean; /** countries that were taken lately, and the turn from which they pay */ raw?: Record<string, number>; fight?: Day; news: Told[]; tally: { won: number; lost: number; taken: number; seats: number; bands: number };
}

export const dice = (o: { rng: number }): GameState => o as unknown as GameState;
export const era = (o: Orbis): Era => eraOf(o.era);
export const power = (o: Orbis, p: number): Power => era(o).powers[p];
const LAND = new Map<string, Land>();
export function land(o: { era: string }, k: string): Land { const id = `${o.era}.${k}`; let l = LAND.get(id); if (!l) { l = landIn(eraOf(o.era), k); LAND.set(id, l); } return l; }
export const KEYS = Object.keys(COUNTRIES);
const NEAR: Record<string, { to: string; sea: boolean }[]> = Object.fromEntries(KEYS.map((k) => [k, []]));
for (const [l, sea] of [[BORDERS, false], [CROSSINGS, true]] as const) for (const [a, b] of l) { NEAR[a].push({ to: b, sea }); NEAR[b].push({ to: a, sea }); }
export const beside = (k: string): readonly { to: string; sea: boolean }[] => NEAR[k];
/** Where a power is ruled from. */
export const seatOf = (o: Orbis, p: number): string => o.realms[p]?.seat ?? power(o, p).seat;
export const landsOf = (o: Orbis, p: number): string[] => KEYS.filter((k) => o.owner[k] === p);
export const hostAt = (o: Orbis, k: string): Host | undefined => o.hosts.find((h) => h.at === k);
export const hostsOf = (o: Orbis, p: number): Host[] => o.hosts.filter((h) => h.p === p);
export const alive = (o: Orbis): number[] => o.realms.flatMap((r, i) => (r.fell ? [] : [i]));
export const gives = (o: Orbis, p: number, b: Land['gives']): boolean => landsOf(o, p).some((k) => land(o, k).gives === b);
export const townOf = (l: Land): string => l.town ?? l.name;
/** Men on the walls, and men of the country who come out where there are none. */
export const FULL = { seat: 8, walls: 6, open: 5 } as const;
export const fullAt = (o: Orbis, k: string): number => (o.realms.some((q, i) => !q.fell && seatOf(o, i) === k) ? FULL.seat : land(o, k).walls ? FULL.walls : FULL.open);
/** The seats that still stand. */
export const seatsNow = (o: Orbis): Set<string> => new Set(alive(o).map((p) => seatOf(o, p)));
const band = (k: Kind, men = 100): Unit => ({ k, men, vet: 0 });

export function newOrbis(id: string, me: number, level: Level, seed: number): Orbis {
  const e = eraOf(id), o: Orbis = { v: 1, era: e.id, seed, rng: seed | 0, me, level, turn: 1, owner: {}, garr: {}, realms: [], hosts: [], next: 1, phase: 'mine', queue: [], news: [], tally: { won: 0, lost: 0, taken: 0, seats: 0, bands: 0 } };
  for (const k of KEYS) { o.owner[k] = e.powers.findIndex((q) => q.lands.includes(k)); o.garr[k] = o.owner[k] < 0 ? (land(o, k).walls ? 3 : 5) + Math.floor(rand(dice(o)) * 3) + (land(o, k).worth > 1 ? 1 : 0) : land(o, k).walls ? 4 : 3; }
  e.powers.forEach((q, i) => {
    o.garr[q.seat] = 7;
    const others = e.powers.flatMap((_x, j) => (j === i ? [] : [j])), r: Realm = { silver: q.silver + Math.floor(rand(dice(o)) * 3) - 1, ships: q.ships, hired: [q.general.name], mood: { bold: rand(dice(o)), eye: others[Math.floor(rand(dice(o)) * others.length)], sea: rand(dice(o)) } };
    o.realms.push(r);
    o.hosts.push({ id: o.next++, p: i, at: q.seat, units: q.men.flatMap(([k, n]) => Array.from({ length: n }, () => band(k))).slice(0, CAP), chief: { name: q.general.name, gift: q.general.gift, health: 100, general: true } });
  });
  return o;
}

// —— silver ——
export const besieged = (o: Orbis, k: string): boolean => o.hosts.some((h) => h.at === k && h.p !== o.owner[k]);
export const worthOf = (o: Orbis, p: number): number => landsOf(o, p).filter((k) => !besieged(o, k) && (o.raw?.[k] ?? 0) <= o.turn).reduce((n, k) => n + land(o, k).worth, 0);
export const bandsOf = (o: Orbis, p: number): number => hostsOf(o, p).reduce((n, h) => n + h.units.length, 0);
/** Bands that cost nothing beside their price; every two more want a silver a turn. */
export const KEPT = 8;
export function income(o: Orbis, p: number): number {
  const mines = landsOf(o, p).filter((k) => land(o, k).gives === 'mines').length, hand = p === o.me ? 0 : o.level === 'easy' ? -1 : o.level === 'hard' ? 2 : 0;
  return Math.max(1, 2 + Math.floor(worthOf(o, p) / 2) + mines + hand - Math.floor(Math.max(0, bandsOf(o, p) - KEPT) / 2));
}
export type Buy = { what: 'band'; kind: Kind } | { what: 'fill' } | { what: 'ship' } | { what: 'host'; at: string } | { what: 'trick'; trick: Strat } | { what: 'walls'; at: string };
export const TRICKS: Strat[] = ['ambush', 'gate', 'fresh', 'omen'];
export const missing = (h: Host): number => h.units.reduce((n, u) => n + 100 - u.men, 0);
export function priceOf(o: Orbis, p: number, b: Buy, h?: Host): number {
  switch (b.what) {
    case 'band': return COST[b.kind] - ((b.kind === 'horse' && gives(o, p, 'stud')) || (b.kind === 'light' && gives(o, p, 'archers')) || (b.kind === 'foot' && gives(o, p, 'recruits')) ? 1 : 0);
    case 'fill': return h ? Math.ceil(missing(h) / (gives(o, p, 'arms') ? 90 : 45)) : 0;
    case 'ship': return (gives(o, p, 'docks') ? 2 : 3) + Math.max(0, o.realms[p].ships - Math.max(0, ...alive(o).filter((x) => x !== p).map((x) => o.realms[x].ships))); /* the further ahead, the dearer */ case 'host': return 8; case 'trick': return STRATS[b.trick]; default: return 2;
  }
}
/** An army for the first four countries, and one more for every four after them. */
export const mostHosts = (o: Orbis, p: number): number => Math.min(3, 1 + Math.floor(landsOf(o, p).length / 5));
export const MOST_SHIPS = 9;
export function whyNot(o: Orbis, p: number, b: Buy, h?: Host): string | undefined {
  const q = power(o, p), r = o.realms[p]; if (p === o.me && (o.phase !== 'mine' || o.fight)) return 'Not now';
  if ((b.what === 'band' || b.what === 'fill') && (!h || o.owner[h.at] !== p)) return 'Only in a country of your own';
  if (b.what === 'band') { if (!q.units[b.kind]) return 'You have none'; if (h!.units.length >= CAP) return 'The army is full'; if (b.kind === 'light' && h!.units.filter((u) => u.k === 'light').length >= 3) return 'Three are enough'; if (b.kind === 'beasts' && h!.units.filter((u) => u.k === 'beasts').length >= 2) return 'Two are enough'; }
  if (b.what === 'fill' && !missing(h!)) return 'No man is missing';
  if (b.what === 'ship') { if (!landsOf(o, p).some((k) => land(o, k).port)) return 'You have no port'; if (r.ships >= MOST_SHIPS) return 'The docks are full'; if ((r.built ?? 0) >= 2) return 'Two in a turn'; }
  if (b.what === 'host') { if (r.lost !== undefined && o.turn - r.lost <= MOURNS && hostsOf(o, p).length) return `An army was lost: no new one before turn ${r.lost + MOURNS + 1}`; if (hostsOf(o, p).length >= mostHosts(o, p)) return mostHosts(o, p) > 2 ? 'Three armies are the most' : `It wants ${landsOf(o, p).length < 5 ? 5 : 10} countries`; if (o.owner[b.at] !== p || hostAt(o, b.at)) return 'Not there'; }
  if (b.what === 'trick' && r.trick) return 'One at a time';
  if (b.what === 'walls' && besieged(o, b.at)) return 'Nobody gets in: it is besieged'; if (b.what === 'walls' && (o.owner[b.at] !== p || o.garr[b.at] >= fullAt(o, b.at))) return 'They are full';
  return priceOf(o, p, b, h) > r.silver ? 'Not enough silver' : undefined;
}
export function buy(o: Orbis, p: number, b: Buy, h?: Host): boolean {
  if (whyNot(o, p, b, h)) return false; const r = o.realms[p]; r.silver -= priceOf(o, p, b, h);
  if (b.what === 'band') h!.units.push(band(b.kind)); else if (b.what === 'fill') for (const u of h!.units) { if (u.men < 45 && u.vet) u.vet--; u.men = 100; }
  else if (b.what === 'ship') { r.ships++; r.built = (r.built ?? 0) + 1; } else if (b.what === 'trick') r.trick = b.trick; else if (b.what === 'walls') o.garr[b.at]++;
  else { const x = nextMan(o, p); o.hosts.push({ id: o.next++, p, at: b.at, units: [band('foot'), band('foot')], chief: x, done: true }); }
  return true;
}
/** The next officer who has a name, or one without. */
function nextMan(o: Orbis, p: number): Leader { const q = power(o, p), r = o.realms[p], x = q.chiefs.find((y) => !r.hired.includes(y.name)); if (x) r.hired.push(x.name); return x ? { name: x.name, gift: x.gift, health: 100 } : { name: officer(q.look, o.seed + p, o.hosts.map((h) => h.chief.name), q.minor.replace(/^a /, 'A ')), health: 100 }; }

// —— the march ——
export type Way = 'move' | 'sit' | 'storm' | 'attack' | 'land';
/** The ships of the other power lie on the road: it has more of them, and the shore is its own. */
export const barred = (o: Orbis, p: number, to: string): boolean => { const q = o.owner[to]; return q >= 0 && q !== p && o.realms[q].ships > o.realms[p].ships; };
export const ladders = (o: Orbis, p: number): boolean => o.realms[p].trick === 'gate' || gives(o, p, 'engineers');
export function wayTo(o: Orbis, h: Host, to: string): Way | undefined {
  if (h.done || o.realms[h.p].fell) return undefined;
  if (to === h.at) return o.owner[to] !== h.p ? 'storm' : undefined;
  const n = NEAR[h.at].find((x) => x.to === to), y = hostAt(o, to); if (!n || y?.p === h.p) return undefined;
  if (o.owner[to] === h.p && !y) return 'move';
  if (n.sea && barred(o, h.p, to)) return 'land';
  // walls are looked at from outside first: ladders take a turn, unless somebody inside has been paid, or there are engineers
  return !y && land(o, to).walls && !ladders(o, h.p) ? 'sit' : 'attack';
}
export const waysOf = (o: Orbis, h: Host): { to: string; way: Way }[] => [h.at, ...NEAR[h.at].map((n) => n.to)].flatMap((to) => { const way = wayTo(o, h, to); return way ? [{ to, way }] : []; });

// —— a day ——
const hash = (...l: (number | string)[]): number => { let x = 0x811c9dc5; for (const q of l.join('.')) x = Math.imul(x ^ q.charCodeAt(0), 16777619); return x | 0; };
const SEASON = [2, 5, 8, 11];
/** The month in which a turn begins, counted without a gap at the year 1. */
const monthOf = (o: Orbis): number => { const y = era(o).year; return (y < 0 ? y + 1 : y) * 12 + SEASON[(o.turn - 1) % 4] + 12 * Math.floor((o.turn - 1) / 4); };
export const yearOf = (o: Orbis): number => { const y = Math.floor(monthOf(o) / 12); return y > 0 ? y : y - 1; };
export const seasonOf = (o: Orbis): string => ['Spring', 'Summer', 'Autumn', 'Winter'][(o.turn - 1) % 4];
export const sideFor = (q: Power): Side => ({ name: q.name, people: q.people, colour: q.colour, dark: q.dark, look: q.look, ...(q.folk ? { folk: q.folk } : {}), style: q.style, general: q.general, chiefs: q.chiefs, armies: [], silver: 0, ships: 0, units: q.units, minor: q.minor, say: q.say });
const copy = (l: readonly Unit[]): Unit[] => l.map((u) => ({ ...u }));
const REAR = (o: Orbis, p: number, k: string, not?: string): string | undefined => NEAR[k].filter((n) => n.to !== not && o.owner[n.to] === p && !hostAt(o, n.to)).sort((a, b) => Number(a.sea) - Number(b.sea) || land(o, b.to).worth - land(o, a.to).worth)[0]?.to;
/** The little war of one day: the country, where the army came from, and where a beaten defender can go. Nothing of `o` is changed. */
export function stage(o: Orbis, h: Host, to: string, id = 'o-odds'): Day | undefined {
  const way = wayTo(o, h, to); if (!way || way === 'move' || way === 'sit') return undefined;
  const dp = o.owner[to], y = o.hosts.find((x) => x.at === to && x !== h && x.p !== h.p), foe = y?.p ?? (dp === h.p ? -1 : dp), whose: 0 | 1 | 2 = dp === h.p ? 0 : dp >= 0 && dp === foe ? 1 : 2, l = land(o, to), back = to === h.at ? REAR(o, h.p, to) : h.at, rear = foe >= 0 ? REAR(o, foe, to, h.at) : undefined;
  const spot = (k: string, of: 0 | 1 | 2, rank: 'open' | 'walls' = 'open'): Place => { const x = land(o, k); return { name: townOf(x), at: x.at, rank, worth: 1, ground: x.ground, of, ...(x.port ? { port: true as const } : {}), ...(x.dry ? { dry: true as const } : {}) }; };
  const seat = (of: 0 | 1, p: number): Place => ({ name: '', at: [0, 0], rank: 'seat', worth: 0, ground: 'plain', of, ...(p >= 0 && gives(o, p, 'engineers') ? { gives: 'engineers' as const } : {}) });
  const levied = whose === 1 && !l.walls && !y, sides: [Side, Side] = [sideFor(power(o, h.p)), foe >= 0 ? sideFor(power(o, foe)) : { ...sideFor(power(o, h.p === 0 ? 1 : 0)), name: l.folk, colour: '#6b6255', dark: '#b7ab98', look: l.look, style: l.style }];
  const places: Record<string, Place> = { here: { ...spot(to, whose, l.walls ? 'walls' : 'open'), folk: l.folk, look: l.look, style: l.style }, ...(back ? { back: spot(back, 0) } : {}), ...(rear ? { rear: spot(rear, 1) } : {}), s0: seat(0, h.p), s1: seat(1, foe) };
  const sea = to !== h.at && NEAR[h.at].find((n) => n.to === to)?.sea, roads: [string, string][] = [...(back && !sea ? [['back', 'here'] as [string, string]] : []), ...(rear ? [['rear', 'here'] as [string, string]] : [])];
  const w: War = { id: id as WarId, name: l.name, year: yearOf(o), season: 0, of: 99, frame: [0, 0, 1, 1], age: era(o).age, sides, places, roads, lanes: back && sea ? [['back', 'here']] : [], third: '', weaker: 0, bare: [], passes: [], months: { at: monthOf(o) - (sea && o.turn % 4 === 0 ? 3 : 0) /* a crossing waits for a fair wind: no winter gale blows it home */, turn: 1, per: 3 } };
  lendWar(w);
  const mine = foe === o.me, c = { v: 1, war: w.id, seed: hash(o.seed, o.turn, h.id, to) & 0x7fffffff, rng: hash(o.seed, o.turn, h.id, to, 'd'), me: mine ? 1 : 0, level: h.p === o.me || mine ? o.level : 'even', turn: 1, of: 99, towns: {}, armies: [], next: 1000, silver: [0, 0], ships: [o.realms[h.p].ships, foe >= 0 ? o.realms[foe].ships : 0], strat: [o.realms[h.p].trick, foe >= 0 ? o.realms[foe].trick : undefined], hired: [], sent: [false, false], ill: [0, 0], phase: mine ? 'his' : 'mine', queue: [], plan: [], news: [], tally: { turns: 0, won: 0, lost: 0, bands: 0, hisBands: 0, taken: 0, line: 0 } } as Conquest;
  for (const [k, p] of Object.entries(places)) c.towns[k] = { owner: p.of, garr: k === 'here' ? o.garr[to] : 0 };
  if (levied) c.towns.here.garr = 0;
  const put = (x: Host, side: 0 | 1, at: string): Army => { const a: Army = { id: x.id, side, at, units: copy(x.units), chief: { ...x.chief }, steps: 1 }; c.armies.push(a); return a; };
  const a = put(h, 0, to === h.at || !back ? 'here' : 'back'), LEVY = 900; let d: number | undefined;
  if (y) { d = y.id; put(y, 1, 'here'); } else if (levied) { d = LEVY; put({ id: LEVY, p: dp, at: to, units: Array.from({ length: Math.max(1, o.garr[to]) }, () => band('foot', 85)), chief: { name: `The men of ${townOf(l).replace(/^The /, 'the ')}`, health: 100 } }, 1, 'here').home = true; }
  // somebody is always at home, or one lost battle would be a lost war
  for (const side of [0, 1] as const) c.armies.push({ id: 990 + side, side, at: `s${side}`, units: [band('foot')], chief: { name: '', health: 100 }, steps: 0 });
  if (a.at === 'here') { if (y || !l.walls) return undefined; storm(c, a); }
  else { march(c, a, 'here'); if (!c.fight && a.camped) { delete a.camped; delete a.struck; storm(c, a); } }
  if (!c.fight) return undefined;
  return { w, c, a: h.id, ...(d !== undefined ? { d } : {}), ...(levied ? { levy: true as const } : {}), from: h.at, to, ap: h.p, dp: foe, kind: c.fight.kind };
}
/** The chance of the one who goes there, as the staff see it; nothing where nobody stands in the way. */
export function oddsOf(o: Orbis, h: Host, to: string): number | undefined { const d = stage(o, h, to); return d?.c.fight && (d.c.me === 0 ? d.c.fight.p : 1 - d.c.fight.p); }

const tell = (o: Orbis, t: Omit<Told, 'turn'>): void => { o.news.push({ turn: o.turn, ...t }); if (o.news.length > 60) o.news.shift(); };
/** "The Goths move", and Rome moves. */
export const many = (n: string): boolean => /^The (?:.*s|Belgae)$| and /.test(n);
/** A name in the middle of a sentence. */
export const midOf = (o: Orbis, p: number): string => nameOf(o, p).replace(/^The /, 'the ');
export const nameOf = (o: Orbis, p: number): string => power(o, p).name;
/** An army goes next door. A battle that touches the player waits for him in `fight`; any other is fought at once. */
/** A march at home is taken back, as long as he has done nothing else. */
export function unmarch(o: Orbis, h: Host, from: string): boolean { if (o.phase !== 'mine' || o.fight || !h.done || o.owner[from] !== h.p || hostAt(o, from) || !NEAR[from].some((n) => n.to === h.at)) return false; h.at = from; delete h.done; return true; }
export function go(o: Orbis, h: Host, to: string): boolean {
  const way = wayTo(o, h, to); if (!way || o.fight || o.phase === 'over') return false;
  if (way === 'move') { h.at = to; h.done = true; return true; }
  if (way === 'sit') { const from = h.at; h.at = to; h.done = true; tell(o, { p: h.p, at: to, from, kind: 'march', text: `${h.chief.name} stands before ${townOf(land(o, to))}`, ...(o.owner[to] === o.me ? { good: false } : {}) }); return true; }
  const d = stage(o, h, to, 'o-day'); if (!d) return false; h.done = true; o.fight = d;
  if (h.p !== o.me && d.dp !== o.me) for (let i = 0; o.fight; i++) { if (i > 8) { delete o.fight; break; } if (o.fight.c.fight) settleFight(o.fight.c); evening(o); }
  return true;
}
/** After every battle of the day: does it go on, and if not, what has come of it. */
export function evening(o: Orbis): void {
  const d = o.fight; if (!d || d.c.fight) return; const { c } = d; if (c.off) { delete o.fight; return; } /* he thought better of it: nothing has happened, and the army has had its turn */ overnight(c); if (c.fight) return;
  const h = o.hosts.find((x) => x.id === d.a)!, y = d.d === undefined || d.levy ? undefined : o.hosts.find((x) => x.id === d.d), a = c.armies.find((x) => x.id === d.a), b = d.d === undefined ? undefined : c.armies.find((x) => x.id === d.d), ra = o.realms[d.ap], rd = d.dp >= 0 ? o.realms[d.dp] : undefined;
  ra.silver += c.silver[0]; ra.ships = c.ships[0]; ra.trick = c.strat[0]; if (!ra.trick) delete ra.trick; if (rd) { rd.silver = Math.max(0, rd.silver + c.silver[1]); rd.ships = c.ships[1]; rd.trick = c.strat[1]; if (!rd.trick) delete rd.trick; }
  const back = (x: Host, from: Army): void => { x.units = copy(from.units); const { name, gift, health, general, knows, wins } = from.chief; x.chief = { name, health, ...(gift ? { gift } : {}), ...(general ? { general } : {}), ...(knows ? { knows } : {}), ...(wins ? { wins } : {}) }; };
  const taken = c.towns.here.owner === 0 && o.owner[d.to] !== d.ap, l = land(o, d.to), mineIn = d.ap === o.me || d.dp === o.me, won = taken || a?.at === 'here', relief = o.owner[d.to] === d.ap;
  delete o.fight; o.tally.bands += mineIn ? c.tally.bands : 0;
  if (a) { back(h, a); h.at = a.at === 'here' ? d.to : a.at === 'back' ? (d.from === d.to ? REAR(o, d.ap, d.to) ?? d.from : d.from) : d.from; } else { o.hosts = o.hosts.filter((x) => x !== h); ra.lost = o.turn; }
  if (y) { if (b) { back(y, b); if (b.at === 'rear') y.at = REAR(o, d.dp, d.to, d.from) ?? y.at; } else { o.hosts = o.hosts.filter((x) => x !== y); if (rd) rd.lost = o.turn; } }
  if (mineIn) o.tally[won === (d.ap === o.me) ? 'won' : 'lost']++;
  if (taken) seize(o, d.ap, d.to, d.from);
  else { o.garr[d.to] = d.levy ? Math.max(1, b?.units.length ?? 1) : Math.max(y ? 0 : 1, c.towns.here.garr); tell(o, { p: d.ap, at: d.to, from: d.from, kind: 'hold', text: won && relief ? `${h.chief.name} drives ${midOf(o, d.dp)} from ${townOf(l) === nameOf(o, d.dp) ? 'its own walls' : townOf(l)}` : won ? `${h.chief.name} stands before ${townOf(l)}` : /* he came to relieve a town of his own, and could not: "Carthage holds against Carthage" (R789b) */ relief && y ? `${y.chief.name} still stands before ${townOf(l)}` : `${l.name} ${many(l.name) ? 'hold' : 'holds'} against ${l.name === nameOf(o, d.ap) ? 'its old masters' : midOf(o, d.ap)}`, ...(mineIn ? { good: won === (d.ap === o.me) } : {}) }); }
}
/** A country has a new master; and with a seat goes all that obeyed it. */
function seize(o: Orbis, p: number, k: string, from?: string): void {
  const was = o.owner[k]; o.owner[k] = p; o.garr[k] = 1; (o.raw ??= {})[k] = o.turn + 3; if (p === o.me) o.tally.taken++;
  tell(o, { p, at: k, ...(from ? { from } : {}), kind: 'take', text: `${nameOf(o, p)} ${verb(o, p, 'take')} ${land(o, k).name === nameOf(o, p) ? `back ${many(nameOf(o, p)) ? 'their' : 'its'} own country` : land(o, k).name.replace(/^The /, 'the ')}`, ...(p === o.me || was === o.me ? { good: p === o.me } : {}) });
  const s = o.realms.findIndex((q, i) => !q.fell && i !== p && seatOf(o, i) === k); if (s >= 0 && !flee(o, s, p)) fall(o, s, p);
  // who has his old home again rules from it
  if (o.realms[p].seat && power(o, p).seat === k) delete o.realms[p].seat;
}
/** Where a power would go if its seat were taken now: its own countries first, then walls, then the rich ones. */
export function refuge(o: Orbis, p: number): string | undefined {
  if (o.realms[p].moved) return undefined; const v = (k: string): number => (own(o, p, k) ? 8 : 0) + (land(o, k).walls ? 4 : 0) + land(o, k).worth + (hostAt(o, k)?.p === p ? 3 : 0);
  return landsOf(o, p).filter((k) => k !== seatOf(o, p) && !besieged(o, k)).sort((a, b) => v(b) - v(a) || (a < b ? -1 : 1))[0];
}
/** The seat is taken, and half the silver with it: whoever has somewhere to go goes there, once. */
function flee(o: Orbis, p: number, by: number): boolean {
  const to = refuge(o, p), r = o.realms[p]; if (!to) return false; const loot = Math.floor(r.silver / 2); o.realms[by].silver += loot; r.silver -= loot; r.seat = to; r.moved = o.turn; o.garr[to] = Math.max(o.garr[to], land(o, to).walls ? 5 : 4); if (by === o.me) o.tally.seats++;
  tell(o, { p, at: to, kind: 'word', text: `${nameOf(o, p)} ${verb(o, p, 'fight')} on from ${townOf(land(o, to)).replace(/^The /, 'the ')}`, ...(p === o.me ? { good: false } : {}) }); return true;
}
const verb = (o: Orbis, p: number, v: string): string => (many(nameOf(o, p)) ? v : `${v}s`);
/** The seat is taken: whatever obeyed it obeys nobody. */
export function fall(o: Orbis, p: number, by: number): void {
  const r = o.realms[p]; r.fell = { turn: o.turn, by }; const loot = Math.floor(r.silver / 2); o.realms[by].silver += loot; r.silver = 0;
  o.hosts = o.hosts.filter((h) => h.p !== p); for (const k of landsOf(o, p)) { o.owner[k] = -1; o.garr[k] = Math.max(land(o, k).walls ? 3 : 4, o.garr[k]); } o.queue = o.queue.filter((q) => q !== p); if (by === o.me) o.tally.seats++;
  tell(o, { p, at: seatOf(o, p), kind: 'fall', text: `${nameOf(o, p)} ${verb(o, p, 'fall')}`, good: p !== o.me });
  if (p === o.me) over(o, false); else if (alive(o).length === 1) over(o, true);
}
export function over(o: Orbis, won: boolean): void { o.phase = 'over'; o.won = won; o.queue = []; delete o.fight; }

/** Its own from the beginning. */
const own = (o: Orbis, p: number, k: string): boolean => power(o, p).lands.includes(k);
/** For every country over six, the chance in a turn that one with a single band in it throws its masters out. */
export const RISE = 0.012;
/** What a power finds when its turn begins: silver, its stragglers, and another band on the walls that want one. */
export function wake(o: Orbis, p: number): void {
  const r = o.realms[p]; r.silver += income(o, p); delete r.built; const mend = gives(o, p, 'corn') ? 14 : 7;
  for (const h of hostsOf(o, p)) { delete h.done; if (o.owner[h.at] === p) { for (const u of h.units) u.men = Math.min(100, u.men + mend); h.chief.health = Math.min(100, h.chief.health + 20); } }
  // who sits before walls has their bread: a band goes in a turn, and the last of them opens
  for (const h of hostsOf(o, p)) if (o.owner[h.at] !== p && --o.garr[h.at] <= 0) seize(o, p, h.at);
  for (const k of landsOf(o, p)) if (!besieged(o, k) && own(o, p, k) && o.garr[k] < (land(o, k).walls ? 5 : 3) && (o.turn + k.length) % 2 === 0) o.garr[k]++;
  // a country that was somebody else's and has one band in it remembers that
  for (const k of landsOf(o, p)) if (!own(o, p, k) && o.garr[k] < 2 && !hostAt(o, k) && rand(dice(o)) < RISE * Math.max(0, landsOf(o, p).length - 6)) { o.owner[k] = -1; o.garr[k] = 4; tell(o, { p, at: k, kind: 'word', text: `${land(o, k).name} ${many(land(o, k).name) ? 'rise' : 'rises'} against ${midOf(o, p)}`, ...(p === o.me ? { good: false } : {}) }); }
  // a power that has lost its last army calls up what it has
  if (!hostsOf(o, p).length) { const s = seatOf(o, p); if (!hostAt(o, s)) { const x = nextMan(o, p); o.hosts.push({ id: o.next++, p, at: s, units: [band('foot', 85), band('foot', 85), band('foot', 85)], chief: x }); } }
}
/** The player has done what he wanted to: the others move, in an order that the dice give. */
export function endTurn(o: Orbis): void {
  if (o.phase !== 'mine' || o.fight) return; o.phase = 'theirs'; o.queue = alive(o).filter((p) => p !== o.me); for (let i = o.queue.length - 1; i > 0; i--) { const j = Math.floor(rand(dice(o)) * (i + 1)); [o.queue[i], o.queue[j]] = [o.queue[j], o.queue[i]]; } for (const p of o.queue) delete o.realms[p].woke;
}
export function newTurn(o: Orbis): void { o.turn++; o.phase = 'mine'; wake(o, o.me); }

/** One that comes from the shelf. */
/** A garrison of the player's with no army beside it, whose day is as good as decided: nobody is called to watch it (ui/conquestOrbis.tsx). */
export function decided(o: Orbis): boolean {
  let any = false;
  for (let i = 0; i < 4 && o.phase === 'theirs' && o.fight?.c.fight && o.fight.dp === o.me && (o.fight.d === undefined || o.fight.levy) && (o.fight.c.fight.p <= 0.08 || o.fight.c.fight.p >= 0.95); i++) { settleFight(o.fight.c); evening(o); any = true; }
  return any;
}
export function goodOrbis(x: unknown): x is Orbis {
  const o = x as Orbis; if (!o || o.v !== 1 || typeof o.rng !== 'number' || !Number.isInteger(o.turn) || !Array.isArray(o.realms) || !Array.isArray(o.hosts) || !Array.isArray(o.news) || !Array.isArray(o.queue)) return false; const n = eraOf(o.era);
  if (n.id !== o.era || o.realms.length !== n.powers.length || !n.powers[o.me] || KEYS.some((k) => !Number.isInteger(o.owner?.[k]) || o.owner[k] < -1 || o.owner[k] >= n.powers.length || typeof o.garr?.[k] !== 'number') || o.realms.some((q) => q.seat !== undefined && !COUNTRIES[q.seat]) || o.hosts.some((h) => !COUNTRIES[h.at] || !n.powers[h.p] || !Array.isArray(h.units))) return false;
  if (o.fight) { if (!o.fight.w?.places?.here || o.fight.c?.war !== o.fight.w.id) return false; lendWar(o.fight.w); } return true;
}
export const share = (o: Orbis, p: number): number => clamp(landsOf(o, p).length / KEYS.length, 0, 1);
/** What the player has to know before he moves again: what he lost since his last turn, and who stands close to his seat. Never
 *  what anyone means to do. */
export function tidings(o: Orbis): string[] {
  const seat = seatOf(o, o.me), at = hostAt(o, seat), bad = o.news.filter((x) => x.good === false && x.turn >= o.turn - 1 && (x.kind === 'take' || x.kind === 'word' || (x.kind === 'march' && besieged(o, x.at) && o.owner[x.at] === o.me))).map((x) => x.text);
  const near = beside(seat).flatMap((n) => { const h = hostAt(o, n.to); return h && h.p !== o.me && h.units.length > 2 ? [h] : []; }).sort((a, b) => b.units.length - a.units.length)[0];
  return [...new Set([...bad.slice(-3), ...(near && !(at && at.p !== o.me) ? [`${near.chief.name} is a march from ${townOf(land(o, seat)).replace(/^The /, 'the ')}`] : [])])];
}
