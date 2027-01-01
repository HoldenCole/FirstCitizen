// Conquest (R731): the state of one war, and the small questions that everything else asks of it. It is plain JSON of its own
// and has nothing to do with GameState: a life never reads it. `rng` is the same small generator that a life uses.
import type { Certamen } from './duel';
import { warOf, type Chief, type Gift, type Kind, type Place, type Side, type War, type WarId } from '../../data/conquest';
import type { Acies } from '../acies';
import type { Ordo } from '../ordo';
import type { Slip } from './advice';
import type { GameState } from '../types';
import { cornAt, harvest, mined } from './boons';
import type { Habits } from './habits';
import type { Glimpse } from './sight';
import type { Bent } from './strategy';
import type { FoeLine, Line, Shape } from './line';
import type { DuxIn } from './duxWar';
import type { Two } from './duo';
import type { Fame } from '../consuetudo';
import type { Teller, Told } from './tale';
import type { Result } from './rules';
import { TWISTS, type Kept } from './twists';

export type Who = 0 | 1;
export type Level = 'easy' | 'even' | 'hard';
export type Strat = 'ambush' | 'night' | 'gate' | 'fresh' | 'omen';
export interface Unit { k: Kind; /** out of a hundred */ men: number; /** battles won: 0 to 2 count */ vet: number; /** its own name, where it is nobody's ordinary troops */ name?: string; /** the name that it has earned (honours.ts) */ title?: string }
/** What a commander learns by winning, beside the gifts that a man may be born with (honours.ts). */
export type Lesson = Gift | 'rock' | 'snare' | 'purse' | 'care';
export interface Leader { name: string; gift?: Gift; health: number; general?: true; /** what he has learnt in this war, and the battles he has won in it */ knows?: Lesson[]; wins?: number }
/** The second man, and what he brought with him if he led an army before (R748): a wound does not heal by standing in the second place. */
export interface Aide extends Chief { health?: number; knows?: Lesson[]; wins?: number }
export interface Army { /** the men of the place, who go nowhere after the day (engine/conquest/orbis.ts) */ home?: true; id: number; side: Who; at: string; units: Unit[]; chief: Leader; aide?: Aide; /** steps left this turn, and whether it has fought */ steps: number; struck?: true; /** he came before these walls this turn, and has no ladders yet */ camped?: true; hungry?: number; /** where it came from last, and on which turn it came */ from?: string; went?: number;
  /** what it was told to do besides marching (orders.ts): it has dug in; it has gone farther than men can go; it lies in wait on the road to a neighbouring place, or covers it; and it goes back to where it lay */ dug?: true; tired?: true; watch?: string; back?: string; marched?: true; /** turns that it has not marched */ sat?: number; /** its heart is low until this turn */ shaken?: number; /** it was beaten, and some of its men are still on the road behind it (R766) */ ran?: true; /** where it was beaten last, and on which turn (R805) */ beaten?: { at: string; on: number } }
export interface Town { owner: 0 | 1 | 2; /** the men on its walls: 1 to 5 bands */ garr: number; /** it pays nothing before this turn: it was burnt, or it was taken by force */ poor?: number; /** its harbour was burnt: nothing is left there to take before this turn (fleet.ts) */ bare?: number }
/** What an army of the other side means to do: his orders for the next turn, given before you move and unseen by you. */
export interface Intent { army: number; to: string; p?: number; /** kept by older saves */ feint?: true; /** he comes to burn it, not to take it */ raid?: true; /** what he had before him when he gave the order (foe.ts) */ mark?: string }
export type FightKind = 'field' | 'siege' | 'sea';
/** A battle that waits for you, or is being fought. `p` is your chance, as the staff see it. */
export interface Fight { kind: FightKind; at: string; from: string; mine: number; foe?: number; /** you came to him */ attack: boolean; p: number; garr?: number; a?: Acies; o?: Ordo; /** he has gone out against the man opposite, and the armies look on (R786) */ d?: Certamen; /** one of his soldiers has gone out against theirs (champion.ts), once in a battle */ champ?: true; /** where he went down into the line, and how often today (rank.ts) */ lane?: number; downs?: number; /** what he did there himself today, for the evening (rank.ts byHand) */ hand?: { kills: number; rival?: string; standard?: true; took?: true; broke?: true }; /** the module that fights it, when it is not a field (seam.ts) */ x?: unknown; /** how it stood when it began (acies.ts tide) */ t0?: number; used: Strat[]; hisUsed: Strat[]; /** the turns that could have gone better, for the advice at its end (advice.ts) */ slips?: Slip[]; /** what each of his did in the last turn (read.ts) */ did?: string[];
  /** how the two armies are drawn up, and whether it is fought by night (R736, line.ts) */ line?: Line; his?: FoeLine; night?: true;
  /** one of the two lay in wait here: that ambush was not bought */ lair?: true; /** ships against ships, and no army with them */ fleet?: true;
  /** the turns as they were played, and whether he was caught at a false sign (R744, tale.ts) */ told?: Told[]; lied?: true; rows?: Teller['rows']; /** what the staff said of a common line: until the first blow it is all that he can settle at (R769) */ plain?: number; /** he broke off the siege before it had cost them much (R765) */ lifted?: true; /** he stands on the shore after a battle at sea, and his ships wait: he may sail home (R752) */ ashore?: true; back?: { n: number; line: string }; /** how the day stood when he went down into the line (R752) */ went?: number }
