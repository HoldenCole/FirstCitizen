// A war of a life on the map of Conquest (R742). A man who commands a war may fight it on the map instead of month by month:
// his legions, his officers and his enemy go out to it, and after every turn the state of the map is written back into the
// campaign that the rest of the engine knows (military.ts, campaign.ts): the war's progress, the men in each legion, his wounds.
// So a war that ends in any ordinary way while he is on the map, by its date, a successor or his death, ends as it stands.
//
// The map is never the better bargain. What a victory or a defeat is worth is told by military.ts fightBattle and nowhere else, and
// a victory counts only when it has carried the war further than it ever was: ground lost and won again pays nothing. The enemy's
// numbers come from the same odds that the battle scene would show (tests/r742.test.ts measures both ways of one war).
//
// The state is GameState.vita, plain and optional: no bot and no older save has it, and nothing here is called without it.
import { TWISTS } from './twists';
import { lendWar, warOf, WARS, type Chief, type Gift, type Kind, type Place, type Side, type War as WarMap, type WarId } from '../../data/conquest';
import { theatreFor, type Theatre } from '../../data/conquest/theatres';
import { ducesOf } from '../../data/conquest/duces';
import type { GameState, Legion, Person, War } from '../types';
import { ensureRoster, syncLegions } from '../campaign';
import { killPerson, playerDies } from '../family';
import { histWarOf } from '../histwars';
import { battleOdds, endWar, fightBattle, recordOf } from '../military';
import { provinceWarHeld } from '../historyLock';
import * as fx from '../effects';
import { heldByRising } from '../provstate';
import { clamp, rand } from '../rng';
import { foeLook, type FoeLook } from '../stage';
import { absMonth } from '../courts';
import { menGoHome } from '../commilitonesState';
import { addOpinion, addYears, age, log, player, shortName, stat } from '../util';
import type { Style } from '../acies';
import { overnight } from './after';
import { foretell, handOver, hisStep } from './foe';
import { quitRank } from './rank';
import { newConquest, seatOf, settleFight, toWin } from './rules';
import { ownColumn, TERM } from './legatus';
import { armiesOf, armyAt, CAP, held, green, hisOwn, near, placeOf, type Conquest, type Unit } from './state';

export interface Vita {
  v: 1;
  /** the war of the life, and who fights it */
  war: string; who: string;
  /** the map, his own copy: with his name on it, and the enemy as he is */
  map: WarMap; c: Conquest;
  /** the month it was opened, how many months a turn takes, and the months of the last turn that have still to pass */
  from: number; per: number; owe: number;
  /** the last turn that was written back, and the months that went by at home without one */
  turn: number; idle: number;
  /** how the war stood when it was opened, and the furthest it has been: a victory is paid once for the same ground */
  start: number; high: number; paid: number;
  /** what has been written back: battles won and lost, and the general's own body */
  won: number; lost: number; health: number;
  /** men in each legion (by its id) when it went out, and how many bands it is on the map */
  legions: { id: string; tag: string; was: number; bands: number }[];
  /** who leads each army, for the day one of them falls */
  chiefs: Record<string, string>; led: Record<string, string>;
  /** what the enemy cannot gather in a turn, being one people and not a kingdom of Conquest's */
  thin: number;
  /** the part of a victory's plunder that comes to him here */
  share: number;
  /** what the war has brought him so far, as the ordinary battles counted it: standing, plunder, and those who fell under him */
  glory: number; loot: number; fallen: string[];
  /** silver sent from his own chest */
  sent: number; sentAt?: number;
  /** he serves on another man's staff and leads one column (R801): under whom, whether the war is free of history's hand, the standing it has paid him, and the wishes of the general that have been counted */
  staff?: { gov: string; free: boolean; paid: number; kept: number; failed: number };
}

/** A turn on the map is two months of the life: a war fought there takes about as long as one fought month by month. */
export const PER = 2;
/** The part of the plunder that comes to him: on the map the army is paid out of the rest. */
const SHARE = { small: 0.7, great: 0.5 } as const;
/** ...and less of it the worse his odds were: against long odds the ordinary way fights few battles and brings home little, and the map must not be the richer road. */
const shareOf = (p: number, k: 'great' | 'small'): number => Math.round(SHARE[k] * clamp((p - 0.12) / 0.33, 0.15, 1) * 100) / 100;
/** One victory for every so much of the road to the end: what a victory in the field gives on average (military.ts WAR_GAIN). */
const STEP = 24;
/** Of a hundred men who fall out on the map, so many are gone from the legion: the rest are back in the ranks within the month,
 *  and the map's levies are the allies' men, who go home. */
const TOLL = 0.55;
export const DENARII = 8_000, SEND_TURN = 5, SEND_ALL = 20;

