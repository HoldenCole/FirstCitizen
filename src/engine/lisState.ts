// How the one long matter of a life's first years stands (R703): a leaf, so that the scenes that must give way to it, or
// speak of it, can ask (inimicitiae.ts); engine/lis.ts moves it on.
import type { GameState } from './types';
import type { LisKey } from '../data/lis';

export type LisEnd = 'vici' | 'victus' | 'pax';
/** matter | the enemy's id | the next scene (0 to 6, 7 the first weeks after, 8 over) | the month it is due | what he chose |
 *  how it ended | what he did then | the town */
export interface LisState { key: LisKey; foe: string; step: number; due: number; did: string[]; end: '' | LisEnd; mark: string; town: string }
export function lisOf(s: GameState): LisState | undefined {
  const x = (s.sflags.lis ?? '').split('|');
  return x.length < 8 ? undefined : { key: x[0] as LisKey, foe: x[1], step: Number(x[2]), due: Number(x[3]), did: x[4].split(',').filter(Boolean), end: x[5] as LisState['end'], mark: x[6], town: x[7] };
}
export const keepLis = (s: GameState, l: LisState): void => { s.sflags.lis = [l.key, l.foe, l.step, l.due, l.did.join(','), l.end, l.mark, l.town].join('|'); };
/** It is still being fought. */
export const lisRuns = (s: GameState): boolean => { const l = lisOf(s); return !!l && !l.end; };
/** …and it is one in which his mother has a great part: what those at home want of him besides waits until it is over (coniunx.ts). */
export const lisAtHome = (s: GameState): boolean => lisRuns(s) && ['fama', 'nomen', 'servus'].includes(lisOf(s)!.key);
