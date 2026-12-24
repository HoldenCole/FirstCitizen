// Conquest: what you are known for (R743). At the end of a war it is written down what you did most, and the next enemy has
// heard of it: the last wars count for more than the first, and a man who does something else is soon known for nothing.
import type { Habit } from '../../data/conquest/strategies';
import { often, other, placeOf, type Conquest } from './state';

export interface Habits { /** wars that have been counted */ n: number; /** from 0 to 1 */ of: Partial<Record<Habit, number>> }
const HABITS: Habit[] = ['storm', 'field', 'dash', 'court', 'burn', 'ships', 'sit'];
const NEW = 0.45;
/** What one war says of you: how much more often than others you did a thing, turn for turn. */
export function ofWar(c: Conquest): Partial<Record<Habit, number>> {
  const t = Math.max(6, c.turn), a = (...x: string[]): number => x.reduce((n, k) => n + often(c, c.me, k), 0) / t, more = (x: number, usual: number, much: number): number => Math.max(0, Math.min(1, (x - usual) / (much - usual))), fights = a('siege', 'field');
  return { storm: more(a('siege'), 0.12, 0.26), field: more(a('field'), 0.3, 0.58), dash: often(c, c.me, 'dash') ? 0.7 : 0, court: more(a('woo'), 0.05, 0.16), burn: more(a('raid'), 0.12, 0.28), ships: more(a('searaid', 'seek', 'sea'), 0.14, 0.34), sit: more(a('dig', 'watch'), 0.32, 0.6) * (fights < 0.35 ? 1 : 0.5) };
}
export function remember(h: Habits | undefined, c: Conquest): Habits {
  const x = ofWar(c), w = h?.n ? NEW : 1; return { n: (h?.n ?? 0) + 1, of: Object.fromEntries(HABITS.map((k) => [k, Math.round(((h?.of[k] ?? 0) * (1 - w) + (x[k] ?? 0) * w) * 100) / 100])) };
}
/** The one thing that everybody tells of you, after two wars at the least. In this war it can be something else by and by. */
export function knownFor(c: Conquest): Habit | undefined {
  const h = c.habits; if (!h || h.n < 2) return undefined;
  const l = HABITS.filter((k) => (h.of[k] ?? 0) >= 0.5).sort((a, b) => h.of[b]! - h.of[a]!); return l[0];
}
/** Has an army of yours come before his capital early in the war? */
export const dashes = (c: Conquest, at: string): boolean => c.turn <= Math.max(6, c.of * 0.35) && placeOf(c, at).rank === 'seat' && placeOf(c, at).of === other(c.me);