// —— which wars have a map ——
/** The great wars that Conquest has, and the side he is on. The civil wars are fought in engine/eraEvents.ts, without a War. */
const GREAT: Record<string, WarId> = { hannibal: 'hannibal', gaul: 'gaul', mithridates: 'mithridates', dacia: 'dacia' };
const NAMED: { foe: RegExp; id: WarId }[] = [{ foe: /palmyren/i, id: 'aurelian' }];
const bigMap = (w: War): WarMap | undefined => { const id = w.hist ? GREAT[w.hist] : NAMED.find((x) => x.foe.test(w.name))?.id; return id ? WARS.find((x) => x.id === id) : undefined; };
/** Puts his map where the rules look for it, with the one rule of its own that the great war has (twists.ts): the Danube in Dacia. */
function lend(map: WarMap, w?: War): void { lendWar(map); const id = w?.hist ? GREAT[w.hist] : undefined, own = id && TWISTS[id]; if (own) TWISTS[map.id] = own; }
/** The map this war would be fought on: one of the great ones, or a small one of its own country. */
export const mapKind = (s: GameState, w: War | undefined): 'great' | 'small' | undefined => (!w ? undefined : bigMap(w) ? 'great' : theatreFor(w.province, w.name, s.year) ? 'small' : undefined);
/** The war that he serves in on another man's staff, with a column of his own: a grown man, under a general who is there. */
export function warOfStaff(s: GameState): War | undefined {
  const p = s.player.staffPost, g = p && s.people[p.governorId]; if (!p || !g?.alive || g.id === s.playerId || s.player.command || heldByRising(s) || age(s, player(s)) < 18) return undefined;
  // the years with Hannibal in Italy have their own days for a man on the staff (data/staffDays.ts)
  return s.world.wars.find((w) => w.province === p.province && w.hist !== 'hannibal');
}
/** What a staff officer can win in one war, by his column's battles and by what the general asked of him: the map must not be a richer year than any other on a staff. */
export const STAFF_MOST = 14, STAFF = { win: 3, lose: 2, wish: 2, thanks: 5, cold: 3, won: 6 } as const;
/** Set by engine/columna.ts when it is loaded: the general offers him a column, once in a war. */
export const columnOffer: { give?: (s: GameState) => void } = {};
export const warOfMine = (s: GameState): War | undefined => { const c = s.player.command; return c?.war && c.legions > 0 ? s.world.wars.find((w) => w.id === c.war) : undefined; };
/** Why this war cannot be fought on the map now, or nothing. It is offered at its start, and once. */
export function whyNoMap(s: GameState): string | undefined {
  const st = warOfStaff(s), w = st ?? warOfMine(s), cmd = s.player.command;
  if (s.vita) return 'You are fighting it there';
  if (st) return s.gameOver || !mapKind(s, st) ? 'There is no map of this war' : s.sflags[`vita_${st.id}`] === 'out' ? 'You have been there' : Math.abs(st.progress) > 70 ? 'It is too far gone' : monthsLeft(s) < 4 ? 'Your year is nearly over' : undefined;
  if (!w || !cmd || s.gameOver) return 'You command no war';
  if (!mapKind(s, w)) return 'There is no map of this war';
  if (s.sflags[`vita_${w.id}`] === 'out') return 'Your officers have it now';
  if (cmd.campaign?.siege || (cmd.campaign?.wins ?? 0) > 0) return 'It has begun already';
  if (w.progress > 45 || w.progress < -70) return 'It is too far gone';
  return undefined;
}
export const offered = (s: GameState): boolean => !whyNoMap(s);
/** What he is told before he says yes. */
export function terms(s: GameState): { /** he goes on another man's staff: whose, and with how many bands */ under?: string; bands?: number; war: string; places: number; months: number; per: number; until: number; p: number } | undefined {
  const st = warOfStaff(s), w = st ?? warOfMine(s), k = mapKind(s, w); if (!w || !k) return undefined;
  const big = bigMap(w), t = theatreFor(w.province, w.name, s.year);
  return { war: w.name, places: big ? Object.keys(big.places).length : t!.spots.length, months: monthsLeft(s), per: PER, ...(st ? { under: shortName(s.people[s.player.staffPost!.governorId]), bands: columnOf(s).length, until: s.player.staffPost!.untilYear, p: generalOdds(s, w) } : { until: s.player.command!.untilYear, p: battleOdds(s, 'steady') }) };
}
/** Months until his successor comes, at the turn of the year (turn.ts endCommand). */
export const monthsLeft = (s: GameState): number => { const c = s.player.command ?? s.player.staffPost; if (!c) return 0; let n = 12 - s.month, y = s.year; while (y < c.untilYear && n < 240) { y = addYears(y, 1); n += 12; } return n; };

