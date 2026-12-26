// The contest of the season (R724), as it stands: what he has set himself, against whom, and how far each of them has got.
// Plain data in s.player.certamen, and nothing here that needs the table of events. engine/certamen.ts moves it on.
import type { GameState, Person } from './types';
import type { CertKey } from '../data/certamina';

/** five columns under the enemy: how sound each is; the one he would mend, whether he will mend it or how he will strike, what you have stopped */
export interface Props { t: 'props'; hp: number[]; mend: number; blow: 'name' | 'purse' | 'crowd' | 'mend'; cover?: 1; hold?: 1; err: number; /** how often a man has been bought, and when last: each asks twice what the one before him did */ paid?: number; paidAt?: number }
/** the stair: where each stands, the porters' steps, and what the other will do */
export interface Stair { t: 'stair'; me: number; him: number; n: number; gates: number[]; open: number[]; plan: 1 | 2 | -1; bar?: 1 }
export type Stone = { k: 0 | 1 | 2; w: number };
/** the scales: what each has laid in, what he will lay in next, and which of the three kinds counts double in that house */
export interface Scales { t: 'scales'; mine: Stone[]; his: Stone[]; plan: Stone; love: 0 | 1 | 2; know?: 1; pledged: number }
/** the market: four prices, what each has in store, what he will do, and what the ships will bring */
export interface Market { t: 'market'; price: number[]; mine: number[]; his: number[]; gain: number; hisGain: number; plan: { sell: boolean; i: number }; tide: number[]; know: number[]; unit: number }
/** the crowd: the voices that are sure for each, the night that is running, and where he means to draw yours away */
export interface Crowd { t: 'crowd'; safe: number; his: number; night?: { n: number; crowd: number }; plan: number; stand?: 1; goal: number; /** bread given out this month */ fed?: 1 }
/** the creditors at the door: how many terms are still open, how much water is left in his clock, whose paper he will buy */
export interface Doors { t: 'doors'; need: number[]; sand: number[]; sum: number[]; mark: number; seized: number; /** a friend has stood surety: once */ surety?: 1 }
export type Board = Props | Stair | Scales | Market | Crowd | Doors;

export interface Certamen {
  key: CertKey; man: string; foe: string;
  /** a man of the street, whom the lists of the great houses do not know */
  foeP?: Person;
  /** whom or what it is about: a son, a war, a great man; and the bride or the groom */
  aim?: string; aim2?: string; bride?: import('./family').Match;
  since: number; until: number;
  b: Board;
  /** the last stroke or the last thing he did, in a line */
  last: string; ok?: 1 | 0; his?: string;
  /** the month in which a deed in the city moved it */
  deed?: number;
  /** what this month brings beside his move (data/certamina.ts MONTH_TURNS), and what the last one brought */
  turn?: import('../data/certamina').MonthTurn; turned?: import('../data/certamina').MonthTurn;
}
/** What became of the last one, for the month in which it ended; and the month in which he wanted none. */
export interface CertPast { at: number; key?: CertKey; won?: 1 | 0; line?: string; foe?: string; foeP?: Person; no?: number; last?: CertKey }

export const certamenOf = (s: GameState): Certamen | undefined => (s.player.certamen?.man === s.playerId ? s.player.certamen : undefined);
export const certFoe = (s: GameState, c: { foe?: string; foeP?: Person }): Person | undefined => c.foeP ?? s.people[c.foe ?? ''];
/** Voices, steps, gains: how far each has got, for the line at the head of the board. */
export function certCount(b: Board): { me: number; him: number; of?: number } {
  switch (b.t) {
    case 'props': return { me: b.hp.filter((x) => !x).length, him: b.hp.filter((x) => x).length, of: 3 };
    case 'stair': return { me: b.me, him: b.him, of: b.n };
    case 'scales': return { me: weigh(b, b.mine), him: weigh(b, b.his) };
    case 'market': return { me: b.gain, him: b.hisGain };
    case 'crowd': return { me: b.safe, him: b.his, of: b.goal };
    case 'doors': return { me: b.need.filter((x) => !x).length, him: b.seized, of: b.need.length };
  }
}
/** What a pan weighs as far as he knows: the kind they love counts double once the nurse has told him. */
export const weigh = (b: Scales, pan: Stone[], truly = !!b.know): number => pan.reduce((n, x) => n + x.w * (truly && x.k === b.love ? 2 : 1), 0);
