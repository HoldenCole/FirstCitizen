// The place that he has on a general's staff (R908), and the general whom he served under, when he is home again (R907): what every
// other page may ask of them. The work is engine/officium.ts, the man at home engine/dux.ts. No events and no dice here.
import type { RoleId } from '../data/officium';
import type { GameState, Person } from './types';

export interface Officium {
  /** whom he serves, where, and since when (absolute months) */
  g: string; prov: string; since: number; officer?: 1;
  role: RoleId; /** when he took this place */ from: number;
  /** the month that `did` counts for, and what he has done in it */
  at: number; did: string[];
  /** the general's trouble of this month; `ok` when it has been tried */
  knot?: { id: string; ok?: 0 | 1 };
}
/** The general whom he served under. He is a man in Rome after that, and so is he. */
export interface Dux {
  who: string; id: string; prov: string; officer?: 1; /** the place that he had with him, if he had one */ role?: RoleId; lv?: number;
  /** the month in which they parted */ from: number;
  /** what they are to each other, 0 to 100 */ b: number;
  /** scenes that have been, and the month of the last one */ did: string[]; last: number;
  /** when he last went to him, and when he last asked for each thing */ went?: number; ask: Record<string, number>;
  said?: string;
}
/** Work well done in a place, and how far he has come in it: he keeps both from one general to the next. */
export const doneIn = (s: GameState, r: RoleId): number => s.flags[`tab_rn_${r}`] ?? 0;
export const stepIn = (s: GameState, r: RoleId): number => s.flags[`tab_rl_${r}`] ?? 0;
/** Whom he serves now, as an aide or as an officer. */
export function staffOf(s: GameState): { g: Person | undefined; id: string; prov: string; officer: boolean } | undefined {
  const a = s.player.aide, o = s.player.staffPost;
  return a ? { g: s.people[a.general], id: a.general, prov: a.province, officer: false } : o ? { g: s.people[o.governorId], id: o.governorId, prov: o.province, officer: true } : undefined;
}
export const duxOf = (s: GameState): Dux | undefined => (s.dux?.who === s.playerId ? s.dux : undefined);
/** The man himself, while he lives. */
export const oldGeneral = (s: GameState): Person | undefined => { const d = duxOf(s), p = d && s.people[d.id]; return p?.alive ? p : undefined; };
