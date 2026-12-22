// The places where the ordinary events of a life happen (ui/places.ts says which event goes where): low wide plates in the
// hand of the page strips (ui/pageArt.ts), drawn from the same figures and buildings; some of them are those strips
// themselves. Everything follows the year, the season, the country and the hour. Pure functions, no chance in them.
import * as F from './stageFigures';
import { column } from './stageArt';
import { fir, hills, shine, tower, wall } from './stageKit';
import { DEFS, drawn, fill, hatch, line, n, poly, rect, series, temple, tree, type Pt } from './titleScene';
import { H, W, flags, land, open, pagePlate, put, row, walkers, you, type PageScene, type PageView } from './pageArt';

/** the country a place lies in: it decides the trees, the hills and the houses */
export type Land = 'italy' | 'north' | 'greek' | 'east';
export type PlaceId = 'atrium' | 'porch' | 'garden' | 'study' | 'dinner' | 'sickroom' | 'nursery' | 'street' | 'forum' | 'court' | 'curia' | 'campus' | 'temple' | 'church' | 'baths' | 'circus' | 'arena' | 'theatre' | 'school'
  | 'palace' | 'hall' | 'farm' | 'road' | 'harbour' | 'ship' | 'town' | 'camp' | 'tent' | 'prison' | 'tomb';
export interface PlaceView { place: PlaceId; land: Land; season: PageView['season']; night: boolean; home: PageView['home']; border: boolean; year: number }

type Draw = (v: PlaceView) => string;
const cit = (o: Parameters<typeof F.citizen>[0], x: number, y: number, k: number, flip = false): string => put(F.citizen(o), x, y, k, flip);
const lady = (o: Parameters<typeof F.woman>[0], x: number, y: number, k: number, flip = false): string => put(F.woman(o), x, y, k, flip);
const sits = (o: Parameters<typeof F.seated>[0], x: number, y: number, k: number, flip = false): string => put(F.seated(o), x, y, k, flip);
/** a servant or a man of the people: bare head, a short tunic */
const plain = (x: number, y: number, k: number, tunic = 'edge', flip = false, trousers?: string): string => put(F.warrior({ helm: 'hair', shield: 'none', tunic, arm: 'none', stride: 0.6, trousers }), x, y, k, flip);
/** A soldier of the year, spear upright. */
const guard = (x: number, y: number, k: number, year: number, flip = false): string => put(F.warrior({ ...F.romansOf(year < -107 ? 'manipular' : year < 200 ? 'cohort' : 'late', year)[0], arm: 'stand', stride: 0.4 }), x, y, k, flip);
/** the man of the house, as he stands in every plate */
const me = (v: PlaceView, x: number, y: number, k: number, arm: 'down' | 'fold' | 'out' | 'up' = 'fold'): string => you({ ...page(v, 'house'), lictors: 0 }, x, y, k, arm);
const page = (v: PlaceView, scene: PageScene): PageView => ({ scene, season: v.season, home: v.home, border: v.border, lictors: 0, war: false, year: v.year });
const flame = (x: number, y: number, k = 1): string => fill(`M ${x} ${y} c ${-7 * k} ${-8 * k} ${-2 * k} ${-14 * k} 0 ${-22 * k} c ${4 * k} ${8 * k} ${8 * k} ${14 * k} 0 ${22 * k} Z`, 'sun');
/** a bronze lampstand with its flame */
const lamp = (x: number, y: number, h = 86): string => line(`M ${x} ${y} V ${y - h} M ${x - 12} ${y + 2} L ${x} ${y - 8} L ${x + 12} ${y + 2} M ${x - 9} ${y - h} H ${x + 9}`, 4) + line(`M ${x} ${y} V ${y - h}`, 1.8, 1, 'gold') + flame(x, y - h - 3) + shine(x, y - h - 14, 14, 30);
/** a room seen square on: the back wall with its painted dado, the side walls going away, a floor of slabs */
function room(top = 6, dado = 'roof', from = 220, to = 1380): string {
  return fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h2', 0.7) + drawn(rect(from, top, to - from, 164 - top), 'wall', 1.7) + fill(rect(from, 112, to - from, 52), dado, ' opacity=".5"') + line(`M ${from} 112 H ${to} M ${from} 117 H ${to} M ${from} ${top} L 0 -50 M ${to} ${top} L ${W} -50 M ${from} 164 L 0 214 M ${to} 164 L ${W} 214`, 1.4)
    + drawn(`M ${from} 164 H ${to} L ${W} 214 V 244 H 0 V 214 Z`, 'stone', 1.4) + line(`M 420 164 L 250 244 M 610 164 L 540 244 M 800 164 V 244 M 990 164 L 1060 244 M 1180 164 L 1350 244 M 150 184 H 1450 M 60 206 H 1540`, 0.9, 0.4);
}
/** a hanging of cloth, gathered to one side */
const curtain = (x: number, w: number, h: number, c = 'red', flip = 1): string => { const d = `M ${x} 6 H ${x + w * flip} C ${x + w * 0.9 * flip} ${h * 0.4} ${x + w * 0.45 * flip} ${h * 0.6} ${x + w * 0.4 * flip} ${h * 0.68} L ${x + w * 0.52 * flip} ${h} H ${x} Z`; return drawn(d, c, 1.5) + line(`M ${x + w * 0.25 * flip} 10 C ${x + w * 0.25 * flip} ${h * 0.5} ${x + w * 0.16 * flip} ${h * 0.7} ${x + w * 0.2 * flip} ${h} M ${x + w * 0.55 * flip} 10 C ${x + w * 0.5 * flip} ${h * 0.4} ${x + w * 0.3 * flip} ${h * 0.6} ${x + w * 0.3 * flip} ${h * 0.7} M ${x + w * 0.8 * flip} 10 C ${x + w * 0.7 * flip} ${h * 0.35} ${x + w * 0.4 * flip} ${h * 0.55} ${x + w * 0.38 * flip} ${h * 0.66}`, 1, 0.7); };
const windowAt = (x: number, y: number, w: number, h: number, v: PlaceView): string => drawn(rect(x - 6, y - 6, w + 12, h + 12), 'marble', 1.4) + drawn(rect(x, y, w, h), v.night ? 'hole' : 'low', 1.4) + (v.night ? line(`M ${x + w * 0.3} ${y + h * 0.3} h .1 M ${x + w * 0.7} ${y + h * 0.5} h .1 M ${x + w * 0.5} ${y + h * 0.2} h .1`, 2.4, 1, 'glint') : drawn(`M ${x} ${y + h} V ${y + h * 0.7} C ${x + w * 0.3} ${y + h * 0.5} ${x + w * 0.5} ${y + h * 0.75} ${x + w} ${y + h * 0.6} V ${y + h} Z`, 'far', 1)) + line(`M ${x + w / 2} ${y} V ${y + h}`, 2.4);
/** tiers of people on benches, tiny: a crowd is only heads and shoulders */
function tiers(x0: number, x1: number, top: number, rows: number, step: number, seed: number, bow = 0): string {
  const r = series(seed), mid = (x0 + x1) / 2, at = (x: number, y: number): number => y - bow * (1 - ((x - mid) / (x1 - x0) * 2) ** 2) * -1; let o = '', heads: Record<string, string> = {}, ledge = '';
  for (let i = 0; i < rows; i++) { const y = top + i * step; ledge += `M ${x0} ${n(at(x0, y))} Q ${mid} ${n(y + bow * 2 - (at(x0, y) - y))} ${x1} ${n(at(x1, y))} `; for (let x = x0 + 6 + r() * 6; x < x1 - 4; x += step * (0.62 + r() * 0.3)) { if (r() < 0.08) continue; const c = ['toga', 'toga2', 'marble', 'edge', 'roof'][Math.floor(r() * 5)], yy = at(x, y), k = step / 12; heads[c] = `${heads[c] ?? ''}M ${n(x - 4.4 * k)} ${n(yy)} c 0 ${n(-6 * k)} ${n(1.6 * k)} ${n(-7 * k)} ${n(4.4 * k)} ${n(-7 * k)} c ${n(2.8 * k)} 0 ${n(4.4 * k)} ${n(1 * k)} ${n(4.4 * k)} ${n(7 * k)} Z `; heads.hair = `${heads.hair ?? ''}M ${n(x)} ${n(yy - 11.6 * k)} a ${n(2.4 * k)} ${n(2.8 * k)} 0 1 0 .1 0 Z `; } }
  o += line(ledge, 1.1, 0.7); for (const [c, d] of Object.entries(heads)) o += c === 'hair' ? fill(d, 'hair') : drawn(d, c, 0.7);
  return o;
}
const palm = (x: number, y: number, k: number): string => {
  let leaf = ''; for (const [a, b] of [[-34, -2], [-28, -18], [-14, -28], [8, -30], [24, -22], [34, -6], [26, 10], [-26, 10]] as Pt[]) leaf += `M ${n(x + 4 * k)} ${n(y - 74 * k)} Q ${n(x + (a * 0.5 + 4) * k)} ${n(y - (74 - b * 0.9 + 6) * k)} ${n(x + (a + 4) * k)} ${n(y - (74 - b) * k)} Q ${n(x + (a * 0.5 + 6) * k)} ${n(y - (74 - b * 0.4) * k)} ${n(x + 4 * k)} ${n(y - 74 * k)} Z `;
  let ring = ''; for (let i = 1; i < 8; i++) ring += `M ${n(x - (3.4 - i * 0.1) * k + i * 0.4 * k)} ${n(y - i * 9 * k)} h ${n(6 * k)} `;
  return drawn(`M ${n(x - 4 * k)} ${n(y)} Q ${n(x)} ${n(y - 40 * k)} ${n(x + 2 * k)} ${n(y - 74 * k)} h ${n(4 * k)} Q ${n(x + 4 * k)} ${n(y - 40 * k)} ${n(x + 4 * k)} ${n(y)} Z`, 'edge', 1.2) + line(ring, 0.9, 0.8) + drawn(leaf, 'leaf', 0.9);
};
/** trees of the country */
const grove = (v: PlaceView, spots: [number, number, number][]): string => spots.map(([x, y, k]) => (v.land === 'north' ? fir(x, y, k * 0.62, v.season === 'winter' && Math.round(x) % 3 === 0) : v.land === 'east' ? palm(x, y, k * 0.9) : tree(x, y, k * 1.4))).join('');
const soil = (y: number, v: PlaceView, seed = 11, c = 'hill'): string => land(y, v.land === 'east' ? 'sand' : c, seed, v.land === 'east' && v.season === 'winter' ? 'autumn' : v.season);
const sky = (horizon: number, v: PlaceView, at: number): string => open(horizon, v.land === 'east' ? 'summer' : v.season, at, v.land === 'east' ? 'sand' : 'far');

