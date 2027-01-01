// What the road of his life does to other things (R888; the rules are engine/vocatio.ts): kept apart, so that the price list can read it.
import { ROADS, type Road } from '../data/vocatio';
import type { GameState } from './types';

export interface Vocation {
  who: string; /** how far each road has drawn him */ lean: Partial<Record<Road, number>>;
  /** the one he has chosen, since when (months of the game), and how many of its steps he has made */ road?: Road; since?: number; step?: number;
  /** the first step on it is made easy for him, once */ way?: 1;
  /** the days that have turned him, and the month of the last */ seen: string[]; last?: number; /** nobody asks him again before this month */ not?: number;
  /** who made him the offer */ by?: string; /** what each of the three steps asks */ goals?: number[]; /** a man who has been turned this way: the offer comes next month */ to?: Road; /** a step made this month */ news?: string; /** he has come to the end of it */ done?: 1;
}
export const vocOf = (s: GameState): Vocation | undefined => (s.voc?.who === s.playerId ? s.voc : undefined);
export const roadOf = (s: GameState): Road | undefined => vocOf(s)?.road;
/** An action of his road costs a point less; the first step on it nothing. */
export function roadCheaper(s: GameState, id: string): 'free' | boolean {
  const v = vocOf(s), r = v?.road && ROADS[v.road]; if (!v || !r) return false;
  return v.way && r.way.includes(id) ? 'free' : r.acts.includes(id);
}
/** While a boy's season goes by, his savings lie aside (engine/vicus.ts passSeason): points he is given meanwhile are counted here. */
export const ASIDE: { got?: number } = {};
/** Filled by engine/vocatio.ts, which reads the table of actions' neighbours and so cannot be read by it. */
export const DRAW: { by?: (s: GameState, id: string) => void; /** his routine is at work, not he */ off?: boolean } = {};
export const drawnHook = (s: GameState, id: string): void => { if (!DRAW.off) DRAW.by?.(s, id); };
export function byRoutine<T>(f: () => T): T { const was = DRAW.off; DRAW.off = true; try { return f(); } finally { DRAW.off = was; } }
