// Conquest: what you are known for (R743). At the end of a war it is written down what you did most, and the next enemy has
// heard of it: the last wars count for more than the first, and a man who does something else is soon known for nothing.
import type { Habit } from '../../data/conquest/strategies';
import { often, other, placeOf, type Conquest } from './state';

export interface Habits { /** wars that have been counted */ n: number; /** from 0 to 1 */ of: Partial<Record<Habit, number>>; /** in how many wars running it was what you did most, up to the last one */ run?: Partial<Record<Habit, number>> }
const HABITS: Habit[] = ['storm', 'field', 'dash', 'court', 'burn', 'ships', 'sit'];
const NEW = 0.45, PLAIN = 0.4;
/** What one war says of you: how much more often than others you did a thing, turn for turn. */
export function ofWar(c: Conquest): Partial<Record<Habit, number>> {
  const t = Math.max(6, c.turn), a = (...x: string[]): number => x.reduce((n, k) => n + often(c, c.me, k), 0) / t, more = (x: number, usual: number, much: number): number => Math.max(0, Math.min(1, (x - usual) / (much - usual))), fights = a('siege', 'field');
  return { storm: more(a('siege'), 0.08, 0.22), field: more(a('field'), 0.3, 0.58), dash: often(c, c.me, 'dash') ? 0.6 : 0, court: more(a('woo'), 0.05, 0.16), burn: more(a('raid'), 0.15, 0.32), ships: more(a('searaid', 'seek', 'sea'), 0.14, 0.34), sit: more(a('dig', 'watch'), 0.32, 0.6) * (fights < 0.35 ? 1 : 0.5) };
}
export function remember(h: Habits | undefined, c: Conquest): Habits {
  const x = ofWar(c), w = h?.n ? NEW : 1, most = Math.max(PLAIN, Math.max(...HABITS.map((k) => x[k] ?? 0)) - 0.1); return { n: (h?.n ?? 0) + 1, of: Object.fromEntries(HABITS.map((k) => [k, Math.round(((h?.of[k] ?? 0) * (1 - w) + (x[k] ?? 0) * w) * 100) / 100])), run: Object.fromEntries(HABITS.map((k) => [k, (x[k] ?? 0) >= most ? (h?.run?.[k] ?? 0) + 1 : 0])) };
}
/** The one thing that everybody tells of you: what you did in your last two wars at the least, one after the other. Who does it once, and then something else, is known for nothing. */
export function knownFor(c: Conquest): Habit | undefined {
  const h = c.habits; if (!h || h.n < 2) return undefined;
  const l = HABITS.filter((k) => (h.of[k] ?? 0) >= 0.5 && (h.run?.[k] ?? 2) >= 2).sort((a, b) => h.of[b]! - h.of[a]!); return l[0];
}
/** Has an army of yours come before his capital early in the war? */
export const dashes = (c: Conquest, at: string): boolean => c.turn <= Math.max(5, c.of * 0.25) && placeOf(c, at).rank === 'seat' && placeOf(c, at).of === other(c.me);