// ————— the house —————
/** the hall of a house by lamplight: the shutters closed, the gods and two lamps lit */
const atriumNight: Draw = (v) => {
  let o = room() + drawn(rect(730, 34, 140, 130), 'hole', 1.6) + drawn(rect(720, 24, 160, 11), 'marble', 1.4) + line('M 800 34 V 164 M 742 60 H 790 M 810 60 H 858 M 742 110 H 790 M 810 110 H 858', 2, 1, 'roof');
  for (const x of [330, 620, 980, 1270]) o += column(x, 165, 22, 156);
  o += drawn(poly([1060, 58], [1115, 28], [1170, 58]), 'marble', 1.4) + drawn(rect(1072, 58, 86, 74), 'glint', 1.4) + cit({ cloth: 'red', arm: 'up' }, 1100, 126, 0.5) + cit({ cloth: 'red', arm: 'up' }, 1132, 126, 0.5, true) + drawn(rect(1064, 130, 102, 8), 'marble', 1.3) + flame(1090, 130, 0.6) + flame(1140, 130, 0.6);
  o += lamp(540, 210, 96) + lamp(1010, 210, 96) + sits({ cloth: 'toga2' }, 900, 230, 0.92, true) + lady({ cloth: 'red', head: 'hair' }, 960, 232, 0.88, true) + plain(440, 226, 0.84, 'toga2');
  return o + me(v, 700, 234, 0.96, 'out');
};
const atrium: Draw = (v) => (v.night ? atriumNight(v) : '');
/** the peristyle: a colonnade round a clipped garden, a basin with its boy of bronze */
const garden: Draw = (v) => {
  let o = open(96, v.season, 3) + drawn(rect(-10, 62, 1620, 100), 'wall', 1.5) + fill(rect(-10, 108, 1620, 54), 'roof', ' opacity=".45"') + drawn(poly([-10, 62], [20, 34], [1580, 34], [1610, 62]), 'roof', 1.4) + hatch(poly([-10, 62], [20, 34], [1580, 34], [1610, 62]), 'tile');
  for (const x of [170, 480, 1120, 1430]) o += drawn(rect(x - 34, 84, 68, 78), 'hole', 1.4);
  o += drawn(rect(-10, 160, 1620, 8), 'marble', 1.3); for (let x = 60; x < 1600; x += 106) o += column(x, 162, 14, 98);
  o += land(168, 'leaf', 31, v.season);
  let hedge = ''; for (const [x, w] of [[250, 240], [1110, 240]]) hedge += `M ${x} 200 C ${x - 6} 180 ${x + 8} 176 ${x + 20} 178 H ${x + w - 20} C ${x + w - 6} 176 ${x + w + 6} 182 ${x + w} 200 Z `;
  o += drawn(hedge, 'leaf', 1.3) + hatch(hedge, 'v', 0.7) + tree(230, 204, 1.5) + tree(510, 204, 1.5) + tree(1090, 204, 1.5) + tree(1370, 204, 1.5);
  o += drawn('M 690 196 H 910 L 936 216 H 664 Z', 'marble', 1.6) + drawn('M 706 200 H 894 L 910 211 H 690 Z', 'water', 1.2) + drawn(rect(786, 170, 28, 32), 'marble', 1.4) + cit({ cloth: 'gold', arm: 'up' }, 798, 172, 0.42) + line('M 812 134 C 830 130 846 150 850 202 M 790 136 C 770 132 754 150 748 202', 1.6, 0.8, 'glint');
  return o + lady({ cloth: 'red', arm: 'fold', head: 'hair' }, 1010, 232, 0.94, true) + sits({ cloth: 'toga2' }, 420, 232, 0.86) + me(v, 600, 234, 0.96, 'fold');
};
/** the books and a letter on the table; at night one lamp */
const study: Draw = (v) => {
  let o = room(4, 'roof'); const r = series(91);
  for (const x of [240, 410, 1030, 1200]) { o += drawn(rect(x, 14, 160, 148), 'roof', 1.7) + hatch(rect(x, 14, 160, 148), 'v', 0.4); for (let k = 0; k < 3; k++) { const y = 22 + k * 47; o += drawn(rect(x + 8, y, 144, 40), 'hole', 1.2); let rolls = '', eyes = ''; for (let q = 0; q < 13; q++) { const rx = x + 18 + (q % 7) * 19 + (q > 6 ? 9 : 0), ry = y + 31 - (q > 6 ? 14 : 0); if (r() < 0.16 || rx > x + 146) continue; rolls += `M ${n(rx - 8)} ${ry} a 8 8 0 1 0 16 0 a 8 8 0 1 0 -16 0 Z `; eyes += `M ${n(rx)} ${ry} h .1 `; } o += drawn(rolls, r() < 0.5 ? 'toga' : 'toga2', 1.1) + line(eyes, 4, 1, 'red'); } }
  o += windowAt(700, 26, 200, 84, v);
  o += drawn(rect(690, 178, 280, 11), 'roof', 1.7) + line('M 712 189 V 236 M 948 189 V 236', 7) + line('M 712 189 V 236 M 948 189 V 236', 3, 1, 'roof');
  // the letter, half unrolled, its seal broken
  o += drawn('M 760 178 C 762 166 770 164 780 168 L 850 166 C 860 164 866 170 864 178 Z', 'toga', 1.4) + line('M 782 171 H 846 M 780 175 H 838', 1.1, 0.8) + fill('M 868 172 a 6 6 0 1 0 .1 0 Z', 'red') + drawn('M 900 178 v -13 h 15 v 13 Z', 'edge', 1.2) + line('M 908 165 L 924 138', 2) + drawn('M 716 178 v -8 h 34 v 8 Z', 'edge', 1.2);
  o += (v.night ? lamp(1000, 212, 98) : '') + plain(1060, 232, 0.9, 'toga2', true);
  return o + sits({ border: v.border, arm: 'out', beard: v.year > 117 && v.year < 312 }, 650, 236, 1.06);
};
/** a diner on his couch */
const recline = (x: number, y: number, k: number, c: string, flip = false, w = false): string => put(
  F.seated({ cloth: c, arm: 'out', head: w ? 'hair' : 'laurel' }) + drawn('M -14 -40 C 8 -52 46 -46 84 -30 L 88 -20 H -16 Z', c, 1.5) + line('M 0 -42 C 24 -44 50 -38 76 -28 M -6 -34 C 20 -36 44 -30 66 -24', 1, 0.7) + drawn('M -34 -26 H 96 V -8 H -34 Z', 'roof', 1.7) + drawn('M -36 -34 C -28 -42 -14 -38 -12 -26 H -34 Z', 'red', 1.3) + line('M -26 -8 V 4 M 86 -8 V 4', 5) + line('M -30 -17 H 92', 1.4, 1, 'gold'), x, y, k, flip);
/** three couches round a table, the lamps lit: it is always evening here */
const dinner: Draw = () => {
  let o = room(2, 'red') + line('M 300 40 C 380 78 460 78 540 40 C 620 78 700 78 780 40 C 860 78 940 78 1020 40 C 1100 78 1180 78 1260 40', 7, 1, 'leaf') + line('M 300 40 C 380 78 460 78 540 40 C 620 78 700 78 780 40 C 860 78 940 78 1020 40 C 1100 78 1180 78 1260 40', 1.4, 0.8);
  o += lamp(360, 204, 104) + lamp(1240, 204, 104) + plain(1130, 200, 0.8, 'toga2', true) + drawn('M 1098 128 c -6 6 -6 16 0 20 h 10 c 6 -4 6 -14 0 -20 v -8 h -10 Z', 'gold', 1.2) + plain(470, 200, 0.8, 'edge');
  o += recline(660, 204, 0.98, 'toga2') + recline(930, 204, 0.98, 'edge', true, true);
  o += drawn('M 716 206 a 84 13 0 1 0 168 0 a 84 13 0 1 0 -168 0 Z', 'marble', 1.7) + line('M 800 219 V 238 M 770 217 L 758 238 M 830 217 L 842 238', 5) + drawn('M 756 202 a 20 5 0 1 0 40 0 a 20 5 0 1 0 -40 0 Z', 'gold', 1.2) + drawn('M 768 200 a 6 5 0 1 1 10 -2 a 6 5 0 1 1 9 3 Z', 'red', 1) + drawn('M 822 204 v -8 c -5 -3 -5 -10 -4 -13 h 14 c 1 3 1 10 -4 13 v 8 Z', 'gold', 1.2) + drawn('M 846 205 c -4 -4 -4 -14 -1 -18 h 9 c 3 4 3 14 -1 18 Z', 'glint', 1.1);
  return o + recline(440, 238, 1.14, 'red', false) + recline(1160, 238, 1.14, 'toga', true);
};
const bedAt = (x: number, y: number, k: number, who: string): string => put(line('M -96 -34 V 0 M 92 -26 V 0', 8) + line('M -96 -34 V 0 M 92 -26 V 0', 4, 1, 'roof') + drawn('M -100 -58 C -96 -66 -86 -64 -84 -54 V -26 H -100 Z', 'roof', 1.6) + drawn(rect(-98, -30, 194, 12), 'roof', 1.6) + drawn('M -88 -30 C -92 -46 -62 -52 -50 -42 L -46 -30 Z', 'marble', 1.4)
  + who + drawn('M -52 -30 C -54 -50 -30 -56 -10 -52 C 20 -48 56 -50 76 -44 C 88 -42 94 -36 94 -28 L 92 -12 C 60 -20 20 -8 -10 -14 C -30 -18 -44 -12 -56 -18 Z', 'toga2', 1.7) + line('M -34 -50 C -30 -40 -34 -26 -38 -18 M -4 -51 C 4 -40 -2 -26 -4 -16 M 30 -49 C 40 -38 34 -26 32 -16 M 62 -46 C 72 -36 66 -28 66 -18', 1.1, 0.7), x, y, k);
