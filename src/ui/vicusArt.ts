// The streets of his boyhood, drawn (R886): sixteen places of the city, each a piece of one long street, with the boys who hold it
// standing before it; and the ground of each game. The hand is the title plate's (titleScene.ts), and nothing is left to chance.
import type { Spot } from '../data/vicus';
import { hills, sky } from './stageKit';
import { DEFS, cloud, drawn, fill, hatch, house, line, n, poly, rect, series, temple, tree, type Pt } from './titleScene';

export const VW = 270, VH = 250, FLOOR = 196;
const limb = (pts: Pt[], w: number, c: string): string => { const d = `M ${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join(' L ')}`; return line(d, w + 2.6) + line(d, w, 1, c); };
export type Pose = 'stand' | 'run' | 'run2' | 'throw' | 'climb' | 'cheer' | 'lean' | 'stoop' | 'wall' | 'down';
/** A boy, side on and looking right: 60 high from his feet at 0. */
export function boy(pose: Pose, cloth = 'toga2', hair = 'hair', k = 1, x = 0, y = 0, flip = false): string {
  const L: Record<Pose, [Pt[], Pt[]]> = {
    stand: [[[-3, -24], [-3, -2], [1, -1.5]], [[3, -24], [3, -2], [8, -1.5]]], run: [[[-2, -24], [-9, -14], [-18, -10]], [[3, -24], [10, -14], [12, -2], [17, -2]]], run2: [[[-2, -24], [3, -12], [-4, -3]], [[3, -24], [11, -18], [8, -6], [13, -5]]],
    throw: [[[-3, -24], [-9, -2], [-4, -1.5]], [[3, -24], [8, -2], [13, -1.5]]], climb: [[[-3, -24], [-1, -11], [7, -10]], [[3, -24], [9, -19], [11, -8]]], cheer: [[[-3, -24], [-5, -2], [0, -1.5]], [[3, -24], [6, -2], [11, -1.5]]],
    lean: [[[-3, -23], [-11, -12], [-15, -2]], [[3, -23], [10, -14], [10, -2], [15, -2]]], stoop: [[[-4, -23], [-7, -11], [-5, -2]], [[2, -22], [8, -13], [6, -2], [11, -2]]], wall: [[[-3, -24], [-7, -2], [-2, -1.5]], [[3, -24], [7, -2], [12, -1.5]]],
    down: [[[-8, -6], [-20, -4]], [[-6, -5], [-16, -12], [-22, -3]]],
  };
  const tip = ({ lean: 16, run: 13, run2: 13, stoop: 52, climb: 6, throw: -6 } as Record<string, number>)[pose] ?? 0, arms: Record<Pose, Pt[][]> = {
    stand: [[[0, -42], [2, -32], [3, -23]]], run: [[[0, -42], [9, -36], [14, -42]], [[-2, -42], [-10, -36], [-15, -30]]], run2: [[[0, -42], [7, -33], [14, -35]], [[-2, -42], [-9, -35], [-9, -27]]], throw: [[[-1, -43], [-11, -50], [-15, -59]], [[2, -42], [12, -44], [19, -49]]],
    climb: [[[2, -43], [9, -52], [11, -62]], [[0, -42], [9, -43], [13, -50]]], cheer: [[[2, -43], [9, -54], [11, -66]], [[-2, -43], [-9, -54], [-11, -65]]], lean: [[[1, -42], [10, -38], [17, -42]], [[-2, -41], [6, -33], [13, -33]]], stoop: [[[1, -42], [4, -30], [3, -20]]], wall: [[[1, -42], [12, -40], [13, -50]], [[-1, -41], [10, -35], [15, -42]]], down: [[]],
  };
  const body = `M -6 -45 C -8 -38 -8 -28 -9 -18 C -4 -16 5 -16 9 -18 C 8 -28 7 -38 5 -45 Z`, face = `M -5.6 -53 a 6 6.6 0 1 0 12 0 a 6 6.6 0 1 0 -12 0 Z`, mop = `M -6.4 -50 C -8.6 -58 -4 -63 1 -62.6 C 6 -62.4 8 -58 7 -55.6 C 4 -58 1 -56.6 -0.6 -53 L -1.6 -48.6 Z`;
  const top = (pose === 'down' ? '' : arms[pose].slice(1).map((a) => limb(a, 3.4, 'skin')).join('')) + drawn(body, cloth, 1.3) + line('M -7.6 -28 C -2 -26 4 -26 7 -28', 1.4) + line('M -4 -44 C -4 -36 -5 -26 -6 -19 M 2 -44 C 3 -36 4 -26 4 -18', 0.8, 0.7) + drawn(face, 'skin', 1.1) + drawn(mop, hair, 1) + (pose === 'down' ? '' : limb(arms[pose][0], 3.4, 'skin'));
  const at = pose === 'down' ? `rotate(82) translate(8 18)` : tip ? `rotate(${tip} 0 -22)` : '';
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${flip ? -k : k} ${k})">${L[pose].map((l) => limb(l, 4, 'skin')).join('')}<g${at ? ` transform="${at}"` : ''}>${top}</g></g>`;
}
const HAIRS = ['hair', 'edge', 'near', 'hair', 'roof'];
export const OURS = 'toga2', YOU = 'red', THEIRS = 'leaf';
/** some of them, standing about: he himself in red, his own in white, the others in green */
export function gang(x: number, y: number, k: number, count: number, whose: 1 | -1, me = false, poses: Pose[] = ['stand', 'stand', 'wall', 'stand'], wide = 24): string {
  let o = ''; for (let i = count - 1; i >= 0; i--) o += boy(poses[i % poses.length], whose < 0 ? THEIRS : me && i === 0 ? YOU : OURS, HAIRS[(i * 2 + (whose < 0 ? 1 : 0)) % HAIRS.length], k * (1 - (i % 3) * 0.05), x - whose * i * wide * k, y + ((i * 5) % 9), whose < 0);
  return o;
}

