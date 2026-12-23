// The strip of engraving over each page: the same hand as the title plate and the stage (their figures, buildings and
// colours), a low wide view of the place the page is about. It follows the game: the season on the hills, the house the
// man has reached, his border and lictors, soldiers on the road in a war. Pure functions, no chance in them.
import { his, hisDress, isHim } from './placeMe';
import * as F from './stageFigures';
import { column } from './stageArt';
import { fir, hills, shine, sky as openSky, tower, wall } from './stageKit';
import { DEFS, cloud, drawn, fill, hatch, house, line, n, poly, rect, series, temple, tree, type Pt } from './titleScene';

export type PageScene = 'house' | 'street' | 'honours' | 'senate' | 'hearth' | 'farm' | 'doors' | 'city' | 'sea' | 'altar' | 'tombs' | 'scrolls';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export interface PageView { scene: PageScene; season: Season; /** 0 a hired room, 1 a town house, 2 a great house, 3 the palace */ home: 0 | 1 | 2 | 3; /** a senator's border on his toga */ border: boolean; lictors: number; war: boolean; year: number }

export const W = 1600, H = 240;
export type Put = (d: string, x: number, y: number, k: number, flip?: boolean) => string;
export const put: Put = (d, x, y, k, flip) => F.g(d, `translate(${n(x)} ${n(y)}) scale(${flip ? -k : k} ${k})`);
const SUNS: Record<Season, [number, number, number]> = { spring: [1180, 92, 34], summer: [1120, 62, 42], autumn: [1250, 108, 46], winter: [1300, 128, 34] };

/** open ground with short strokes that lengthen towards you, barer in winter */
export function land(y: number, c: string, seed: number, s: Season): string {
  const r = series(seed); let near = '', tuft = '';
  for (let yy = y + 5, gap = 5; yy < H + 6; yy += gap, gap *= 1.12) for (let x = -20 + r() * 80; x < W;) { const len = 20 + r() * 80 + (yy - y) * 0.4; near += `M ${n(x)} ${n(yy)} q ${n(len / 2)} ${n((r() - 0.5) * 4)} ${n(len)} 0 `; x += len + 24 + r() * 100; }
  for (let i = 0; i < (s === 'winter' ? 26 : 90); i++) { const x = r() * W, yy = y + 8 + r() * (H - y), k = 0.4 + ((yy - y) / (H - y)) * 0.7; tuft += `M ${n(x)} ${n(yy)} q ${n(-3 * k)} ${n(-6 * k)} ${n(-5 * k)} ${n(-9 * k)} M ${n(x)} ${n(yy)} q ${n(3 * k)} ${n(-5 * k)} ${n(6 * k)} ${n(-8 * k)} `; }
  return fill(rect(0, y, W, H - y + 4), s === 'winter' ? 'stone' : c) + line(`M 0 ${y} H ${W}`, 1.2, 0.8) + line(near, 0.9, 0.45) + line(tuft, 1, 0.6);
}
export const flags = (y: number): string => {
  let d = `M 0 ${y} H ${W} `;
  for (let i = 1, yy = y; yy < H; i++) { yy += 5 + i * 3.4; d += `M 0 ${n(yy)} H ${W} `; }
  for (let i = -18; i <= 18; i++) d += `M ${800 + i * 54} ${y} L ${800 + i * 92} ${H + 4} `;
  return fill(rect(0, y, W, H - y + 4), 'stone') + line(d, 0.9, 0.4);
};
/** the sky, the season's sun and clouds, and the far hills, which keep their snow in winter; `at` makes each place its own */
export function open(horizon: number, s: Season, at: number, c = 'far'): string {
  const r = series(at * 7919 + 13), sun = SUNS[s], clouds = s === 'winter' ? 4 : s === 'summer' ? 1 : 2; let o = '';
  for (let i = 0; i < clouds; i++) o += cloud(60 + ((i + r() * 0.7) * 1400) / clouds, 44 + r() * 46, 190 + r() * 170, 12 + r() * 10);
  return openSky(horizon, s === 'summer' && at % 2 ? [sun[0], sun[1], sun[2]] : undefined) + o + hills(horizon + 4, 46, 17 + at * 6, s === 'winter' ? 'marble' : c, 0.4);
}
/** a row of houses along a line, small ones with now and then a tall one */
export function row(from: number, to: number, y: number, seed: number, w0: number, h0: number): string {
  const r = series(seed); let o = '';
  for (let x = from; x < to;) { const w = w0 * (0.8 + r() * 0.6), b = house(x, y + r() * 5, w, h0 * (0.7 + r() * 0.8), r); o += b.still; x += w * 1.32; }
  return o;
}
/** walkers of a street or a square: seeded, so the same people cross it each time */
export function walkers(xs: number[], y: number, k: number, seed: number): string {
  const r = series(seed); let o = '';
  xs.forEach((x, i) => {
    const flip = r() < 0.5, kind = r(), c = ['toga', 'toga2', 'edge', 'roof', 'hill'][Math.floor(r() * 5)];
    o += put(kind < 0.3 ? F.woman({ cloth: c === 'toga' ? 'toga2' : c }) : F.citizen({ cloth: c, arm: (['down', 'fold', 'out', 'carry'] as const)[Math.floor(r() * 4)], head: i % 5 === 3 ? 'bald' : 'bare' }), x + r() * 18, y + r() * 9, k * (0.94 + r() * 0.12), flip);
  });
  return o;
}
/** soldiers on the road, standards first */
export function march(x: number, y: number, k: number, year: number): string {
  const men = F.romansOf(year < -107 ? 'manipular' : year < 200 ? 'cohort' : 'late', year); let o = put(F.standard(), x + 30, y - 2, k);
  for (let i = 9; i >= 0; i--) o += put(F.warrior({ ...men[i % men.length], arm: 'none', stride: 0.8 }), x - i * 40 * k, y + (i % 2) * 5, k);
  return o;
}
/** the man of the house in the picture, with those who walk before him */
export const you = (v: PageView, x: number, y: number, k: number, arm: 'down' | 'fold' | 'out' | 'up' = 'fold'): string =>
  Array.from({ length: v.lictors }, (_, i) => put(F.lictor(), x + 46 * k * (v.lictors - i) + 18 * k, y + (i % 2) * 5, k * 0.98)).join('') + his(put(F.citizen(hisDress({ border: v.border, arm, beard: v.year > 117 && v.year < 312 })), x, y, k), x, y, k);