/** a face on a pillow, looking up */
const lying = (hair = 'hair'): string => drawn('M -66 -46 C -74 -46 -78 -52 -76 -58 C -74 -64 -66 -66 -60 -63 L -57 -65 L -56 -61 C -53 -58 -53 -52 -56 -48 C -58 -45 -62 -45 -66 -46 Z', 'skin', 1.3) + drawn('M -66 -45 C -76 -45 -80 -52 -78 -58 C -76 -64 -70 -67 -64 -65 C -70 -60 -71 -53 -66 -45 Z', hair, 1.1) + line('M -61 -59 h 3', 1.2);
const sickroom: Draw = (v) => {
  let o = room(6, 'water') + windowAt(480, 30, 96, 66, v) + curtain(300, 100, 160, 'edge') + curtain(1300, 110, 160, 'edge', -1);
  o += lamp(1010, 200, 92) + bedAt(790, 226, 1.12, lying()) + lady({ cloth: 'edge' }, 960, 226, 0.94, true) + cit({ cloth: 'toga2', arm: 'out', beard: true }, 590, 230, 0.98);
  o += drawn(rect(500, 192, 62, 8), 'roof', 1.4) + line('M 508 200 V 230 M 554 200 V 230', 4) + drawn('M 512 192 c -5 -5 -5 -14 0 -18 h 8 c 5 4 5 13 0 18 Z M 536 192 v -9 h 18 v 9 Z', 'marble', 1.2);
  return o + me({ ...v, border: false }, 1090, 234, 0.94, 'fold');
};
const nursery: Draw = (v) => {
  let o = room(6, 'gold') + windowAt(520, 28, 104, 70, v) + curtain(260, 130, 160, 'red') + curtain(1340, 130, 160, 'red', -1);
  // the household gods look on
  o += drawn(poly([1000, 54], [1046, 30], [1092, 54]), 'marble', 1.3) + drawn(rect(1010, 54, 72, 58), 'glint', 1.3) + cit({ cloth: 'red', arm: 'up' }, 1034, 108, 0.42) + cit({ cloth: 'red', arm: 'up' }, 1060, 108, 0.42, true) + drawn(rect(1004, 110, 84, 7), 'marble', 1.2);
  // the cradle on its rockers, and the child in its bands
  o += put(drawn('M -46 -34 C -20 -28 20 -28 46 -34 L 40 -8 H -40 Z', 'roof', 1.7) + line('M -44 -3 C -20 8 20 8 44 -3', 5) + line('M -44 -3 C -20 8 20 8 44 -3', 2, 1, 'roof') + drawn('M -36 -33 C -30 -46 20 -48 36 -34 C 14 -29 -14 -29 -36 -33 Z', 'toga', 1.4) + line('M -18 -44 L -12 -31 M -4 -46 L 2 -30 M 10 -45 L 15 -31', 1, 0.7) + drawn('M -30 -40 a 9 9 0 1 1 1 .2 Z', 'skin', 1.2) + drawn('M -46 -34 V -58 C -46 -66 -30 -64 -26 -56 L -36 -34 Z', 'roof', 1.5) + line('M -40 -16 H 40', 1.2, 0.8, 'gold'), 790, 230, 1.12);
  o += lady({ cloth: 'red', arm: 'out', head: 'hair' }, 690, 232, 0.96) + lady({ cloth: 'toga2', arm: 'out' }, 890, 232, 0.94, true) + (v.season === 'winter' || v.night ? drawn('M 1130 208 h 64 l -8 14 h -48 Z', 'edge', 1.5) + line('M 1142 222 L 1134 238 M 1182 222 L 1190 238', 4) + flame(1150, 208, 0.7) + flame(1164, 206, 0.9) + flame(1178, 208, 0.7) : '');
  return o + (v.night ? lamp(1030, 214, 88) : '') + me(v, 580, 234, 0.98, 'fold');
};

