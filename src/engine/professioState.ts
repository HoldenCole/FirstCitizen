// What schooling is worth in a calling, and the places that a career has brought (data/professio.ts, R897): only sums, so that
// commerce.ts, education.ts and the actions can all ask. Kept in s.flags: art_h_<step> is the answer that he gave (1, 2 or 3).
import { KIN, SCHOOLED, STEPS, type CareerStep, type Keep } from '../data/professio';
import { COURSES } from '../data/schools';
import { CALLINGS } from '../data/trades';
import type { GameState } from './types';
import { aOrAn } from './util';

const has = (s: GameState, id: string): boolean => (s.player.diplomas ?? []).includes(id);
const pct = (x: number): string => `${Math.round(x * 100)}%`;
const list = (a: string[]): string => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
/** The courses that count in this calling and that he has finished, and those that he has not, the best first. */
export function bearing(s: GameState, calling: string): { done: [string, number][]; left: [string, number][] } {
  const all = Object.entries(SCHOOLED[calling] ?? {}).sort((a, b) => b[1] - a[1]), school = (s.player.diplomas ?? []).some((d) => COURSES[d]?.school);
  return { done: all.filter(([c]) => has(s, c)), left: all.filter(([c]) => !has(s, c) && !(school && COURSES[c]?.school)) };
}
/** What his studies add to the pay and the experience of it, as a share. */
export const schooling = (s: GameState, calling: string): number => bearing(s, calling).done.reduce((n, [, x]) => n + x, 0);
/** …to how fast he rises in it, half as much. */
export const progress = (s: GameState, calling: string): number => schooling(s, calling) / 2;
/** …and to the odds of what comes to him at work: a tenth of it. */
export const workEdge = (s: GameState): number => (s.player.calling ? Math.min(0.08, schooling(s, s.player.calling.id) * 0.1) : 0);
/** " Your schooling adds 40% to its pay and your progress (Rhetoric 20%, The Civil Law 20%). Voice and Delivery would add 15%." */
export function schoolLine(s: GameState, calling: string): string {
  const { done, left } = bearing(s, calling), sum = schooling(s, calling), best = left.slice(0, 2);
  return `${sum ? ` Your schooling adds ${pct(sum)} to its pay and ${pct(sum / 2)} to your progress (${done.map(([c, n]) => `${COURSES[c].name} ${pct(n)}`).join(', ')}).` : ' You have studied nothing that helps in it.'}${best.length ? ` ${list(best.map(([c, n]) => `${COURSES[c].name} would add ${pct(n)}`))}.` : ''}`;
}
/** What a course does for the callings: for the one that he follows, and which it opens. */
export function bearsOn(s: GameState, course: string, finished = false): string {
  const mine = s.player.calling?.id, n = mine ? SCHOOLED[mine]?.[course] : undefined;
  const opens = Object.values(CALLINGS).filter((c) => c.needs?.includes(course)).map((c) => c.name.toLowerCase()).filter((x) => !(COURSES[course].perk.includes(x)));
  const others = mine ? [] : Object.entries(SCHOOLED).filter(([c, x]) => (x[course] ?? 0) >= 0.1 && CALLINGS[c]).sort((a, b) => b[1][course] - a[1][course]).slice(0, 3);
  return `${opens.length ? ` It opens the calling of ${list(opens)}.` : ''}${n ? ` ${finished ? 'It adds' : 'It would add'} ${pct(n)} to the pay of your work as ${aOrAn(CALLINGS[mine!].name.toLowerCase())}.` : ''}${others.length ? ` It adds to what you would earn as ${list(others.map(([c, x]) => `${aOrAn(CALLINGS[c].name.toLowerCase())} (${pct(x[course])})`))}.` : ''}`;
}
/** A calling that study opens, and he has not studied for it. */
export function missingFor(s: GameState, calling: string): string | null {
  const c = CALLINGS[calling], lack = (c.needs ?? []).filter((n) => !has(s, n));
  if (!c.needs || (c.anyOf ? lack.length < c.needs.length : !lack.length)) return null;
  return c.anyOf ? 'You must have studied at one of the four schools of Athens.' : `You must have studied ${list(lack.map((n) => COURSES[n].name))}.`;
}
export const kinOf = (a: string, b: string): boolean => KIN.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

// ——— the steps of a career ———
export const took = (s: GameState, id: string): number => s.flags[`art_h_${id}`] ?? 0;
export const stepsOf = (s: GameState): readonly CareerStep[] => STEPS.filter((x) => x.of === s.player.calling?.id);
const keeps = (s: GameState): Keep[] => stepsOf(s).filter((x) => took(s, x.id)).map((x) => x.opts[took(s, x.id) - 1]?.keep).filter(Boolean);
export const stepPay = (s: GameState): number => keeps(s).reduce((n, k) => n + (k.pay ?? 0), 0);
export const stepMonth = (s: GameState): number => keeps(s).reduce((n, k) => n + (k.month ?? 0), 0);
export const yearly = (s: GameState): { step: CareerStep; keep: Keep }[] => stepsOf(s).filter((x) => took(s, x.id)).map((x) => ({ step: x, keep: x.opts[took(s, x.id) - 1]?.keep ?? {} })).filter((x) => x.keep.year);
/** Which of the three things at his desk he is known for. */
export const fieldOf = (s: GameState): number | undefined => keeps(s).find((k) => k.slot !== undefined)?.slot;
/** The places go with the calling. */
export function leaveCalling(s: GameState): void { for (const x of STEPS) delete s.flags[`art_h_${x.id}`]; }