// —— making the map ——
const STYLE: Record<FoeLook, Style> = { tribes: 'host', dacians: 'host', riders: 'riders', mailed: 'mailed', pikes: 'pikes', punic: 'punic', romans: 'romans', hillmen: 'hillmen', slaves: 'host' };
const FOES: Record<FoeLook, Partial<Record<Kind, string>>> = {
  tribes: { foot: 'Their warriors', guard: 'The chiefs\' own men', horse: 'Their horse', light: 'Javelins' }, dacians: { foot: 'Their warriors', guard: 'Scythe-men', horse: 'Their horse', light: 'Archers' },
  riders: { foot: 'Spearmen', horse: 'Light horse', light: 'Javelins' }, mailed: { foot: 'Spearmen', guard: 'Mailed horse on foot', horse: 'Mailed horse', light: 'Archers' },
  pikes: { foot: 'The phalanx', guard: 'The king\'s guard', horse: 'Their horse', light: 'Archers' }, punic: { foot: 'Spanish foot', guard: 'African foot', horse: 'Numidian horse', light: 'Slingers' },
  romans: { foot: 'Their cohorts', guard: 'Their old cohorts', horse: 'Their horse', light: 'Slingers' }, hillmen: { foot: 'Swordsmen', guard: 'The chiefs\' own men', horse: 'Their horse', light: 'Slingers' }, slaves: { foot: 'Slaves in arms', guard: 'Gladiators and herdsmen', horse: 'Horse', light: 'Slingers' },
};
/** Where nobody wrote their names down (data/conquest/duces.ts has those that are known) they are called what a Roman officer would have called them. */
const HIS_CHIEFS: Chief[] = [{ name: 'The old chief', gift: 'store' }, { name: 'The young chief', gift: 'march' }, { name: 'The chief of horse', gift: 'horse' }, { name: 'The hill chief', gift: 'foot' }];
const HIS_OFFICERS: Chief[] = [{ name: 'The second in command', gift: 'store' }, { name: 'The master of horse', gift: 'horse' }, { name: 'The camp master', gift: 'foot' }];
const slug = (t: string): string => t.toLowerCase().replace(/[^a-z]/g, '');
/** What the best of him brings to an army. */
function giftOf(p: Person): Gift {
  const l: [Gift, number][] = [['foot', stat(p, 'martial') + 1], ['store', stat(p, 'stewardship')], ['voice', stat(p, 'oratory')], ['march', stat(p, 'intrigue')]];
  return l.sort((a, b) => b[1] - a[1])[0][0];
}
/** Those who serve under him: his legates first, then his friends of an age to ride. */
function officers(s: GameState): Person[] {
  const cmd = s.player.command!, me = player(s), l = (cmd.staff ?? []).map((id) => s.people[id]);
  const friends = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.id !== me.id && !p.hist && (p.opinion ?? 0) >= 40 && (p.senator || p.fatherId === me.id));
  const out: Person[] = [];
  for (const p of [...l, ...friends]) { const old = p ? s.year - p.birthYear : 0; if (p?.alive && !out.includes(p) && old >= 18 && old <= 62 && !out.some((x) => shortName(x) === shortName(p)) && shortName(p) !== shortName(me)) out.push(p); }
  return out.slice(0, 4);
}
const SEASON = [3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 3, 3];
const seasonOf = (m: number): number => SEASON[m];
function smallMap(t: Theatre): Pick<WarMap, 'places' | 'roads' | 'lanes' | 'bare' | 'frame'> {
  const key = (i: number) => slug(t.spots[i][0]), places: Record<string, Place> = {}, x = t.spots.map((q) => q[1]), y = t.spots.map((q) => q[2]);
  t.spots.forEach(([name, lon, lat, of, rank, worth, ground, more = '', folk], i) => { const tag = more.match(/[lrtb]/)?.[0] as Place['tag']; places[key(i)] = { name, at: [lon, lat], of, rank, worth, ground, ...(more.includes('p') ? { port: true as const } : {}), ...(more.includes('d') ? { dry: true as const } : {}), ...(tag ? { tag } : {}), ...(folk ? { folk } : {}) }; });
  const w = Math.max(...x) - Math.min(...x), h = Math.max(...y) - Math.min(...y), mx = Math.max(0.9, w * 0.16), my = Math.max(0.5, h * 0.16);
  return { places, roads: t.roads.map(([a, b]) => [key(a), key(b)]), lanes: (t.lanes ?? []).map(([a, b]) => [key(a), key(b)]), bare: t.bare, frame: [Math.min(...x) - mx, Math.min(...y) - my, Math.max(...x) + mx, Math.max(...y) + my] };
}
/** His legions as bands: each keeps its name, its experience and the men it has. */
function bandsOf(roster: Legion[], most: number): { units: Unit[]; legions: Vita['legions'] } {
  const real = roster.filter((l) => !l.auxilia), aux = roster.filter((l) => l.auxilia), per = real.length <= 2 ? 3 : real.length <= 9 ? 2 : 1, units: Unit[] = [], legions: Vita['legions'] = [];
  const vet = (l: Legion) => (l.veterans < 35 ? 0 : l.veterans < 65 ? 1 : 2), men = (l: Legion) => clamp(Math.round(l.strength), 35, 100);
  for (const l of real) { const tag = l.name.split(' ').slice(0, 2).join(' '); for (let i = 0; i < per; i++) units.push({ k: i === 0 && l.veterans >= 65 ? 'guard' : 'foot', men: men(l), vet: vet(l), name: tag }); legions.push({ id: l.id, tag, was: l.strength, bands: per }); }
  for (const l of aux) { units.push({ k: 'horse', men: men(l), vet: vet(l), name: 'Allied horse' }, { k: 'light', men: men(l), vet: vet(l) }); legions.push({ id: l.id, tag: 'Allied horse', was: l.strength, bands: 1 }); }
  // every legion has its horse: one band for two of them
  for (let i = 0; i < Math.max(1, Math.round(real.length / 2)); i++) units.push({ k: 'horse', men: 100, vet: 0 });
  return { units: units.slice(0, most), legions };
}
/** How many bands the enemy has for each of his, from the odds the battle scene would show: at even odds as many, and more as they fall. */
const HOST = { at: 0.5, slope: 0.35, small: 0.55, great: 0.7 } as const;
export const hostSize = (p: number, mine: number, k: 'great' | 'small'): number => Math.max(3, Math.round(mine * HOST[k] * Math.exp((HOST.at - clamp(p, 0.15, 0.9)) * HOST.slope)));

/** ...and how much of a kingdom's silver he goes without in a turn: he lives off his own hills. */
const thinOf = (p: number, k: 'great' | 'small'): number => clamp(Math.round((k === 'great' ? 3.5 : 4.6) + (p - 0.5) * 2.5), 2, 6);

// —— on another man's staff ——
/** The bands that a legate is given, and a younger man. */
const columnOf = (s: GameState): Unit[] => (s.player.staffPost?.role === 'legate' ? ['foot', 'foot', 'foot', 'horse', 'light'] : ['foot', 'foot', 'horse', 'light']).map((k) => ({ k: k as Kind, men: 100, vet: 0 }));
/** How the general's battles would go, from Rome's armies, the enemy's strength and the man himself. */
const generalOdds = (s: GameState, w: War): number => clamp(0.5 + (s.world.militaryStrength - w.enemyStrength) / 250 + (stat(s.people[s.player.staffPost!.governorId], 'martial') - 6) * 0.015, 0.32, 0.68);
/** The general's legions: nobody of the house counts them, so they are not written down in the life. */
const hisLegions = (w: War, big: boolean): Legion[] => Array.from({ length: big ? 5 : 2 + Math.min(1, w.severity - 1) }, (_, i) => ({ id: `g${i}`, name: `Legion ${i}`, strength: 100, veterans: i === 0 ? 70 : 40, eagle: true }) as Legion);