// ————— the city —————
/** a block of flats, five floors on a row of shops */
function flats(x: number, y: number, w: number, floors: number, c: string, lit: boolean, r: () => number): string {
  const fh = 30, h = floors * fh + 34; let o = drawn(rect(x, y - h, w, h), c, 1.6) + hatch(rect(x + w * 0.68, y - h, w * 0.32, h), 'h2', 0.9) + drawn(poly([x - 8, y - h], [x + 10, y - h - 14], [x + w - 10, y - h - 14], [x + w + 8, y - h]), 'roof', 1.3), win = '', glow = '', shop = '';
  for (let f = 0; f < floors; f++) for (let i = 0; i < Math.floor(w / 30); i++) { const wx = x + 12 + i * 30, wy = y - h + 9 + f * fh; if (r() < 0.12) continue; if (lit && r() < 0.42) glow += `${rect(wx, wy, 11, 15)} `; else win += `${rect(wx, wy, 11, 15)} `; }
  for (let i = 0; i < Math.floor(w / 54); i++) shop += `M ${n(x + 9 + i * 54)} ${y} V ${y - 22} a 18 9 0 0 1 36 0 V ${y} Z `;
  o += drawn(win, 'hole', 0.9) + (glow ? drawn(glow, 'lamp', 0.9) : '') + drawn(shop, 'hole', 1.3) + line(`M ${x - 2} ${y - 35} H ${x + w + 2}`, 2);
  const b = y - 34 - fh * 2; // a balcony, with washing over the rail
  return o + drawn(rect(x + w * 0.2, b - 3, w * 0.42, 5), 'roof', 1.2) + line(Array.from({ length: Math.floor((w * 0.42) / 7) }, (_, i) => `M ${n(x + w * 0.2 + 3 + i * 7)} ${b - 3} v -12`).join(' ') + ` M ${x + w * 0.2} ${b - 15} H ${x + w * 0.62}`, 1.3) + drawn(`M ${n(x + w * 0.28)} ${b - 15} h 14 v 14 q -7 3 -14 0 Z`, 'toga', 1) + drawn(`M ${n(x + w * 0.44)} ${b - 15} h 11 v 11 q -5 3 -11 0 Z`, 'red', 1);
}
const street: Draw = (v) => {
  const r = series(29); let o = open(110, v.season, 4) + row(560, 1000, 176, 41, 34, 54) + temple(730, 158, 110, 70, 6, 40);
  o += flats(60, 190, 170, 4, 'wall', v.night, r) + flats(250, 188, 150, 5, 'toga2', v.night, r) + flats(420, 186, 140, 4, 'wall', v.night, r) + flats(1010, 186, 150, 4, 'toga2', v.night, r) + flats(1180, 188, 170, 5, 'wall', v.night, r) + flats(1370, 190, 190, 4, 'toga2', v.night, r);
  o += flags(188);
  // a cookshop's counter, a fountain, a cart
  o += drawn(rect(470, 190, 120, 26), 'marble', 1.5) + drawn('M 484 190 a 12 5 0 1 1 24 0 Z M 516 190 a 12 5 0 1 1 24 0 Z M 548 190 a 12 5 0 1 1 24 0 Z', 'hole', 1.2) + drawn(poly([462, 150], [598, 150], [616, 170], [446, 170]), 'red', 1.4) + plain(526, 188, 0.6, 'toga2') + drawn(rect(990, 202, 110, 24), 'stone', 1.5) + drawn(rect(996, 206, 98, 7), 'water', 1.1) + drawn(rect(1034, 172, 20, 32), 'marble', 1.3) + line('M 1044 188 q 12 2 12 18', 2, 0.9, 'glint');
  if (v.night) o += lamp(640, 224, 84);
  return o + walkers(v.night ? [300, 1150, 1290] : [180, 262, 360, 640, 900, 950, 1170, 1240, 1330], 230, 0.82, 23) + lady({ cloth: 'edge', arm: 'out' }, 1130, 232, 0.84, true) + me(v, 770, 236, 0.96);
};
const court: Draw = (v) => {
  let o = open(120, v.season, 2);
  const basil = (x: number, w: number, bays: number): string => { const y = 182; let a = ''; for (const [t, hh] of [[y - 122, 50], [y - 60, 60]]) for (let i = 0; i < bays; i++) { const q = w / bays, ax = x + i * q + q * 0.2, aw = q * 0.6; a += `M ${n(ax)} ${t + hh} V ${n(t + 8 + aw / 2)} a ${n(aw / 2)} ${n(aw / 2)} 0 0 1 ${n(aw)} 0 V ${t + hh} Z `; } const roof = poly([x - 8, y - 128], [x + 16, y - 150], [x + w - 16, y - 150], [x + w + 8, y - 128]); return drawn(rect(x, y - 128, w, 128), 'wall', 1.6) + drawn(roof, 'roof', 1.4) + hatch(roof, 'tile') + drawn(a, 'hole', 1.1) + line(`M ${x} ${y - 64} H ${x + w}`, 1.5); };
  o += basil(-40, 560, 9) + basil(1080, 560, 9) + temple(700, 180, 190, 150, 6, 56) + flags(182);
  o += drawn(poly([650, 206], [668, 190], [932, 190], [950, 206]), 'wall', 1.4) + drawn(rect(650, 206, 300, 24), 'marble', 1.6) + hatch(rect(650, 206, 300, 24), 'h1', 0.7) + line('M 650 211 H 950', 1.1);
  o += line('M 786 204 L 806 188 M 806 204 L 786 188', 5) + line('M 786 204 L 806 188 M 806 204 L 786 188', 2.4, 1, 'marble') + sits({ border: true, arm: 'out' }, 794, 206, 0.86) + put(F.lictor(), 716, 206, 0.72) + put(F.lictor(), 742, 204, 0.72) + put(F.lictor(), 880, 206, 0.72, true);
  for (const s of [-1, 1]) for (let j = 0; j < 2; j++) { const y = 212 + j * 22, x0 = 800 + s * (260 - j * 14); o += drawn(rect(Math.min(x0, x0 + s * 260), y - 12, 260, 7), 'roof', 1.2); for (let i = 0; i < 6; i++) o += sits({ border: i % 3 === 0, head: i % 4 === 1 ? 'bald' : 'bare', arm: 'down', beard: v.year > 117 && v.year < 312 && i % 2 === 0 }, x0 + s * (18 + i * 42), y + 8, 0.62 + j * 0.08, s > 0); }
  return o + cit({ arm: 'up' }, 626, 238, 0.98) + cit({ cloth: 'edge' }, 568, 238, 0.94) + cit({ arm: 'out', cloth: 'toga2' }, 990, 238, 0.96, true);
};
const campus: Draw = (v) => {
  let o = open(116, v.season, 6); const hill = 'M 560 128 C 600 84 660 70 720 66 L 960 62 C 1010 68 1040 96 1070 128 Z';
  o += drawn(hill, 'hill', 1.2) + hatch(hill, 'h1', 0.8) + temple(690, 70, 84, 50, 6, 40) + row(-20, 560, 128, 61, 26, 26) + row(1080, 1620, 128, 62, 26, 26) + land(126, 'hill', 5, v.season);
  // the river, the porch of the public villa, the voters' lanes between their ropes
  o += drawn('M -10 134 C 200 128 330 146 560 138 L 560 146 C 330 156 200 142 -10 148 Z', 'water', 1.1) + drawn(rect(1120, 104, 300, 50), 'hole', 1.4) + drawn(poly([1108, 104], [1126, 84], [1414, 84], [1432, 104]), 'roof', 1.3) + hatch(poly([1108, 104], [1126, 84], [1414, 84], [1432, 104]), 'tile'); for (let x = 1128; x < 1420; x += 32) o += column(x, 154, 9, 50);
  o += drawn(rect(560, 146, 480, 20), 'wall', 1.5) + hatch(rect(560, 146, 480, 20), 'brick', 0.6) + drawn(rect(554, 142, 492, 6), 'marble', 1.2) + sits({ border: true, arm: 'out' }, 796, 144, 0.6) + put(F.lictor(), 762, 144, 0.54) + put(F.lictor(), 836, 144, 0.54, true) + F.g(F.banner(), 'translate(890 146) scale(.6)');
  const px = (i: number, t: number): number => 800 + (i - 3) * (76 + t * 76); let rope = ''; for (let i = 0; i <= 6; i++) { rope += `M ${n(px(i, 0))} 164 L ${n(px(i, 1))} 246 `; for (const t of [0.1, 0.4, 0.8]) rope += `M ${n(px(i, t))} ${n(164 + t * 82)} v ${n(-10 - t * 12)} `; }
  o += line(rope, 2.2, 0.85); const r = series(12);
  for (let i = 0; i < 6; i++) { const x0 = (px(i, 0) + px(i + 1, 0)) / 2; o += drawn(poly([x0 - 9, 168], [x0 + 9, 168], [x0 + 6, 146], [x0 - 6, 146]), 'roof', 1.1); for (let k = 0; k < 4; k++) { const t = 0.14 + k * 0.27; o += cit({ cloth: ['toga', 'toga2', 'toga', 'edge'][Math.floor(r() * 4)], arm: k === 1 ? 'out' : 'fold' }, (px(i, t) + px(i + 1, t)) / 2 + r() * 8, 166 + t * 78, 0.42 + t * 0.44, r() < 0.5); } }
  return o + me(v, 460, 236, 0.96, 'up');
};
/** a hall of vaults with its pool and its steam */
const baths: Draw = (v) => {
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h1', 0.6) + drawn(rect(120, 0, 1360, 170), 'wall', 1.6);
  for (const x of [200, 640, 1080]) { o += drawn(`M ${x} 164 V 78 a 160 84 0 0 1 320 0 V 164 Z`, 'marble', 1.6) + drawn(`M ${x + 30} 92 V 78 a 130 62 0 0 1 260 0 V 92 Z`, v.night ? 'hole' : 'low', 1.4) + line(`M ${x + 95} 92 V 30 M ${x + 160} 92 V 18 M ${x + 225} 92 V 30 M ${x + 36} 62 H ${x + 284}`, 2.4) + drawn(`M ${x + 126} 164 V 124 a 34 24 0 0 1 68 0 V 164 Z`, 'hole', 1.3) + cit({ cloth: 'marble', arm: 'fold' }, x + 158, 164, 0.4); }
  for (const x of [170, 590, 1010, 1430]) o += column(x, 168, 26, 150, 'roof');
  o += drawn('M 120 168 H 1480 L 1600 210 V 244 H 0 V 210 Z', 'stone', 1.4) + line('M 100 178 H 1500 M 40 196 H 1560', 0.9, 0.5);
  o += drawn('M 420 186 H 1180 L 1290 232 H 310 Z', 'marble', 1.7);
  o += put(F.warrior({ helm: 'hair', shield: 'none', tunic: 'skin', arm: 'none', stride: 0.2 }), 560, 246, 0.9) + put(F.warrior({ helm: 'bald', shield: 'none', tunic: 'skin', arm: 'none', stride: 0.2 }), 640, 250, 0.9, true) + put(F.warrior({ helm: 'hair', beard: true, shield: 'none', tunic: 'skin', arm: 'none', stride: 0.2 }), 1010, 248, 0.9, true);
  o += drawn('M 380 206 H 1230 L 1270 229 H 330 Z', 'water', 1.4) + line('M 470 212 q 40 -4 80 0 t 80 0 M 760 218 q 40 -4 80 0 t 80 0 M 950 210 q 30 -4 60 0 t 60 0 M 420 223 q 40 -4 80 0 t 80 0', 1.1, 0.6);
  o += line('M 720 200 C 700 176 740 160 720 132 M 744 200 C 730 184 760 166 746 146 M 900 200 C 884 172 920 152 900 120 M 922 200 C 912 180 936 168 924 150', 5, 0.4, 'smoke');
  return o + cit({ cloth: 'marble', arm: 'fold' }, 820, 188, 0.76) + cit({ cloth: 'toga2', arm: 'out', head: 'bald' }, 868, 188, 0.76, true) + plain(280, 226, 0.86, 'edge') + cit({ cloth: 'marble', arm: 'down', border: false }, 1360, 232, 0.92, true);
};
const circus: Draw = (v) => {
  let o = open(60, v.season, 5) + drawn(rect(-10, 36, 1620, 96), 'wall', 1.5) + tiers(-10, 1610, 54, 6, 14, 7) + drawn(rect(-10, 128, 1620, 12), 'marble', 1.4) + fill(rect(0, 140, W, 110), 'sand') + line('M 0 140 H 1600 M 60 214 q 90 -4 180 0 M 420 226 q 100 -4 210 0 M 940 230 q 120 -5 240 0 M 1260 212 q 90 -4 170 0', 1.2, 0.5);
  // the barrier down the middle: the turning posts, the dolphins that count the laps, a shrine
  o += drawn(rect(360, 152, 880, 14), 'marble', 1.5) + hatch(rect(360, 152, 880, 14), 'h1');
  for (const x of [374, 1226]) o += [0, 14, 28].map((d) => drawn(`M ${x - 14 + d - 7} 152 L ${x - 14 + d} 104 L ${x - 14 + d + 7} 152 Z`, 'gold', 1.3)).join('');
  o += line('M 560 152 V 118 M 660 152 V 118', 3.4) + drawn(rect(550, 112, 120, 7), 'marble', 1.2) + drawn(Array.from({ length: 7 }, (_, i) => `M ${556 + i * 16} 112 q 2 -12 10 -10 q -2 3 -1 10 Z`).join(' '), 'gold', 1) + temple(880, 154, 70, 54, 4, 22) + drawn(rect(780, 108, 12, 44), 'marble', 1.3) + cit({ cloth: 'gold', arm: 'up' }, 785, 109, 0.3);
  const team = (x: number, y: number, k: number, coat: string, c: string): string => put(F.horse(coat), x + 100 * k, y - 8, k) + put(F.horse(coat), x + 84 * k, y, k) + put(line('M 6 -26 L 60 -40', 4) + drawn('M -26 -22 C -30 -44 -14 -50 14 -48 L 18 -22 Z', c, 1.7) + F.g(F.warrior({ helm: 'cap', shield: 'none', tunic: c, arm: 'none', stride: 0.3 }), 'translate(-4 -22) scale(.86)') + `<circle cx="-4" cy="-17" r="17" fill="none" stroke="var(--ts-ink)" stroke-width="5.4"/><circle cx="-4" cy="-17" r="17" fill="none" stroke="var(--ts-roof)" stroke-width="2.6"/>` + line('M -4 -34 V 0 M -21 -17 H 13', 1.8), x, y, k) + line(`M ${x + 14 * k} ${y - 74 * k} L ${x + 118 * k} ${y - 70 * k} M ${x + 14 * k} ${y - 70 * k} L ${x + 104 * k} ${y - 62 * k}`, 1.2);
  o += team(380, 206, 0.66, 'edge', 'leaf') + team(1080, 196, 0.6, 'toga', 'toga') + team(720, 232, 0.88, 'roof', 'red');
  let dust = ''; for (const [x, y] of [[340, 204], [1040, 194], [660, 230]]) dust += `M ${x} ${y} c -14 -10 -30 -4 -36 4 M ${x - 10} ${y - 10} c -14 -8 -28 -2 -30 4 `; return o + line(dust, 3, 0.6, 'smoke');
};
const arena: Draw = (v) => {
  const wood = v.year < 80; let o = open(50, v.season, 3) + (wood ? row(-20, 1620, 60, 33, 34, 20) : '') + drawn('M -10 26 Q 800 78 1610 26 V 150 Q 800 196 -10 150 Z', wood ? 'toga2' : 'wall', 1.6) + tiers(-10, 1610, 46, 7, 14, 17, 44);
  let mast = ''; for (let x = 40; x < 1600; x += 130) { const y = 26 + 26 * (1 - ((x - 800) / 800) ** 2); mast += `M ${x} ${n(y + 6)} V ${n(y - 40)} `; } o += line(mast, 3) + line('M -10 -8 Q 800 40 1610 -8', 1.4, 0.8);
  const w = 'M -10 142 Q 800 190 1610 142 V 166 Q 800 214 -10 166 Z'; o += drawn(w, wood ? 'roof' : 'marble', 1.6) + hatch(w, wood ? 'v' : 'h1', 0.7) + fill('M -10 166 Q 800 214 1610 166 V 250 H -10 Z', 'sand') + line('M -10 166 Q 800 214 1610 166', 1.6) + line('M 200 222 q 80 -4 160 0 M 980 232 q 100 -4 200 0 M 1240 214 q 60 -3 120 0', 1.2, 0.5);
  // the box of the man who gives the games
  o += drawn(rect(700, 104, 200, 62), 'marble', 1.6) + drawn(poly([690, 104], [712, 76], [888, 76], [910, 104]), 'red', 1.5) + sits({ border: true, arm: 'out' }, 792, 164, 0.62) + cit({ cloth: 'toga2' }, 742, 164, 0.56) + cit({ border: true }, 858, 164, 0.56, true) + drawn(rect(700, 146, 200, 22), 'marble', 1.3) + line('M 712 150 q 22 14 44 0 q 22 14 44 0 q 22 14 44 0 q 22 14 44 0', 4, 1, 'leaf');
  o += put(F.warrior({ helm: 'crested', shield: 'scutum', paint: 'red', tunic: 'skin', arm: 'sword', plume: 'red' }), 700, 240, 0.86) + put(F.warrior({ helm: 'bronze', shield: 'small', shieldNear: true, paint: 'gold', tunic: 'skin', arm: 'falx', plume: 'near' }), 880, 240, 0.86, true) + plain(1080, 226, 0.7, 'toga2', true);
  return o + put(F.fallen('skin', 'none'), 420, 232, 0.8);
};
const theatre: Draw = (v) => {
  let o = open(70, v.season, 1); const stone = v.year >= -55;
  o += drawn(rect(260, 10, 1080, 160), stone ? 'wall' : 'toga2', 1.7) + drawn(rect(248, 0, 1104, 12), stone ? 'marble' : 'roof', 1.5) + line('M 260 84 H 1340 M 260 90 H 1340', 1.6);
  for (const x of [310, 420, 530, 680, 920, 1070, 1180, 1290]) o += column(x, 84, 13, 70, stone ? 'marble' : 'roof') + column(x, 168, 16, 76, stone ? 'marble' : 'roof');
  o += drawn('M 746 168 V 106 a 54 26 0 0 1 108 0 V 168 Z M 450 168 V 114 a 26 16 0 0 1 52 0 V 168 Z M 1098 168 V 114 a 26 16 0 0 1 52 0 V 168 Z', 'hole', 1.5) + curtain(746, 54, 168, 'red') + curtain(854, 54, 168, 'red', -1);
  for (const x of [365, 475, 605, 995, 1125, 1235]) o += drawn(`M ${x - 18} 82 V 42 a 18 14 0 0 1 36 0 V 82 Z`, 'shade', 1.2) + cit({ cloth: 'marble', arm: 'fold' }, x, 82, 0.4);
  o += drawn(rect(180, 168, 1240, 26), 'roof', 1.6) + hatch(rect(180, 168, 1240, 26), 'v', 0.7) + line('M 180 174 H 1420', 1.3);
  const actor = (x: number, c: string, arm: 'up' | 'out', flip: boolean): string => put(F.woman({ cloth: c, arm, head: 'long' }) + drawn('M -4 -84 C -8 -98 -4 -110 4 -110 C 11 -108 12 -96 10 -86 C 8 -80 0 -78 -4 -84 Z', 'glint', 1.4) + line('M 1 -98 h 3 M 6 -98 h 3', 1.8) + fill('M 1 -90 q 4 -4 8 0 q -1 5 -4 5 q -3 0 -4 -5 Z', 'hole'), x, 176, 0.78, flip);
  o += actor(690, 'red', 'up', false) + actor(880, 'leaf', 'out', true) + cit({ cloth: 'toga2', arm: 'pipe' }, 1010, 176, 0.68, true);
  // the front benches, from behind
  o += fill(rect(0, 194, W, 60), 'shade'); const r = series(19); for (let x = 20; x < W; x += 62 + r() * 12) { const id = 1 + Math.floor(r() * 9); o += put(F.onlooker(id), x, 252 + r() * 8, 0.92, r() < 0.5); }
  return o;
};
const school: Draw = (v) => {
  let o = open(110, v.season, 2) + row(-20, 480, 168, 71, 36, 50) + row(1140, 1620, 168, 72, 36, 50) + temple(1010, 170, 130, 110, 6, 40) + flags(168);
  o += drawn(rect(470, 60, 460, 120), 'wall', 1.6) + fill(rect(470, 124, 460, 56), 'roof', ' opacity=".5"') + drawn(poly([440, 62], [500, 30], [960, 30], [990, 74], [456, 74]), 'toga2', 1.6) + line('M 520 32 L 486 74 M 600 32 L 584 74 M 680 32 L 678 74 M 760 32 L 772 74 M 840 32 L 866 74 M 920 32 L 956 74', 1.1, 0.7) + line('M 462 74 V 214 M 984 74 V 214', 6) + line('M 462 74 V 214 M 984 74 V 214', 2.6, 1, 'roof');
  // the alphabet scratched on the plaster for the little ones
  o += `<text x="700" y="112" text-anchor="middle" font-family="var(--head)" font-size="20" fill="var(--ts-red)" textLength="300" lengthAdjust="spacing">ABCDEFGHIKLM</text>`;
  o += drawn(rect(560, 208, 300, 8), 'roof', 1.4) + line('M 574 216 V 234 M 846 216 V 234', 5);
  for (const [x, c, a] of [[590, 'toga2', 'down'], [646, 'edge', 'out'], [702, 'toga', 'down'], [758, 'toga2', 'down'], [814, 'edge', 'down']] as [number, string, 'down' | 'out'][]) o += sits({ cloth: c, arm: a, border: c === 'toga' }, x, 234, 0.7) + drawn(`M ${x + 8} 206 l 18 -4 l 3 9 l -18 4 Z`, 'edge', 1.1);
  return o + sits({ cloth: 'toga2', arm: 'out', beard: true, head: 'bald' }, 940, 234, 1, true) + plain(400, 232, 0.86, 'edge') + cit({ border: true, cloth: 'toga' }, 1070, 234, 0.66, true);
};
const church: Draw = (v) => {
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h2', 0.6) + drawn('M 600 164 V 70 C 600 -20 1000 -20 1000 70 V 164 Z', 'gold', 1.8) + line('M 612 164 V 74 C 612 -6 988 -6 988 74 V 164', 1.2, 0.8);
  o += line('M 800 26 V 96 M 776 40 L 824 82 M 824 40 L 776 82', 5) + line('M 800 26 V 96 M 776 40 L 824 82 M 824 40 L 776 82', 2.4, 1, 'red') + line('M 800 26 C 822 24 822 46 800 46', 3.4);
  for (const s of [-1, 1]) { o += drawn(poly([800 + s * 200, 36], [800 + s * 800, -40], [800 + s * 800, 60], [800 + s * 200, 70]), 'wall', 1.5); for (let i = 0; i < 6; i++) { const t = i / 5, x = 800 + s * (222 + t * t * 470 + t * 60); o += column(x, 168 + t * 40, 16 + t * 14, 96 + t * 70); } }
  o += drawn('M 600 164 H 1000 L 1600 216 V 244 H 0 V 216 Z', 'stone', 1.4) + line('M 700 164 L 480 244 M 800 164 V 244 M 900 164 L 1120 244 M 420 180 H 1180 M 220 200 H 1380', 0.9, 0.45);
  o += drawn(rect(740, 150, 120, 34), 'marble', 1.5) + drawn('M 732 146 H 868 V 170 C 850 164 836 174 820 168 C 800 174 780 164 760 170 C 750 172 740 166 732 170 Z', 'toga', 1.4) + drawn('M 792 146 v -6 c -6 -3 -6 -10 -5 -13 h 26 c 1 3 1 10 -5 13 v 6 Z', 'gold', 1.2);
  o += lamp(690, 194, 74) + lamp(910, 194, 74) + cit({ cloth: 'toga', arm: 'up', beard: true }, 800, 206, 0.9);
  for (const [x, w] of [[470, 1], [530, 0], [590, 1], [1010, 0], [1070, 1], [1130, 0], [1190, 1]]) o += w ? lady({ cloth: x % 4 ? 'edge' : 'toga2' }, x, 232, 0.82, x > 800) : cit({ cloth: 'toga2', arm: 'fold' }, x, 234, 0.84, x > 800);
  return o + me({ ...v, border: false }, 660, 238, 0.94, 'fold');
};
/** the emperor's hall on the Palatine, or a king's */
const palace: Draw = (v) => {
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h2', 0.6) + drawn(rect(80, 0, 1440, 168), 'wall', 1.6) + line('M 80 22 H 1520 M 80 30 H 1520', 1.5);
  o += drawn('M 640 168 V 76 C 640 -14 960 -14 960 76 V 168 Z', 'gold', 1.8) + line('M 660 168 V 80 C 660 4 940 4 940 80 V 168 M 800 6 V 40 M 720 24 L 744 54 M 880 24 L 856 54', 1.2, 0.8);
  for (const x of [160, 300, 440, 590, 1010, 1160, 1300, 1440]) o += column(x, 170, 28, 148, x % 20 ? 'marble' : 'roof'); for (const x of [230, 370, 1230, 1370]) o += drawn(`M ${x - 24} 168 V 86 a 24 24 0 0 1 48 0 V 168 Z`, 'hole', 1.4) + cit({ cloth: 'marble', arm: 'fold' }, x, 166, 0.6, x > 800);
  if (v.land === 'east' || v.land === 'greek') o += curtain(460, 110, 168, 'red') + curtain(1140, 110, 168, 'red', -1);
  o += drawn('M 80 168 H 1520 L 1600 196 V 244 H 0 V 196 Z', 'marble', 1.4) + line(Array.from({ length: 13 }, (_, i) => `M ${200 + i * 100} 168 L ${800 + (i - 6) * 150} 244`).join(' ') + ' M 40 184 H 1560 M 0 208 H 1600', 0.9, 0.45);
  o += drawn(`${rect(690, 178, 220, 12)} ${rect(668, 190, 264, 12)}`, 'wall', 1.5) + drawn('M 760 178 V 96 C 764 72 836 72 840 96 V 178 Z', 'gold', 1.7) + drawn('M 768 174 V 100 C 772 84 828 84 832 100 V 174 Z', 'red', 1.2) + sits({ cloth: 'red', arm: 'out', head: v.land === 'italy' && v.year < 270 ? 'laurel' : 'diadem', beard: v.year > 117 && v.year < 312 || v.land === 'east' }, 792, 180, 0.92);
  o += guard(560, 214, 0.86, v.year) + guard(1040, 214, 0.86, v.year, true) + cit({ border: v.land === 'italy', arm: 'fold' }, 890, 204, 0.8, true) + cit({ cloth: 'toga2' }, 936, 212, 0.82, true);
  return o + me(v, 690, 238, 0.98, 'out') + cit({ cloth: 'toga2' }, 630, 238, 0.94);
};

