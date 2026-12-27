// Fortuna (R726): the events that come by chance. What one is, and the small words its files are written with. The engine
// (engine/fortuna.ts) draws the sets of each life, keeps what has been, picks, and makes an event of each.
// Only leaves of the engine are imported here, so that every file of events may import this one.
import type { GameState, Person, StatKey } from '../../engine/types';
import type { CitySpot } from '../../engine/ring';
import * as fx from '../../engine/effects';
import { whoNow } from '../../engine/whoNow';
import { hasAtrium } from '../../engine/house';
import { homeTownMan, placeOf } from '../../engine/place';
import { isChristian } from '../../engine/religionState';
import { clamp } from '../../engine/rng';
import { addOpinion, age, isPrinceps, netWorth, player, playerFamilyMembers, shortName, stat, wearsPurple } from '../../engine/util';
import type { Role } from '../ranks';

export { fx, age, player, shortName };
export type Ctx = Record<string, string | number>;
/** Where it happens: one of the drawn places (ui/placeArt.ts). Away from Rome it becomes what stands for it there.
 *  Not the general atrium, porch and forum: those head enough scenes (tests/r552.test.ts) */
export type Where = 'forum' | 'garden' | 'study' | 'dinner' | 'sickroom' | 'nursery' | 'street' | 'court' | 'curia' | 'campus' | 'temple' | 'baths' | 'circus' | 'arena' | 'theatre' | 'school'
  | 'palace' | 'hall' | 'farm' | 'road' | 'harbour' | 'ship' | 'town' | 'camp' | 'tent' | 'prison' | 'tomb' | 'morning' | 'loom' | 'library' | 'desk' | 'kitchen' | 'chamber' | 'summer' | 'doorstep' | 'tavern' | 'rostra' | 'basilica'
  | 'steps' | 'comitium' | 'portico' | 'cloakroom' | 'docks' | 'yard' | 'highway' | 'watchfires' | 'field' | 'siege' | 'river' | 'mess' | 'barrack' | 'bank' | 'roofs' | 'mars';

export interface ForsOpt {
  /** at most 9 words */
  say: string | ((s: GameState, c: Ctx) => string);
  /** the chance that it goes well, 0 to 1; without it, it is certain and only `good` is told */
  p?: (s: GameState, c: Ctx) => number;
  /** denarii, paid whatever comes of it (scale it with `sum`) */
  cost?: number | ((s: GameState, c: Ctx) => number);
  /** why it is shut to him; null: open */
  block?: (s: GameState, c: Ctx) => string | null;
  /** what comes of it: at most 15 words with its figures, through the helpers below */
  good: (s: GameState, c: Ctx) => string;
  bad?: (s: GameState, c: Ctx) => string;
}
export interface Fors {
  /** begins with fo_ */
  id: string;
  /** the set it belongs to; none: the common stock, open in every life */
  set?: string;
  /** percent a month while it is open, 0.3 to 2; 0: it comes only by `later` */
  p: number;
  /** who, where, when: cheap, no dice; none: always */
  when?: (s: GameState) => boolean;
  /** what he is; none: any grown man at large (ALL_MEN). A ward, a man on the throne and a prisoner must be named. */
  who?: readonly Role[];
  image: string;
  title: string;
  place: Where;
  /** in Rome it is not a window but a sight in the city, pressed or let go: where, and what is seen in at most 10 words */
  mark?: [CitySpot, string];
  /** the people of the game it needs, by id, and any other fact to keep; undefined: not now. No dice. */
  cast?: (s: GameState) => Ctx | undefined;
  /** at most 30 words */
  text: (s: GameState, c: Ctx) => string;
  opts: ForsOpt[];
  /** ids of its set that become ten times likelier once this has happened */
  after?: string[];
  /** it turns a life (two at the most in one), and it stops passing time */
  great?: true;
}

