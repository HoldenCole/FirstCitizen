// The election that is played (R722), as it stands: a part of the candidacy, so that it ends with it. A leaf, so that the
// count itself (elections.ts candidateScore) can read what was won in each part; engine/comitia.ts moves it on.
import type { GameState, Person } from './types';
import type { Assembly, DayKind } from '../data/comitia';

export type Way = 'hand' | 'purse' | 'favour';
/** What a rival is about to do on the day: which man of the ballot, what, and in which part. */
export interface HisStroke { who: number; k: 'friends' | 'silver' | 'jeer'; at: number }
/** The day of the vote: the men of the ballot by their place in `ids`, and the parts in the order of `order`. */
export interface Dies {
  order: number[]; /** how many have been called */ at: number;
  ids: string[]; /** strength before the day; 1 and 2: history's men, whom no ordinary man passes */ b: number[]; pri: number[];
  /** what the day has added; units for each man; the men declared, first to last */
  d: number[]; n: number[]; in: string[];
  /** how many of each part named him, as they were called */
  v?: Record<string, number>;
  /** won today in one part, by "man:part" */
  x: Record<string, number>;
  left: number; used: Partial<Record<DayKind, number>>; tried: string[]; first: string;
  next?: HisStroke;
  last?: { at: number; got: number[]; in: string[]; his?: HisStroke; stopped?: 1; sway?: 1 };
  said?: { k: DayKind; ok: boolean; at?: number; who?: string };
  /** what turned a part of it, his doing (who 0) or theirs: for the last word on the day */
  tale: { at: number; who: number; k: DayKind | HisStroke['k']; got: number }[];
  over?: 1;
}
export interface Petitio {
  asm: Assembly;
  /** what he has won in each part, and what each rival has */
  mine: number[]; his: Record<string, number[]>;
  like: Way[];
  /** where the foremost of them go this month; where he has been himself */
  marks: { id: string; at: number }[]; went: number[];
  /** how often he has gone to each part, for all the canvass */
  seen: number[];
  ally?: string; /** the men who would not be joined */ no: string[]; /** how often a man has been blackened */ down: Record<string, number>;
  last: string; ok?: 1 | 0;
  day?: Dies;
}
/** What the whole field knows of a pact, of a man blackened: in votes everywhere. */
export const PACT = 3, DOWN = 5;

export const petitio = (s: GameState): Petitio | undefined => s.player.candidacy?.play;
/** A stain counts less the second time. */
export const stain = (g: Petitio, id: string): number => { const n = g.down[id] ?? 0; return n ? DOWN * (2 - 0.5 ** (n - 1)) : 0; };
export const allround = (g: Petitio, id: string, me: string): number => (id === me ? (g.ally ? PACT : 0) : (g.ally === id ? PACT : 0) - stain(g, id));
/** The mean of a list over the parts, each by its size. */
export const meanOf = (a: number[] | undefined, sizes: number[]): number => (a ? sizes.reduce((x, n, i) => x + n * (a[i] ?? 0), 0) / sizes.reduce((x, n) => x + n, 0) : 0);
/** What the canvass from part to part is worth over the whole vote, for him or for a rival: a part of the score. */
/** Going round tells everywhere a little, once for each part of the voters he has been to: the same men asked again are the
 *  same men. `most`: what is left of all that canvassing can do. */
export const ROUND = 2;
export function petitioPart(s: GameState, p: Person, sizes: Record<Assembly, { n: number }[]>, most: number): number {
  const g = petitio(s);
  if (!g) return 0;
  const n = sizes[g.asm].map((x) => x.n);
  return Math.round(meanOf(p.id === s.playerId ? g.mine : g.his[p.id], n) + (p.id === s.playerId ? Math.max(0, Math.min(most, ROUND * g.seen.filter((x) => x).length)) : 0) + allround(g, p.id, s.playerId));
}
