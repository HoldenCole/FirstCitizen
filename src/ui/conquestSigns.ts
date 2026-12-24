// Conquest: the small signs on the map (R735): what a place gives, a road under snow, a bridge that is down, burnt country,
// the stakes of a camp, and an army that lies in wait. Drawn in the ink of the map; what each means is said beside it when its
// place is looked at (ui/conquestDeeds.tsx).
import type { Boon } from '../data/conquest';
import { passesOf } from '../data/conquest/passes';
import { placeOf, war, wintry, type Conquest } from '../engine/conquest/state';
import { roadD, sheetOf } from './conquestArt';

const n = (v: number): string => String(Math.round(v * 100) / 100);
const ink = (d: string, w = 1.7) => `<path d="${d}" fill="none" stroke="var(--cq-ink)" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const shape = (d: string, c: string, w = 1.3) => `<path d="${d}" fill="var(--cq-${c})" stroke="var(--cq-ink)" stroke-width="${w}" stroke-linejoin="round"/>`;
/** Twenty units broad, its foot on 0,0. */
export const BOON_ART: Record<Boon, string> = {
  stud: shape('M-7 0C-7 -5 -5 -8 -4 -11C-3 -15 0 -18 3 -18L4 -21L6 -17C9 -14 11 -11 12 -8L9 -5.6C7 -7 5 -7.6 3 -7.4C2 -5 4 -3 4 0Z', 'road') + ink('M-4.6 -9.6C-3.6 -13.4 -1 -16.4 2.4 -17.4M7 -12.6h.1', 1.9),
  archers: ink('M-4 1C7 -3 7 -17 -4 -21', 2.4) + ink('M-4 1L-4 -21', 1) + ink('M-9 -10H9', 1.7) + shape('M12 -10l-5 -2.6v5.2Z', 'ink') + ink('M-9 -10l-3 -2.4M-9 -10l-3 2.4', 1.3),
  mines: shape('M-10 0L-7.4 -5H-1L1.4 0Z', 'silver') + shape('M-1 0L1.4 -5H7.6L10 0Z', 'silver') + shape('M-5.6 -5L-3 -10H3L5.6 -5Z', 'silver') + ink('M-6 -20C-1 -23 6 -22 9 -17M2 -21L-3 -11', 2),
  docks: ink('M0 -20V-1M-6.6 -15.4H6.6', 2.2) + ink('M-9 -7C-7 0 -3 1 0 -1C3 1 7 0 9 -7', 2.2) + ink('M-9 -7l-2 3M-9 -7l3 1.6M9 -7l2 3M9 -7l-3 1.6', 1.5) + `<circle cx="0" cy="-21" r="2.2" fill="none" stroke="var(--cq-ink)" stroke-width="1.7"/>`,
  arms: shape('M-11 -9C-7 -9 -6 -6 -3 -5.6L-4.6 0H6.6L5 -5.6C7 -6.6 9 -7 10 -11H-6Z', 'gate') + ink('M-7 -21L4 -14', 2) + shape('M2 -20L8 -16L5 -11.6L-1 -15.6Z', 'silver'),
  corn: ink('M0 1V-18', 1.7) + [-4, -8, -12, -16].map((y) => shape(`M0 ${y}C-5 ${y - 1} -6 ${y - 4} -5.4 ${y - 6}C-2 ${y - 5.4} 0 ${y - 3} 0 ${y}ZM0 ${y}C5 ${y - 1} 6 ${y - 4} 5.4 ${y - 6}C2 ${y - 5.4} 0 ${y - 3} 0 ${y}Z`, 'corn', 1)).join(''),
  engineers: ink('M-10 -1H9M-7 -1L-1 -9L6 -1', 2) + ink('M-1 -9L-10 -20', 2.4) + shape('M-12 -18.6L-8 -22.6L-6.4 -18.4L-9.6 -16.4Z', 'road') + `<circle cx="-7" cy="0" r="3" fill="var(--cq-wall)" stroke="var(--cq-ink)" stroke-width="1.5"/><circle cx="6" cy="0" r="3" fill="var(--cq-wall)" stroke="var(--cq-ink)" stroke-width="1.5"/>`,
  recruits: ink('M-8 1L5 -21M8 1L-5 -21', 1.8) + shape('M0 -15.6C4 -14.4 6 -14.4 6 -14.4C6.6 -7 4 -2.6 0 -0.4C-4 -2.6 -6.6 -7 -6 -14.4C-6 -14.4 -4 -14.4 0 -15.6Z', 'roof') + ink('M0 -11.6V-5M-3 -8.6H3', 1.2),
};
/** the camp of an army that has dug in, and a fire that has gone over the fields */
const STAKES = [-86, -72, -58, -44, -30, -16, -2, 12, 26].map((x, i) => shape(`M${x} 15v-19l5 -7l5 7v19Z`, i % 2 ? 'road' : 'wall', 2.4)).join('') + ink('M-90 8H40', 3);
const SMOKE = `<path d="M0 0C-7 -6 4 -10 -2 -17C-7 -23 4 -26 1 -32" fill="none" stroke="var(--cq-ink)" stroke-width="2.6" stroke-linecap="round" opacity=".5"/><path d="M7 1C2 -4 11 -8 7 -14C4 -19 11 -22 9 -26" fill="none" stroke="var(--cq-ink)" stroke-width="2" stroke-linecap="round" opacity=".4"/>`;
const EYE = shape('M-11 0C-6 -8 6 -8 11 0C6 7 -6 7 -11 0Z', 'paper', 1.8) + '<circle cx="0" cy="-.6" r="3.4" fill="var(--cq-ink)"/>';

/** Everything that lies under the armies: signs beside the towns, snow on the passes, smoke. `size` is the scale of a town. */
export function signsArt(c: Conquest, size: number): string {
  const w = war(c), s = sheetOf(w); let o = '';
  const mid = (a: string, b: string): [number, number] => { const m = /M([-\d.]+) ([-\d.]+)Q([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)/.exec(roadD(w, a, b)); if (!m) return s.at[a]; const v = m.slice(1).map(Number); return [(v[0] + 2 * v[2] + v[4]) / 4, (v[1] + 2 * v[3] + v[5]) / 4]; };
  const at = ([x, y]: [number, number], k: number, art: string) => `<g transform="translate(${n(x)} ${n(y)}) scale(${(size * k).toFixed(4)})">${art}</g>`;
  if (wintry(c)) for (const [a, b] of passesOf(w)) o += `<path d="${roadD(w, a, b)}" fill="none" stroke="var(--cq-snow)" stroke-width="${n(s.u * 0.7)}" stroke-linecap="round" stroke-dasharray="${n(s.u * 0.9)} ${n(s.u * 0.5)}"/>${at(mid(a, b), 1, shape('M-16 6L-5 -13L1 -4L6 -10L16 6Z', 'snow', 1.6) + ink('M-9 -5l3 3l3 -4M4 -6l3 3', 1.2))}`;
  if (c.shut && c.shut.until > c.turn) o += at(mid(c.shut.a, c.shut.b), 1, shape('M-14 4V-4C-10 -8 -6 -8 -4 -4L-7 4ZM14 4V-4C10 -8 6 -8 4 -4L7 4Z', 'wall', 1.7) + ink('M-3 -1l3 4l3 -5', 1.4));
  for (const [k, p] of Object.entries(w.places)) {
    const [x, y] = s.at[k], right = p.tag === 'l'; if ((c.towns[k].poor ?? 0) > c.turn) o += at([x + size * 4, y - size * 20], 0.8, SMOKE);
    if (p.gives && c.own?.dead !== k) o += at([x + size * (right ? 33 : -33), y + size * 3], 0.92, `<g stroke="var(--cq-paper)" stroke-opacity=".001"><circle cx="0" cy="-10" r="15" fill="var(--cq-sign)" fill-opacity=".78" stroke="none"/></g>${BOON_ART[p.gives]}`);
  }
  // the road that an army of yours watches
  for (const a of c.armies) if (a.watch && a.side === c.me) o += `<path d="${roadD(w, a.at, a.watch)}" fill="none" stroke="var(--cq-mine)" stroke-width="${n(s.u * 0.5)}" stroke-dasharray="${n(s.u * 0.2)} ${n(s.u * 0.8)}" stroke-linecap="round"/>${at(mid(a.at, a.watch), 1, EYE)}`;
  return o;
}
/** The room a place's sign takes on the map, for the names and armies to leave free (ui/warMap.ts); `z` is the size of the towns. */
export const signRoom = (p: { tag?: string; gives?: Boon }, x: number, y: number, z: number): { sign?: { x: number; y: number; w: number; h: number } } => (p.gives ? { sign: { x: x + z * (p.tag === 'l' ? 33 : -33) - z * 12, y: y - z * 18, w: z * 24, h: z * 24 } } : {});
/** What an army has done with itself: the stakes of its camp. The army's own units; it faces right. */
export const campArt = (dug: boolean): string => (dug ? STAKES : '');
export const boonAt = (c: Conquest, k: string): Boon | undefined => (c.own?.dead === k ? undefined : placeOf(c, k).gives);