// ————— the places —————
function home(v: PageView): string {
  let o = open(150, v.season, 1) + row(-20, 480, 176, 5, 34, 44) + row(1130, 1620, 176, 6, 36, 46) + tree(500, 178, 1.1) + tree(1108, 180, 1.2);
  const g = 196;
  if (v.home === 0) { // a hired room, high in a block of flats
    const r = series(3); o += house(610, g, 150, 128, r).still + house(800, g, 190, 150, r).still + house(1010, g, 80, 90, r).still;
    let stalls = ''; for (const x of [818, 866, 914, 950]) stalls += `${rect(x, g - 34, 30, 34)} `; o += drawn(stalls, 'hole', 1.2) + line(`M 806 ${g - 40} H 988`, 2);
  } else if (v.home === 3) { // the palace on its hill
    o += drawn(poly([420, g], [500, 142], [1110, 142], [1190, g]), 'hill', 1.4) + hatch(poly([800, 142], [1110, 142], [1190, g], [800, g]), 'h1');
    o += drawn(rect(520, 76, 570, 70), 'wall', 1.5) + drawn(poly([506, 76], [540, 56], [1070, 56], [1104, 76]), 'roof', 1.3) + hatch(poly([506, 76], [540, 56], [1070, 56], [1104, 76]), 'tile');
    let arch = ''; for (let i = 0; i < 13; i++) if (i < 5 || i > 7) arch += `M ${540 + i * 42} 142 V 108 a 11 11 0 0 1 22 0 V 142 Z `; o += drawn(arch, 'hole', 1.1) + temple(746, 146, 120, 116, 6, 30) + tree(470, 160, 1.3) + tree(1140, 160, 1.3);
  } else {
    const big = v.home === 2, x0 = big ? 600 : 670, w = big ? 400 : 260, h = big ? 84 : 66;
    const roof = poly([x0 - 14, g - h], [x0 + 26, g - h - 32], [x0 + w - 26, g - h - 32], [x0 + w + 14, g - h]);
    o += drawn(rect(x0, g - h, w, h), 'wall', 1.6) + hatch(rect(x0 + w * 0.72, g - h, w * 0.28, h), 'h2') + drawn(roof, 'roof', 1.4) + hatch(roof, 'tile');
    const m = x0 + w / 2; o += drawn(rect(m - 17, g - 52, 34, 52), 'door', 1.5) + line(`M ${m} ${g - 50} V ${g}`, 1.2, 0.8, 'gold');
    if (big) { for (const dx of [-70, -34, 34, 70]) o += column(m + dx, g, 13, 78); o += drawn(poly([m - 92, g - 78], [m, g - 116], [m + 92, g - 78]), 'marble', 1.5) + hatch(poly([m - 62, g - 81], [m, g - 107], [m + 62, g - 81]), 'h1'); }
    else o += drawn(`${rect(x0 + 30, g - 34, 38, 34)} ${rect(x0 + w - 68, g - 34, 38, 34)}`, 'hole', 1.3);
    o += tree(x0 - 34, g, big ? 2 : 1.6) + tree(x0 + w + 36, g, big ? 2 : 1.6);
  }
  o += land(g - 2, 'hill', 11, v.season);
  // those who wait at the door each morning: more of them for a greater house
  const wait = [[588, 1010], [560, 610, 1010, 1058], [470, 520, 566, 1052, 1098, 1150, 1204], [390, 440, 490, 1130, 1180, 1230, 1280, 1330]][v.home];
  return o + walkers(wait, 224, 0.62, 8) + you(v, 780, 230, 0.76, 'out');
}
function street(v: PageView): string {
  let o = open(140, v.season, 2) + row(-20, 640, 170, 15, 44, 74) + row(1000, 1620, 170, 16, 46, 80);
  o += temple(700, 172, 170, 150, 6, 66) + flags(170);
  // the stalls under their awnings
  for (const [x, c] of [[330, 'red'], [470, 'toga2'], [1100, 'toga2'], [1240, 'red']] as [number, string][]) o += drawn(poly([x, 150], [x + 104, 150], [x + 122, 170], [x - 16, 170]), c, 1.4) + line(`M ${x - 10} 170 V 206 M ${x + 116} 170 V 206`, 3) + drawn(rect(x - 4, 188, 114, 18), 'roof', 1.4) + drawn(`M ${x + 10} 188 a 9 8 0 0 1 18 0 Z M ${x + 36} 188 a 9 8 0 0 1 18 0 Z M ${x + 70} 188 v -16 q 9 -6 18 0 v 16 Z`, 'gold', 1.1);
  return o + walkers([60, 130, 214, 300, 430, 590, 650, 960, 1010, 1080, 1210, 1390, 1450, 1540], 228, 0.72, 21) + you(v, 800, 234, 0.84);
}
function honours(v: PageView): string {
  let o = open(150, v.season, 3);
  o += row(-20, 380, 184, 25, 36, 46) + row(1230, 1620, 184, 26, 36, 46) + flags(186);
  // the steps, each with its columns: the ladder of offices going up to the chair
  const step = 82; for (let i = 0; i < 9; i++) { const x = 400 + i * step, top = 186 - Math.min(i, 8 - i) * 13; o += drawn(rect(x, top, step + 1, 190 - top), i % 2 ? 'wall' : 'marble', 1.3) + (i === 4 ? '' : column(x + step / 2, top, 13, 66)); }
  const cx = 769, cy = 134;
  o += line(`M ${cx - 26} ${cy} C ${cx - 20} ${cy - 26} ${cx + 18} ${cy - 26} ${cx + 24} ${cy - 40} M ${cx + 26} ${cy} C ${cx + 20} ${cy - 26} ${cx - 18} ${cy - 26} ${cx - 24} ${cy - 40}`, 6) + line(`M ${cx - 26} ${cy} C ${cx - 20} ${cy - 26} ${cx + 18} ${cy - 26} ${cx + 24} ${cy - 40} M ${cx + 26} ${cy} C ${cx + 20} ${cy - 26} ${cx - 18} ${cy - 26} ${cx - 24} ${cy - 40}`, 3, 1, 'gold') + drawn(rect(cx - 32, cy - 47, 64, 9), 'red', 1.5);
  for (let i = 0; i < 3; i++) o += put(F.lictor(), 300 - i * 52, 226 + (i % 2) * 4, 0.7) + put(F.lictor(), 1262 + i * 52, 226 + (i % 2) * 4, 0.7, true);
  return o + you({ ...v, lictors: 0 }, 640, 232, 0.8, 'out') + walkers([880, 940, 1000], 230, 0.7, 31);
}
function senate(v: PageView): string {
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h1', 0.7) + drawn(rect(300, 10, 1000, 150), 'wall', 1.6);
  o += line('M 300 10 L 0 -50 M 1300 10 L 1600 -50 M 300 160 L 0 214 M 1300 160 L 1600 214', 1.5);
  for (const x of [360, 470, 580, 1020, 1130, 1240]) o += column(x, 160, 18, 142);
  o += drawn('M 726 160 V 58 H 874 V 160 Z', 'gold', 1.8) + drawn(`${rect(736, 66, 58, 94)} ${rect(806, 66, 58, 94)}`, 'roof', 1.4) + drawn(poly([708, 58], [800, 30], [892, 58]), 'marble', 1.5);
  let st = ''; for (let y = 78; y < 154; y += 18) for (const x of [750, 780, 820, 850]) st += `M ${x} ${y} h .1 `; o += line(st, 4, 1, 'gold') + drawn('M 300 160 H 1300 L 1600 214 V 244 H 0 V 214 Z', 'stone', 1.3) + line('M 520 160 L 380 244 M 660 160 L 600 244 M 800 160 V 244 M 940 160 L 1000 244 M 1080 160 L 1220 244 M 200 180 H 1400 M 90 202 H 1510', 0.9, 0.45);
  const seat = (i: number): string => F.seated({ border: i % 3 !== 1, arm: i % 5 === 2 ? 'out' : 'down', head: i % 4 === 1 ? 'bald' : 'bare', beard: v.year > 117 && v.year < 312 && i % 3 !== 0 });
  for (const s of [-1, 1]) for (let k = 1; k >= 0; k--) {
    const at = (t: number): Pt => [800 + s * (170 + k * 40 + t * (560 - k * 30)), 176 - k * 22 + t * 40];
    const [ax, ay] = at(0), [bx, by] = at(1.05); o += drawn(poly([ax, ay], [bx, by], [bx, by + 26], [ax, ay + 18]), k ? 'marble' : 'wall', 1.3);
    for (let i = 0; i < 9; i++) { const [x, y] = at(i / 9 + 0.03); o += put(seat(i + k * 3 + (s > 0 ? 1 : 0)), x, y + 14, 0.5 + (i / 9) * 0.3, s > 0); }
  }
  return o + put(F.citizen({ border: true, arm: 'up' }), 790, 230, 0.82);
}
function hearth(v: PageView): string {
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h2', 0.8) + drawn(rect(260, 6, 1080, 160), 'wall', 1.7) + fill(rect(260, 104, 1080, 62), 'roof', ' opacity=".5"') + line('M 260 104 H 1340 M 260 109 H 1340 M 260 6 L 0 -40 M 1340 6 L 1600 -40 M 260 166 L 0 212 M 1340 166 L 1600 212', 1.4);
  o += drawn(rect(716, 40, 168, 126), 'hole', 1.6) + drawn(rect(706, 30, 188, 11), 'marble', 1.4) + tree(760, 166, 1.8) + tree(840, 166, 2.1);
  for (const x of [330, 640, 960, 1270]) o += column(x, 167, 22, 158);
  // the household gods in their little shrine, and the masks of the dead when the house has any
  o += drawn(poly([1060, 58], [1115, 28], [1170, 58]), 'marble', 1.4) + drawn(rect(1072, 58, 86, 74), 'glint', 1.4) + F.g(F.citizen({ cloth: 'red', arm: 'up' }), 'translate(1100 126) scale(.5)') + F.g(F.citizen({ cloth: 'red', arm: 'up' }), 'translate(1132 126) scale(-.5 .5)') + drawn(rect(1064, 130, 102, 8), 'marble', 1.3);
  if (v.home >= 2 || v.border) for (const x of [420, 490, 560]) o += drawn(rect(x - 24, 34, 48, 62), 'roof', 1.4) + drawn(rect(x - 19, 40, 38, 50), 'hole', 1.1) + drawn(`M ${x - 12} 56 C ${x - 12} 44 ${x + 12} 44 ${x + 12} 56 C ${x + 13} 72 ${x + 7} 84 ${x} 84 C ${x - 7} 84 ${x - 13} 72 ${x - 12} 56 Z`, 'glint', 1.2) + line(`M ${x - 7} 61 h 5 M ${x + 2} 61 h 5 M ${x} 63 v 7 M ${x - 3} 76 h 6`, 1.2);
  o += drawn('M 260 166 H 1340 L 1600 212 V 244 H 0 V 212 Z', 'stone', 1.4) + line('M 420 166 L 250 244 M 610 166 L 540 244 M 800 166 V 244 M 990 166 L 1060 244 M 1180 166 L 1350 244 M 150 186 H 1450', 0.9, 0.4) + drawn(poly([690, 184], [910, 184], [946, 214], [654, 214]), 'water', 1.6);
  for (const x of [604, 998]) o += line(`M ${x} 214 V 128 M ${x - 12} 216 L ${x} 206 L ${x + 12} 216 M ${x - 9} 128 H ${x + 9}`, 4) + line(`M ${x} 214 V 128`, 1.8, 1, 'gold') + fill(`M ${x} 125 c -7 -8 -2 -14 0 -22 c 4 8 8 14 0 22 Z`, 'sun') + shine(x, 114, 14, 30);
  return o + you({ ...v, lictors: 0 }, 520, 230, 0.84) + put(F.woman({ cloth: 'red', arm: 'out' }), 580, 228, 0.8, true) + put(F.seated({ cloth: 'toga2' }), 1090, 232, 0.84, true) + put(F.woman({}), 1180, 230, 0.82, true);
}
function farm(v: PageView): string {
  const s = v.season; let o = open(120, s, 4) + hills(142, 30, 41, s === 'winter' ? 'marble' : 'hill', 0.4) + land(140, s === 'autumn' ? 'wall' : 'far', 13, s);
  const r = series(12), g = 172, roof = poly([1010, g - 46], [1034, g - 74], [1236, g - 74], [1260, g - 46]);
  o += drawn(rect(1020, g - 46, 230, 46), 'wall', 1.5) + drawn(roof, 'roof', 1.4) + hatch(roof, 'tile') + tower(1250, g, 48, 92) + drawn(`${rect(1050, g - 30, 18, 30)} ${rect(1100, g - 26, 14, 14)} ${rect(1140, g - 26, 14, 14)} ${rect(1190, g - 30, 20, 30)}`, 'hole', 1.1);
  for (const x of [985, 1330, 1356]) o += tree(x, g + 4, 1.7);
  // the season's work: bare vines in winter, green rows, the corn standing at midsummer, the vintage in autumn
  let stakes = '', leaves = ''; for (let j = 0; j < 4; j++) for (let i = 0; i < 24; i++) { const x = 60 + i * (30 + j * 3) - j * 40, y = 158 + j * 14, k = 0.7 + j * 0.14; stakes += `M ${n(x)} ${n(y)} v ${n(-15 * k)} ${i < 23 ? `h ${30 + j * 3}` : ''} M ${n(x + 9)} ${n(y - 15 * k)} q -4 6 3 ${n(11 * k)} `; if (s !== 'winter') for (let q = 0; q < 3; q++) leaves += `M ${n(x - 7 + q * 6)} ${n(y - 9 * k - q * 3)} q 5 -7 10 0 q -5 6 -10 0 `; }
  if (s === 'summer') { let corn = ''; for (let i = 0; i < 420; i++) { const x = 20 + r() * 860, y = 156 + r() * 50; corn += `M ${n(x)} ${n(y)} q 1 -10 ${n(r() * 4 - 1)} -19 `; } o += fill(poly([0, 150], [820, 150], [920, 208], [0, 208]), 'gold', ' opacity=".55"') + line(corn, 1.6, 0.9, 'gold') + line(corn, 0.7, 0.6); }
  else o += line(stakes, 1.5) + (leaves ? drawn(leaves, s === 'autumn' ? 'roof' : 'leaf', 0.7) : '');
  o += put(F.ox(), 960, 222, 0.8) + put(F.ox(), 1030, 226, 0.84) + line('M 990 176 H 1070', 3);
  o += put(F.warrior({ helm: 'bare', shield: 'none', tunic: 'edge', arm: 'none', stride: 0.8 }), 1096, 228, 0.76, true) + put(F.citizen({ cloth: 'roof', arm: 'carry' }), 330, 226, 0.74) + put(F.woman({ cloth: 'edge', arm: 'out' }), 420, 228, 0.72) + put(F.citizen({ cloth: 'edge', arm: 'carry' }), 540, 224, 0.74, true);
  return o + you({ ...v, lictors: 0 }, 780, 232, 0.8, 'out') + (v.war ? march(300, 156, 0.36, v.year) : '') + (s === 'winter' ? fir(1440, 214, 1.3, true) + fir(1520, 224, 1.6, true) : tree(1450, 216, 2.4) + tree(1510, 226, 2.9));
}
function doors(v: PageView): string {
  let o = open(110, v.season, 5) + row(-20, 1620, 120, 35, 40, 40);
  // the street of great houses: a door, a porch, and somebody's clients before each
  const cols = ['wall', 'marble', 'wall', 'marble', 'wall', 'marble', 'wall'];
  cols.forEach((c, i) => {
    const x = -10 + i * 232, w = 220, hh = 74 + ((i * 37) % 23), y = 190, roof = poly([x - 8, y - hh], [x + 16, y - hh - 22], [x + w - 16, y - hh - 22], [x + w + 8, y - hh]);
    o += drawn(rect(x, y - hh, w, hh), c, 1.5) + hatch(rect(x + w * 0.7, y - hh, w * 0.3, hh), 'h2') + drawn(roof, 'roof', 1.3) + hatch(roof, 'tile') + drawn(rect(x + w / 2 - 15, y - 50, 30, 50), 'door', 1.4) + line(`M ${x + w / 2} ${y - 48} V ${y}`, 1.1, 0.8, 'gold');
    for (const dx of [-32, 32]) o += column(x + w / 2 + dx, y, 11, 62); o += drawn(rect(x + w / 2 - 44, y - 70, 88, 9), 'marble', 1.3);
  });
  return o + flags(190) + walkers([70, 150, 330, 392, 560, 620, 1010, 1060, 1240, 1310, 1480, 1540], 228, 0.72, 44) + you(v, 800, 232, 0.82);
}
function city(v: PageView): string {
  let o = open(150, v.season, 6);
  const hill = `M 480 190 C 520 120 590 92 680 88 L 980 84 C 1050 90 1090 130 1130 190 Z`; o += drawn(hill, 'hill', 1.3) + hatch(hill, 'h1', 0.8) + temple(720, 96, 130, 68, 6, 76) + tree(690, 92, 0.8) + tree(950, 92, 0.8) + row(500, 1110, 150, 51, 26, 26) + row(-20, 1620, 182, 52, 36, 42);
  const basil = (x: number, w: number, bays: number): string => { const y = 196, roof = poly([x - 8, y - 84], [x + 14, y - 106], [x + w - 14, y - 106], [x + w + 8, y - 84]); let a = ''; for (const [t, hh] of [[y - 80, 34], [y - 40, 40]]) for (let i = 0; i < bays; i++) { const q = w / bays, ax = x + i * q + q * 0.22, aw = q * 0.56; a += `M ${n(ax)} ${t + hh} V ${n(t + 8 + aw / 2)} a ${n(aw / 2)} ${n(aw / 2)} 0 0 1 ${n(aw)} 0 V ${t + hh} Z `; } return drawn(rect(x, y - 84, w, 84), 'wall', 1.5) + drawn(roof, 'roof', 1.3) + hatch(roof, 'tile') + drawn(a, 'hole', 1) + line(`M ${x} ${y - 42} H ${x + w}`, 1.2); };
  o += basil(150, 300, 9) + basil(1150, 300, 9) + flags(196);
  return o + walkers([60, 130, 500, 560, 620, 690, 900, 960, 1040, 1110, 1480, 1550], 228, 0.7, 61) + you(v, 800, 232, 0.82, 'up');
}
function sea(v: PageView): string {
  let o = open(116, v.season, 7) + fill(rect(0, 116, W, H), 'water') + line(`M 0 116 H ${W}`, 1.2, 0.8);
  const r = series(71); let w = ''; for (let y = 124, gap = 6; y < H; y += gap, gap *= 1.12) for (let x = r() * 60; x < W;) { const l = 26 + r() * 60; w += `M ${n(x)} ${n(y)} q ${n(l / 4)} ${n(-3 - (y - 116) * 0.03)} ${n(l / 2)} 0 t ${n(l / 2)} 0 `; x += l + 40 + r() * 120; } o += line(w, 1, 0.55);
  // the light tower and the mole of a harbour
  o += drawn(rect(180, 118, 330, 22), 'stone', 1.4) + drawn(rect(304, 78, 58, 42), 'wall', 1.5) + drawn(rect(314, 50, 38, 28), 'marble', 1.4) + hatch(`${rect(340, 78, 22, 42)} ${rect(338, 50, 14, 28)}`, 'h2') + fill('M 333 49 c -9 -9 -2 -14 0 -23 c 6 9 11 15 0 23 Z', 'sun') + row(190, 290, 120, 9, 24, 26) + row(380, 500, 120, 10, 24, 30);
  const ship = (x: number, y: number, k: number, c: string): string => F.g(line('M 0 -6 V -96', 4) + drawn('M -44 -88 C -30 -84 30 -84 46 -88 C 54 -66 54 -46 46 -30 C 24 -36 -24 -36 -44 -30 C -36 -46 -36 -66 -44 -88 Z', c, 1.7) + line('M -46 -89 H 48 M -22 -86 C -16 -66 -16 -50 -22 -34 M 22 -86 C 28 -66 28 -50 22 -34 M 0 -96 L 78 -14 M 0 -96 L -72 -16', 1.2) + drawn('M -84 -30 C -74 -12 -62 -2 -40 0 H 52 C 74 -2 86 -12 96 -28 C 84 -20 70 -16 56 -16 H -48 C -64 -16 -74 -20 -84 -30 Z', 'roof', 1.8) + line('M -60 -10 H 74', 1.3, 0.8), `translate(${x} ${y}) scale(${k})`);
  o += ship(1010, 156, 0.62, 'toga') + ship(1330, 150, 0.46, 'toga2') + ship(740, 212, 1.18, 'red');
  let oars = ''; if (v.war) { o += ship(1180, 214, 1.02, 'red'); for (let i = 0; i < 12; i++) oars += `M ${1118 + i * 11} 206 l -12 24 `; o += line(oars, 2.2) + line(oars, 1, 1, 'roof'); }
  return o;
}
function altar(v: PageView): string {
  const cold = v.year >= 390; // the last sacrifices: the sheet knows only the ten years it is in
  let o = open(150, v.season, 8) + tree(420, 178, 1.8) + tree(1190, 178, 1.9) + tree(1240, 182, 2.3) + tree(360, 182, 2.2) + temple(620, 178, 290, 150, 6, 130) + row(-20, 300, 178, 81, 34, 40) + row(1300, 1620, 178, 82, 34, 40) + flags(178);
  o += (cold ? '' : line('M 548 190 C 534 160 566 140 548 112 C 536 92 560 76 550 50 M 560 190 C 552 166 578 146 566 122', 6, 0.5, 'smoke')) + drawn('M 512 226 V 196 H 508 V 188 H 592 V 196 H 588 V 226 Z', 'marble', 1.6) + hatch(rect(556, 196, 32, 30), 'h2') + (cold ? '' : fill('M 550 188 c -14 -10 -4 -18 -2 -30 c 5 8 10 10 10 16 c 4 -4 4 -6 4 -8 c 6 10 2 18 -4 22 Z', 'sun'));
  return o + (cold ? '' : put(F.citizen({ border: true, arm: 'out', head: 'veil' }), 460, 230, 0.86) + put(F.citizen({ cloth: 'toga2', arm: 'pipe' }), 390, 228, 0.8) + put(F.ox(), 660, 230, 0.86, true) + put(F.warrior({ helm: 'bare', shield: 'none', tunic: 'toga2', arm: 'none', stride: 0.6 }), 712, 230, 0.8, true)) + you({ ...v, lictors: 0 }, 790, 232, 0.82) + walkers([900, 960, 1020, 1090], 230, 0.76, 85);
}
function tombs(v: PageView): string {
  const s = v.season; let o = open(140, s, 9) + wall(-20, 170, 300, 56) + tower(230, 172, 54, 88) + land(166, 'hill', 9, s);
  const tomb = (x: number, y: number, k: number, kind: number): string => F.g(kind === 0 ? drawn(rect(-50, -70, 100, 70), 'wall', 1.5) + hatch(rect(8, -70, 42, 70), 'h2') + drawn(poly([-58, -70], [0, -104], [58, -70]), 'marble', 1.5) + drawn(rect(-20, -50, 40, 50), 'hole', 1.3)
    : kind === 1 ? drawn('M -52 0 V -34 H 52 V 0 Z M -42 -34 V -88 C -42 -100 42 -100 42 -88 V -34 Z', 'wall', 1.5) + hatch('M 6 -34 V -97 C 26 -97 42 -96 42 -88 V -34 Z', 'h2') + line('M -42 -80 H 42', 1.2)
      : drawn('M -24 0 V -84 H 24 V 0 Z', 'marble', 1.5) + drawn('M -30 -84 L 0 -104 L 30 -84 Z', 'marble', 1.4) + line('M -14 -66 H 14 M -14 -56 H 14 M -14 -46 H 8 M -14 -36 H 12', 1.6, 0.8), `translate(${x} ${y}) scale(${k})`);
  for (const [x, y, k, t] of [[430, 186, 0.8, 1], [540, 188, 0.74, 2], [650, 192, 0.95, 0], [980, 190, 0.92, 1], [1090, 190, 0.84, 2], [1210, 196, 1.05, 0], [1370, 200, 1.1, 1], [1500, 204, 1.15, 2]] as [number, number, number, number][]) o += tomb(x, y, k, t);
  for (const [x, y, k] of [[380, 188, 2], [486, 188, 1.6], [596, 190, 2.1], [1036, 190, 2.2], [1146, 194, 1.9], [1294, 200, 2.7], [1440, 204, 2.6]]) o += tree(x, y, k);
  return o + drawn(poly([700, 176], [930, 176], [1240, 244], [430, 244]), 'stone', 1.3) + line('M 760 176 L 620 244 M 815 176 V 244 M 870 176 L 1040 244 M 660 190 H 995 M 590 208 H 1080 M 510 228 H 1160', 0.9, 0.45) + (v.war ? march(1190, 226, 0.6, v.year) : '') + you({ ...v, lictors: 0 }, 640, 234, 0.84) + put(F.woman({ cloth: 'edge' }), 698, 232, 0.8, true);
}
function scrolls(v: PageView): string {
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h2', 0.8);
  const r = series(91);
  for (let i = 0; i < 8; i++) { const x = 10 + i * 200; if (i === 3 || i === 4) continue; o += drawn(rect(x, 8, 180, 188), 'roof', 1.8) + hatch(rect(x, 8, 180, 188), 'v', 0.4); for (let k = 0; k < 4; k++) { const y = 16 + k * 45; o += drawn(rect(x + 9, y, 162, 38), 'hole', 1.2); let rolls = '', eyes = ''; for (let q = 0; q < 15; q++) { const rx = x + 18 + (q % 8) * 19 + (q > 7 ? 9 : 0), ry = y + 30 - (q > 7 ? 14 : 0); if (r() < 0.14 || rx > x + 164) continue; rolls += `M ${n(rx - 8)} ${ry} a 8 8 0 1 0 16 0 a 8 8 0 1 0 -16 0 Z `; eyes += `M ${n(rx)} ${ry} h .1 `; } o += drawn(rolls, r() < 0.5 ? 'toga' : 'toga2', 1.1) + line(eyes, 4, 1, 'red'); } }
  o += drawn(rect(620, 14, 380, 150), 'wall', 1.6) + drawn(rect(700, 30, 220, 116), 'low', 1.6) + hills(120, 34, 17, 'far', 0.4).replace(/ L 1620 620 L 0 620 Z/, ' L 1620 146 L 0 146 Z').replace(/^/, '<g clip-path="url(#pa-win)">') + '</g>' + line('M 773 30 V 146 M 847 30 V 146 M 700 146 H 920', 3) + flags(196);
  o += drawn(rect(700, 186, 220, 11), 'roof', 1.6) + line('M 716 197 V 230 M 904 197 V 230', 6) + drawn('M 740 186 v -9 h 70 v 9 Z M 736 177 a 5 5 0 0 1 8 0 M 850 186 v -24 h 16 v 24 Z', 'toga', 1.3) + line('M 858 162 L 872 138', 2);
  return `<clipPath id="pa-win"><rect x="701" y="31" width="218" height="114"/></clipPath>${o}` + put(F.seated({ border: v.border, arm: 'out' }), 670, 232, 0.92) + put(F.citizen({ cloth: 'edge', arm: 'carry' }), 1010, 232, 0.84, true);
}
const DRAW: Record<PageScene, (v: PageView) => string> = { house: home, street, honours, senate, hearth, farm, doors, city, sea, altar, tombs, scrolls };

const made = new Map<string, string>();
/** The strip as an <svg>, kept once drawn: the same view is asked for at every change of the page. */
export function pagePlate(v: PageView): string {
  const key = JSON.stringify(v); let got = isHim() ? undefined : made.get(key);
  if (!got) { if (made.size > 40) made.clear(); got = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${DEFS}${DRAW[v.scene](v)}</svg>`; if (!isHim()) made.set(key, got); }
  return got;
}