/** Something that asks for an answer: news, a lesson, a prisoner, an offer of peace (ask.ts has the words and what comes of them). */
export interface Ask { id: string; at?: string; army?: number; who?: string; n?: number; pick?: [Lesson, Lesson] }
/** Something that happened on the map, for the picture and its one line. */
export interface News { at: string; by: 0 | 1 | 2; kind: 'take' | 'battle' | 'hold' | 'hunger' | 'join' | 'refuse' | 'landing' | 'starve' | 'raid' | 'snow' | 'name' | 'taken' | 'word'; text: string; good?: boolean; from?: string }
export interface Tally { turns: number; won: number; lost: number; bands: number; hisBands: number; taken: number; line: number }
export interface Conquest { /** the last battle that was offered was called off (rules.ts turnBack) */ off?: true;
  v: 1; war: WarId; seed: number; rng: number; me: Who; level: Level; turn: number; of: number; /** the how-manieth war of a road it is (iter.ts, R753) */ run?: number;
  towns: Record<string, Town>; armies: Army[]; next: number; silver: [number, number]; ships: [number, number]; strat: [Strat | undefined, Strat | undefined];
  /** men who have taken service already */ hired: string[]; /** an embassy goes out once in a turn */ sent: [boolean, boolean]; /** who has marched against the people of neither side */ ill: [number, number];
  phase: 'mine' | 'his' | 'over'; /** his armies that have still to move */ queue: number[]; fight?: Fight; plan: Intent[]; news: News[]; /** how you have stood in your last battles: he remembers it (line.ts); wars begun since R743 keep it in `ways` */ habit?: Shape[]; /** what he has heard of how you fight (wits.ts) */ ways?: Fame; won?: Who; how?: 'map' | 'army' | 'end' | 'terms'; tally: Tally;
  /** since R735, and not in a war that was begun before it: what waits for an answer, the news that has been told, what each side has done and how often, the ships that have been out this turn, the men who are held by the other side, the standards that were lost, and a word that was given */
  asks?: Ask[]; /** for how many turns running he has held three places in four (R785) */ grip?: number; heard?: string[]; did?: [Record<string, number>, Record<string, number>]; sailed?: [boolean, boolean]; held?: { name: string; of: Who; general?: true }[]; lost?: { of: Who; title: string; k: Kind }[]; vow?: { until: number; won: number }; shut?: { a: string; b: string; until: number }; /** how often a side has called up every man */ levies?: [number, number];
  /** since R743: what each side has set out to do (strategy.ts); how the peoples of neither side lean, and what is coming that nobody looks for (begin.ts); what you are known for (habits.ts); where his armies were seen last, and where riders are now (sight.ts) */
  /** the last turn on which each side went for something (rules.ts stir) */ stirred?: [number, number]; /** squadrons built this turn (rules.ts YARDS) */ yards?: { turn: number; n: [number, number] }; /** the last turn on which each side was beaten at sea (rules.ts MENDS) */ sunk?: [number, number]; /** ...and on which it lost a whole army (rules.ts MOURNS) */ fallen?: [number, number];
  /** the turn on which he last won a battle or took a place, if he has not been beaten since: peace is asked of a victor (R777) */ fresh?: number;
  bent?: Partial<Record<Who, Bent>>; lean?: Record<string, Who>; luck?: { turn: number; id: number }; habits?: Habits; seen?: Record<number, Glimpse>; riders?: { at: string; turn: number };
  /** what the rule that belongs to this war alone keeps in mind (twists.ts) */ own?: Kept;
  /** how fast the war teaches whoever leads in it (usus.ts); a war without it teaches nothing (R885) */ usus?: import('../usus').Growth;
  /** the player's own commander, if he is there (R740, duxWar.ts) */ dux?: DuxIn;
  /** a general's first war in a life has a small fight before it as well (R811): the open place where the raiders are */ first?: string;
  /** he leads one column of a greater army, and orders no other (R801, legatus.ts); and who he is, for the day when it is gone */ column?: import('./legatus').Column; captain?: Leader;
  /** two players, on one screen or by letter (R741, duo.ts) */ two?: Two;
  /** those of his who have shown what was not so, by name; and what the last battle was told by (R744, tale.ts) */ liars?: string[]; tale?: string;
  /** a battle whose evening has not been answered yet (R748, after.ts); and a war that is over, and has not been written down (ui/conquestKeep.ts) */ eve?: Result; due?: true;
}