/** Every grown man at large; and with the man on the throne; and with a boy under a guardian too. */
export const ALL_MEN: readonly Role[] = ['citizen', 'pauper', 'soldier', 'exile'];
export const ANYONE: readonly Role[] = ['citizen', 'pauper', 'soldier', 'exile', 'caesar'];

// ————— who he is, and where —————
export function me(s: GameState): Person { return player(s); }
export function yrs(s: GameState): number { return age(s, player(s)); }
export function role(s: GameState): Role { return whoNow(s).role; }
export function senator(s: GameState): boolean { return !!player(s).senator && !isPrinceps(s); }
export function caesar(s: GameState): boolean { return isPrinceps(s); }
/** a man of money and no senator */
export function knight(s: GameState): boolean { return !player(s).senator && !s.player.soldier && !isPrinceps(s) && netWorth(s) >= 60_000; }
/** born free: he has forefathers to speak of */
export function freeborn(s: GameState): boolean { return !freedman(s); }
export function freedman(s: GameState): boolean { return s.sflags.background === 'libertus' && s.player.generation === 1; }
/** he lives in his own town, not in Rome */
export function townsman(s: GameState): boolean { return homeTownMan(s); }
export function trait(s: GameState, ...t: string[]): boolean { return t.some((x) => player(s).traits.includes(x)); }
/** in the city of Rome, in his own house */
export function inRome(s: GameState): boolean { return s.player.inRome && placeOf(s).kind === 'rome'; }
/** at his own hearth, in Rome or in his town */
export function home(s: GameState): boolean { return placeOf(s).home && !s.player.soldier && !player(s).exiled; }
/** at home, in a house of his own with a hall, a garden and people who keep it: not in one room, nor two */
export function manor(s: GameState): boolean { return home(s) && hasAtrium(s); }
/** serving or governing away from Italy */
export function abroad(s: GameState): boolean { return !placeOf(s).home; }
/** Nobody hears the tide on the middle Danube, nor behind the Carpathians (R848). */
export const bySea = (s: GameState): boolean => ![s.player.soldier?.province, s.player.command?.province, s.player.staffPost?.province, s.player.post?.province].some((x) => x === 'pannonia' || x === 'dacia');
export function years(s: GameState, from: number, to = 9999): boolean { return s.year >= from && s.year <= to; }
/** he has the old gods, and they have their altars: no Christian is asked for a second ox (R835) */
export function oldFaith(s: GameState): boolean { return pagan(s) && !isChristian(s); }
/** the old gods still have their altars */
export function pagan(s: GameState): boolean { return s.year < 391; }
/** months: 0 is January */
export function summer(s: GameState): boolean { return s.month >= 5 && s.month <= 8; }
export function winter(s: GameState): boolean { return s.month >= 10 || s.month <= 1; }
export function months(s: GameState, ...m: number[]): boolean { return m.includes(s.month); }

