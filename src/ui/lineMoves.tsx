// Moves of the whole line (R783): their names, their shapes, and how a line that is drawn over the field is read as one of them. The
// rules are in engine/ductus.ts. A line that runs along most of the army speaks of all of it: where it goes forward they go
// forward, where it falls back they fall back. A line round the end of theirs is a flank. The same shape stands beside its name on
// the buttons, so that whoever has seen the list knows what to draw (tests/r783.test.ts).
import type { Acies, Order } from '../engine/acies';
import { FIGURES, inside, NEEDS, type Figure } from '../engine/ductus';
import type { From, Pt, Said } from './drawnOrder';
import type { Plan } from './fieldArt';

export const NAMES: Record<Figure, string> = { jaws: 'Enclose them', hook0: 'Flank left', hook4: 'Flank right', slant0: 'Strike left', slant4: 'Strike right', wedge: 'Wedge', wide: 'Fan out', all: 'All forward', back: 'All back' };
/** what is seen of it, under its name on the button */
export const LOOKS: Record<Figure, string> = { jaws: 'middle back, sides in', hook0: 'the wing rides round', hook4: 'the wing rides round', slant0: 'the right stays back', slant4: 'the left stays back', wedge: 'deep, through the middle', wide: 'long, and thin', all: 'everybody goes on', back: 'two steps, then stand' };
/** what it does, in the words of the answers to "What is this?" */
export const DOES: Record<Figure, [string, string]> = {
  jaws: ['The middle gives way. Whoever follows it is struck from both sides', 'If they do not follow, you have only lost ground.'],
  hook0: ['The left wing rides round, and the rest hold them there', 'Best on men who stand still. Seen in time, it costs you the wing.'],
  hook4: ['The right wing rides round, and the rest hold them there', 'Best on men who stand still. Seen in time, it costs you the wing.'],
  slant0: ['The left strikes, and the right stays out of reach', 'If they see it, they go for the right.'],
  slant4: ['The right strikes, and the left stays out of reach', 'If they see it, they go for the left.'],
  wedge: ['The middle goes in deep, and the next two turn in behind', 'Bad against a middle that draws back.'],
  wide: ['The line grows long. It is hard to ride round, and thin in the middle', 'Bad against a blow for the middle.'],
  all: ['Everybody goes forward at once, and soon they are tired', 'Bad against men who draw you on.'],
  back: ['Two steps back, and then they stand', 'Whoever charges now runs a long way for nothing.'],
};
/** How the move stands that is being carried out: only what can be seen on the field. */
export const goes = (a: Acies): string => (!a.man ? '' : a.man.seen ? 'and they see it' : a.man.k !== 'jaws' ? '' : inside(a) || (a.rule === 'cannae1' && a.mine[2].up && a.mine[2].pos <= -1) /* there they are as deep in it as the Gauls went back (conquest/pugnae.ts hollow) */ ? 'and they are in it' : a.turn > a.man.on + 1 && a.mine[2].pos <= -1 ? 'and nobody follows' : '');
/** The shape: how far along the line (0 is the left horse, 4 the right), and how far forward (0 is your own front, 1 theirs). */
const SHAPE: Record<string, [number, number][]> = {
  jaws: [[-0.2, 0.55], [0.5, 0.05], [1.2, -0.38], [2, -0.52], [2.8, -0.38], [3.5, 0.05], [4.2, 0.55]], hook: [[0, 0.1], [-0.55, 0.45], [-0.6, 1.1], [0.1, 1.55], [1.15, 1.5]],
  slant: [[-0.2, 0.62], [2, 0.12], [4.2, -0.42]], wedge: [[0, -0.32], [1, 0.12], [2, 0.8], [3, 0.12], [4, -0.32]], wide: [[-0.55, 0], [2, 0], [4.55, 0]], all: [[0, 0.55], [2, 0.55], [4, 0.55]], back: [[0, -0.42], [2, -0.42], [4, -0.42]],
};
export function shapeOf(k: Figure): [number, number][] { const l = SHAPE[k.replace(/\d/, '')]; return k.endsWith('4') ? l.map(([x, y]) => [4 - x, y]) : l; }
export const onField = (p: Plan, k: Figure): Pt[] => shapeOf(k).map(([x, y]) => ({ x: p.cx(0) + x * (p.cx(1) - p.cx(0)), y: p.my - y * (p.my - p.fy) }));
/** the shape beside its name */
export function Shape({ k }: { k: Figure }) { const l = shapeOf(k), at = ([x, y]: [number, number]) => `${(8 + x * 9).toFixed(1)} ${(16 - y * 9).toFixed(1)}`, e = l[l.length - 1]; return <svg class="fg-shape" viewBox="0 0 52 24" aria-hidden="true"><path class="own" d="M 6 16 H 46" /><path d={`M ${l.map(at).join(' L ')}`} /><circle cx={8 + e[0] * 9} cy={16 - e[1] * 9} r="2.2" /></svg>; }

