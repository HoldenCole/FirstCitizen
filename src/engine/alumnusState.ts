// What the people who bring him up have made of him (R889; the rules are engine/alumnus.ts): kept apart, so that any page can read it.
import type { Kind, Manner } from '../data/alumnus';
import type { GameState, StatKey } from './types';

/** His guardian or the master of the house he lives in, his teacher, the man whose wing he is under, and two boys. */
export type Slot = 'g' | 't' | 'w' | 'p0' | 'p1';
export const SLOTS: readonly Slot[] = ['g', 't', 'w', 'p0', 'p1'];
export interface Bond { n: string; /** a person of the game, if he is one */ id?: string; k: Kind; /** 0 to 100 */ b: number; /** how many of 30, 60 and 90 he has reached */ step: number; /** the season of their last day, and of the last thing asked */ at?: number; asked?: number; /** how it went, for his line on the page */ said?: string; f?: string[] }
/** A day with one of them, while it is being played. */
export interface Play { slot: Slot; id: string; i: number; score: number; /** what came of each of the moments */ went: number[]; best?: Manner; said?: string; good?: boolean; over?: 1; f?: string[] }
export interface Alumnus {
  who: string; b: Partial<Record<Slot, Bond>>; /** what has been found out about each, by his key, or his name */ known: Record<string, Manner[]>; /** the days that have been, newest last */ seen: string[]; day?: Play;
  /** skills that came of a day well spent */ ups: Partial<Record<StatKey, number>>;
  /** who pays the teacher; `pick` while he has still to be chosen */ pays?: 'him' | 'self' | 'work'; pick?: 1;
  /** the month he moved into a great house, and whose */ home?: number; fam?: string;
  /** the month of the last offer, and when he may be asked again */ last?: number; not?: number; notHouse?: number; blamed?: 1; /** the master thinks that he took the cup: since when, and the son who did */ doubt?: { at: number; id: string }; books?: 1; leave?: number; met?: number;
  /** what he had asked of them as a man, and the man whose name he took */ end?: 1; son?: string; mourned?: 1;
}
export const alOf = (s: GameState): Alumnus | undefined => (s.alumnus?.who === s.playerId ? s.alumnus : undefined);
/** Does he live in a great man's house, as one of its own? */
export const housed = (s: GameState): boolean => alOf(s)?.home !== undefined;