// ————— out of the city —————
/** where a governor does justice: a tribunal under an awning, or the hall of his house, with the eagle beside him */
const hall: Draw = (v) => {
  let o = sky(110, v, 5) + (v.land === 'greek' ? drawn(rect(120, 66, 1360, 112), 'hole', 1.4) + drawn(rect(108, 52, 1384, 16), 'marble', 1.5) : drawn(rect(120, 40, 1360, 138), 'wall', 1.6) + drawn(poly([104, 40], [140, 14], [1460, 14], [1496, 40]), 'roof', 1.5) + hatch(poly([104, 40], [140, 14], [1460, 14], [1496, 40]), 'tile') + fill(rect(120, 118, 1360, 60), 'roof', ' opacity=".45"'));
  for (let x = 160; x < 1470; x += 116) o += column(x, 178, 18, v.land === 'greek' ? 110 : 134); o += (v.land === 'east' ? fill(rect(0, 178, W, 70), 'sand') + line('M 0 178 H 1600 M 160 214 q 80 -4 160 0 M 1160 224 q 80 -4 160 0', 1.2, 0.6) : flags(178));
  o += drawn(poly([600, 62], [660, 36], [940, 36], [1000, 62], [986, 84], [614, 84]), 'red', 1.7) + line('M 680 38 L 650 82 M 760 38 L 748 84 M 840 38 L 850 84 M 920 38 L 950 82', 1.1, 0.7) + line('M 616 84 V 204 M 984 84 V 204', 6) + line('M 616 84 V 204 M 984 84 V 204', 2.6, 1, 'gold');
  o += drawn(rect(620, 196, 360, 24), 'marble', 1.6) + hatch(rect(620, 196, 360, 24), 'h1', 0.7) + line('M 786 194 L 806 178 M 806 194 L 786 178', 5) + line('M 786 194 L 806 178 M 806 194 L 786 178', 2.4, 1, 'marble') + sits({ border: v.border, arm: 'out', beard: v.year > 117 && v.year < 312 }, 794, 196, 0.94);
  o += put(F.lictor(), 690, 196, 0.76) + put(F.lictor(), 900, 196, 0.76, true) + F.g(F.eagle(), 'translate(950 196) scale(.72)') + drawn(rect(836, 170, 50, 6), 'roof', 1.2) + line('M 842 176 V 196 M 880 176 V 196', 3.4) + drawn('M 848 170 c 0 -8 4 -9 6 -9 h 14 c 4 0 6 4 6 9 Z', 'toga', 1.1);
  const folk = v.land === 'north' ? { cloth: 'leaf', head: 'long' as const, beard: true } : v.land === 'east' ? { cloth: 'toga2', head: 'covered' as const, beard: true } : { cloth: 'toga2', head: 'bare' as const, beard: v.land === 'greek' };
  return o + guard(540, 226, 0.88, v.year) + guard(1064, 226, 0.88, v.year, true) + cit({ ...folk, arm: 'out' }, 660, 240, 0.98) + cit({ ...folk, cloth: 'edge', arm: 'fold' }, 600, 240, 0.94) + cit({ ...folk, arm: 'up' }, 940, 240, 0.96, true) + lady({ cloth: 'edge' }, 1000, 240, 0.92, true);
};
const cart = (x: number, y: number, k: number): string => put(put(F.ox(), 96, 0, 0.86) + line('M 20 -26 L 104 -40', 5) + drawn('M -66 -52 H 34 L 28 -20 H -58 Z', 'roof', 1.7) + line('M -62 -42 H 32 M -60 -31 H 30', 1.1, 0.8) + drawn('M -56 -52 c 2 -16 18 -20 26 -8 c 8 -14 24 -10 26 0 c 10 -8 22 -2 24 8 Z', 'toga2', 1.4) + `<circle cx="-16" cy="-16" r="17" fill="var(--ts-roof)" stroke="var(--ts-ink)" stroke-width="2.6"/>` + line('M -16 -32 V 0 M -32 -16 H 0', 2), x, y, k);
const road: Draw = (v) => {
  const s = sky(118, v, 6); let o = s + hills(136, 30, 23, v.land === 'east' ? 'sand' : v.season === 'winter' ? 'marble' : 'hill', 0.4) + soil(134, v, 15, 'far');
  o += drawn('M 742 134 C 700 160 560 190 300 246 H 1010 C 900 200 800 160 764 134 Z', 'stone', 1.5) + line('M 716 148 H 778 M 668 164 H 804 M 604 182 H 846 M 520 202 H 900 M 410 224 H 960 M 752 134 C 740 160 690 200 610 246 M 756 134 C 770 170 800 210 830 246', 0.9, 0.5);
  o += drawn('M 1010 226 V 162 a 13 13 0 0 1 26 0 V 226 Z', 'marble', 1.6) + hatch(rect(1024, 164, 12, 62), 'h2') + line('M 1015 176 h 14 M 1015 184 h 14 M 1015 192 h 9', 1.6, 0.8);
  o += grove(v, [[640, 150, 0.5], [600, 158, 0.7], [540, 170, 0.9], [440, 190, 1.2], [840, 154, 0.6], [900, 168, 0.8], [1130, 196, 1.3], [1230, 214, 1.7], [280, 214, 1.7], [180, 226, 2]]);
  const w = 1290, g = 176; o += drawn(rect(w, g - 40, 150, 40), 'wall', 1.4) + (v.land === 'east' ? drawn(rect(w - 4, g - 46, 158, 8), 'wall', 1.3) : drawn(poly([w - 10, g - 40], [w + 12, g - 62], [w + 138, g - 62], [w + 160, g - 40]), 'roof', 1.3) + hatch(poly([w - 10, g - 40], [w + 12, g - 62], [w + 138, g - 62], [w + 160, g - 40]), 'tile')) + drawn(`${rect(w + 56, g - 30, 24, 30)} ${rect(w + 16, g - 28, 14, 12)} ${rect(w + 108, g - 28, 14, 12)}`, 'hole', 1.1);
  return o + cart(890, 200, 0.66) + put(F.horse('roof'), 560, 240, 0.92) + plain(500, 240, 0.86, 'edge') + me(v, 690, 240, 1);
};
const ship: Draw = (v) => {
  let o = sky(100, v, 7) + fill(rect(0, 100, W, H), 'water') + line('M 0 100 H 1600', 1.2, 0.8); const r = series(83); let w = '';
  for (let y = 108, gap = 6; y < H; y += gap, gap *= 1.14) for (let x = r() * 60; x < W;) { const l = 30 + r() * 66; w += `M ${n(x)} ${n(y)} q ${n(l / 4)} ${n(-4 - (y - 100) * 0.05)} ${n(l / 2)} 0 t ${n(l / 2)} 0 `; x += l + 40 + r() * 110; } o += line(w, 1.1, 0.55);
  o += F.g(line('M 0 -6 V -96', 4) + drawn('M -44 -88 C -30 -84 30 -84 46 -88 C 54 -66 54 -46 46 -30 C 24 -36 -24 -36 -44 -30 C -36 -46 -36 -66 -44 -88 Z', 'toga2', 1.7) + drawn('M -84 -30 C -74 -12 -62 -2 -40 0 H 52 C 74 -2 86 -12 96 -28 C 84 -20 70 -16 56 -16 H -48 C -64 -16 -74 -20 -84 -30 Z', 'roof', 1.8), 'translate(1330 128) scale(.42)');
  // our own deck from the side: the hull, the mast and the belly of the sail, the steering oar and the swan's neck
  o += line('M 800 214 V -40 M 800 -20 L 470 196 M 800 -20 L 1130 190', 2.2) + line('M 800 214 V -40', 11) + line('M 800 214 V -40', 6, 1, 'roof');
  const sail = 'M 566 -6 C 660 8 950 8 1040 -6 C 1080 40 1078 92 1046 128 C 940 106 670 106 560 128 C 590 90 592 40 566 -6 Z'; o += drawn(sail, 'toga', 2) + hatch('M 900 4 C 960 4 1010 0 1040 -6 C 1080 40 1078 92 1046 128 C 1000 118 940 114 900 112 Z', 'h1') + line('M 650 4 C 672 44 670 84 646 114 M 726 6 C 742 44 740 84 722 110 M 880 6 C 896 44 896 84 880 110 M 960 4 C 984 44 984 84 962 114 M 584 40 H 1066 M 584 82 H 1066', 1.2, 0.7);
  o += cit({ arm: 'fold', cloth: 'toga2' }, 940, 208, 0.9, true) + plain(560, 208, 0.9, 'edge') + plain(1080, 206, 0.86, 'toga2', true) + me(v, 690, 208, 1, 'out');
  o += drawn('M 380 146 C 384 176 410 192 460 196 H 1150 C 1190 192 1220 172 1232 140 C 1246 150 1244 180 1226 206 C 1206 236 1180 250 1150 252 H 470 C 420 246 380 200 380 146 Z', 'roof', 2.2) + line('M 412 206 H 1216 M 430 222 H 1200 M 466 240 H 1170', 1.5, 0.8) + line('M 404 198 C 420 200 440 201 460 201 H 1150 C 1180 200 1206 190 1224 172', 4, 1, 'gold') + drawn('M 382 150 C 360 130 356 96 380 82 C 396 76 406 92 394 98 C 382 104 384 124 398 146 Z', 'gold', 1.7);
  return o + line('M 470 150 L 420 252', 7) + line('M 470 150 L 420 252', 3.4, 1, 'edge') + line('M 340 246 q 40 -12 80 0 t 80 0 t 80 0 M 1080 246 q 40 -12 80 0 t 80 0 t 80 0', 2.4, 0.9, 'glint');
};
const townNorth: Draw = (v) => {
  let o = sky(120, v, 3) + grove(v, [[60, 150, 1.2], [130, 156, 1.5], [1400, 154, 1.4], [1480, 160, 1.7], [1550, 156, 1.3]]) + soil(152, v, 21, 'hill');
  // long houses of timber under thatch, inside a bank with stakes
  const hut = (x: number, y: number, w: number, h: number): string => { const t = poly([x - 14, y - h * 0.42], [x + w * 0.2, y - h], [x + w * 0.86, y - h], [x + w + 14, y - h * 0.42]); return drawn(rect(x, y - h * 0.44, w, h * 0.44), 'edge', 1.5) + hatch(rect(x, y - h * 0.44, w, h * 0.44), 'v', 0.7) + drawn(t, 'gold', 1.6) + hatch(t, 'tile', 0.9) + drawn(rect(x + w * 0.42, y - h * 0.38, w * 0.14, h * 0.38), 'hole', 1.2) + line(`M ${x + w * 0.5} ${y - h} c -8 -14 10 -20 0 -36`, 5, 0.45, 'smoke'); };
  let st = ''; for (let x = 180; x < 1400; x += 12) if (x < 690 || x > 850) st += `M ${x} 168 V 134 l 4 -7 l 4 7 V 168 Z `; o += hut(250, 160, 170, 74) + hut(930, 158, 190, 80) + hut(1160, 164, 180, 76) + hut(470, 156, 150, 64) + drawn(st, 'roof', 1);
  o += drawn(`${rect(690, 88, 18, 82)} ${rect(842, 88, 18, 82)}`, 'roof', 1.6) + drawn(rect(676, 78, 198, 14), 'roof', 1.6) + soil(168, v, 9, 'hill');
  const man = (x: number, y: number, k: number, i: number, flip = false): string => put(F.warrior({ helm: i % 2 ? 'long' : 'knot', beard: true, shield: 'none', tunic: ['leaf', 'edge', 'roof'][i % 3], trousers: 'toga2', cloak: ['roof', 'near', 'leaf'][i % 3], arm: i === 2 ? 'stand' : 'none', stride: 0.6 }), x, y, k, flip);
  return o + man(540, 222, 0.8, 0) + man(590, 226, 0.84, 1) + man(920, 230, 0.9, 2, true) + man(980, 232, 0.9, 3, true) + lady({ cloth: 'red', head: 'long' }, 1050, 232, 0.86, true) + put(F.ox(), 1180, 226, 0.8, true) + guard(640, 236, 0.92, v.year) + me(v, 740, 238, 1);
};
const townGreek: Draw = (v) => {
  let o = sky(140, v, 4); const rock = 'M 520 176 C 540 130 560 104 600 98 L 940 92 C 980 100 1000 130 1030 176 Z';
  o += drawn(rock, 'hill', 1.5) + hatch(rock, 'h1', 0.9) + temple(650, 102, 170, 88, 6, 90) + tree(620, 100, 0.8) + row(-20, 560, 176, 53, 34, 34) + row(1000, 1620, 176, 54, 34, 34) + tree(500, 178, 1.3) + tree(1050, 178, 1.4);
  const stoa = (x: number, w: number): string => { let c = drawn(rect(x, 104, w, 82), 'hole', 1.4) + drawn(poly([x - 12, 104], [x + 14, 80], [x + w - 14, 80], [x + w + 12, 104]), 'roof', 1.4) + hatch(poly([x - 12, 104], [x + 14, 80], [x + w - 14, 80], [x + w + 12, 104]), 'tile') + drawn(rect(x - 10, 102, w + 20, 9), 'marble', 1.2); for (let q = x + 14; q < x + w; q += 38) c += column(q, 186, 14, 76); return c; };
  o += stoa(60, 370) + stoa(1170, 370) + flags(186);
  o += drawn(rect(1000, 186, 40, 26), 'marble', 1.4) + cit({ cloth: 'gold', arm: 'fold' }, 1020, 187, 0.62) + tree(1100, 206, 2.1) + tree(450, 206, 2.1);
  return o + cit({ cloth: 'toga2', arm: 'out', beard: true, head: 'bald' }, 880, 236, 0.94, true) + cit({ cloth: 'edge', arm: 'fold', beard: true }, 940, 234, 0.9, true) + cit({ cloth: 'roof', arm: 'fold' }, 560, 230, 0.84) + lady({ cloth: 'red' }, 610, 232, 0.84) + walkers([330, 1130, 1210], 228, 0.76, 6) + me(v, 750, 238, 1, 'fold');
};
const townEast: Draw = (v) => {
  let o = sky(136, v, 8) + fill('M -10 160 Q 260 120 520 152 T 1080 140 T 1620 156 V 200 H -10 Z', 'sand') + line('M -10 160 Q 260 120 520 152 T 1080 140 T 1620 156', 1.3, 0.8);
  const block = (x: number, y: number, w: number, h: number, c = 'wall'): string => drawn(rect(x, y - h, w, h), c, 1.5) + hatch(rect(x + w * 0.7, y - h, w * 0.3, h), 'h2') + drawn(`M ${x - 3} ${y - h} h ${w + 6} v -7 h ${-(w + 6)} Z`, c, 1.2) + drawn(`${rect(x + w * 0.16, y - h + 14, 9, 13)} ${rect(x + w * 0.5, y - h + 14, 9, 13)} M ${x + w * 0.34} ${y} v -24 a 9 9 0 0 1 18 0 v 24 Z`, 'hole', 1.1);
  for (const [x, w, h, c] of [[-10, 110, 66, 'wall'], [110, 90, 50, 'sand'], [210, 120, 78, 'wall'], [340, 90, 56, 'sand'], [440, 100, 70, 'wall'], [1010, 100, 64, 'sand'], [1120, 120, 82, 'wall'], [1250, 90, 54, 'sand'], [1350, 130, 74, 'wall'], [1490, 120, 60, 'sand']] as [number, number, number, string][]) o += block(x, 182, w, h, c);
  // the temple gate of the city
  o += drawn(poly([590, 182], [606, 62], [706, 62], [716, 182]), 'wall', 1.7) + drawn(poly([834, 182], [844, 62], [944, 62], [960, 182]), 'wall', 1.7) + hatch(poly([660, 62], [706, 62], [716, 182], [660, 182]), 'h2') + hatch(poly([900, 62], [944, 62], [960, 182], [900, 182]), 'h2') + drawn(rect(712, 92, 126, 14), 'wall', 1.5) + drawn(rect(724, 106, 102, 76), 'hole', 1.5) + line('M 604 74 H 708 M 842 74 H 946', 1.6) + fill(rect(0, 182, W, 70), 'sand') + line('M 0 182 H 1600 M 160 206 q 80 -4 160 0 M 1060 222 q 90 -4 180 0 M 480 226 q 60 -3 120 0', 1.2, 0.6);
  o += palm(550, 196, 1.3) + palm(1000, 200, 1.4) + palm(1270, 214, 1.9) + palm(330, 212, 1.8) + drawn(poly([1040, 168], [1160, 168], [1180, 188], [1020, 188]), 'red', 1.4) + line('M 1028 188 V 222 M 1172 188 V 222', 3.4) + drawn('M 1044 222 v -16 c 0 -6 16 -6 16 0 v 16 Z M 1072 222 v -16 c 0 -6 16 -6 16 0 v 16 Z M 1100 222 v -16 c 0 -6 16 -6 16 0 v 16 Z', 'roof', 1.2);
  return o + put(F.camel(), 470, 232, 0.86) + cit({ cloth: 'toga2', head: 'covered', beard: true, arm: 'out' }, 900, 234, 0.92, true) + cit({ cloth: 'edge', head: 'covered', beard: true }, 954, 234, 0.9, true) + lady({ cloth: 'edge' }, 620, 230, 0.84) + me(v, 750, 238, 1);
};
const townItaly: Draw = (v) => {
  let o = sky(136, v, 3) + drawn('M 330 170 C 420 110 560 96 700 100 C 900 96 1060 110 1200 170 Z', 'hill', 1.3) + hatch('M 330 170 C 420 110 560 96 700 100 C 900 96 1060 110 1200 170 Z', 'h1', 0.7) + row(440, 1100, 132, 58, 30, 26) + row(400, 1150, 156, 59, 34, 30) + temple(730, 112, 120, 74, 6, 46);
  o += wall(180, 184, 560, 52) + wall(860, 184, 560, 52) + tower(700, 188, 60, 88) + tower(840, 188, 60, 88) + drawn('M 760 188 V 136 a 40 34 0 0 1 80 0 V 188 Z', 'hole', 1.7) + drawn(rect(756, 92, 88, 16), 'wall', 1.4) + soil(184, v, 27, 'hill') + drawn('M 768 186 H 834 L 960 246 H 640 Z', 'stone', 1.3) + line('M 746 198 H 860 M 712 214 H 892 M 676 232 H 930', 0.9, 0.5) + grove(v, [[210, 196, 1.3], [270, 202, 1.6], [1330, 200, 1.5], [1400, 206, 1.8]]);
  return o + cart(1000, 224, 0.8) + plain(1090, 230, 0.84, 'edge') + walkers([460, 520, 590, 900], 230, 0.82, 71) + lady({ cloth: 'edge', arm: 'out' }, 650, 234, 0.86) + me(v, 740, 240, 1);
};
const town: Draw = (v) => ({ north: townNorth, greek: townGreek, east: townEast, italy: townItaly })[v.land](v);
/** a leather tent, seen from its corner */
const tentAt = (x: number, y: number, k: number, c = 'toga2'): string => put(drawn('M -46 0 L -30 -46 L 34 -46 L 52 0 Z', c, 1.6) + drawn('M -46 0 L -30 -46 L -14 0 Z', 'wall', 1.5) + drawn('M -36 0 L -30 -38 L -24 0 Z', 'hole', 1.1) + hatch('M 10 -46 L 34 -46 L 52 0 H 20 Z', 'h2') + line('M -10 -44 L 2 0 M 12 -44 L 26 0 M -46 0 l -12 4 M 52 0 l 12 4 M -30 -46 v -8 M 34 -46 v -6', 1.2, 0.8), x, y, k);
const camp: Draw = (v) => {
  let o = sky(120, v, 5) + grove(v, [[80, 148, 1], [150, 152, 1.2], [1430, 150, 1.1], [1500, 154, 1.4]]) + soil(140, v, 33);
  let st = ''; for (let x = -10; x < 1610; x += 11) if (x < 740 || x > 850) st += `M ${x} 156 V 124 l 4 -7 l 4 7 V 156 Z `; o += drawn(st, 'roof', 0.9) + drawn(`${rect(728, 82, 60, 74)} ${rect(806, 82, 60, 74)}`, 'edge', 1.6) + hatch(`${rect(728, 82, 60, 74)} ${rect(806, 82, 60, 74)}`, 'v', 0.8) + drawn(rect(720, 72, 154, 14), 'roof', 1.5) + fill(rect(788, 104, 18, 52), 'hole') + put(guard(0, 0, 1, v.year), 758, 74, 0.44) + put(guard(0, 0, 1, v.year), 838, 74, 0.44, true) + soil(156, v, 8);
  for (const [x, y, k] of [[180, 184, 0.72], [290, 184, 0.72], [380, 184, 0.72], [1080, 184, 0.72], [1190, 184, 0.72], [1300, 184, 0.72], [1410, 184, 0.72], [120, 222, 1.05], [270, 222, 1.05], [1220, 222, 1.05], [1370, 222, 1.05], [1520, 222, 1.05]]) o += tentAt(x, y, k);
  // the general's tent, his standards before it, and a fire where the men cook
  o += put(drawn('M -96 0 V -46 L -70 -84 H 76 L 104 -46 V 0 Z', 'red', 1.7) + line('M -96 -46 H 104 M -40 -84 L -52 0 M 6 -84 L 6 0 M 50 -84 L 60 0', 1.2, 0.7) + drawn('M -16 0 L 6 -46 L 28 0 Z', 'hole', 1.3), 520, 200, 0.92) + F.g(F.eagle(), 'translate(668 214) scale(.84)') + F.g(F.standard(), 'translate(700 212) scale(.8)') + F.g(F.banner(), 'translate(634 212) scale(.8)');
  o += line('M 1010 230 L 1054 222 M 1014 222 L 1050 231', 6) + line('M 1010 230 L 1054 222 M 1014 222 L 1050 231', 2.6, 1, 'roof') + flame(1024, 224, 1) + flame(1036, 222, 1.4) + line('M 1034 188 c -10 -16 12 -24 2 -44 c -6 -12 8 -20 2 -34', 6, 0.45, 'smoke') + (v.night ? shine(1032, 210, 22, 52) : '');
  const men = F.romansOf(v.year < -107 ? 'manipular' : v.year < 200 ? 'cohort' : 'late', v.year);
  return o + put(F.warrior({ ...men[0], shield: 'none', arm: 'none', helm: 'hair', stride: 0.5 }), 970, 234, 0.88) + put(F.warrior({ ...men[1], shield: 'none', arm: 'none', helm: 'hair', stride: 0.5 }), 1096, 234, 0.88, true) + guard(420, 236, 0.92, v.year) + guard(866, 200, 0.8, v.year, true) + guard(730, 200, 0.8, v.year) + (v.border ? cit({ border: true, arm: 'out' }, 590, 238, 1) : put(F.warrior({ ...men[2], helm: 'crested', shield: 'none', arm: 'none', cloak: 'red', stride: 0.6 }), 590, 238, 1));
};
const tent: Draw = (v) => {
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h2', 0.7) + drawn('M 60 200 L 330 0 H 1270 L 1540 200 Z', 'toga2', 1.8) + line('M 470 0 L 330 198 M 610 0 L 560 198 M 1130 0 L 1270 198 M 990 0 L 1040 198 M 250 60 C 420 76 560 60 640 70 M 960 70 C 1060 60 1200 76 1350 60', 1.1, 0.6);
  // the flap open on the camp
  o += drawn('M 700 200 L 730 40 H 870 L 900 200 Z', v.night ? 'hole' : 'low', 1.7) + (v.night ? line('M 760 74 h .1 M 800 60 h .1 M 846 82 h .1', 2.6, 1, 'glint') : '') + tentAt(770, 164, 0.5) + tentAt(840, 164, 0.5) + fill('M 703 184 L 706 164 H 894 L 897 184 V 200 H 700 Z', 'hill') + guard(812, 190, 0.6, v.year) + drawn('M 700 200 L 730 40 L 754 40 C 746 90 736 140 716 200 Z M 900 200 L 870 40 L 846 40 C 854 90 864 140 884 200 Z', 'red', 1.5);
  o += drawn('M 60 198 H 1540 L 1600 212 V 244 H 0 V 212 Z', 'hill', 1.4) + line('M 100 210 q 60 -4 120 0 M 1240 222 q 90 -5 180 0', 1, 0.5) + line('M 520 206 V 8 M 1080 206 V 8', 9) + line('M 520 206 V 8 M 1080 206 V 8', 5, 1, 'roof');
  // his cuirass and helmet on their stand, the table with the plan of the country, a folding chair
  o += line('M 1180 226 V 120 M 1160 228 L 1180 214 L 1200 228', 5) + drawn('M 1158 124 C 1152 150 1154 172 1160 190 H 1200 C 1206 172 1208 150 1202 124 C 1190 132 1170 132 1158 124 Z', 'marble', 1.6) + line('M 1162 150 C 1172 158 1188 158 1198 150 M 1164 170 H 1196 M 1180 134 V 168', 1.1) + drawn('M 1164 118 C 1164 100 1196 100 1196 118 L 1200 122 H 1160 Z', 'stone', 1.4) + drawn('M 1160 104 C 1164 84 1196 82 1202 102 C 1188 94 1174 94 1160 104 Z', 'red', 1.3);
  o += drawn(poly([600, 182], [880, 182], [910, 200], [570, 200]), 'roof', 1.7) + line('M 590 200 V 236 M 890 200 V 236', 7) + drawn(poly([650, 184], [820, 184], [836, 196], [634, 196]), 'toga', 1.4) + line('M 664 192 C 700 186 720 194 760 188 C 786 184 800 192 820 190 M 700 186 l 6 8 M 772 186 l -4 8', 1.4, 0.9, 'red') + (v.night ? lamp(1010, 216, 96) : drawn('M 846 184 v -12 h 14 v 12 Z', 'edge', 1.2));
  const men = F.romansOf(v.year < -107 ? 'manipular' : v.year < 200 ? 'cohort' : 'late', v.year);
  return o + put(F.warrior({ ...men[2], helm: 'hair', shield: 'none', arm: 'none', cloak: 'red', stride: 0.5 }), 950, 238, 1, true) + me(v, 540, 240, 1.02, 'out') + guard(400, 238, 0.92, v.year);
};
const prison: Draw = (v) => {
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'brick', 0.9) + hatch(rect(0, 0, W, H), 'h2', 0.6);
  const vault = 'M 330 176 V 60 C 420 -40 1180 -40 1270 60 V 176 Z'; o += drawn(vault, 'wall', 1.8) + hatch(vault, 'brick', 0.9) + hatch('M 330 176 V 60 C 370 14 470 -6 600 -10 V 176 Z', 'h1', 0.9);
  o += drawn(rect(760, 14, 90, 46), v.night ? 'hole' : 'low', 1.6) + line('M 778 14 V 60 M 796 14 V 60 M 814 14 V 60 M 832 14 V 60 M 760 37 H 850', 4) + (v.night ? '' : fill('M 762 60 L 640 200 H 900 L 848 60 Z', 'glint', ' opacity=".22"'));
  o += drawn('M 1090 176 V 104 a 44 40 0 0 1 88 0 V 176 Z', 'door', 1.7) + line('M 1104 176 V 78 M 1134 176 V 68 M 1164 176 V 78 M 1092 116 H 1176', 3, 0.9, 'edge') + drawn('M 330 176 H 1270 L 1600 226 V 244 H 0 V 226 Z', 'stone', 1.5) + line('M 240 190 H 1350 M 120 210 H 1470', 0.9, 0.5);
  let straw = ''; const r = series(5); for (let i = 0; i < 70; i++) straw += `M ${n(560 + r() * 260)} ${n(212 + r() * 22)} l ${n(18 - r() * 36)} ${n(4 - r() * 9)} `; o += line(straw, 1.5, 0.9, 'gold') + line(straw, 0.6, 0.6);
  o += drawn(rect(596, 200, 90, 14), 'stone', 1.5) + sits({ cloth: 'edge', head: 'hair', beard: true }, 636, 232, 1.02) + line('M 664 190 C 690 214 720 200 742 160', 3.4) + line('M 664 190 C 690 214 720 200 742 160', 1.4, 1, 'stone') + drawn('M 742 150 a 8 8 0 1 0 .1 0 Z', 'edge', 1.4);
  o += drawn('M 880 232 c -6 -8 -6 -22 0 -28 h 14 c 6 6 6 20 0 28 Z', 'roof', 1.3) + (v.night ? lamp(1040, 210, 84) : '');
  return o + guard(1010, 236, 0.98, v.year, true) + cit({ cloth: 'toga2', arm: 'fold' }, 930, 238, 0.96, true);
};