// ————— money and land —————
/** he has it in hand */
export function has$(s: GameState, n: number): boolean { return s.player.money >= n; }
/** a sum in keeping with his fortune (c.w was fixed when the event was drawn): 100 is a clerk's hundred and a rich man's thousand */
export function sum(c: Ctx, base: number): number { const n = base * (Number(c.w) || 1), u = n >= 10_000 ? 1000 : n >= 1000 ? 100 : n >= 200 ? 50 : 10; return Math.max(5, Math.round(n / u) * u); }
export function scale(s: GameState): number { return clamp(Math.sqrt(Math.max(0, netWorth(s)) / 20_000), 0.2, 6); }
/** "1,200 denarii", in the text */
export function den(n: number): string { return `${n.toLocaleString('en-US')} ${n === 1 ? 'denarius' : 'denarii'}`; }
/** does he own one of these (farm, insula, vineyard, ship, ... : data/world.ts PROPERTY_TYPES)? */
export function owns(s: GameState, ...types: string[]): boolean { return s.player.properties.some((p) => !types.length || types.includes(p.type)); }
/** the first of these that he owns falls or rises in condition */
export function repair(s: GameState, d: number, name: string, ...types: string[]): string {
  const p = s.player.properties.find((x) => !types.length || types.includes(x.type)); if (!p) return '';
  const was = p.condition; p.condition = clamp(p.condition + d, 0, 100); const n = Math.round(p.condition - was);
  return n ? `${name} ${n > 0 ? '+' : '−'}${Math.abs(n)}% condition` : '';
}
// a choice says these beforehand too, though there is no figure in them (engine/fortuna.ts figures)
/** a property comes to him for nothing */
export function gainProperty(s: GameState, type: string, condition = 60): string { s.player.properties.push({ id: `pr${s.nextId++}`, type, name: '', condition, boughtYear: s.year }); return 'It is yours, under Estates'; }
export function loseProperty(s: GameState, ...types: string[]): string { const i = s.player.properties.findIndex((x) => types.includes(x.type)); if (i >= 0) s.player.properties.splice(i, 1); return i >= 0 ? 'It is yours no longer' : ''; }