// ————— the places; the ground is FLOOR, the piece 270 wide —————
const arch = (x: number, w: number, yb: number, h: number): string => `M ${n(x - w / 2)} ${n(yb)} V ${n(yb - h + w / 2)} A ${n(w / 2)} ${n(w / 2)} 0 0 1 ${n(x + w / 2)} ${n(yb - h + w / 2)} V ${n(yb)} Z`;
const block = (x: number, w: number, h: number, c = 'wall', y = FLOOR): string => drawn(rect(x, y - h, w, h), c, 1.2);
const roof = (x: number, w: number, y: number, h = 16): string => { const d = poly([x - 7, y], [x + 6, y - h], [x + w - 6, y - h], [x + w + 7, y]); return drawn(d, 'roof', 1.1) + hatch(d, 'tile', 0.8); };
const windows = (xs: number[], ys: number[], w = 9, h = 15): string => fill(xs.flatMap((x) => ys.map((y) => rect(x, y, w, h))).join(' '), 'hole');
const bricks = (x: number, y: number, w: number, h: number): string => drawn(rect(x, y - h, w, h), 'roof', 1.1) + line(Array.from({ length: Math.floor(h / 7) }, (_, i) => `M ${n(x)} ${n(y - 7 * (i + 1))} H ${n(x + w)}`).join(' ') + Array.from({ length: Math.floor(w / 13) }, (_, i) => ` M ${n(x + 13 * (i + 1))} ${n(y)} V ${n(y - h)}`).join(''), 0.8, 0.6);
const tall = (x: number, w: number, h: number): string => block(x, w, h) + hatch(rect(x + w * 0.72, FLOOR - h, w * 0.28, h), 'h1', 0.7) + roof(x, w, FLOOR - h);
const stones = (x: number, w: number, h: number, y = FLOOR): string => { const r = series(Math.round(x + w)); let d = ''; for (let yy = y - 15, i = 0; yy > y - h; yy -= 15, i++) { d += `M ${n(x)} ${n(yy)} H ${n(x + w)} `; for (let xx = x + 12 + r() * 16; xx < x + w; xx += 22 + r() * 16) d += `M ${n(xx)} ${n(yy)} v 15 `; } return line(d, 0.9, 0.6); };
const figTree = (x: number, y: number, k: number): string => limb([[x, y], [x + 4 * k, y - 26 * k], [x - 6 * k, y - 48 * k]], 6 * k, 'edge') + limb([[x + 4 * k, y - 26 * k], [x + 20 * k, y - 46 * k]], 4 * k, 'edge') + [[-14, -58, 20], [8, -68, 22], [26, -54, 18], [6, -50, 16]].map(([a, b, r]) => { const d = `M ${n(x + (a - r) * k)} ${n(y + b * k)} q ${n(-3 * k)} ${n(-r * k)} ${n(r * 0.7 * k)} ${n(-r * k)} q ${n(r * k)} ${n(-r * 0.5 * k)} ${n(r * 1.3 * k)} ${n(r * 0.4 * k)} q ${n(r * 0.6 * k)} ${n(r * 0.9 * k)} ${n(-r * 0.4 * k)} ${n(r * 1.2 * k)} q ${n(-r * k)} ${n(r * 0.5 * k)} ${n(-r * 1.6 * k)} ${n(-r * 0.6 * k)} Z`; return drawn(d, 'leaf', 1) + hatch(d, 'soft', 0.8); }).join('');
const pot = (x: number, y: number, k: number, c = 'roof'): string => drawn(`M ${n(x - 3 * k)} ${n(y - 20 * k)} H ${n(x + 3 * k)} L ${n(x + 3 * k)} ${n(y - 16 * k)} C ${n(x + 11 * k)} ${n(y - 13 * k)} ${n(x + 8 * k)} ${n(y - 3 * k)} ${n(x + 2 * k)} ${n(y)} H ${n(x - 2 * k)} C ${n(x - 8 * k)} ${n(y - 3 * k)} ${n(x - 11 * k)} ${n(y - 13 * k)} ${n(x - 3 * k)} ${n(y - 16 * k)} Z`, c, 1);
const DRAW: Record<Spot, () => string> = {
  stair: () => tall(40, 150, 138) + windows([56, 84, 150], [74, 110]) + fill(arch(160, 26, FLOOR, 46), 'door') + drawn(poly([44, FLOOR], [118, 140], [136, 140], [136, FLOOR]), 'shade', 1.2) + line(Array.from({ length: 8 }, (_, i) => `M ${44 + i * 9.4} ${n(FLOOR - i * 7)} h 9 v -7`).join(' '), 1.6) + line('M 52 172 L 122 120 H 140', 2) + block(196, 74, 96, 'shade') + windows([212, 238], [116]),
  fig: () => block(0, 270, 92, 'wall') + stones(0, 270, 92) + drawn(rect(-2, FLOOR - 98, 274, 8), 'shade', 1.1) + figTree(178, FLOOR - 94, 1.05) + fill('M 90 128 h 12 v 5 h -12 Z M 104 150 h 12 v 5 h -12 Z M 86 168 h 12 v 5 h -12 Z', 'hole'),
  lane: () => [[0, 30, 150], [30, 26, 124], [56, 22, 104], [78, 18, 88]].map(([x, w, h], i) => block(x, w, h, i % 2 ? 'shade' : 'wall') + windows([x + w / 2 - 4], [FLOOR - h + 18, FLOOR - h + 46], 7, 12)).join('') + [[240, 30, 142], [212, 28, 120], [188, 24, 102], [168, 20, 86]].map(([x, w, h], i) => block(x, w, h, i % 2 ? 'wall' : 'shade') + windows([x + w / 2 - 4], [FLOOR - h + 18, FLOOR - h + 44], 7, 12)).join('') + line('M 28 78 C 80 92 180 92 242 82', 1.2) + [62, 96, 132, 170].map((x, i) => drawn(`M ${x} ${88 + (i % 3)} h 18 v ${18 + i * 2} h -17 Z`, ['toga', 'red', 'toga2', 'gold'][i], 0.9)).join(''),
  shop: () => tall(18, 234, 118) + windows([40, 84, 128, 172, 216], [92], 11, 15) + fill(rect(36, 136, 92, 60), 'door') + fill(arch(194, 34, FLOOR, 52), 'door') + drawn(poly([30, 132], [134, 132], [146, 150], [20, 150]), 'red', 1.1) + hatch(poly([30, 132], [134, 132], [146, 150], [20, 150]), 'v', 0.5) + drawn(rect(32, 174, 100, 22), 'wall', 1.2) + pot(46, 174, 0.9) + pot(64, 174, 0.8, 'toga2') + pot(84, 174, 0.9) + [102, 110, 118, 106, 114].map((x, i) => drawn(`M ${x - 4} ${i > 2 ? 165 : 172} a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0 Z`, 'gold', 0.8)).join(''),
  fountain: () => block(0, 86, 112, 'shade') + windows([18, 50], [100]) + roof(0, 86, 84) + block(196, 74, 130) + windows([214, 242], [84, 120]) + roof(196, 74, 66) + drawn(rect(112, 112, 46, 64), 'marble', 1.3) + drawn(poly([104, 114], [135, 94], [166, 114]), 'marble', 1.2) + drawn('M 127 138 a 8 9 0 1 0 16 0 a 8 9 0 1 0 -16 0 Z', 'shade', 1) + line('M 135 146 C 136 156 138 164 139 176', 3.4, 1, 'cloud') + drawn(rect(84, 172, 104, 26), 'wall', 1.4) + drawn(rect(80, 168, 112, 7), 'marble', 1.1) + hatch(rect(84, 176, 104, 22), 'h1', 0.6),
  yard: () => tall(96, 130, 128) + windows([112, 148, 190], [88, 122]) + block(0, 270, 62, 'wall') + bricks(0, FLOOR, 270, 20) + drawn(rect(-2, FLOOR - 68, 274, 8), 'roof', 1) + drawn(rect(98, 118, 74, 78), 'shade', 1.3) + fill(rect(108, 128, 54, 68), 'hole') + drawn(poly([108, 128], [128, 136], [128, FLOOR + 3], [108, FLOOR]), 'roof', 1.1) + line('M 218 196 V 108 M 218 112 h 26', 2.4) + drawn('M 222 112 h 22 l -5 14 l 5 14 h -22 Z', 'leaf', 1.1),
  steps: () => temple(64, FLOOR, 138, 158, 6, 42),
  rampart: () => { const top = FLOOR - 128; let o = block(0, 270, 128, 'stone') + stones(0, 270, 128); for (let x = 4; x < 264; x += 45) o += drawn(rect(x, top - 20, 27, 20), 'stone', 1.2); return o + drawn(rect(176, top - 50, 70, 178), 'stone', 1.4) + stones(176, 70, 178) + [0, 24, 48].map((d) => drawn(rect(178 + d, top - 66, 16, 16), 'stone', 1.1)).join('') + fill(arch(211, 20, top + 30, 40), 'hole') + line('M 40 110 q 10 -6 18 2 q 8 -8 16 0', 1.6, 0.9, 'leaf'); },
  hill: () => drawn(`M -4 ${FLOOR} L -4 176 C 70 168 150 116 274 84 V ${FLOOR} Z`, 'stone', 1.2) + hatch(`M -4 ${FLOOR} L -4 176 C 70 168 150 116 274 84 V ${FLOOR} Z`, 'soft', 0.5) + [[96, 30, 146], [134, 34, 126], [176, 32, 106], [216, 44, 90]].map(([x, w, y], i) => drawn(rect(x, y - 52 - i * 4, w, 56 + i * 4), i % 2 ? 'wall' : 'shade', 1.1) + roof(x, w, y - 52 - i * 4, 12) + windows([x + w / 2 - 4], [y - 38], 7, 12)).join('') + tree(38, 168, 1.5) + tree(62, 160, 1.2),
  bricks: () => block(150, 92, 74, 'roof') + bricks(150, FLOOR, 92, 74) + fill(arch(196, 40, FLOOR, 44), 'door') + fill(arch(196, 26, FLOOR, 26), 'lamp') + drawn(rect(180, 92, 32, 32), 'roof', 1.1) + cloud(150, 76, 120, 24) + bricks(18, FLOOR, 54, 44) + bricks(30, FLOOR - 44, 36, 22) + bricks(84, FLOOR, 44, 30),
  store: () => block(14, 242, 118, 'shade') + stones(14, 242, 118) + roof(14, 242, FLOOR - 118, 22) + [60, 136, 212].map((x, i) => fill(arch(x, 50, FLOOR, 72), i === 1 ? 'hole' : 'door') + (i !== 1 ? line(`M ${x - 24} 150 l 48 30 M ${x - 24} 180 l 48 -30`, 4, 1, 'edge') : '')).join('') + line('M 84 78 q 20 10 50 2 M 40 90 v 20 M 226 88 v 24', 1.4, 0.8) + pot(104, FLOOR, 1.1) + pot(122, FLOOR, 0.9),
  bridge: () => { const d = `M -4 120 C 80 96 190 96 274 120 V ${FLOOR + 4} H 232 V 178 A 42 42 0 0 0 148 178 V ${FLOOR + 4} H 122 V 178 A 42 42 0 0 0 38 178 V ${FLOOR + 4} H -4 Z`; return fill(rect(0, 168, 270, 34), 'water') + line('M 10 186 h 40 M 60 192 h 50 M 156 184 h 46 M 180 194 h 60', 1.2, 0.6) + drawn(d, 'stone', 1.5) + hatch(d, 'soft', 0.6) + line('M -4 128 C 80 104 190 104 274 128', 1.2) + drawn(poly([122, FLOOR + 4], [135, 176], [148, FLOOR + 4]), 'shade', 1.2); },
  campus: () => hills(150, 30, 9, 'hill', 0.4) + [20, 46, 214, 240, 258].map((x, i) => tree(x, 166 + (i % 2) * 6, 1.5 + (i % 3) * 0.3)).join('') + line('M 84 196 V 132 M 190 196 V 132', 3.6) + line('M 84 140 H 190', 1.6) + [98, 122, 146, 170].map((x) => drawn(`M ${x - 6} 141 h 12 l -2 14 l -4 3 l -4 -3 Z`, 'red', 0.9)).join('') + cloud(60, 60, 130, 16),
  cook: () => tall(30, 206, 108) + windows([50, 96, 142, 196], [100], 11, 15) + fill(rect(48, 140, 110, 56), 'door') + drawn('M 48 196 V 166 H 158 V 196 Z', 'wall', 1.2) + [64, 88, 112, 138].map((x) => drawn(`M ${x - 9} 166 a 9 3.4 0 1 0 18 0 a 9 3.4 0 1 0 -18 0 Z`, 'hole', 1)).join('') + cloud(70, 148, 60, 10) + cloud(92, 84, 90, 16) + line('M 170 130 v 34 M 180 130 v 30 M 190 130 v 36', 3, 1, 'roof') + line('M 164 130 h 34', 1.6) + fill(arch(212, 24, FLOOR, 44), 'door') + pot(18, FLOOR, 1.3) + pot(248, FLOOR, 1.2),
  circus: () => [0, 1].map((t) => block(-4, 278, 70, t ? 'wall' : 'stone', FLOOR - t * 70) + [26, 80, 134, 188, 242].map((x) => fill(arch(x, 36, FLOOR - t * 70, 54), 'hole') + drawn(rect(x + 23, FLOOR - 64 - t * 70, 8, 64), 'marble', 0.9)).join('')).join('') + drawn(rect(-4, FLOOR - 148, 278, 8), 'marble', 1) + line('M 52 48 V 14 M 190 48 V 14', 2) + drawn('M 53 16 h 26 l -6 7 l 6 7 h -26 Z', 'red', 1) + drawn('M 191 16 h 26 l -6 7 l 6 7 h -26 Z', 'leaf', 1),
  forum: () => [0, 1, 2, 3].map((i) => drawn(rect(10 + i * 9, FLOOR - 9 * (i + 1), 250 - i * 18, 9), 'wall', 1.1)).join('') + [58, 96, 134, 172, 210].map((x) => { const c = rect(x - 6, 72, 12, 88); return drawn(c, 'marble', 1.1) + hatch(c, 'v', 0.8) + drawn(rect(x - 9, 66, 18, 7), 'marble', 1); }).join('') + drawn(rect(44, 52, 182, 14), 'marble', 1.2) + drawn(rect(50, 40, 170, 12), 'shade', 1),
};
const SVG = (w: number, h: number, body: string, fit: string, x = 0): string => `<svg viewBox="${x} 0 ${w} ${h}" preserveAspectRatio="${fit}" aria-hidden="true" focusable="false">${body}</svg>`;
const paving = (w: number, y: number, h: number, seed: number): string => { const r = series(seed); let d = ''; for (let yy = y + 9; yy < y + h; yy += 13) for (let x = -r() * 30; x < w; x += 34 + r() * 34) d += `M ${n(x)} ${n(yy)} h ${n(18 + r() * 16)} `; return fill(rect(0, y, w, h), 'stone') + line(`M 0 ${y} H ${w}`, 1.3) + line(d, 0.9, 0.45); };
export interface PlaceView { spot: Spot; own: -1 | 0 | 1; raid?: boolean; me?: boolean; ours: number }
/** One place, and whoever stands there. */
export function placePlate(v: PlaceView): string {
  const r = `<svg x="0" y="0" width="${VW}" height="${VH}" viewBox="200 0 ${VW} ${VH}" preserveAspectRatio="none">${sky(FLOOR)}</svg>`;
  let men = '';
  if (v.raid) men = gang(108, 240, 1.08, Math.min(3, v.ours), 1, true, ['lean', 'stand', 'throw']) + gang(160, 240, 1.08, 4, -1, false, ['lean', 'throw', 'lean', 'stand']);
  else if (v.own === 1) men = gang(v.me ? 200 : 170, 240, 1.08, Math.min(v.me ? 4 : 2, v.ours), 1, v.me, v.me ? ['cheer', 'stand', 'stand', 'stand'] : ['stand', 'wall']);
  else if (v.own === -1) men = gang(110, 240, 1.08, 3, -1, false, ['wall', 'stand', 'stand']);
  return SVG(VW, VH, DEFS + r + DRAW[v.spot]() + paving(VW, FLOOR, VH - FLOOR, 5) + men, 'xMidYMax slice');
}

