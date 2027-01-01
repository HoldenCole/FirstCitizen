// What is kept of a boy's street (R886): who holds which place, his band, the boy against him and the game being played. The rules
// are engine/vicus.ts and engine/ludi.ts; this module imports nothing but types, so that childState.ts may read it.
import type { Gift, LudusKind } from '../data/vicus';
import type { GameState } from './types';

export interface Mate { n: string; gift: Gift; /** a friend who is somebody's son */ id?: string; /** he sits out the next season */ hurt?: 1 }
/** a boy in a race: how far he is, and his breath */
export interface Runner { x: number; wind: number; did?: string }
/** a boy on a wall: how high, and whether he has fallen or stopped */
export interface Climber { h: number; out?: 'fell' | 'stays'; did?: string }
export type Blow = 'rush' | 'throw' | 'stand';
export interface Ludus {
  kind: LudusKind; /** which of the six places */ at: number; /** it is his own, and they have come for it */ raid?: 1; round: number;
  /** who has been called on already */ used: string[]; /** called on for this turn */ now?: Gift[];
  me?: Runner; him?: Runner; /** the hurdle of each stretch */ way?: number[];
  a?: Climber; b?: Climber; steady?: number;
  hp?: [number, number]; most?: [number, number]; /** what they mean to do, and what it looks like */ means?: Blow; sign?: Blow; last?: [Blow, Blow];
  mine?: number[]; his?: number[]; keep?: boolean[]; throws?: number; score?: [number, number];
  said?: string; over?: 'won' | 'lost'; /** told when it is over */ came?: string;
}
export interface Vicus {
  who: string; /** which of the three parts of the city */ region: number; /** seasons he has had in it */ turn: number;
  /** 1 his, -1 the other boy's, 0 nobody's */ own: (-1 | 0 | 1)[]; had: number[];
  band: Mate[]; foe: { n: string; gift: Gift; id?: string }; /** he has been out this season */ gone?: 1;
  raid?: number; game?: Ludus; /** two boys who would come in with him */ offer?: Mate[];
  won: number; lost: number; /** which of the three he was king of */ crowns: number[]; /** the last thing that happened there */ said?: string;
  /** he lives it month by month, as it was */ off?: 1;
}
/** The boy who has the street now, and lives by seasons. */
export const onStreet = (s: GameState): Vicus | undefined => (s.vicus && !s.vicus.off && s.vicus.who === s.playerId && s.sflags.ward === s.playerId ? s.vicus : undefined);
