// The player in the picture of an event. The plates of a place (ui/placeTall.ts, ui/placeArt.ts) draw a man of the house;
// while `asHim` runs, that man has the player's own hair, beard and skin and the dress of his rank, and the one red line
// under his feet by which the staged scenes mark him too (ui/stageMe.ts, ui/stageKit.ts).
import type { MeLook } from '../engine/stage';
import type { Drape } from './stageFigures';
import { Cast, colours } from './stageKit';

let now: MeLook | undefined;
/** Draw with these looks for him, and with nobody's afterwards. */
export function asHim(m: MeLook | undefined, draw: () => string): string { const was = now; now = m; try { return draw(); } finally { now = was; } }
/** what he wears and how his head is, laid over what the place asks of the man who stands for him */
export const hisDress = (o: Drape): Drape => { if (!now) return o; const m = now, plain = !o.cloth || o.cloth === 'toga'; return { ...o, beard: false, own: { hair: m.hair, beard: m.beard }, ...(!plain ? {} : m.rank === 'picta' ? { cloth: 'red', gold: true, border: false } : m.rank === 'border' ? { border: true } : m.rank === 'stripe' ? { border: false, stripe: true } : { border: false }) }; };
/** his chin is covered, so no mouth is drawn on it */
export const hisChin = (had: boolean): boolean => (now ? now.beard !== 'none' && now.beard !== 'stubble' : had);
export const isHim = (): boolean => !!now;
const lines = new Cast('him');
/** the figure in his own colours, on his line; `x`, `y` where his feet are and `k` how large he is */
export const his = (d: string, x: number, y: number, k: number): string => (now ? `<g class="st-me" style="${Object.entries(colours(now)).map(([a, b]) => `${a}:${b}`).join(';')}">${lines.mark(x, y, k)}${d}</g>` : d);