// ————— people —————
export function wife(s: GameState): Person | undefined { const w = s.people[player(s).spouseId ?? '']; return w?.alive ? w : undefined; }
/** his living children between these ages, the eldest first */
export function kids(s: GameState, from = 0, to = 99, g?: 'm' | 'f'): Person[] {
  return player(s).childrenIds.map((id) => s.people[id]).filter((p) => p?.alive && p.familyId === s.playerFamilyId && (!g || p.gender === g) && age(s, p) >= from && age(s, p) <= to).sort((a, b) => a.birthYear - b.birthYear);
}
/** others of his house who are grown: brothers, sisters, uncles, his mother */
export function kin(s: GameState, g?: 'm' | 'f'): Person[] {
  const mine = player(s); return playerFamilyMembers(s).filter((p) => p.id !== s.playerId && p.id !== mine.spouseId && !mine.childrenIds.includes(p.id) && (!g || p.gender === g) && age(s, p) >= 18);
}
/** a steady number from 0 to 1 for this life, this month and this question: no dice */
export function lot(s: GameState, ...what: (string | number)[]): number {
  const x = [s.seed, s.playerId, s.stats.monthsPlayed, ...what].join('|'); let h = 2166136261;
  for (let i = 0; i < x.length; i++) h = Math.imul(h ^ x.charCodeAt(i), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; h = Math.imul(h, 3266489917); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
/** one of these for the scene, the same all month */
export function one<T>(s: GameState, list: readonly T[], key: string): T | undefined { return list.length ? list[Math.floor(lot(s, key) * list.length)] : undefined; }
/** a great man of another house who is there, by what he thinks of you: at least `from`, at most `to` */
export function greatMan(s: GameState, from = -100, to = 100): Person | undefined {
  const men = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.senator && !p.exiled && p.id !== s.playerId && p.familyId !== s.playerFamilyId && p.opinion >= from && p.opinion <= to && !p.hist && !wearsPurple(s, p) && age(s, p) >= 25 && age(s, p) < 76);
  // the same few men come back (R817): one whom chance has brought before, if he fits; a new face now and then until there are six of them
  const met = s.fortuna?.met, had = met ? men.filter((p) => met[p.id]) : [], full = had.length > 0 && Object.keys(met!).filter((id) => s.people[id]?.alive).length >= MET;
  return one(s, had.length && (full || lot(s, 'again') < 0.65) ? had : men, `man${from}${to}`);
}
/** How many men of the Senate the small scenes of a life go round among. */
const MET = 6;
/** What is being remembered while an answer is carried out: his page then says what you did, and not that chance put it there. */
let memo: { id: string; say: string } | undefined;
export function remembering<T>(id: string | undefined, say: string | undefined, run: () => T): T { memo = id && say ? { id, say: say[0].toUpperCase() + say.slice(1) } : undefined; try { return run(); } finally { memo = undefined; } }
export function friend(s: GameState): Person | undefined { return greatMan(s, 15); }
/** who likes him least, if anybody dislikes him */
export function foe(s: GameState): Person | undefined { return greatMan(s, -100, -15); }
export function who(s: GameState, c: Ctx, key = 'who'): Person { return s.people[String(c[key])]; }
/** his name, for the text; "nobody" never shows: `cast` made sure of him */
export function nm(s: GameState, c: Ctx, key = 'who'): string { const p = who(s, c, key); return p ? shortName(p) : 'a senator'; }
/** first name, for one of the house */
export function fn(p: Person | undefined): string { return p ? (p.gender === 'f' ? p.nomen : p.praenomen) : ''; }
export function he(p: Person | undefined): string { return p?.gender === 'f' ? 'she' : 'he'; }
export function his(p: Person | undefined): string { return p?.gender === 'f' ? 'her' : 'his'; }
/** his feeling for you moves: "Cn. Pollius's opinion +6" */
export function likes(_s: GameState, p: Person | undefined, d: number, why = 'What chance put between you'): string {
  if (!p) return ''; const was = p.opinion; addOpinion(p, d, memo?.id === p.id ? memo.say : why); const n = Math.round(p.opinion - was);
  return n ? `${p.gender === 'f' ? 'her' : 'his'} opinion ${n > 0 ? '+' : '−'}${Math.abs(n)}` : '';
}
/** a loan from a great man: a third more in three years, and he comes for it (engine/creditors.ts) */
export function owe(s: GameState, p: Person | undefined, amount: number): string {
  if (!p) return ''; const back = Math.round(amount * 1.36); s.player.money += amount;
  (s.player.debts ??= []).push({ personId: p.id, amount: back, due: s.year * 12 + s.month + 36 });
  return `+${den(amount)}, and you owe ${den(back)} in three years`;
}

// ————— odds —————
/** his gift against a difficulty: 5 easy, 8 fair, 12 hard */
export type Odds = ((s: GameState, c: Ctx) => number) & { k?: StatKey };
export function check(k: StatKey, difficulty: number): Odds { return Object.assign((s: GameState) => fx.checkChance(s, k, difficulty), { k }); }
/** a chance that is nobody's doing */
export function luck(p: number): () => number { return () => p; }
/** a gift, and something more or less for what he is */
export function edge(k: StatKey, difficulty: number, more: (s: GameState, c: Ctx) => number): Odds { return Object.assign((s: GameState, c: Ctx) => clamp(fx.checkChance(s, k, difficulty) + more(s, c), 0.05, 0.95), { k }); }
export function young(s: GameState): number { const a = yrs(s); return a < 30 ? 0.1 : a > 60 ? -0.25 : a > 48 ? -0.12 : 0; }
export function gift(s: GameState, k: StatKey): number { return stat(player(s), k); }

// ————— what is left behind —————
type Mem = NonNullable<GameState['fortuna']>;
const mem = (s: GameState): Mem | undefined => s.fortuna;
/** has this one been, in this life? */
export function been(s: GameState, id: string): boolean { return mem(s)?.had[id] !== undefined; }
/** …and not longer ago than that: the mud is not lying in the street seven months after the river (R840) */
export function lately(s: GameState, id: string, months: number): boolean { const h = mem(s)?.had[id], at = h === undefined ? undefined : /@(\d+)$/.exec(h)?.[1]; return h !== undefined && (at === undefined || s.stats.monthsPlayed - Number(at) <= months); }
/** he gave this answer to it (0 is the first), and it went well or badly if that is asked */
export function chose(s: GameState, id: string, i: number, well?: boolean): boolean { const h = mem(s)?.had[id]; return !!h && h[0] === String(i) && (well === undefined || h[1] === (well ? '+' : '-')); }
/** he keeps a thing, a mark on his body, a name in the street: "a wolf's tooth". Shown on his own page */
export function keep(s: GameState, thing: string): string { const f = mem(s); if (f && !(f.kept ??= []).includes(thing)) f.kept.push(thing); return ''; }
export function kept(s: GameState, thing: string): boolean { return !!mem(s)?.kept?.includes(thing); }
export function lose(s: GameState, thing: string): string { const f = mem(s); if (f?.kept) f.kept = f.kept.filter((x) => x !== thing); return ''; }
/** what comes of it, after so many months: an event (with `p: 0`, or any other) that then comes for certain if its `when` holds.
 *  `c` goes on to it, with the people in it */
export function later(s: GameState, id: string, inMonths: number, c?: Ctx): string { const f = mem(s); if (f) (f.due ??= []).push({ id, at: s.stats.monthsPlayed + inMonths, ...(c ? { c } : {}) }); return ''; }

// ————— short words for the files of events —————
/** an answer that is certain, and one that is a risk; `more` for cost and block */
export function sure(say: ForsOpt['say'], good: ForsOpt['good'], more: Partial<ForsOpt> = {}): ForsOpt { return { say, good, ...more }; }
export function risk(say: ForsOpt['say'], p: number | ForsOpt['p'], good: ForsOpt['good'], bad: NonNullable<ForsOpt['bad']>, more: Partial<ForsOpt> = {}): ForsOpt { return { say, p: typeof p === 'number' ? luck(p) : p, good, bad, ...more }; }
export function costs(base: number): Partial<ForsOpt> { return { cost: (_s, c) => sum(c, base) }; }
export function j(...parts: string[]): string { return fx.join(...parts); }
export function pop(s: GameState, d: number): string { return fx.popularity(s, d); }
export function dig(s: GameState, d: number): string { return fx.dignitas(s, d); }
export function inf(s: GameState, d: number): string { return fx.influence(s, d); }
export function str(s: GameState, d: number): string { return fx.stress(s, d); }
export function hp(s: GameState, d: number): string { return fx.health(s, d); }
export function cl(s: GameState, d: number): string { return fx.clients(s, d); }
/** money that comes in or goes, in keeping with his fortune */
export function coin(s: GameState, c: Ctx, base: number): string { return fx.money(s, base < 0 ? -sum(c, -base) : sum(c, base)); }
export function skill(s: GameState, k: StatKey, d = 1): string { return fx.improve(s, k, d); }
/** a set: its name, for whom it is, and its five to eight events */
export function group(name: string, base: (s: GameState) => boolean, list: Omit<Fors, 'set'>[]): Fors[] { return list.map((f) => ({ ...f, set: name, when: (s) => base(s) && (!f.when || f.when(s)) })); }
/** the same man all through a set, once `later` has carried him on; otherwise a great man of this kind */
export function man(from = -100, to = 100): (s: GameState) => Ctx | undefined { return (s) => { const m = greatMan(s, from, to); return m && { who: m.id }; }; }
/** an old man of the House: nobody calls a man of twenty-six its lion (R835) */
export function elder(from: number): (s: GameState) => Ctx | undefined { return (s) => { const old = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.senator && !p.exiled && p.id !== s.playerId && p.familyId !== s.playerFamilyId && p.opinion >= from && !p.hist && !wearsPurple(s, p) && age(s, p) >= 58 && age(s, p) < 90); const m = one(s, old, `elder${from}`); return m && { who: m.id }; }; }
/** he has fields of some kind */
/** what "your land" is */
export const LAND = ['farm', 'olive', 'vineyard', 'latifundium', 'villa'] as const;
export function land(s: GameState): boolean { return !s.player.soldier && owns(s, ...LAND); }
export function side(s: GameState, f: 'optimates' | 'populares' | 'moderates', d: number): string { return fx.standing(s, f, d); }
