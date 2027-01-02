// What is kept of a boy's street (R886): who holds which place, his band, the boy against him and the game being played. The rules
// are engine/vicus.ts and engine/ludi.ts; this module imports nothing but types, so that childState.ts may read it.
import type { Gift, LudusKind } from '../data/vicus';
import type { Role } from '../data/noti';
import type { GameState, StatKey } from './types';

export interface Mate { n: string; gift: Gift; /** a friend who is somebody's son */ id?: string; /** he sits out the next month */ hurt?: 1 }
/** a boy in a race: how far he is, and his breath */
export interface Runner { x: number; wind: number; did?: string }
/** a boy on a wall: how high, and whether he has fallen or stopped */
export interface Climber { h: number; out?: 'fell' | 'stays'; did?: string }
export type Blow = 'rush' | 'throw' | 'stand';
/** One thing that is going on this month, and what came of it. */
export interface Agenda { id: string; /** what he was told, and the figures of it */ r?: string; f?: string[]; /** it went badly */ bad?: 1 }
/** The people of his boyhood (R887, engine/noti.ts). */
export interface Noti {
  /** how many months he has had of them, and the one it is now */ n: number; key: number;
  names: Partial<Record<Role, string>>; bond: Partial<Record<Role, number>>; now: Agenda[];
  told: string[]; /** how he chose, where it can come back to him */ did: Record<string, string>; /** when each last did something for him */ rest: Partial<Record<Role, number>>; /** how often each has been asked, and each skill has come of it */ asked?: Partial<Record<Role, number>>; ups?: Partial<Record<StatKey, number>>;
  /** the boy of a good house */ boy?: string;
}
/** One thing that he has set out to do: how far he is, and how it went the last time. */
export interface Work { id: string; at: number; /** the month he last worked on it */ when?: number; said?: string; f?: string[]; bad?: 1; /** it is finished */ over?: 1 }
export interface Works { now: Work[]; done: string[]; /** the month it was looked over */ key?: number }
export interface Ludus {
  kind: LudusKind; /** which of the six places */ at: number; /** it is his own, and they have come for it */ raid?: 1; round: number;
  /** who has been called on already */ used: string[]; /** called on for this turn */ now?: Gift[];
  me?: Runner; him?: Runner; /** the hurdle of each stretch */ way?: number[];
  a?: Climber; b?: Climber; steady?: number;
  hp?: [number, number]; most?: [number, number]; /** what they mean to do, and what it looks like */ means?: Blow; sign?: Blow; last?: [Blow, Blow];
  mine?: number[]; his?: number[]; keep?: boolean[]; throws?: number; score?: [number, number];
  /** one call more than the rule */ luck?: 1;
  said?: string; over?: 'won' | 'lost'; /** told when it is over */ came?: string;
}
export interface Vicus {
  who: string; /** which of the three parts of the city */ region: number; /** months he has had in it */ turn: number;
  /** 1 his, -1 the other boy's, 0 nobody's */ own: (-1 | 0 | 1)[]; had: number[];
  band: Mate[]; foe: { n: string; gift: Gift; id?: string }; /** how often he has been out this month */ gone?: number;
  raid?: number; game?: Ludus; /** two boys who would come in with him */ offer?: Mate[];
  won: number; lost: number; /** which of the three he was king of */ crowns: number[]; /** how many new leaders have come against the king of this one, and whether the last of them is not beaten yet */ rivals?: number; rival?: 1; /** the last thing that happened there */ said?: string;
  /** one call more in the next game; so many outings more, which cost nothing; nobody comes next month */ luck?: 1; more?: number; calm?: 1; noti?: Noti;
  /** what he is working on (R891, engine/incepta.ts) */ work?: Works;
  /** before R891 a boy could live by the month without the street */ off?: 1;
}
/** The boy who has the street now. */
export const onStreet = (s: GameState): Vicus | undefined => (s.vicus && !s.vicus.off && s.vicus.who === s.playerId && s.sflags.ward === s.playerId ? s.vicus : undefined);
/** The month in which the news of the lake or of Cannae came to him: nobody is out playing (R902). */
export const griefNow = (s: GameState): boolean => s.flags.pue_grief === s.stats.monthsPlayed;
