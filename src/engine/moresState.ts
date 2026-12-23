// The four words that are kept for a man (engine/mores.ts), apart from the scenes, so that engine/scenae.ts can count them.
import type { GameState } from './types';

export type Bent = 'kind' | 'hard' | 'frank' | 'close';
export const BENTS: readonly Bent[] = ['kind', 'hard', 'frank', 'close'];
const WORD: Record<Bent, string> = { kind: 'kind', hard: 'hard', frank: 'frank', close: 'close' };
export const bentWord = (b: Bent): string => WORD[b];
export const bentOf = (s: GameState, b: Bent): number => s.flags[`mos_${b}`] ?? 0;
export function bend(s: GameState, b: Bent): void { s.flags[`mos_${b}`] = bentOf(s, b) + 1; }
export function unbend(s: GameState, b: Bent, n: number): void { s.flags[`mos_${b}`] = Math.max(0, bentOf(s, b) - n); }
/** What he is called, for his own page and for the last one: the words that stand, the plainest first. */
export function calledWords(s: GameState): { b: Bent; n: number }[] {
  return BENTS.map((b) => ({ b, n: bentOf(s, b) })).filter((x) => x.n >= 2).sort((x, y) => y.n - x.n);
}
export const BENT_TIP: Record<Bent, string> = {
  kind: 'How often you have been seen to be kind when nobody was counting. It comes back to you, in time.',
  hard: 'How often you have been hard on those who could not answer you. People pay on time, and go quiet.',
  frank: 'How often you have said the plain thing. Men come to you for it, and leave you out of dinners.',
  close: 'How often you have kept what you thought to yourself. Men tell you things. Those at home stop asking.',
};
