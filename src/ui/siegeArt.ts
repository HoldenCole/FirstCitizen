// A siege from a height (R732): where its three places lie on the sheet, and the orders of both sides over it. The town, its wall
// and the works are ui/warSiege.tsx; ui/siegeGame.tsx lays the buttons over it.
import { access, type Move, type Obsidio } from '../engine/obsidio';
import type { Pugna } from '../engine/pugna';
import { area, arrow, path, tip, type Plan } from './fieldArt';
import { n } from './titleScene';

export interface Ground { p: Plan; /** the foot of the wall, its height, half the width of a place */ wy: number; h: number; half: number; /** where the army stands */ camp: number }
export const groundOf = (p: Plan, tall: boolean): Ground => ({ p, wy: tall ? 400 : 336, h: tall ? 96 : 92, half: (p.cx(1) - p.cx(0)) / 2, camp: tall ? 660 : 560 });
const fill = (d: string, c: string, w = 1.5): string => `<path d="${d}" fill="var(--fg-${c})" stroke="var(--fg-line)" stroke-width="${w}" stroke-linejoin="round"/>`;

/** A legion's own rampart, not a town: turf and stakes, and tents behind it. */
export const isCamp = (o: Obsidio, look: Pugna['look']): boolean => look.ground === 'rampart' && o.site !== 'harbour';
const flame = (x: number, y: number, k: number): string => `<g class="fg-fire" transform="translate(${n(x)} ${n(y)}) scale(${n(k)})"><path d="M -13 0 c -9 -15 3 -21 1 -37 c 10 8 9 15 12 18 c 3 -7 1 -13 -1 -19 c 15 10 20 26 9 38 Z" fill="var(--fg-fire)" stroke="var(--fg-line)" stroke-width="1.2"/><path d="M -5 0 c -4 -9 3 -12 3 -20 c 9 7 10 13 5 20 Z" fill="var(--fg-gold)"/></g>`;
const wheel = (x: number, y: number, q = 9): string => `<circle cx="${n(x)}" cy="${n(y)}" r="${q}" fill="var(--fg-beam)" stroke="var(--fg-line)" stroke-width="2"/>` + path(`M ${n(x - q)} ${n(y)} h ${2 * q} M ${n(x)} ${n(y - q)} v ${2 * q}`, 'line', 1.2);
const engine = (x: number, y: number): string => fill(`M ${n(x - 20)} ${n(y + 13)} l 6 -13 h 28 l 6 13 Z`, 'beam') + path(`M ${n(x)} ${n(y)} l 0 -27 M ${n(x - 21)} ${n(y - 13)} q 21 -15 42 0`, 'line', 4) + wheel(x - 15, y + 15, 6) + wheel(x + 15, y + 15, 6);
const ladder = (x: number, y0: number, y1: number, lean: number): string => { let d = `M ${n(x - 6)} ${n(y0)} L ${n(x - 6 + lean)} ${n(y1)} M ${n(x + 6)} ${n(y0)} L ${n(x + 6 + lean)} ${n(y1)} `; for (let k = 1; k < 9; k++) { const t = k / 9; d += `M ${n(x - 6 + lean * t)} ${n(y0 + (y1 - y0) * t)} h 12 `; } return path(d, 'line', 3.6) + path(d, 'beam', 1.8); };
/** What one side means to do, in its own colour. */
export function movesArt(g: Ground, o: Obsidio, moves: readonly Move[], c: 'us' | 'foe'): string {
  const { p, wy, h, half, camp } = g; let s = '';
  for (const m of moves) {
    const x = m.at < 0 ? p.W / 2 : p.cx(m.at), post = o.posts[m.at], top = wy - h;
    switch (m.act) {
      case 'ram': case 'tower': case 'mine': s += arrow(x, camp - 46, x, wy + 70, c, 7) + path(m.act === 'mine' ? `M ${n(x - 20)} ${n(camp - 60)} l 15 -22 m -14 1 q 12 -10 22 9` : `M ${n(x - 30)} ${n(camp - 60)} h 60`, c, 6); break;
      case 'storm': { const a = access(o, m.at); if (a < 0.85) for (const k of [-0.62, -0.3, 0.3, 0.62]) s += ladder(x + k * half * 0.9, wy + 30, top + 4, k * 12); for (const k of a < 0.85 ? [-0.46, 0.46] : [-0.16, 0, 0.16]) s += arrow(x + k * half, camp - 46, x + k * half * 0.7, a < 0.85 ? top - 8 : wy - 34, c, 10); break; }
      case 'shoot': for (const k of [-0.55, 0.55]) { const a = x + k * half; s += engine(a, camp - 72) + path(`M ${n(a)} ${n(camp - 104)} Q ${n(a - k * 30)} ${n(top - 20)} ${n(x + k * half * 0.5)} ${n(top + 4)}`, c, 3.4, 'fg-shot'); } break;
      case 'guard': { const y = wy + 70; s += path(`M ${n(x - half * 0.72)} ${n(y + 26)} Q ${n(x)} ${n(y - 40)} ${n(x + half * 0.72)} ${n(y + 26)}`, c, 8); break; }
      case 'ring': s += path(`M ${n(p.W / 2 - half * 2.6)} ${n(camp + 86)} q ${n(half * 2.6)} 34 ${n(half * 5.2)} 0`, c, 7, 'fg-dots'); break;
      case 'herald': s += path(`M ${n(x + 60)} ${n(camp - 40)} V ${n(wy + 40)}`, c, 4, 'fg-dots') + path(`M ${n(x + 60)} ${n(wy + 74)} v -40`, 'line', 3) + `<path d="M ${n(x + 60)} ${n(wy + 34)} h 26 l -7 9 l 7 9 h -26 Z" fill="var(--fg-white)" stroke="var(--fg-line)" stroke-width="1.5"/>`; break;
      case 'sally': s += arrow(x - 24, wy - 10, x - 30, wy + 92, c, 11) + arrow(x + 24, wy - 10, x + 30, wy + 92, c, 11); break;
      case 'fire': for (const k of [-0.4, 0, 0.4]) s += path(`M ${n(x + k * half)} ${n(top)} Q ${n(x + k * half)} ${n(top - 46)} ${n(x + k * 40)} ${n(wy + 26)}`, c, 3.4, 'fg-shot') + flame(x + k * 44, wy + 44, 0.7); break;
      case 'counter': s += path(`M ${n(x + 26)} ${n(wy)} V ${n(wy + 74)}`, c, 7, 'fg-dots') + area(tip(x + 26, wy + 96, 0, 1, 20), c); break;
      case 'mend': { const y = wy - 2; s += path(`M ${n(x - 46)} ${n(y)} v ${n(-h - 6)} M ${n(x + 46)} ${n(y)} v ${n(-h - 6)} M ${n(x - 56)} ${n(y - h * 0.45)} h 112 M ${n(x - 56)} ${n(y - h * 0.9)} h 112`, c, 5); break; }
      case 'man': for (const k of [-1, 1]) if (post) s += arrow(x + k * half * 1.5, top - 30, x + k * half * 0.46, top - 22, c, 8); break;
      default: break;
    }
  }
  return s;
}
