// Usus: what fighting teaches (R885). Every fight counts for one and a victory for one more, times the pace that was chosen when
// the game began. From step to step a man is stronger, his chances are better, and he is fooled less often by what the enemy
// shows him. What the enemy will do next is never told. "Use is the teacher of everything" (usus magister, Caesar, B.C. 2.8).
// A life keeps its count in manus.ts, a war of Conquest in its own tally (conquest/usus.ts).
export type Growth = 0 | 0.5 | 1 | 2 | 3;
export const GROWTHS: readonly Growth[] = [0, 0.5, 1, 2, 3];
/** What is written on the dial. */
export const GROWTH_SAY: Record<string, string> = { 0: 'None', 0.5: '×½', 1: '×1', 2: '×2', 3: '×3' };
export interface Step { at: number; name: string }
export const USUS: readonly Step[] = [{ at: 3, name: 'blooded' }, { at: 8, name: 'seasoned' }, { at: 15, name: 'a veteran' }, { at: 25, name: 'an old hand' }, { at: 40, name: 'a master of war' }];
/** For each step: what a single man's chances gain, what a general's gain in log odds, and how much rarer a false sign is. */
export const PER = { odds: 0.02, lean: 0.08, clear: 0.15 } as const;
/** From these steps he knows an open guard for a trap, and sees at a distance as a clever man does. */
export const KNOWS_TRAPS = 2, SEES_FAR = 3;

export const pointsOf = (fights: number, won: number, by: number): number => (fights + won) * by;
export const stepAt = (points: number): number => USUS.filter((x) => points >= x.at).length;
/** What is left of the enemy's false signs. */
export const clearOf = (n: number): number => 1 - PER.clear * n;
export const nameOf = (n: number): string => USUS[n - 1]?.name ?? 'new to war';
const pct = (x: number): string => `${Math.round(x * 100)}%`;
/** What a step is worth, in figures. `lone`: a man with a sword, who has his traps to know. */
export const worthOf = (n: number, lone = true): string => (n ? `your chances in a fight +${pct(PER.odds * n)}, the enemy's false signs ${pct(PER.clear * n)} rarer${lone && n >= KNOWS_TRAPS ? ', and an open guard no longer fools you' : ''}` : '');
/** How many more victories at this pace until the next step, or nothing when there is none. */
export function nextStep(fights: number, won: number, by: number): { wins: number; name: string } | undefined {
  const have = pointsOf(fights, won, by), next = USUS[stepAt(have)]; return !by || !next ? undefined : { wins: Math.ceil((next.at - have) / (2 * by) - 1e-9), name: next.name };
}
/** One line for a place on the dial. */
export const growthTip = (by: number): string => { if (!by) return 'War teaches you nothing: your skill, your odds and the signs stay as they are.'; const n = (k: number): number => Math.ceil(USUS[k].at / (2 * by)); return `Each fight teaches you, and a victory twice as much: better skill, better odds, clearer signs. You are ${USUS[0].name} after ${n(0)} ${n(0) === 1 ? 'victory' : 'victories'}, and ${USUS[4].name} after ${n(4)}.`; };