/** The first column of a life has a small fight before it, a day's march away (R806): two bands of raiders, out of the
 *  enemy's own host, in an open place where no army is; of ours, if there is no other: they have slipped in. Nothing, where there is no such place. */
const RAID: Kind[] = ['foot', 'light'];
function leaveRaiders(c: Conquest, host: Unit[], n: number): string | undefined {
  const a = hisOwn(c); if (!a) return undefined;
  const by = (at: string) => near(c, at).filter((n) => !n.sea && placeOf(c, n.to).rank === 'open' && !armyAt(c, n.to)).map((n) => n.to), one = by(a.at);
  // where no open place lies next to a general, the raiders are a day farther, behind a place of ours
  const l = (one.length || c.column ? one : near(c, a.at).filter((n) => !n.sea && c.towns[n.to].owner === 0).flatMap((n) => by(n.to)).filter((x) => x !== a.at)).sort((x, y) => (c.towns[y].owner || 0.5) - (c.towns[x].owner || 0.5) || (x < y ? -1 : 1));
  if (l[0] && host.length >= n * 3) host.splice(-n);
  // he stands next to them: the general has come up to the front, and an officer who stood there goes back to the city
  const up = l[0] && !near(c, a.at).some((x) => x.to === l[0]) ? near(c, a.at).find((n) => !n.sea && c.towns[n.to].owner === 0 && near(c, n.to).some((y) => !y.sea && y.to === l[0]))?.to : undefined;
  if (up) { const his = armyAt(c, up, 0); if (his) his.at = a.at; a.at = up; } return l[0];
}
/** The map of this war with his army on it and his enemy, ready to be fought. */
export function openWar(s: GameState): Vita | undefined {
  if (whyNoMap(s)) return undefined;
  const st = warOfStaff(s), w = st ?? warOfMine(s)!, cmd = s.player.command, me = player(s), chief = st ? s.people[s.player.staffPost!.governorId] : me, k = mapKind(s, w)!, big = bigMap(w), t = theatreFor(w.province, w.name, s.year), roster = st || !cmd ? hisLegions(w, !!big) : ensureRoster(s, cmd), men = st ? [] : officers(s);
  const look = foeLook(w.name), base = big ? structuredClone(big) : undefined;
  const mine: Chief[] = [...men.map((p) => ({ name: shortName(p), gift: giftOf(p) })), { name: 'A legate', gift: 'foot' }, { name: 'A tribune', gift: 'march' }, { name: s.year < -26 ? 'The chief engineer' : 'The camp prefect', gift: 'walls' }];
  const seat = (of: 0 | 1, m: Pick<WarMap, 'places'>) => Object.keys(m.places).find((q) => m.places[q].rank === 'seat' && m.places[q].of === of)!;
  const parts = base ?? smallMap(t!), roman = base?.sides[0];
  const us: Side = { name: st ? 'Rome' : 'You', people: 'Roman', colour: '#a3301f', dark: '#c4442f', look: 'romans', style: 'romans', silver: roman?.silver ?? 3, ships: roman?.ships ?? 3, general: { name: st && shortName(chief) === shortName(me) ? 'The general' : shortName(chief), gift: giftOf(chief) }, chiefs: mine, armies: [], units: { foot: 'Legionaries', guard: 'Veterans', horse: 'Horse', light: 'Slingers' }, say: '' };
  const regular = ['romans', 'pikes', 'punic', 'mailed'].includes(look);
  const led = base ? undefined : ducesOf(w.name, w.province, s.year);
  const them: Side = base ? { ...base.sides[1], armies: [] } : { name: upper(w.name), people: t!.people, colour: '#5c3f86', dark: '#9d7fd0', look, style: STYLE[look], silver: 2, ships: /pirate/i.test(w.name) ? 4 : 1, general: led?.[0] ?? { name: regular ? 'The commander' : 'The war leader', gift: 'voice' }, chiefs: [...(led?.slice(1) ?? []), ...((led?.length ?? 0) > 3 ? [] : regular ? HIS_OFFICERS : HIS_CHIEFS)], armies: [], units: FOES[look], say: '' };
  const map: WarMap = { id: `vita:${s.seed}:${w.id}:${absMonth(s)}` as WarId, name: upper(histWarOf(w)?.title ?? `The war with ${w.name}`), year: s.year, season: seasonOf(s.month), pace: 12 / PER, ...(finaleOf(w) ? { finale: finaleOf(w) } : {}), months: { at: (s.year < 0 ? s.year + 1 : s.year) * 12 + s.month, turn: 1, per: PER }, of: 99, age: s.year < -107 ? 'manipular' : s.year < 200 ? 'cohort' : 'late', weaker: 1, third: '', ...{ places: parts.places, roads: parts.roads, lanes: parts.lanes, bare: parts.bare, frame: parts.frame }, ...(base?.crossings ? { crossings: base.crossings } : {}), sides: [us, them] };
  for (const [q, p] of Object.entries(map.places)) if (NOW[p.name] && s.year >= NOW[p.name][0]) map.places[q] = { ...p, name: NOW[p.name][1] };
  if (!base) map.places[Object.keys(map.places).find((q) => map.places[q].of === 0 && map.places[q].rank !== 'seat') ?? seat(0, map)].feeds = 0;
  lend(map, w);
  // the armies: he leads the first, his best officer the second, where Rome's armies stood on this map
  const c = newConquest(map.id, 0, 'even', Math.floor(rand(s) * 2 ** 31)), army = bandsOf(roster, CAP * 3);
  c.silver = [us.silver, them.silver]; c.of = map.of;
  const put = (side: 0 | 1, at: string, chief: Chief, units: Unit[], general?: true) => { c.armies.push({ id: c.next++, side, at, units, chief: { name: chief.name, gift: chief.gift, health: general && side === 0 && !st ? Math.round(me.health) : 100, ...(general ? { general } : {}) }, steps: chief.gift === 'march' ? 2 : 1 }); c.hired.push(chief.name); };
  const share = (l: Unit[], n: number): Unit[][] => { const out: Unit[][] = Array.from({ length: n }, () => []); [...l].sort((a, b) => 'fgh'.indexOf(a.k[0]) - 'fgh'.indexOf(b.k[0])).forEach((u, i) => out[i % n].push(u)); return out; };
  if (st) for (const u of army.units) delete u.name;
  const n = st ? (big ? 2 : 1) : army.units.length > CAP * 2 ? 3 : army.units.length >= 7 ? 2 : 1, mySeat = seat(0, map), hisSeat = seat(1, map), spots = (big ? [big.sides[0].armies[0].at, big.sides[0].armies[1]?.at ?? mySeat] : [mySeat]).concat(near(c, mySeat).map((x) => x.to).filter((x) => c.towns[x].owner === 0), held(c, 0)).filter((x, i, l) => l.indexOf(x) === i);
  // none but the first stands a day from the enemy's seat: from Lilybaeum Carthage falls in the first turn
  const byHim = (x: string) => near(c, x).some((y) => y.to === hisSeat); spots.splice(1, spots.length, ...spots.slice(1).sort((x, y) => Number(byHim(x)) - Number(byHim(y))));
  share(army.units, n).forEach((l, i) => put(0, spots[i], i ? mine[i - 1] : us.general, l, i ? undefined : true));
  // his own column stands where the general's men do not
  if (st) { const l = columnOf(s), at = spots[n] ?? Object.keys(c.towns).find((q) => c.towns[q].owner === 2 && !armyAt(c, q) && near(c, mySeat).some((x) => x.to === q)); if (!at) return undefined; if (c.towns[at].owner !== 0) c.towns[at] = { owner: 0, garr: 0 }; c.column = { id: c.next, won: 0, lost: 0, kept: 0, failed: 0 }; const him = { name: shortName(me), gift: giftOf(me) }; c.captain = { ...him, health: Math.round(me.health) }; put(0, at, him, l); ownColumn(c)!.chief.health = c.captain.health; }
  const p = st ? generalOdds(s, w) : battleOdds(s, 'steady'), his = hostSize(p, armiesOf(c, 0).reduce((q, a) => q + a.units.length, 0), k), kinds = Object.keys(them.units) as Kind[], host: Unit[] = Array.from({ length: his }, (_, i) => ({ k: i % 4 === 2 && kinds.includes('horse') ? 'horse' : i % 6 === 5 && kinds.includes('light') ? 'light' : i % 7 === 3 && kinds.includes('guard') ? 'guard' : look === 'riders' && i % 3 === 0 ? 'horse' : 'foot', men: 100, vet: w.severity >= 3 && i % 3 === 0 ? 1 : 0 }));
  const raiders: Kind[] = st || host.length < 9 ? RAID : [...RAID, 'foot', 'light'];
  const raid = !Object.keys(s.sflags).some((q) => q.startsWith('vita_') && s.sflags[q] === 'out') ? leaveRaiders(c, host, raiders.length) : undefined;
  if (raid) { const k = c.column; if (k) { k.first = raid; k.want = { at: raid, until: c.turn + TERM - 1 }; } else c.first = raid; c.armies.push({ id: c.next++, side: 1, at: raid, units: raiders.map((q) => ({ k: q, men: 90, vet: 0 })), chief: { name: 'The raider chief', health: 100 }, steps: 1 }); }
  const m = Math.min(3, Math.max(host.length > 5 ? 2 : 1, Math.ceil(host.length / CAP))), front = (big ? big.sides[1].armies.map((a) => a.at) : []).concat(held(c, 1).filter((x) => near(c, x).some((y) => c.towns[y.to].owner !== 1)).sort((x, y) => Number(near(c, x).some((q) => q.to === mySeat)) - Number(near(c, y).some((q) => q.to === mySeat))), hisSeat, held(c, 1)).filter((x, i, l) => l.indexOf(x) === i && !armyAt(c, x));
  share(host, m).forEach((l, i) => put(1, front[i], i ? them.chiefs[i - 1] : them.general, l.slice(0, CAP), i ? undefined : true));
  if (!base) for (const q of Object.keys(c.towns)) { const r = placeOf(c, q); c.towns[q].garr = r.rank === 'open' ? (r.of === 2 ? 2 : 0) : r.rank === 'walls' ? 2 : 2 + w.severity; }
  tilt(c, w.progress);
  if (raid) c.towns[raid] = { owner: 1, garr: 0 };
  const v: Vita = { v: 1, war: w.id, who: s.playerId, map, c, from: absMonth(s), per: PER, owe: 0, turn: 1, idle: 0, start: w.progress, high: w.progress, paid: 0, won: 0, lost: 0, health: Math.round(me.health), legions: army.legions, chiefs: Object.fromEntries(men.map((q) => [shortName(q), q.id])), led: {}, thin: thinOf(p, k), share: shareOf(p, k), glory: 0, loot: 0, fallen: [], sent: 0, ...(st ? { staff: { gov: chief.id, free: !w.hist && !recordOf(s, w) && !provinceWarHeld(s, w), paid: 0, kept: 0, failed: 0 } } : {}) };
  lead(v); s.vita = v; s.sflags[`vita_${w.id}`] = 'out';
  if (st || !cmd) { /* the general's campaign is his own */ } else if (cmd.campaign) cmd.campaign.winterYear = undefined; else cmd.campaign = { supply: 70, advance: 0 };
  foretell(c);
  return v;
}
const finaleOf = (w: War): string | undefined => histWarOf(w)?.chapters.find((x) => x.final)?.title;
const upper = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
/** Towns that changed their name while a theatre lasts. */
const NOW: Record<string, [number, string]> = { 'Ara Ubiorum': [50, 'Agrippina'], Aliso: [17, 'The Bructeri'], Mattium: [15, 'The Chatti'] };
/** A war that did not begin today has moved the line already: one place for every third of the way. */
function tilt(c: Conquest, progress: number): void {
  const side = progress > 0 ? 0 : 1, other = side ? 0 : 1; let n = Math.floor(Math.abs(progress) / 30);
  for (const q of Object.keys(c.towns)) { if (n <= 0) break; if (c.towns[q].owner !== side && placeOf(c, q).rank === 'open' && !armyAt(c, q) && near(c, q).some((x) => c.towns[x.to].owner === side) && c.towns[q].owner === other) { c.towns[q] = { owner: side, garr: 0 }; n--; } }
}
const lead = (v: Vita): void => { v.led = Object.fromEntries(armiesOf(v.c, 0).map((a) => [String(a.id), a.chief.name])); };