// ————— the ground of each game: 1600 by 440 —————
export const GW = 1600, GH = 440, TURF = 330;
/** The place again, wide: its own piece in the middle of a street of houses. */
export function wide(spot: Spot, k = 1.55): string {
  const r = series(spot.length * 7 + 3); let o = sky(TURF); const mid = GW / 2, half = (VW * k) / 2;
  for (const side of [-1, 1]) for (let x = mid + side * half, i = 0; side < 0 ? x > -40 : x < GW + 40; i++) { const w = 74 + r() * 60, h = 120 + r() * 90; const at = side < 0 ? x - w : x; if (spot === 'campus' || spot === 'hill') o += tree(at + 30, TURF, 2.4 + r()); else if (spot === 'bridge') o += i % 2 ? tree(at + 30, TURF, 2) : ''; else o += house(at, TURF, w, h, r).still; x += side * (w + 14); }
  return DEFS + o + `<g transform="translate(${n(mid - half)} ${n(TURF - FLOOR * k)}) scale(${k})">${DRAW[spot]()}</g>` + paving(GW, TURF, GH - TURF, 11);
}
/** What lies across the road in a race (data/vicus.ts HURDLES), standing on 0. */
export const HURDLE_ART: (() => string)[] = [
  () => drawn('M -34 -22 h 62 v -18 h -62 Z', 'roof', 1.3) + [-20, 16].map((x) => drawn(`M ${x - 14} -14 a 14 14 0 1 0 28 0 a 14 14 0 1 0 -28 0 Z`, 'shade', 1.6) + line(`M ${x} -28 V 0 M ${x - 14} -14 h 28`, 1.4)).join('') + line('M 28 -30 h 26', 3),
  () => [-26, -4, 18, 36].map((x, i) => drawn(`M ${x - 9} -8 C ${x - 8} -18 ${x + 4} -18 ${x + 6} -14 L ${x + 8} ${-28 - (i % 2) * 3} q 5 -3 7 2 l -5 2 L ${x + 11} -12 C ${x + 9} -4 ${x - 6} -4 ${x - 9} -8 Z`, 'marble', 1) + line(`M ${x - 2} -5 v 5 M ${x + 3} -5 v 5`, 1.4, 1, 'roof')).join(''),
  () => line('M -44 0 V -62 M 44 0 V -62 M -44 -60 Q 0 -50 44 -60', 2) + [-34, -8, 16].map((x, i) => drawn(`M ${x} -56 h 20 v 30 h -19 Z`, ['toga', 'red', 'toga2'][i], 1)).join(''),
  () => drawn(rect(-26, -40, 52, 40), 'wall', 1.4) + line('M -26 -13 h 52 M -26 -27 h 52 M -8 0 v -13 M 10 -13 v -14 M -6 -27 v -13', 0.9),
  () => line('M -40 -44 L 46 -56 M -40 -34 L 46 -46', 2.4) + line(Array.from({ length: 8 }, (_, i) => `M ${-34 + i * 11} ${n(-45 - i * 1.5)} l 1 10`).join(' '), 1.8) + boy('stand', 'edge', 'near', 1.05, 4, 0),
  () => drawn('M -46 0 q 20 -12 46 -8 q 30 -6 46 8 q -40 8 -92 0 Z', 'edge', 1),
  () => drawn('M -26 -2 C -30 -14 -8 -18 8 -14 C 20 -18 30 -10 26 -4 C 18 2 -14 2 -26 -2 Z', 'edge', 1.2) + line('M -26 -4 q -10 -2 -10 -8', 2),
  () => [-26, 0, 26].map((x) => drawn(`M ${x - 12} -18 h 24 l -4 18 h -16 Z`, 'gold', 1.1) + [-6, 0, 6].map((d) => drawn(`M ${x + d - 4} -18 q 4 -8 8 0 Z`, 'cloud', 0.9)).join('')).join(''),
  () => drawn(rect(-34, -30, 68, 30), 'wall', 1.2) + drawn(poly([-42, -30], [-28, -44], [28, -44], [42, -30]), 'roof', 1.2) + hatch(poly([-42, -30], [-28, -44], [28, -44], [42, -30]), 'tile', 0.8),
  () => [0, 1, 2, 3].map((i) => drawn(rect(-36 + i * 18, -36 + i * 9, 18, 36 - i * 9), 'wall', 1.1)).join(''),
];
/** The wall of a dare, close to: its holds go up in two rows, seven to each. */
export const HOLD = (h: number): number => TURF - 12 - h * 37;
export function cliff(spot: Spot): string {
  const c = spot === 'fig' ? 'wall' : 'stone', w = 760, x = (GW - w) / 2, top = HOLD(7) + 14, h = TURF - top; let o = DEFS + sky(TURF) + [90, 210, 1400, 1520].map((a, i) => tree(a, TURF, 2.4 + (i % 2) * 0.8)).join('') + paving(GW, TURF, GH - TURF, 11) + drawn(rect(x, top, w, h), c, 1.6) + stones(x, w, h, TURF) + hatch(rect(x + w - 130, top, 130, h), 'h1', 0.6);
  if (spot === 'fig') o += figTree(x + w / 2, top + 4, 1.25); else if (spot === 'rampart') for (let i = 0; i < 9; i++) o += drawn(rect(x + 8 + i * 84, top - 24, 48, 26), c, 1.3); else o += drawn(rect(x - 30, top - 16, w + 60, 18), c, 1.5) + '';
  let holes = ''; for (const at of [GW / 2 - 190, GW / 2 + 190]) for (let i = 1; i < 7; i++) holes += `${rect(at - 16 + (i % 2 ? -9 : 9), HOLD(i) - 4, 32, 9)} `;
  return o + fill(holes, 'hole');
}
/** a knucklebone lying on one of its faces */
export const boneArt = (face: number): string => SVG(60, 44, drawn(face === 3 || face === 4 ? 'M 8 16 C 2 8 16 2 21 9 C 27 13 33 13 39 9 C 44 2 58 8 52 16 C 48 22 48 24 52 30 C 58 38 44 42 39 35 C 33 31 27 31 21 35 C 16 42 2 38 8 30 C 12 24 12 22 8 16 Z' : 'M 12 12 C 20 4 40 4 48 12 C 54 18 50 22 46 23 C 52 28 50 36 42 38 H 18 C 10 36 8 28 14 23 C 10 22 6 18 12 12 Z', 'marble', 1.6) + (face === 3 ? line('M 24 22 q 6 -6 12 0', 1.6) : face === 1 ? line('M 20 22 q 10 8 20 0 M 22 28 q 8 5 16 0', 1.6) : face === 6 ? line('M 18 30 q 12 -8 24 0 M 22 14 h 16', 1.6) : ''), 'xMidYMid meet');
export const plate = (body: string, narrow: boolean): string => SVG(narrow ? 860 : GW, GH, body, 'xMidYMax slice', narrow ? 370 : 0);
