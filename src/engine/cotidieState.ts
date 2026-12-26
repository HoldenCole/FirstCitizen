// Which day of data/dailyLife.ts comes next (R538c). Each stock scene has versions for the age it falls in; one that this
// life has not had comes before any old one, except under the late Republic and the high Empire, whose days the older
// scenes were written for: there the two take turns. Kept free of event imports, so that the actions can use it. No dice.
import { imperialNames } from './factionNames';
import type { GameState } from './types';
import { DAYS_REPUBLIC, type DayScene, type Place } from '../data/dailyLife';
import { DAYS_EMPIRE } from '../data/dailyLifeEmpire';
import { DAYS_MORE } from '../data/dailyLifeMore';
import { CALLING_WORDS, OFFICE_WORDS, RANK_WORDS, type Rung } from '../data/periodWords';
import { periodOf, type Period } from '../data/periods';
import { christianStatus } from './faithState';
import { hasAtrium } from './house';
import { ofStanding } from './station';
import { newlyCrowned } from './timeline';
import { tellIndex, untold } from './told';

/** Days of the winter after Cannae, unseen where that battle was won (R562): the slaves bought for the legions. */
const OF_CANNAE = new Set(['h2_mentor_volones']);
export const DAYS: DayScene[] = [...DAYS_REPUBLIC, ...DAYS_EMPIRE, ...DAYS_MORE];
const BY_ID = new Map(DAYS.map((d) => [d.id, d]));
const BY_PLACE = new Map<Place, DayScene[]>();
for (const d of DAYS) BY_PLACE.set(d.place, [...(BY_PLACE.get(d.place) ?? []), d]);
export const dayOf = (id: unknown): DayScene | undefined => BY_ID.get(String(id ?? ''));
export const daysAt = (p: Place): DayScene[] => BY_PLACE.get(p) ?? [];

/** The year whose daily life he lives: the calendar's, but a Republic that has outlived 31 BC keeps the Republic's days, and
 *  one man's rule that came before Augustus has none of its own (the older scenes serve). */
export function dayYear(s: GameState): number | undefined {
  if (imperialNames(s)) return s.year < -30 ? undefined : s.year >= 313 && christianStatus(s) < 3 ? 311 : s.year; // and no bishops' courts where the faith was never made lawful
  return s.year >= -30 ? -60 : s.year;
}
export const ageOfDay = (s: GameState): Period | undefined => { const y = dayYear(s); return y === undefined ? undefined : periodOf(y); };

/** An office, a rank or a calling as this age would describe it (data/periodWords.ts). */
const RUNGS = { office: OFFICE_WORDS, rank: RANK_WORDS, calling: CALLING_WORDS };
export function rung<T extends { id: string; desc: string }>(s: GameState, kind: keyof typeof RUNGS, d: T): T & Rung {
  const a = ageOfDay(s);
  return { ...d, ...(a && RUNGS[kind][d.id]?.[a]) };
}

/** A governor before a jury court of senators and knights: no man of the street, and no freed slave, was given that to speak. */
const OF_STANDING = new Set(['r_advocate_bench']);
/** Mornings of a great house, whose matter is its hall, its storeroom or its slaves: not for a man in a rented room. */
const OF_THE_HALL = new Set(['h_callers_lists', 'h_callers_levy', 'h_callers_slave', 'r_callers_votes', 'e_callers_rounds',
  'h2_callers_refugee', 'e2_callers_dole', 'e2_callers_poet', 't2_callers_tenant', 'c2_callers_widow', 'c2_callers_deacon']);
/** A journey to wish an emperor joy, and another man in his place: only when the throne has just changed hands. */
const OF_AN_ACCESSION = new Set(['t2_mentor_envoy']);
const suits = (s: GameState, id: string): boolean => (!OF_AN_ACCESSION.has(id) || newlyCrowned(s, 3)) && (!OF_STANDING.has(id) || ofStanding(s)) && (!OF_THE_HALL.has(id) || hasAtrium(s)) && !(id === 'h_baths_small' && !!s.magistrates.aedile?.includes(s.playerId)); // the aedile is not told of the aedile
/** The days of this place that belong to the year and to the man, and have not been told in this life. */
function left(s: GameState, p: Place): number[] {
  const y = dayYear(s);
  return y === undefined ? [] : untold(s, `day_${p}`, daysAt(p).map((d, i) => (y >= d.from && y <= d.to && !(y === d.from && s.month < (d.since ?? 0)) && (!d.months || d.months.includes(s.month)) && suits(s, d.id) && !(OF_CANNAE.has(d.id) && s.sflags.hwc_hannibal_cannae === 'won') ? i : -1)).filter((i) => i >= 0));
}
export const hasDay = (s: GameState, p: Place): boolean => left(s, p).length > 0;

/** Take the next day of this place and remember it; '' when there is none left. */
export function takeDay(s: GameState, p: Place): string {
  const l = left(s, p);
  return l.length ? daysAt(p)[tellIndex(s, `day_${p}`, l)].id : '';
}
/** A day chosen but not shown after all is untold again. */
export function putBack(s: GameState, id: unknown): void {
  const d = dayOf(id), i = d ? daysAt(d.place).indexOf(d) : -1;
  if (!d || i < 0) return;
  s.flags[`told_day_${d.place}`] &= ~(1 << i);
  if (s.heard?.[`day_${d.place}`]) s.heard[`day_${d.place}`] &= ~(1 << i);
}
/** Scenes that come so seldom (twice at the same work in one month) that the age's own goes first. */
const SELDOM = new Set<Place>(['advocate', 'speech', 'trade', 'desk']);
/** The same where an older scene stands beside it: they take turns in the ages the older one was written for. */
export function dayInstead(s: GameState, p: Place): string {
  if (!hasDay(s, p)) return '';
  const age = ageOfDay(s);
  if (age === 'lateRepublic' || age === 'highEmpire') {
    const k = `told_dayTurn_${p}`, n = s.flags[k] ?? (age === 'highEmpire' || SELDOM.has(p) ? 1 : 0);
    s.flags[k] = n + 1;
    if (n % 2 === 0) return '';
  }
  return takeDay(s, p);
}
