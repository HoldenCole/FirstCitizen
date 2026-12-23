// The first year of a man who begins in office (R716), as it stands: one line of JSON in s.sflags.honos. A leaf, so that the
// senate's count and the other beginnings can ask it (engine/honos.ts moves it on).
import type { GameState } from './types';
import type { HonKind, Want } from '../data/honos';

/** Who has a part of the count: he, nobody, the enemy. */
export type Side = 1 | 0 | -1;
export interface HonosState {
  kind: HonKind; foe: string; friend: string;
  /** count: before the vote; after: the enemy answers; court: he is sued; over */
  phase: 'count' | 'after' | 'court' | 'over';
  /** what was chosen on the first day: a law, a decree or a show; its place in the list */
  bill: string;
  side: Side[]; want: Want[];
  /** the parts the enemy will work on when the month ends; those asked this month; those guarded */
  marks: number[]; tried: number[]; held: number[];
  /** errands left this month */
  left: number;
  /** the month played at whose end it is decided, and the motion before the House */
  day: number; motion?: string;
  /** the enemy's standing, 0 to 100; what speaks for the player before the judge, and what against */
  power: number; pro: number; con: number;
  /** how many parts have been paid */
  paid?: number;
  won?: 1 | 0; step: number; due: number; cases: number; end: '' | 'vici' | 'victus' | 'pax'; mark: string;
  /** the last errand, for the line under the count */
  last: string; lastAt?: number; ok?: 1 | 0;
  /** what the day won or cost him, till the month is over */
  got?: string; gotAt?: number;
  /** a law of a later year of office (R724): the vote is the end of it, and no lawsuit follows. 2: he had begun in office, and
   *  `was` is what was said of that at the end. `who`: whose it is, where he is not the first of his house */
  later?: 1 | 2; was?: string; who?: string;
  /** the vote has been put off once, till he has seen it (honos_vote) */
  called?: 1;
}
export function honosOf(s: GameState): HonosState | undefined {
  try { return s.sflags.honos?.startsWith('{') ? JSON.parse(s.sflags.honos) as HonosState : undefined; } catch { return undefined; }
}
export const keepHonos = (s: GameState, h: HonosState): void => { s.sflags.honos = JSON.stringify(h); };
/** He began in office, at about thirty. */
export const beganInOffice = (s: GameState): boolean => s.sflags.honos !== undefined && s.player.generation === 1 && honosOf(s)?.later !== 1;
/** It is his own, and not his father's. */
export const honosMine = (s: GameState, h: HonosState): boolean => (h.who ? h.who === s.playerId : s.player.generation === 1);