/** The plates that are the page strips themselves. */
const STRIP: Partial<Record<PlaceId, PageScene>> = { porch: 'house', forum: 'city', curia: 'senate', temple: 'altar', farm: 'farm', harbour: 'sea', tomb: 'tombs', atrium: 'hearth' };
const DRAW: Partial<Record<PlaceId, Draw>> = { atrium, garden, study, dinner, sickroom, nursery, street, court, campus, baths, circus, arena, theatre, school, church, palace, hall, road, ship, town, camp, tent, prison };
export const PLACES: readonly PlaceId[] = [...new Set([...Object.keys(STRIP), ...Object.keys(DRAW)])] as PlaceId[];
/** by night a place drawn under the open sky takes the colours of the night (everyday.css .pl-night); a lamplit room keeps the day's */
export const INDOORS: ReadonlySet<PlaceId> = new Set(['atrium', 'study', 'dinner', 'sickroom', 'nursery', 'curia', 'church', 'palace', 'tent', 'prison', 'baths']);

const bare = (svg: string): string => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
/** the same sky after dark: the sun gives way to a new moon and a few stars */
function moonlit(svg: string): string {
  const r = series(404); let st = ''; for (let i = 0; i < 46; i++) st += `M ${n(r() * W)} ${n(r() * 96)} h .1 `;
  return svg.replace(/<circle cx="([\d.]+)" cy="([\d.]+)" r="[\d.]+" fill="var\(--ts-sun\)"\/>/, (_, x, y) => `${line(st, 1.8, 0.8, 'glint')}<circle cx="${x}" cy="${Math.min(+y, 60)}" r="24" fill="var(--ts-glint)"/><circle cx="${+x + 11}" cy="${Math.min(+y, 60) - 6}" r="22" fill="var(--ts-low)"/>`).replace(/<path [^>]*stroke="var\(--ts-glow\)"[^>]*\/>/, '');
}

const made = new Map<string, string>();
/** The plate of a place, kept once drawn. */
export function placePlate(v: PlaceView): string {
  const strip = STRIP[v.place];
  const out = v.night && !INDOORS.has(v.place);
  if (strip && !out && !(v.place === 'atrium' && v.night)) return pagePlate(page({ ...v, year: Math.floor(v.year / 10) * 10 }, strip));
  const key = JSON.stringify(v); let got = made.get(key);
  if (!got) { if (made.size > 40) made.clear(); got = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${DEFS}${(DRAW[v.place] ?? ((w: PlaceView) => bare(pagePlate(page(w, strip!)))))(v)}</svg>`; if (out) got = moonlit(got); made.set(key, got); }
  return got;
}
