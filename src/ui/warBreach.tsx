// The storm through a wall that is open (R744): the men who go in at the gate, or over the stones, a file at a time; and when the
// town is theirs, the first of them stand inside. Before, only those who went up a ladder were seen to go.
import { n } from './titleScene';
import type { Kit } from './warMen';
import { block } from './warMen';

/** `x`: the middle of that part of the wall; `from` and `to`: how far they come, before it and behind it. */
export function GoIn({ x, half, from, to, kit, back }: { x: number; half: number; from: number; to: number; kit: Kit; back: boolean }) {
  return <g>{[-0.24, 0, 0.24].flatMap((k, j) => [0, 1, 2].map((q) => <g class="ws-climb ws-goin" key={`${j}${q}`} style={{ '--ax': `${n(x + k * half * 1.7)}px`, '--ay': `${n(from)}px`, '--bx': `${n(x + k * half)}px`, '--by': `${n(to)}px`, animationDelay: `${q * 300 + j * 90}ms` }} dangerouslySetInnerHTML={{ __html: block({ kit, w: 22, h: 14, str: 100, back, run: true, seed: j * 5 + q + 3, signs: q === 0 && j === 1 }) }} />))}</g>;
}
/** ...and where they stand when it is over. */
export const inside = (kit: Kit, x: number, half: number, y: number, back: boolean): string => `<g transform="translate(${n(x)} ${n(y)})">${block({ kit, w: half * 0.9, h: 34, str: 100, back, seed: 71, signs: true })}</g>`;
