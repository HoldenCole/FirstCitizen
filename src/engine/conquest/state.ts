// Conquest (R731): the state of one war, and the small questions that everything else asks of it. It is plain JSON of its own
// and has nothing to do with GameState: a life never reads it. `rng` is the same small generator that a life uses.
import { warOf, type Chief, type Gift, type Kind, type Place, type Side, type War, type WarId } from '../../data/conquest';
import type { Acies } from '../acies';
import type { Ordo } from '../ordo';
import type { GameState } from '../types';
import type { FoeLine, Line, Shape } from './line';
import { TWISTS, type Kept } from './twists';

export type Who = 0 | 1;
export type Level = 'easy' | 'even' | 'hard';
export type Strat = 'ambush' | 'night' | 'gate' | 'fresh' | 'omen';
export interface Unit { k: Kind; /** out of a hundred */ men: number; /** battles won: 0 to 2 count */ vet: number; /** its own name, where it is nobody's ordinary troops */ name?: string }
export interface Leader { name: string; gift?: Gift; health: number; general?: true }
export interface Army { id: number; side: Who; at: string; units: Unit[]; chief: Leader; aide?: Chief; /** steps left this turn, and whether it has fought */ steps: number; struck?: true; /** he came before these walls this turn, and has no ladders yet */ camped?: true; hungry?: number; /** where it came from last */ from?: string }
export interface Town { owner: 0 | 1 | 2; /** the men on its walls: 1 to 5 bands */ garr: number }
/** What an army of the other side means to do, as it can be seen from yours. */
export interface Intent { army: number; to: string; p?: number; /** he wants you to think so */ feint?: true }
export type FightKind = 'field' | 'siege' | 'sea';
/** A battle that waits for you, or is being fought. `p` is your chance, as the staff see it. */
export interface Fight { kind: FightKind; at: string; from: string; mine: number; foe?: number; /** you came to him */ attack: boolean; p: number; garr?: number; a?: Acies; o?: Ordo; /** where he went down into the line, and how often today (rank.ts) */ lane?: number; downs?: number; /** the module that fights it, when it is not a field (seam.ts) */ x?: unknown; /** how it stood when it began (acies.ts tide) */ t0?: number; used: Strat[]; hisUsed: Strat[];
  /** how the two armies are drawn up, and whether it is fought by night (R736, line.ts) */ line?: Line; his?: FoeLine; night?: true }
/** Something that happened on the map, for the picture and its one line. */
export interface News { at: string; by: 0 | 1 | 2; kind: 'take' | 'battle' | 'hold' | 'hunger' | 'join' | 'refuse' | 'landing' | 'starve'; text: string; good?: boolean; from?: string }
export interface Tally { turns: number; won: number; lost: number; bands: number; hisBands: number; taken: number; line: number }
export interface Conquest {
  v: 1; war: WarId; seed: number; rng: number; me: Who; level: Level; turn: number; of: number;
  towns: Record<string, Town>; armies: Army[]; next: number; silver: [number, number]; ships: [number, number]; strat: [Strat | undefined, Strat | undefined];
  /** men who have taken service already */ hired: string[]; /** an embassy goes out once in a turn */ sent: [boolean, boolean]; /** who has marched against the people of neither side */ ill: [number, number];
  phase: 'mine' | 'his' | 'over'; /** his armies that have still to move */ queue: number[]; fight?: Fight; plan: Intent[]; news: News[]; /** how you have stood in your last battles: he remembers it (line.ts) */ habit?: Shape[]; won?: Who; how?: 'map' | 'army' | 'end'; tally: Tally;
  /** what the rule that belongs to this war alone keeps in mind (twists.ts) */ own?: Kept;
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
/** The places that bread reaches: those of a side that hang together with its seat, or with a country that feeds it. */
export function fed(c: Conquest, side: Who): Set<string> {
  const w = war(c), own = TWISTS[c.war], out = new Set<string>(), q = Object.keys(w.places).filter((k) => c.towns[k].owner === side && (w.places[k].feeds === side || own?.feeds?.(c, side, k) || (w.places[k].rank === 'seat' && w.places[k].of === side)));
  q.forEach((k) => out.add(k));
  for (let k = q.shift(); k !== undefined; k = q.shift()) for (const n of near(c, k)) if (!out.has(n.to) && c.towns[n.to].owner === side && !(n.sea && own?.cut?.(c, side))) { out.add(n.to); q.push(n.to); }
  return out;
}
/** Does an army that stands there eat? In a place that is fed, or before one that is next to such a place. */
export const eats = (c: Conquest, a: Army, at = a.at, f = fed(c, a.side)): boolean => f.has(at) || a.chief.gift === 'store' || a.aide?.gift === 'store' || !!TWISTS[c.war]?.forage?.(c, a.side) || (c.towns[at].owner !== a.side && near(c, at).some((n) => f.has(n.to) && !(n.sea && TWISTS[c.war]?.cut?.(c, a.side))));
export const worthOf = (c: Conquest, side: Who): number => held(c, side).reduce((n, k) => n + placeOf(c, k).worth, 0);
/** What comes in with a turn. A place with an enemy before its walls pays nothing. */
export function income(c: Conquest, side: Who): number {
  const n = 3 + Math.floor(held(c, side).filter((k) => !armyAt(c, k, other(side))).reduce((x, k) => x + placeOf(c, k).worth, 0) / 2), own = TWISTS[c.war]?.silver?.(c, side);
  return own === undefined ? n : Math.max(1, n + own);
}
export const has = (a: Army, g: Gift): boolean => a.chief.gift === g || a.aide?.gift === g;

const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
/** The season of a turn, counted from the spring of the first year. */
export const seasonNo = (c: Conquest, turn = c.turn): number => { const w = war(c); return w.season + Math.floor(((turn - 1) * 4) / (w.pace ?? 4)); };
export const yearAt = (c: Conquest, turn = c.turn): number => { const w = war(c), n = seasonNo(c, turn), y = w.year + Math.floor(n / 4); return w.year < 0 && y >= 0 ? y + 1 : y; };
export const seasonAt = (c: Conquest): string => SEASONS[seasonNo(c) % 4];
export const wintry = (c: Conquest): boolean => seasonAt(c) === 'Winter';
export const CAP = 8;
