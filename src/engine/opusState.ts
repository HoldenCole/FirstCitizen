// The great work that his house has in hand (R844), as it stands. Plain data in s.player.opus, and nothing here that needs the
// table of actions; engine/opus.ts moves it on. It passes to the heir: a half-built portico is nobody's private affair.
import type { HisPlan, OpusKind, OpusSite } from '../data/opera';
import type { GameState, Person } from './types';

export interface OpusPart { /** gang-months laid */ done: number; /** ...and how many of them have not set */ green: number; /** clamped with iron, and not laid again */ flaw?: 1 }
export interface OpusHis { foe?: string; foeP?: Person; done: number; crew: number; plan: HisPlan; sign: number; /** the month in which he opened his */ open?: number; last?: string }
export interface Opus {
  kind: OpusKind; name: string; god?: string; since: number;
  /** none while he is still choosing the ground */ site?: OpusSite;
  /** the builder sees to all of it */ auto?: 1;
  parts: OpusPart[]; crew: number; /** gangs on each part; the rest cut stone in the yard */ at: number[];
  stone: number; /** the price of stone, 1 being the usual one */ price: number;
  /** the public money: what is left of the year's four shares, and how many each has had */ purse: number; mine: number; theirs: number;
  /** a part that has cracked: nobody works till he has said what to do */ crack?: number;
  /** what he has done this month */ did: { m: number; l: string[] };
  /** stories told about it */ talk: number; spent: number; dead: number;
  his?: OpusHis; last: string;
}
export const opusOf = (s: GameState): Opus | undefined => s.player.opus;
