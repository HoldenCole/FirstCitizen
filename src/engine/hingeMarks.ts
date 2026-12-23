// What a man did in one of the great days, kept for the day it comes back to him (flags hgx_<key>: his own, and cleared
// when his heir takes the house, engine/successionKeys.ts HIS_PREFIXES).
import type { GameState } from './types';

const key = (k: string) => `hgx_${k}`;
/** Leave a mark, where an answer has more than one thing to keep or a chance decides it. */
export const mark = (s: GameState, k: string, v: number): void => { s.flags[key(k)] = v; };
/** The mark an answer left (hingeDays.ts Choice.mark), read by a scene of a later year. */
export const marked = (s: GameState, k: string): number => s.flags[key(k)] ?? 0;
/** He lived the day himself: the news of it is not told to him again. */
export const lived = (k: string) => (s: GameState, seen: boolean): void => { if (seen) s.flags[key(k)] = 1; };
/** He served in one of these provinces between these years, in the ranks, on a staff, in a post or in command. */
export const servedIn = (s: GameState, provinces: string[], from: number, to: number): boolean =>
  (s.player.journeys ?? []).some((j) => (j.by ?? s.playerId) === s.playerId && ['ranks', 'staff', 'post', 'command'].includes(j.what) && provinces.includes(j.place) && j.y >= from && j.y <= to);
/** A soldier's day comes before the orders that would send him elsewhere. */
export const beforeOrders = (s: GameState): string | undefined => (s.pending.some((e) => e.eventId === 'soldier_orders') ? 'soldier_orders' : undefined);