/** The map that is open, ready to be read: everything that touches `vita.c` goes through here, also after a save was opened. */
export function openMap(s: GameState): Vita | undefined { const v = s.vita; if (v && warOf(v.c.war) !== v.map) lend(v.map, s.world.wars.find((w) => w.id === v.war)); return v; }

// —— the way back ——
/** How the war stands on the map, from −1 (all is his) to 1 (all is yours), reckoned from how it stood at the start. */
export function standing(v: Vita): number {
  const c = v.c, n0 = (w: 0 | 1) => Object.values(v.map.places).filter((p) => p.of === w).length, win = toWin(c);
  // the place that the raiders sit in before the war's first fight was never lost by him
  const raid = green(c) && v.map.places[c.first!]?.of === 0 && c.towns[c.first!].owner === 1 && held(c, 0).length === n0(0) - 1 ? 1 : 0, ours = held(c, 0).length + raid;
  const a = (ours - n0(0)) / (win - n0(0)), b = (n0(1) - held(c, 1).length + raid) / Math.max(1, n0(1));
  const x = clamp(a > 0 || b > 0 ? 0.6 * a + 0.4 * b : (ours - n0(0)) / Math.max(1, n0(0)), -1, 1);
  if (c.towns[seatOf(c, 1)].owner === 0) return Math.max(x, 0.6);
  return c.towns[seatOf(c, 0)].owner === 1 ? Math.min(x, -0.5) : x;
}
const progressOf = (v: Vita): number => { const x = standing(v); return Math.round(x >= 0 ? v.start + (95 - v.start) * x : v.start + (v.start + 95) * x); };
/** The men that a legion has left: of its bands, those still in the line, and of those that are gone, the part that comes back. */
function menOf(v: Vita, l: Vita['legions'][number]): number {
  let n = 0, got = 0; const all = armiesOf(v.c, 0).flatMap((a) => a.units).filter((u) => u.name === l.tag && (l.tag !== 'Allied horse' || u.k === 'horse'));
  for (const u of all) { if (n < l.bands) got += u.men; n++; }
  return (got / (l.bands * 100)) * 100;
}
/** Writes the map back into the campaign. It may be called as often as one likes: what has been written is not written twice. */
export function settleUp(s: GameState): string[] {
  const v = openMap(s), w = v && s.world.wars.find((x) => x.id === v.war), cmd = s.player.command, out: string[] = [];
  if (v?.staff) return settleStaff(s, v, w);
  if (!v || !w || !cmd || cmd.war !== v.war || s.playerId !== v.who || s.gameOver) return out;
  const c = v.c, me = player(s), roster = ensureRoster(s, cmd);
  // levies that go into the ranks of a legion that has lost bands carry its name from then on
  for (const l of v.legions) { const have = armiesOf(c, 0).flatMap((a) => a.units).filter((u) => u.name === l.tag).length; let miss = l.bands - have; for (const a of armiesOf(c, 0)) for (const u of a.units) if (miss > 0 && !u.name && (l.tag === 'Allied horse' ? u.k === 'horse' : u.k === 'foot')) { u.name = l.tag; miss--; } }
  // his battles: a victory is one only where the war has never been before, a defeat always is
  const d0 = me.dignitas, m0 = s.player.money, at = progressOf(v), order = roster.map((l) => ({ l, men: l.strength }));
  if (at > v.high) v.high = at;
  const due = Math.min(c.tally.won, Math.floor((v.high - v.start) / STEP));
  while (v.paid < due) { v.paid++; out.push(fightBattle(s, 'steady', 0, { won: true, share: v.share }).text); }
  while (v.lost < c.tally.lost && cmd.war) { v.lost++; out.push(fightBattle(s, 'steady', 0, { won: false }).text); if (!s.world.wars.includes(w)) break; }
  v.won = c.tally.won; v.glory += me.dignitas - d0; v.loot += s.player.money - m0;
  // what the ordinary battle did to the war and to the men is not what the map did: the map has the word
  w.progress = at; if (order.some(({ l }) => !cmd.roster!.includes(l))) { cmd.roster = order.map((x) => x.l); syncLegions(cmd); }
  for (const l of v.legions) { const r = cmd.roster!.find((x) => x.id === l.id); if (r) r.strength = Math.round(clamp(l.was - Math.max(0, Math.min(l.was, 100) - menOf(v, l)) * TOLL, 18, 100)); }
  if (cmd.campaign) { const hungry = armiesOf(c, 0).some((a) => a.hungry); cmd.campaign.supply = hungry ? 15 : 60; cmd.campaign.advance = clamp(Math.round(20 + standing(v) * 60), 0, 100); }
  if (held(c, 0).some((q) => v.map.places[q].of === 1 && v.map.places[q].rank !== 'open')) w.stronghold = true;
  // his own body: what the line did to him there, and what the rout did to him here
  const g = armiesOf(c, 0).find((a) => a.chief.general);
  if (g && g.chief.health < v.health) me.health = clamp(me.health - (v.health - g.chief.health), 1, 100);
  const dead = !!g && g.chief.health <= 0;
  v.health = Math.round(me.health); if (g && !dead) g.chief.health = v.health;
  // an officer who led an army and leads none, while the army is there: he fell at the head of it
  for (const a of armiesOf(c, 0)) { const was = v.led[a.id], id = was !== undefined && was !== a.chief.name ? v.chiefs[was] : undefined, p = id ? s.people[id] : undefined; if (was === shortName(me) && a.chief.name !== was && !g) { finishGeneral(s, w); return out; } if (p?.alive && !armiesOf(c, 0).some((x) => x.chief.name === was || x.aide?.name === was)) { v.fallen.push(was!); killPerson(s, p, `, killed in battle against ${w.name}`); } }
  if (dead) { finishGeneral(s, w); return out; }
  lead(v);
  return out;
}
/** The same for a man with one column: what it has done, what the general wanted of him, and his own body. */
function settleStaff(s: GameState, v: Vita, w: War | undefined): string[] {
  const c = v.c, k = c.column, x = v.staff!, out: string[] = [], me = player(s), g = s.people[x.gov], name = g ? shortName(g) : 'The general'; if (!k || !w || !serves(s, v)) return out;
  const d0 = me.dignitas, pay = (n: number): void => { const m = Math.min(n, STAFF_MOST - x.paid); if (m > 0) { x.paid += m; out.push(fx.dignitas(s, m)); } }, likes = (n: number, why: string): void => { if (g?.alive) { addOpinion(g, n, why); out.push(`${name}'s opinion ${n < 0 ? '−' : '+'}${Math.abs(n)}`); } };
  while (v.won < k.won) { v.won++; pay(STAFF.win); }
  while (v.lost < k.lost) { v.lost++; out.push(fx.dignitas(s, -STAFF.lose)); }
  while (x.kept < k.kept) { x.kept++; pay(STAFF.wish); likes(STAFF.thanks, 'you took what he asked you for'); }
  while (x.failed < k.failed) { x.failed++; likes(-STAFF.cold, 'he waited for you in vain'); }
  v.glory += me.dignitas - d0; if (x.free) w.progress = progressOf(v);
  const a = ownColumn(c); if (a && a.chief.health < v.health) me.health = clamp(me.health - (v.health - a.chief.health), 1, 100);
  if (k.fell || (a && a.chief.health <= 0)) { finishGeneral(s, w); return out; }
  v.health = Math.round(me.health); if (a) a.chief.health = v.health; if (c.captain) c.captain.health = v.health;
  if (k.home) { shut(s); log(s, `Your column is gone, and ${name} has no other for you. You see out your year at the general's table.`, 'bad'); }
  return out;
}
/** Is he still there, under the same man? */
const serves = (s: GameState, v: Vita): boolean => { const w = s.world.wars.find((x) => x.id === v.war), p = s.player.staffPost; return !!w && !!p && p.province === w.province && p.governorId === v.staff!.gov && s.playerId === v.who && !s.gameOver; };
/** He went down into the line and was killed there: the life ends as on any field (pugna.ts). */
function finishGeneral(s: GameState, w: War): void { shut(s); playerDies(s, `in the front line against ${w.name}`); }