/** What a line says of the whole army, or nothing. */
export function figureOf(p: Plan, a: Acies, from: From, line: readonly Pt[]): Figure | undefined {
  if (line.length < 3 || a.mine.length !== 5 || (from.k !== 'body' && from.k !== 'line')) return undefined;
  const pitch = p.cx(1) - p.cx(0), gap = p.my - p.fy, xs = line.map((q) => q.x), lo = Math.min(...xs), hi = Math.max(...xs), z = line[0], e = line[line.length - 1];
  // round their end: past the last of theirs or behind them, and in upon the next
  for (const s of [1, -1] as const) {
    const w = s === 1 ? 0 : 4, n = s === 1 ? 1 : 3, out = (q: Pt) => (p.cx(w, true) - q.x) * s; /* how far beyond the end */
    if (from.k === 'body' ? from.lane !== w || !a.foe[w].up : (z.x - p.cx(n)) * s > 0) continue;
    if (z.y < p.fy + p.bh * 0.62) continue;
    const i = line.findIndex((q) => (q.y < p.fy + p.bh * 0.5 && out(q) > p.bw * 0.5) || (q.y < p.fy - p.bh * 0.75 && out(q) > -p.bw * 0.5)); if (i < 0) continue;
    if (line.slice(0, i).some((q) => Math.abs(q.x - p.cx(w, true)) < p.bw * 0.46 && Math.abs(q.y - p.fy) < p.bh * 0.5)) continue; // through them, and not round them
    if (line.slice(i).some((q) => out(q) < -pitch * 0.55 && q.y < p.fy + p.bh)) return s === 1 ? 'hook0' : 'hook4';
  }
  if (hi - lo < pitch * 2.7) return undefined;
  // along the line: how far forward it goes before each of yours
  const h = [0, 1, 2, 3, 4].map((i) => { const x = Math.max(lo, Math.min(hi, p.cx(i))), l: number[] = []; for (let j = 1; j < line.length; j++) { const u = line[j - 1], v = line[j]; if ((u.x - x) * (v.x - x) <= 0 && u.x !== v.x) l.push(u.y + ((v.y - u.y) * (x - u.x)) / (v.x - u.x)); } return (p.my - (l.length ? l.reduce((m, y) => m + y, 0) / l.length : (Math.abs(z.x - x) < Math.abs(e.x - x) ? z : e).y)) / gap; });
  const L = (h[0] * 2 + h[1]) / 3, R = (h[4] * 2 + h[3]) / 3, M = h[2], mean = (L + R + M) / 3;
  if (M < Math.min(L, R) - 0.16) return 'jaws'; if (M > Math.max(L, R) + 0.16) return 'wedge';
  if (Math.abs(L - R) > 0.36) return L > R ? 'slant0' : 'slant4';
  return mean > 0.26 ? 'all' : mean < -0.2 ? 'back' : 'wide';
}
export const isFigure = (k: string): k is Figure => (FIGURES as readonly string[]).includes(k);
/** ...as an order. `may`: whether such a word can be given now. */
export function readMove(p: Plan, a: Acies, from: From, line: readonly Pt[], may: boolean): Said<Order> | undefined { const fig = figureOf(p, a, from, line); return fig ? { ...(may ? { now: { lane: -1, act: 'move', fig } } : { no: a.man ? 'One move at a time' : a.turn > a.of - NEEDS ? 'Too late in the day' : 'Too few are left' }), then: [] } : undefined; }
