// What a man has in hand on the side, and what the finished ones are worth to him for the rest of his life (data/parerga.ts,
// R898). Only sums: the callings, the courts, the accounts and the elections ask here. The rules are engine/parergon.ts.
import { SIDE, type SideEdge } from '../data/parerga';
import type { GameState } from './types';

export interface SideWork {
  id: string; /** for whom, if it is for somebody */ who?: string;
  since: number; done: number; /** how good it is: five in a hundred at the end for each */ q: number;
  /** the turning points that he has come to */ beat: number;
  /** the month of the last sitting, and how many there were in it */ at?: number; n?: number;
}
/** One that is finished: `x` is how much of its worth he kept, 1 being all of it. */
export interface SideDone { id: string; year: number; ok: boolean; x: number; who?: string }
export const sideOf = (s: GameState): SideWork | undefined => (s.player.side && SIDE[s.player.side.id] ? s.player.side : undefined);
export const sidesDone = (s: GameState): SideDone[] => s.player.sideDone ?? [];
type Share = Exclude<keyof SideEdge, 'pay' | 'year'>;
/** The sum of what his finished work gives to one thing. */
export const sideEdge = (s: GameState, k: Share): number => sidesDone(s).reduce((n, d) => n + (SIDE[d.id]?.edge[k] ?? 0) * d.x, 0);
/** …to how often he is ill: a factor, 1 being as often as anybody. */
export const sideHealth = (s: GameState): number => sidesDone(s).reduce((n, d) => n * (SIDE[d.id]?.edge.ill && d.x ? SIDE[d.id].edge.ill! : 1), 1);
/** …and to the pay of a calling, as a share. */
export const sidePay = (s: GameState, calling: string): number => sidesDone(s).reduce((n, d) => { const p = SIDE[d.id]?.edge.pay; return n + (p?.of.includes(calling) ? p.n * d.x : 0); }, 0);