/** The turn on the map has gone over: its months are owed to the life. */
export function turnOver(s: GameState): void { const v = openMap(s); if (!v || v.c.turn <= v.turn || v.c.phase === 'over') return; v.owe += (v.c.turn - v.turn) * v.per; v.c.silver[1] -= v.thin; v.turn = v.c.turn; v.idle = 0; clock(s, v); }
/** The months of the turn pass, by the engine's own hand, until something has to be answered. */
export function passMonths(s: GameState, month: (s: GameState) => unknown): number {
  let n = 0;
  while (s.vita && s.vita.owe > 0 && !s.pending.length && !s.gameOver && n < 12) { const was = s.vita.owe; month(s); n++; if (s.vita && s.vita.owe >= was) s.vita.owe = was - 1; }
  return n;
}
/** The map goes by the life's own months: this turn began, or begins when the months that are owed have passed, in this one. */
function clock(s: GameState, v: Vita): void { v.map.months = { at: (s.year < 0 ? s.year + 1 : s.year) * 12 + s.month + v.owe, turn: v.c.turn, per: v.per }; }

/** Once a month, after the wars (turn.ts). A month that no turn on the map stands for is one in which the enemy has moved and he
 *  has not. A war that is over, or no longer his, takes the map with it. */
export function vitaMonthly(s: GameState): void {
  const v = openMap(s); if (!v) { columnOffer.give?.(s); return; }
  const w = s.world.wars.find((x) => x.id === v.war), cmd = s.player.command;
  if (v.staff ? !serves(s, v) : !w || !cmd || cmd.war !== v.war || s.playerId !== v.who || s.gameOver) { shut(s); return; }
  if (v.owe > 0) v.owe--;
  // a war that was lost while he looked at the last battle, and went home, is lost at home too (R748)
  else if (v.c.phase === 'over') finishWar(s);
  // ...and one that he left in the middle of the enemy's turn goes on: a map that nobody looks at does not stand still
  else if (++v.idle >= v.per) {
    v.idle = 0; overnight(v.c); staffSettles(v.c); if (v.c.phase === 'mine') handOver(v.c); hisTurn(v.c); v.c.silver[1] -= v.thin; v.turn = v.c.turn; settleUp(s);
    if (s.vita && (v.c.phase as string) === 'over') finishWar(s);
  }
}
/** His whole turn at once, with your battles left to the staff. */
export function hisTurn(c: Conquest): void { for (let i = 0; i < 80 && c.phase === 'his'; i++) { if (c.fight) staffSettles(c); else hisStep(c); } staffSettles(c); }
/** A battle that nobody plays to its end. If he stands in the line himself, his wounds are his own, and so is his death (R748). */
function staffSettles(c: Conquest): void { if (c.fight) { quitRank(c, c.fight); settleFight(c); } }