/** The generator of the engine wants a GameState and reads one field of it. */
export const dice = (c: Conquest): GameState => c as unknown as GameState;
export const other = (w: Who): Who => (w === 0 ? 1 : 0);
export const war = (c: Conquest): War => warOf(c.war);
export const sideOf = (c: Conquest, w: Who): Side => war(c).sides[w];
export const placeOf = (c: Conquest, id: string): Place => war(c).places[id];
export const armyAt = (c: Conquest, at: string, side?: Who): Army | undefined => c.armies.find((a) => a.at === at && (side === undefined || a.side === side));
export const armiesOf = (c: Conquest, side: Who): Army[] => c.armies.filter((a) => a.side === side);
export const held = (c: Conquest, w: 0 | 1 | 2): string[] => Object.keys(c.towns).filter((k) => c.towns[k].owner === w);
const NEXT = new WeakMap<War, Record<string, { to: string; sea: boolean }[]>>();
/** The places one step away, and whether the step is over water. */
export function near(c: Conquest, at: string): { to: string; sea: boolean }[] {
  const w = war(c); let m = NEXT.get(w);
  if (!m) { m = Object.fromEntries(Object.keys(w.places).map((k) => [k, []])) as Record<string, { to: string; sea: boolean }[]>; for (const [l, sea] of [[w.roads, false], [w.lanes, true]] as const) for (const [a, b] of l) { m[a].push({ to: b, sea }); m[b].push({ to: a, sea }); } NEXT.set(w, m); }
  const l = m[at] ?? [], shut = TWISTS[c.war]?.shut; return shut ? l.filter((n) => !shut(c, at, n.to)) : l;
}
/** Steps to every place by any road, whoever holds it. */
export function steps(c: Conquest, from: string): Record<string, number> {
  const out: Record<string, number> = { [from]: 0 }, q = [from];
  for (let k = q.shift(); k !== undefined; k = q.shift()) for (const n of near(c, k)) if (out[n.to] === undefined) { out[n.to] = out[k] + 1; q.push(n.to); }
  return out;
}
/** Where a side has its bread and its men from: its seat; and if that is lost, the best walled town that it has left (R787: a war was frozen for sixteen turns when Rome fell, with silver in hand and six walled towns). */
export function homeOf(c: Conquest, side: Who): string | undefined {
  const w = war(c); let best: string | undefined;
  for (const k in w.places) { if (c.towns[k].owner !== side) { continue; } const p = w.places[k]; if (p.rank === 'seat' && p.of === side) return k; if (p.rank !== 'open' && (best === undefined || p.worth > w.places[best].worth)) best = k; }
  return best;
}
/** ...and whether that is a makeshift: every band is a silver dearer */
export const exiled = (c: Conquest, side: Who): boolean => { const w = war(c); for (const k in w.places) if (w.places[k].rank === 'seat' && w.places[k].of === side) return c.towns[k].owner !== side; return false; };
/** The places that bread reaches: those of a side that hang together with its seat, or with a country that feeds it. */
export function fed(c: Conquest, side: Who): Set<string> {
  const home = homeOf(c, side), w = war(c), own = TWISTS[c.war], out = new Set<string>(), q = Object.keys(w.places).filter((k) => c.towns[k].owner === side && (w.places[k].feeds === side || own?.feeds?.(c, side, k) || k === home));
  q.forEach((k) => out.add(k));
  for (let k = q.shift(); k !== undefined; k = q.shift()) for (const n of near(c, k)) if (!out.has(n.to) && c.towns[n.to].owner === side && !(n.sea && own?.cut?.(c, side))) { out.add(n.to); q.push(n.to); }
  return out;
}
/** Does an army that stands there eat? In a place that is fed, or before one that is next to such a place; with corn country, a step farther. */
export const eats = (c: Conquest, a: Army, at = a.at, f = fed(c, a.side)): boolean => f.has(at) || has(a, 'store') || !!TWISTS[c.war]?.forage?.(c, a.side) || (c.towns[at].owner !== a.side && near(c, at).some((n) => f.has(n.to) && !(n.sea && TWISTS[c.war]?.cut?.(c, a.side)))) || (cornAt(c, a.side) && !TWISTS[c.war]?.cut?.(c, a.side) && near(c, at).some((n) => f.has(n.to) || near(c, n.to).some((m) => f.has(m.to))));
export const worthOf = (c: Conquest, side: Who): number => held(c, side).reduce((n, k) => n + placeOf(c, k).worth, 0);
/** Does a place pay: nobody stands before its walls, and it has got over being burnt or taken. */
export const paysAt = (c: Conquest, k: string, side: Who, turn = c.turn): boolean => !armyAt(c, k, other(side)) && (c.towns[k].poor ?? 0) <= turn;
/** What comes in with a turn: half of what the places are worth, the mines, and in autumn the harvest. */
export const income = (c: Conquest, side: Who, turn = c.turn): number => { const l = held(c, side).filter((k) => paysAt(c, k, side, turn)); return Math.max(1, 3 + Math.floor(l.reduce((n, k) => n + placeOf(c, k).worth, 0) / 2) + mined(c, side) + harvest(c, l, turn) + (TWISTS[c.war]?.silver?.(c, side) ?? 0) - upkeep(c, side)); };
/** Men who are not at home must be paid: a silver for every two bands beyond those that the war began with, ten at the least. */
export const keptAt = (c: Conquest, side: Who): number => Math.max(10, sideOf(c, side).armies.length - 1 + sideOf(c, side).armies.reduce((n, a) => n + a.units.reduce((m, u) => m + u[1], 0), 0));
export const bandsOf = (c: Conquest, side: Who): number => armiesOf(c, side).reduce((n, a) => n + a.units.length, 0);
export const upkeep = (c: Conquest, side: Who): number => Math.floor(Math.max(0, bandsOf(c, side) - keptAt(c, side)) / 2);
/** A man with a bad wound gives orders from his bed: what he is good at is not there until he is up. */
export const fit = (x: Leader): boolean => x.health >= 40;
export const has = (a: Army, g: Lesson): boolean => (fit(a.chief) && (a.chief.gift === g || !!a.chief.knows?.includes(g))) || (a.aide?.gift === g && (a.aide.health ?? 100) >= 40);
/** The second man takes over, as he is. */
export const leads = (x: Aide): Leader => ({ name: x.name, gift: x.gift, health: x.health ?? 100, ...(x.knows ? { knows: x.knows } : {}), ...(x.wins ? { wins: x.wins } : {}) });

