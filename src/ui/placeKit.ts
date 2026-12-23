// What the plates of the places (ui/placeArt.ts, ui/placeMore.ts) are drawn with: the people, the lamps, a room, a crowd on
// benches, and the trees, the soil and the sky of each country. Pure strings; the irregularities come from a fixed series.
import { his, hisDress } from './placeMe';
import * as F from './stageFigures';
import { fir, shine } from './stageKit';
import { drawn, fill, hatch, line, n, rect, series, tree, type Pt } from './titleScene';
import { H, W, land, open, put, you, type PageScene, type PageView } from './pageArt';
import type { PlaceView } from './placeArt';

export const cit = (o: Parameters<typeof F.citizen>[0], x: number, y: number, k: number, flip = false): string => put(F.citizen(o), x, y, k, flip);
export const lady = (o: Parameters<typeof F.woman>[0], x: number, y: number, k: number, flip = false): string => put(F.woman(o), x, y, k, flip);
export const sits = (o: Parameters<typeof F.seated>[0], x: number, y: number, k: number, flip = false): string => put(F.seated(o), x, y, k, flip);
/** he, on his chair or bench */
export const heSits = (o: Parameters<typeof F.seated>[0], x: number, y: number, k: number): string => his(sits(hisDress(o ?? {}), x, y, k), x + 8 * k, y, k);
/** a servant or a man of the people: bare head, a short tunic */
export const plain = (x: number, y: number, k: number, tunic = 'edge', flip = false, trousers?: string): string => put(F.warrior({ helm: 'hair', shield: 'none', tunic, arm: 'none', stride: 0.6, trousers }), x, y, k, flip);
/** A soldier of the year, spear upright. */
export const guard = (x: number, y: number, k: number, year: number, flip = false): string => put(F.warrior({ ...F.romansOf(year < -107 ? 'manipular' : year < 200 ? 'cohort' : 'late', year)[0], arm: 'stand', stride: 0.4 }), x, y, k, flip);
/** the man of the house, as he stands in every plate */
export const me = (v: PlaceView, x: number, y: number, k: number, arm: 'down' | 'fold' | 'out' | 'up' = 'fold'): string => you({ ...page(v, 'house'), lictors: 0 }, x, y, k, arm);
export const page = (v: PlaceView, scene: PageScene): PageView => ({ scene, season: v.season, home: v.home, border: v.border, lictors: 0, war: false, year: v.year });
export const flame = (x: number, y: number, k = 1): string => fill(`M ${x} ${y} c ${-7 * k} ${-8 * k} ${-2 * k} ${-14 * k} 0 ${-22 * k} c ${4 * k} ${8 * k} ${8 * k} ${14 * k} 0 ${22 * k} Z`, 'sun');
/** a bronze lampstand with its flame */
export const lamp = (x: number, y: number, h = 86): string => line(`M ${x} ${y} V ${y - h} M ${x - 12} ${y + 2} L ${x} ${y - 8} L ${x + 12} ${y + 2} M ${x - 9} ${y - h} H ${x + 9}`, 4) + line(`M ${x} ${y} V ${y - h}`, 1.8, 1, 'gold') + flame(x, y - h - 3) + shine(x, y - h - 14, 14, 30);
/** a room seen square on: the back wall with its painted dado, the side walls going away, a floor of slabs */
export function room(top = 6, dado = 'roof', from = 220, to = 1380): string {
  return fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h2', 0.7) + drawn(rect(from, top, to - from, 164 - top), 'wall', 1.7) + fill(rect(from, 112, to - from, 52), dado, ' opacity=".5"') + line(`M ${from} 112 H ${to} M ${from} 117 H ${to} M ${from} ${top} L 0 -50 M ${to} ${top} L ${W} -50 M ${from} 164 L 0 214 M ${to} 164 L ${W} 214`, 1.4)
    + drawn(`M ${from} 164 H ${to} L ${W} 214 V 244 H 0 V 214 Z`, 'stone', 1.4) + line(`M 420 164 L 250 244 M 610 164 L 540 244 M 800 164 V 244 M 990 164 L 1060 244 M 1180 164 L 1350 244 M 150 184 H 1450 M 60 206 H 1540`, 0.9, 0.4);
}
/** a hanging of cloth, gathered to one side */
export const curtain = (x: number, w: number, h: number, c = 'red', flip = 1): string => { const d = `M ${x} 6 H ${x + w * flip} C ${x + w * 0.9 * flip} ${h * 0.4} ${x + w * 0.45 * flip} ${h * 0.6} ${x + w * 0.4 * flip} ${h * 0.68} L ${x + w * 0.52 * flip} ${h} H ${x} Z`; return drawn(d, c, 1.5) + line(`M ${x + w * 0.25 * flip} 10 C ${x + w * 0.25 * flip} ${h * 0.5} ${x + w * 0.16 * flip} ${h * 0.7} ${x + w * 0.2 * flip} ${h} M ${x + w * 0.55 * flip} 10 C ${x + w * 0.5 * flip} ${h * 0.4} ${x + w * 0.3 * flip} ${h * 0.6} ${x + w * 0.3 * flip} ${h * 0.7} M ${x + w * 0.8 * flip} 10 C ${x + w * 0.7 * flip} ${h * 0.35} ${x + w * 0.4 * flip} ${h * 0.55} ${x + w * 0.38 * flip} ${h * 0.66}`, 1, 0.7); };
export const windowAt = (x: number, y: number, w: number, h: number, v: PlaceView): string => drawn(rect(x - 6, y - 6, w + 12, h + 12), 'marble', 1.4) + drawn(rect(x, y, w, h), v.night ? 'hole' : 'low', 1.4) + (v.night ? line(`M ${x + w * 0.3} ${y + h * 0.3} h .1 M ${x + w * 0.7} ${y + h * 0.5} h .1 M ${x + w * 0.5} ${y + h * 0.2} h .1`, 2.4, 1, 'glint') : drawn(`M ${x} ${y + h} V ${y + h * 0.7} C ${x + w * 0.3} ${y + h * 0.5} ${x + w * 0.5} ${y + h * 0.75} ${x + w} ${y + h * 0.6} V ${y + h} Z`, 'far', 1)) + line(`M ${x + w / 2} ${y} V ${y + h}`, 2.4);
/** tiers of people on benches, tiny: a crowd is only heads and shoulders */
export function tiers(x0: number, x1: number, top: number, rows: number, step: number, seed: number, bow = 0): string {
  const r = series(seed), mid = (x0 + x1) / 2, at = (x: number, y: number): number => y - bow * (1 - ((x - mid) / (x1 - x0) * 2) ** 2) * -1; let o = '', heads: Record<string, string> = {}, ledge = '';
  for (let i = 0; i < rows; i++) { const y = top + i * step; ledge += `M ${x0} ${n(at(x0, y))} Q ${mid} ${n(y + bow * 2 - (at(x0, y) - y))} ${x1} ${n(at(x1, y))} `; for (let x = x0 + 6 + r() * 6; x < x1 - 4; x += step * (0.62 + r() * 0.3)) { if (r() < 0.08) continue; const c = ['toga', 'toga2', 'marble', 'edge', 'roof'][Math.floor(r() * 5)], yy = at(x, y), k = step / 12; heads[c] = `${heads[c] ?? ''}M ${n(x - 4.4 * k)} ${n(yy)} c 0 ${n(-6 * k)} ${n(1.6 * k)} ${n(-7 * k)} ${n(4.4 * k)} ${n(-7 * k)} c ${n(2.8 * k)} 0 ${n(4.4 * k)} ${n(1 * k)} ${n(4.4 * k)} ${n(7 * k)} Z `; heads.hair = `${heads.hair ?? ''}M ${n(x)} ${n(yy - 11.6 * k)} a ${n(2.4 * k)} ${n(2.8 * k)} 0 1 0 .1 0 Z `; } }
  o += line(ledge, 1.1, 0.7); for (const [c, d] of Object.entries(heads)) o += c === 'hair' ? fill(d, 'hair') : drawn(d, c, 0.7);
  return o;
}
export const palm = (x: number, y: number, k: number): string => {
  let leaf = ''; for (const [a, b] of [[-34, -2], [-28, -18], [-14, -28], [8, -30], [24, -22], [34, -6], [26, 10], [-26, 10]] as Pt[]) leaf += `M ${n(x + 4 * k)} ${n(y - 74 * k)} Q ${n(x + (a * 0.5 + 4) * k)} ${n(y - (74 - b * 0.9 + 6) * k)} ${n(x + (a + 4) * k)} ${n(y - (74 - b) * k)} Q ${n(x + (a * 0.5 + 6) * k)} ${n(y - (74 - b * 0.4) * k)} ${n(x + 4 * k)} ${n(y - 74 * k)} Z `;
  let ring = ''; for (let i = 1; i < 8; i++) ring += `M ${n(x - (3.4 - i * 0.1) * k + i * 0.4 * k)} ${n(y - i * 9 * k)} h ${n(6 * k)} `;
  return drawn(`M ${n(x - 4 * k)} ${n(y)} Q ${n(x)} ${n(y - 40 * k)} ${n(x + 2 * k)} ${n(y - 74 * k)} h ${n(4 * k)} Q ${n(x + 4 * k)} ${n(y - 40 * k)} ${n(x + 4 * k)} ${n(y)} Z`, 'edge', 1.2) + line(ring, 0.9, 0.8) + drawn(leaf, 'leaf', 0.9);
};
/** trees of the country */
export const grove = (v: PlaceView, spots: [number, number, number][]): string => spots.map(([x, y, k]) => (v.land === 'north' ? fir(x, y, k * 0.62, v.season === 'winter' && Math.round(x) % 3 === 0) : v.land === 'east' ? palm(x, y, k * 0.9) : tree(x, y, k * 1.4))).join('');
export const soil = (y: number, v: PlaceView, seed = 11, c = 'hill'): string => land(y, v.land === 'east' ? 'sand' : c, seed, v.land === 'east' && v.season === 'winter' ? 'autumn' : v.season);
export const sky = (horizon: number, v: PlaceView, at: number): string => open(horizon, v.land === 'east' ? 'summer' : v.season, at, v.land === 'east' ? 'sand' : 'far');
/** a face on a pillow, looking up */
export const lying = (hair = 'hair'): string => drawn('M -66 -46 C -74 -46 -78 -52 -76 -58 C -74 -64 -66 -66 -60 -63 L -57 -65 L -56 -61 C -53 -58 -53 -52 -56 -48 C -58 -45 -62 -45 -66 -46 Z', 'skin', 1.3) + drawn('M -66 -45 C -76 -45 -80 -52 -78 -58 C -76 -64 -70 -67 -64 -65 C -70 -60 -71 -53 -66 -45 Z', hair, 1.1) + line('M -61 -59 h 3', 1.2);
/** a leather tent, seen from its corner */
export const tentAt = (x: number, y: number, k: number, c = 'toga2'): string => put(drawn('M -46 0 L -30 -46 L 34 -46 L 52 0 Z', c, 1.6) + drawn('M -46 0 L -30 -46 L -14 0 Z', 'wall', 1.5) + drawn('M -36 0 L -30 -38 L -24 0 Z', 'hole', 1.1) + hatch('M 10 -46 L 34 -46 L 52 0 H 20 Z', 'h2') + line('M -10 -44 L 2 0 M 12 -44 L 26 0 M -46 0 l -12 4 M 52 0 l 12 4 M -30 -46 v -8 M 34 -46 v -6', 1.2, 0.8), x, y, k);