/** The map is put away, for good. If he fought on it, the men who fought under him go home as he does (commilitones.ts, R808). */
const shut = (s: GameState): void => {
  const v = s.vita; delete s.vita;
  if (v && v.who === s.playerId && v.won + v.lost > 0) menGoHome(s, s.world.wars.find((x) => x.id === v.war)?.name ?? 'the enemy', v.staff?.gov);
};
/** Nothing of the war is played on the map any more: his officers take it on from where it stands, and it goes on month by month. */
export function leaveRest(s: GameState): void {
  const v = openMap(s); if (!v) return;
  overnight(v.c); staffSettles(v.c);
  settleUp(s); if (!s.vita) return;
  if (v.c.phase === 'over') { finishWar(s); return; }
  shut(s); log(s, v.staff ? 'You give up your column, and ride back to the general\'s tent. The war goes on without you.' : 'You put the maps away. The war goes on month by month, from where it stands.', 'war');
}
/** The war was decided on the map. Won, it is won here as any war is, and a great war has come to its last day. Lost, a small war is lost, and a great one is not over: the
 *  Republic sends other armies, and his is what is left of it. */
export function finishWar(s: GameState): string | undefined {
  const v = openMap(s), w = v && s.world.wars.find((x) => x.id === v.war); if (!v || v.c.phase !== 'over') return undefined;
  settleUp(s); if (!s.vita) return undefined;
  const won = v.c.won === 0; shut(s);
  if (v.staff) {
    const g = s.people[v.staff.gov], k = v.c.column!, name = g ? shortName(g) : 'the general'; if (!w || !s.world.wars.includes(w)) return undefined;
    // who had a part in it is named in the dispatch; who only marched is not
    const part = won && k.won + k.kept > 0, got = part ? fx.join(fx.dignitas(s, STAFF.won), k.won >= 2 ? fx.improve(s, 'martial') : '') : ''; if (won && g?.alive) addOpinion(g, STAFF.thanks, 'you served him well in his war');
    const t = won ? `${name.charAt(0).toUpperCase() + name.slice(1)} has beaten ${w.name} out of the field${part ? `, and your name stands in his dispatch. ${got}` : '.'}` : `${name.charAt(0).toUpperCase() + name.slice(1)}'s army is beaten out of the field by ${w.name}.`;
    if (!v.staff.free) { const u = won ? `The season is Rome's${part ? `, and your name stands in ${name}'s dispatch. ${got}.` : '.'} They ask for terms, and the Senate will not have them. The war goes on.` : `The season is lost, and ${name} takes the army back into winter camp. The war goes on.`; log(s, u, won ? 'good' : 'bad'); return u; }
    log(s, t, won ? 'good' : 'bad'); if (v.staff.free) endWar(s, w, won, true); return t;
  }
  if (!w || !s.world.wars.includes(w) || s.player.command?.war !== w.id) return undefined;
  const def = histWarOf(w), last = def?.chapters.findIndex((x) => x.final) ?? -1;
  // a great war is over on its last day, which has its own year and its own odds (histwars.ts): the map brings him to it, and no further
  if (won && def && last >= 0) {
    w.chapter = Math.max(w.chapter ?? 0, last); w.progress = 90; w.stronghold = true; if (s.player.command.campaign) s.player.command.campaign.wins = Math.max(2, s.player.command.campaign.wins ?? 0);
    const t = `The field is yours from end to end, and ${w.name} have one day left: ${def.chapters[last].title}.`.replace(/(of [A-Z]\w+|Hannibal of Carthage) have/, '$1 has'); log(s, t, 'good'); return t;
  }
  if (won) { endWar(s, w, true); return `The war against ${w.name} is won.`; }
  if (w.hist) { w.progress = -90; log(s, `Your army is beaten out of the field by ${w.name}. The war goes on without a line to hold.`, 'bad'); return `The war against ${w.name} goes on.`; }
  endWar(s, w, false); return `The war against ${w.name} is lost.`;
}

// —— his own chest ——
/** Silver for the army out of his own money. It goes one way only: what the map pays stays with the army. */
export function whyNoSilver(s: GameState): string | undefined {
  const v = s.vita; if (!v || v.staff) return 'There is no war to pay for';
  if (v.sent >= SEND_ALL) return 'The quaestor will take no more';
  if (v.sentAt === v.c.turn && v.sent > 0 && v.sent % SEND_TURN === 0) return 'Enough for this turn';
  return s.player.money < DENARII ? 'Not enough money' : undefined;
}
export function sendSilver(s: GameState): boolean { const v = openMap(s); if (!v || whyNoSilver(s)) return false; s.player.money -= DENARII; v.c.silver[0]++; v.sent++; v.sentAt = v.c.turn; return true; }