const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
/** The season of a turn, counted from the spring of the first year. */
/** The seasons of a life's calendar, by the month: its winter runs from November to February, and is one. */
const MONTHLY = [-1, -1, 0, 0, 0, 1, 1, 1, 2, 2, 3, 3];
const monthOf = (m: { at: number; turn: number; per: number }, turn: number): number => m.at + (turn - m.turn) * m.per;
export const seasonNo = (c: Conquest, turn = c.turn): number => { const w = war(c); if (w.months) { const m = monthOf(w.months, turn), y = Math.floor(m / 12); return y * 4 + MONTHLY[m - y * 12]; } return w.season + Math.floor(((turn - 1) * 4) / (w.pace ?? 4)); };
export const yearAt = (c: Conquest, turn = c.turn): number => { const w = war(c); if (w.months) { const y = Math.floor(monthOf(w.months, turn) / 12); return y > 0 ? y : y - 1; } const n = seasonNo(c, turn), y = w.year + Math.floor(n / 4); return w.year < 0 && y >= 0 ? y + 1 : y; };
export const seasonAt = (c: Conquest, turn = c.turn): string => SEASONS[((seasonNo(c, turn) % 4) + 4) % 4];
export const wintry = (c: Conquest, turn = c.turn): boolean => seasonAt(c, turn) === 'Winter';
/** What a side has done, and how often: the enemy learns from it. */
export const did = (c: Conquest, side: Who, what: string): void => { const l = (c.did ??= [{}, {}])[side]; l[what] = (l[what] ?? 0) + 1; };
export const often = (c: Conquest, side: Who, what: string): number => c.did?.[side][what] ?? 0;
export const CAP = 8;
/** What a man is called where there is no room for all of his name: Scipio, Hannibal the son of Gisco is Hannibal, Antiochus the Great is Antiochus; a people keeps all of its name. */
export const shortOf = (n: string): string => (/^(The|A) /.test(n) ? n : /,| the | of /.test(n) ? n.split(/,| the | of /)[0].split(' ').pop()! : n.split(' ').pop()!);

/** Turns in which the raiders of a legate's first fight are nobody's but his, and nothing greater comes for him (R806, legatus.ts). */
export const HIS_OWN = 4;
/** His first fight is still before him. */
export const greenAt = (c: Conquest): string | undefined => (c.column ? c.column.first : c.first);
export const green = (c: Conquest): boolean => { const t = c.column ?? c.tally; return !!greenAt(c) && t.won + t.lost === 0; };
/** The army that he learns with: his column, or the one that the general leads himself. */
export const hisOwn = (c: Conquest): Army | undefined => c.armies.find((a) => (c.column ? a.id === c.column.id : a.side === c.me && !!a.chief.general));
