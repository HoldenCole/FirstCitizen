// More places for the ordinary events of a life (ui/places.ts says which event goes where): the second drawings, so that
// no event opens on the picture the last one had (ui/placeTurn.ts), and the places the first set lacked. The same hand and
// the same figures as ui/placeArt.ts, seen from a little nearer. Pure functions, no chance in them. All that matters stands
// between x 440 and 1160, which is what a phone shows. `turn` brings other people to the same place.
import * as F from './stageFigures';
import { column } from './stageArt';
import { fir, hills, shine, tower, wall } from './stageKit';
import { drawn, fill, hatch, house, line, n, poly, rect, series, temple, tree, type Pt } from './titleScene';
import { H, W, flags, land, open, put, row, walkers } from './pageArt';
import type { PlaceId, PlaceView } from './placeArt';
import { cit, curtain, flame, grove, guard, lady, lamp, lying, me, plain, room, heSits, sits, sky, soil, tentAt, windowAt } from './placeKit';

type Draw = (v: PlaceView) => string;
const ages = (v: PlaceView): F.Look[] => F.romansOf(v.year < -107 ? 'manipular' : v.year < 200 ? 'cohort' : 'late', v.year);
const bearded = (v: PlaceView): boolean => v.year > 117 && v.year < 312;

// ————— things —————
const jar = (x: number, y: number, k: number, c = 'roof'): string => put(drawn('M -5 -50 H 5 V -40 C 13 -36 14 -22 8 -10 L 2 0 H -2 L -8 -10 C -14 -22 -13 -36 -5 -40 Z', c, 1.4) + line('M -5 -47 C -14 -47 -15 -36 -11 -33 M 5 -47 C 14 -47 15 -36 11 -33', 2) + hatch('M 2 -40 C 13 -36 14 -22 8 -10 L 2 0 Z', 'h2', 0.8), x, y, k);
const sack = (x: number, y: number, k: number, c = 'toga2'): string => put(drawn('M -15 0 C -20 -10 -16 -24 -7 -28 L -10 -35 H 9 L 6 -28 C 16 -24 20 -10 15 0 Z', c, 1.4) + line('M -7 -28 H 6 M -8 -20 C -10 -12 -9 -6 -7 -2 M 4 -22 C 7 -14 7 -8 5 -2', 1.2, 0.8), x, y, k);
const basket = (x: number, y: number, k: number, what = 'gold'): string => put(drawn('M -16 -16 C -12 -26 -4 -22 0 -26 C 6 -22 12 -25 16 -16 Z', what, 1.1) + drawn('M -18 -17 H 18 L 14 0 H -14 Z', 'edge', 1.4) + line('M -17 -11 H 17 M -15 -5 H 15 M -8 -17 L -6 0 M 0 -17 V 0 M 8 -17 L 6 0', 0.9, 0.8, 'glint'), x, y, k);
const table = (x: number, y: number, w: number, h: number, c = 'roof'): string => line(`M ${x + 10} ${y - h} V ${y} M ${x + w - 10} ${y - h} V ${y}`, 7) + line(`M ${x + 10} ${y - h} V ${y - 1} M ${x + w - 10} ${y - h} V ${y - 1}`, 3.6, 1, c) + drawn(rect(x, y - h, w, 9), c, 1.6);
const bench = (x: number, y: number, w: number, h = 20): string => line(`M ${x + 8} ${y - h} V ${y} M ${x + w - 8} ${y - h} V ${y}`, 6) + line(`M ${x + 8} ${y - h} V ${y - 1} M ${x + w - 8} ${y - h} V ${y - 1}`, 2.8, 1, 'roof') + drawn(rect(x, y - h - 5, w, 7), 'roof', 1.4);
/** a child: short in the leg, and the head large for the body */
const kid = (x: number, y: number, k: number, c = 'toga2', flip = false, arm: 'down' | 'out' | 'up' = 'down', long = false): string => put(
  F.limb([[-3, -18], [-4, -2]], 4, 'skin') + F.limb([[4, -18], [5, -2]], 4, 'skin') + line('M -5 -1 h 7 M 4 -1 h 7', 2.6, 1, 'hair')
  + drawn(long ? 'M -6 -45 C -11 -32 -11 -16 -12 -6 H 12 C 11 -18 10 -34 6 -45 Z' : 'M -6 -45 C -10 -34 -9 -24 -10 -15 H 11 C 10 -25 10 -35 6 -45 Z', c, 1.4) + line('M -3 -38 L -5 -16 M 2 -36 V -16', 0.9, 0.6)
  + (arm === 'out' ? F.limb([[3, -41], [12, -36], [21, -39]], 3.8, 'skin') : arm === 'up' ? F.limb([[3, -41], [12, -47], [17, -57]], 3.8, 'skin') : F.limb([[3, -41], [8, -31], [7, -22]], 3.8, 'skin')) + F.g(F.head(long ? 'long' : 'bare', false, 'red'), 'translate(0 30) scale(.98)'), x, y, k, flip);
/** a bearer: a man of the people with a load on his shoulder */
const bearer = (x: number, y: number, k: number, tunic: string, flip = false): string => put(F.warrior({ helm: 'hair', shield: 'none', tunic, arm: 'none', stride: 0.8 }) + drawn('M -26 -84 C -30 -98 -14 -104 -2 -102 C -6 -96 -6 -86 -3 -80 C -10 -76 -22 -76 -26 -84 Z', 'toga2', 1.4) + line('M -20 -96 C -16 -90 -16 -84 -18 -80', 1, 0.7) + F.limb([[3, -73], [11, -84], [-6, -92]], 4.6, 'skin'), x, y, k, flip);
/** a head on a squared post, in marble */
const bust = (x: number, y: number, k: number, beard = true): string => put(drawn('M -11 -2 L -9 -62 H 9 L 11 -2 Z', 'marble', 1.5) + hatch('M 2 -62 H 9 L 11 -2 H 3 Z', 'v') + drawn('M -13 -2 H 13 V 3 H -13 Z', 'marble', 1.2) + F.g(F.head(beard ? 'bald' : 'bare', beard, 'red').replace(/--ts-(skin|hair|hairline)/g, '--ts-marble'), 'translate(-1 17) scale(1.05)') + drawn('M -10 -62 C -10 -70 -4 -72 0 -72 C 5 -72 9 -70 9 -62 Z', 'marble', 1.2), x, y, k);
/** a statue of bronze or marble on its block */
const figure = (x: number, y: number, k: number, c = 'marble'): string => put(F.citizen({ arm: 'out' }).replace(/--ts-(skin|hair|hairline|toga)\b/g, `--ts-${c}`) + drawn('M -20 0 H 22 V 26 H -20 Z', 'marble', 1.5) + hatch('M 6 0 H 22 V 26 H 6 Z', 'h2'), x, y - 26 * k, k);
const stoolAt = (x: number, y: number, k: number): string => put(line('M -14 -24 L 10 0 M 12 -24 L -12 0', 4.6) + line('M -14 -24 L 10 0 M 12 -24 L -12 0', 2, 1, 'roof') + drawn('M -17 -28 H 15 V -22 H -17 Z', 'red', 1.2), x, y, k);
const smoke = (x: number, y: number, k: number): string => put(line('M 0 0 C -14 -22 12 -36 -2 -60 C -12 -78 10 -92 2 -116 M 10 -4 C 0 -24 24 -40 12 -62', 7, 0.45, 'smoke'), x, y, k);
/** a fire in the open with its light */
export const fire = (x: number, y: number, k: number, lit = true): string => (lit ? shine(x, y - 22 * k, 24 * k, 62 * k) : '') + put(line('M -24 2 L 22 -7 M -20 -7 L 24 3 M -26 -2 L 26 -2', 7) + line('M -24 2 L 22 -7 M -20 -7 L 24 3 M -26 -2 L 26 -2', 3.2, 1, 'roof') + drawn('M -18 -4 C -28 -22 -12 -28 -13 -46 C -3 -38 -4 -28 0 -22 C 4 -34 0 -46 6 -58 C 10 -42 22 -34 17 -18 C 22 -22 23 -28 23 -32 C 29 -20 25 -8 16 -3 Z', 'sun', 1.2) + fill('M -8 -4 C -12 -14 -4 -18 -4 -26 C 2 -20 10 -14 6 -4 Z', 'lamp'), x, y, k);
/** a wall of a house in the street, near by: coursed stone, a red foot, and what is let into it */
const front = (y: number, top: number): string => drawn(rect(-10, top, 1620, y - top), 'wall', 1.6) + fill(rect(-10, y - 58, 1620, 58), 'roof', ' opacity=".6"') + line(`M -10 ${y - 58} H 1610 M -10 ${y - 63} H 1610`, 1.4);
const leafy = (x0: number, x1: number, y: number, seed: number, c = 'leaf', drop = 16): string => { const r = series(seed); let d = ''; for (let x = x0; x < x1; x += 7 + r() * 6) { const yy = y + r() * drop, k = 0.8 + r() * 0.6; d += `M ${n(x)} ${n(yy)} q ${n(5 * k)} ${n(-9 * k)} ${n(12 * k)} ${n(-2 * k)} q ${n(-2 * k)} ${n(10 * k)} ${n(-12 * k)} ${n(2 * k)} Z `; } return drawn(d, c, 0.8); };
const garland = (x: number, y: number, w: number, dip = 16): string => line(`M ${x} ${y} Q ${x + w / 2} ${y + dip * 2} ${x + w} ${y}`, 7.4) + line(`M ${x} ${y} Q ${x + w / 2} ${y + dip * 2} ${x + w} ${y}`, 4.6, 1, 'leaf') + line(`M ${n(x + w * 0.25)} ${n(y + dip * 0.76)} h .1 M ${x + w / 2} ${y + dip} h .1 M ${n(x + w * 0.75)} ${n(y + dip * 0.76)} h .1`, 6, 1, 'red');
const cypress = (list: [number, number, number][]): string => list.map(([x, y, k]) => tree(x, y, k)).join('');

// ————— the house —————
/** first light, the doors open on the street, and the clients in their order before the chair */
const morning: Draw = (v) => {
  let o = room(4, 'roof', 200, 1400) + drawn(rect(1010, 26, 170, 138), v.night ? 'hole' : 'low', 1.6);
  if (!v.night) o += `<circle cx="1120" cy="112" r="24" fill="var(--ts-sun)"/>` + drawn('M 1010 164 V 128 H 1040 V 116 H 1072 V 130 H 1100 V 122 H 1142 V 134 H 1180 V 164 Z', 'far', 1.1) + fill('M 1010 164 L 700 240 H 1130 L 1180 164 Z', 'glint', ' opacity=".5"');
  o += drawn(rect(1000, 16, 190, 11), 'marble', 1.4) + drawn('M 1010 27 L 978 40 V 176 L 1010 164 Z M 1180 27 L 1212 40 V 176 L 1180 164 Z', 'roof', 1.6) + line('M 992 40 V 164 M 1198 40 V 164', 1.4, 0.8, 'gold');
  for (const x of [270, 440, 860, 1330]) o += column(x, 166, 24, 160);
  // the cupboards of the masks behind the chair
  for (const x of [560, 640, 720]) o += drawn(rect(x - 27, 26, 54, 68), 'roof', 1.5) + (v.home >= 2 || v.border ? drawn(rect(x - 20, 33, 40, 54), 'hole', 1.1) + drawn(`M ${x - 12} 52 C ${x - 12} 39 ${x + 12} 39 ${x + 12} 52 C ${x + 13} 68 ${x + 7} 81 ${x} 81 C ${x - 7} 81 ${x - 13} 68 ${x - 12} 52 Z`, 'toga2', 1.2) + line(`M ${x - 7} 57 h 5 M ${x + 2} 57 h 5 M ${x} 59 v 7 M ${x - 3} 72 h 6`, 1.2) : line(`M ${x} 26 V 94 M ${x - 6} 58 v 6 M ${x + 6} 58 v 6`, 1.6));
  o += drawn(poly([500, 196], [700, 196], [722, 212], [478, 212]), 'marble', 1.5) + drawn(rect(478, 212, 244, 8), 'marble', 1.3);
  o += line('M 556 202 L 550 126', 8) + line('M 556 202 L 550 126', 4.4, 1, 'roof') + drawn(rect(548, 166, 60, 9), 'red', 1.4) + line('M 604 176 V 202', 6);
  o += heSits({ border: v.border, arm: 'out', beard: bearded(v) }, 582, 206, 1.22) + plain(500, 224, 1, 'edge') + drawn(rect(518, 158, 17, 22), 'gold', 1.2);
  const who = v.turn ? [['edge', 'up', false], ['toga', 'fold', true], ['toga2', 'down', false], ['roof', 'fold', false]] : [['toga', 'out', false], ['toga2', 'fold', false], ['toga', 'fold', true], ['toga2', 'down', false]];
  who.forEach(([c, arm, bald], i) => { o += cit({ cloth: c as string, arm: arm as 'up', head: bald ? 'bald' : 'bare', beard: bearded(v) && i % 2 === 0 }, 776 + i * 62, 232 - (i % 2) * 5, 1.1 - i * 0.035, true); });
  o += kid(1012, 234, 1, 'toga2', true) + cit({ cloth: 'toga2', arm: 'fold' }, 1052, 226, 0.94, true) + lady({ cloth: 'edge' }, 1108, 228, 0.92, true) + cit({ cloth: 'toga', arm: 'down' }, 1160, 214, 0.84, true);
  return o + basket(690, 236, 1.1, 'gold') + basket(652, 238, 1, 'toga') + (v.night ? lamp(430, 214, 104) + lamp(930, 206, 100) : '');
};
/** the hall again, from the side of the loom: the women's work, and a child on the floor */
const loom: Draw = (v) => {
  let o = room(4, 'red', 180, 1420) + (v.night ? '' : fill('M 720 4 H 980 L 1080 196 H 640 Z', 'glint', ' opacity=".5"'));
  o += drawn(rect(720, -4, 260, 13), 'hole', 1.4) + column(320, 166, 24, 160) + column(1000, 166, 24, 160) + column(1300, 166, 24, 160);
  o += drawn(rect(1070, 40, 130, 124), 'hole', 1.5) + drawn(rect(1060, 30, 150, 11), 'marble', 1.4) + curtain(1070, 74, 164, 'edge');
  // the shrine of the house gods between the columns, a lamp and a wreath before it
  o += drawn(rect(786, 74, 108, 90), 'marble', 1.5) + drawn(poly([774, 74], [840, 46], [906, 74]), 'marble', 1.5) + drawn(rect(800, 86, 80, 56), 'red', 1.3) + F.g(F.citizen({ arm: 'out' }), 'translate(840 140) scale(.44)') + F.g(F.woman({ arm: 'up' }), 'translate(816 140) scale(.4)') + F.g(F.woman({ arm: 'up' }), 'translate(864 140) scale(-.4 .4)') + garland(792, 146, 96, 6);
  // the upright loom, its web half made and the weights under it
  o += line('M 470 208 L 486 34 M 640 208 L 626 34 M 474 40 H 640', 8) + line('M 470 206 L 486 34 M 640 206 L 626 34 M 474 40 H 640', 4.2, 1, 'roof') + drawn('M 494 46 H 620 L 622 112 H 490 Z', 'toga', 1.4) + fill('M 493 60 H 620 V 68 H 493 Z M 492 82 H 621 V 90 H 492 Z', 'red');
  let warp = '', w = ''; for (let i = 0; i < 16; i++) { const x = 494 + i * 8.4; warp += `M ${n(x)} 112 V 176 `; if (i % 2 === 0) w += `M ${n(x)} 176 l -5 12 h 11 Z `; } o += line(warp, 1, 0.8) + drawn(w, 'edge', 1.1) + line('M 482 128 H 628', 3.4) + lady({ cloth: 'toga2', head: 'hair', arm: 'up' }, 676, 226, 1.1, true);
  // the lady of the house with her spindle, and the child with a cart
  o += stoolAt(884, 226, 1.15) + F.g(F.seated({ cloth: 'red', head: 'hair', arm: 'out' }), 'translate(884 232) scale(-1.16 1.16)') + line('M 848 162 V 196', 1.4) + drawn('M 844 194 h 8 l -2 11 h -4 Z', 'edge', 1.1) + basket(934, 234, 1.1, 'toga');
  o += kid(778, 234, 1.12, 'toga2', false, 'down', !!v.turn) + drawn('M 804 224 h 26 v -9 h -26 Z', 'roof', 1.3) + line('M 804 218 L 788 207', 1.4) + drawn('M 809 222 a 5 5 0 1 0 .1 0 Z M 825 222 a 5 5 0 1 0 .1 0 Z', 'gold', 1.2);
  return o + (v.night ? lamp(740, 206, 108) + lamp(1040, 210, 100) : '') + me(v, 1090, 236, 1.14, 'fold') + drawn('M 1180 238 h 74 l -4 -34 h -66 Z', 'roof', 1.6) + line('M 1183 214 H 1252 M 1218 204 V 238', 1.3, 0.8, 'gold');
};
/** a great man's books: cupboards, heads of the philosophers, the garden through the door */
const library: Draw = (v) => {
  const r = series(57); let o = room(2, 'leaf', 150, 1450);
  const press = (x: number, w: number): string => {
    let s = drawn(poly([x - 6, 22], [x + w / 2, 4], [x + w + 6, 22]), 'roof', 1.5) + drawn(rect(x, 22, w, 144), 'roof', 1.7) + hatch(rect(x, 22, w, 144), 'v', 0.4);
    for (let k = 0; k < 3; k++) { const y = 30 + k * 45; s += drawn(rect(x + 8, y, w - 16, 38), 'hole', 1.2); let rolls = '', eyes = '', tag = ''; const per = Math.floor((w - 26) / 18); for (let q = 0; q < per * 2 - 1; q++) { const up = q >= per, rx = x + 19 + (q % per) * 18 + (up ? 9 : 0), ry = y + 30 - (up ? 14 : 0); if (r() < 0.12) continue; rolls += `M ${n(rx - 8)} ${ry} a 8 8 0 1 0 16 0 a 8 8 0 1 0 -16 0 Z `; eyes += `M ${n(rx)} ${ry} h .1 `; if (r() < 0.3) tag += `M ${n(rx)} ${ry + 2} l 2 8 `; } s += drawn(rolls, (k + Math.round(x)) % 2 ? 'toga' : 'toga2', 1.1) + line(eyes, 3.6, 1, 'red') + line(tag, 2.4, 1, 'red'); }
    return s;
  };
  o += press(200, 150) + press(470, 160) + press(980, 160) + press(1240, 150);
  o += drawn(rect(700, 24, 210, 142), v.night ? 'hole' : 'low', 1.6) + (v.night ? line('M 742 50 h .1 M 830 40 h .1 M 868 66 h .1 M 780 74 h .1', 2.6, 1, 'glint') : drawn('M 700 166 V 128 C 740 116 780 130 830 120 C 860 114 890 122 910 118 V 166 Z', 'leaf', 1.1) + cypress([[738, 166, 2.2], [872, 166, 2.2]])) + drawn(rect(690, 14, 230, 11), 'marble', 1.5) + column(768, 166, 13, 141) + column(842, 166, 13, 141);
  o += bust(420, 194, 1.36, !v.turn) + bust(1196, 194, 1.36, v.turn === 1);
  o += put(drawn('M -34 -24 H 30 V -14 H -34 Z', 'red', 1.4) + line('M -30 -14 V 2 M 26 -14 V 2 M -34 -24 V -58', 6) + line('M -30 -14 V 1 M 26 -14 V 1 M -34 -24 V -57', 2.8, 1, 'roof'), 640, 232, 1.16) + sits({ cloth: 'toga', arm: 'out', head: v.turn ? 'bare' : 'bald', border: true, beard: bearded(v) }, 636, 232, 1.2);
  o += drawn('M 662 148 C 658 156 660 172 664 180 L 700 176 C 696 168 696 154 700 146 Z', 'toga', 1.5) + line('M 668 156 H 692 M 667 163 H 692 M 669 170 H 693', 1, 0.8) + drawn('M 698 144 a 4 4 0 0 1 8 0 V 176 a 4 4 0 0 1 -8 0 Z', 'toga2', 1.2);
  o += drawn('M 744 238 V 206 C 744 199 780 199 780 206 V 238 Z', 'roof', 1.5) + drawn('M 752 204 v -12 h 6 v 12 M 762 204 v -17 h 6 v 17 M 771 204 v -10 h 5 v 10', 'toga', 1.2) + line('M 744 216 C 756 221 768 221 780 216', 1.4, 0.8, 'gold');
  return o + me(v, 850, 236, 1.18, 'fold') + plain(1062, 226, 1.04, 'edge', true) + drawn('M 1024 164 h 22 a 4 4 0 0 1 0 8 h -22 a 4 4 0 0 1 0 -8 Z', 'toga', 1.2) + (v.night ? lamp(940, 214, 110) : '');
};
/** the accounts: a counting-board, the iron-bound chest, the steward and his tablets */
const desk: Draw = (v) => {
  let o = room(4, 'edge', 180, 1420) + windowAt(520, 30, 120, 66, v);
  o += drawn(rect(860, 40, 290, 9), 'roof', 1.4) + drawn(rect(860, 92, 290, 9), 'roof', 1.4) + line('M 874 49 v 9 M 1136 49 v 9 M 874 101 v 9 M 1136 101 v 9', 3);
  const r = series(38); let tab = '', eye = ''; for (const y of [40, 92]) for (let j = 0; j < 3; j++) for (let x = 872 + j * 7; x < 1140 - j * 7; x += 14) { if (r() < 0.12 + j * 0.2) continue; tab += `M ${x - 6} ${y - 7 - j * 11} a 6 6 0 1 0 12 0 a 6 6 0 1 0 -12 0 Z `; eye += `M ${x} ${y - 7 - j * 11} h .1 `; } o += drawn(tab, 'toga', 1.1) + line(eye, 3);
  // the chest, studded
  o += drawn('M 1010 226 V 166 H 1160 V 226 Z', 'roof', 1.8) + drawn('M 1002 166 L 1016 146 H 1154 L 1168 166 Z', 'roof', 1.7) + line('M 1046 146 V 226 M 1124 146 V 226', 8) + line('M 1046 148 V 224 M 1124 148 V 224', 4.6, 1, 'stone') + drawn(rect(1074, 160, 24, 26), 'gold', 1.4) + line('M 1086 170 v 7', 2.4); let stud = ''; for (const y of [176, 192, 208]) for (const x of [1024, 1064, 1106, 1144]) stud += `M ${x} ${y} h .1 `; o += line(stud, 5) + line(stud, 2.6, 1, 'stone');
  // the table with its board and its heaps of coin
  o += table(610, 236, 300, 54) + drawn(poly([660, 180], [780, 180], [772, 170], [672, 170]), 'toga', 1.3) + line('M 696 170 L 690 180 M 720 170 L 717 180 M 744 170 L 746 180', 1) + line('M 682 176 h .1 M 706 174 h .1 M 706 178 h .1 M 731 175 h .1 M 757 177 h .1', 4, 1, 'red');
  let coin = ''; for (const [x, c] of [[806, 6], [824, 9], [842, 4], [860, 7]] as Pt[]) for (let i = 0; i < c; i++) coin += `M ${x - 7} ${180 - i * 3.4} h 14 v -3.4 h -14 Z `; o += drawn(coin, 'marble', 0.9) + sack(886, 182, 0.72);
  o += stoolAt(566, 236, 1.2) + heSits({ border: v.border, arm: 'out', beard: bearded(v) }, 566, 236, 1.2);
  o += cit({ cloth: v.turn ? 'toga2' : 'edge', arm: 'out', head: v.turn ? 'bare' : 'bald', beard: true }, 952, 236, 1.16, true) + drawn(poly([904, 142], [922, 138], [926, 160], [908, 164]), 'gold', 1.3) + plain(460, 232, 1.04, 'toga2');
  return o + (v.night ? drawn('M 640 180 c -4 -9 18 -10 20 -3 l 8 -3 l -4 6 Z', 'roof', 1.2) + flame(668, 173, 0.7) + shine(668, 162, 13, 32) + lamp(410, 214, 104) : '') + sack(1190, 232, 1) + sack(1218, 236, 0.9, 'edge');
};
/** the hearth of a big house on the day of a dinner */
const kitchen: Draw = (v) => {
  let o = room(2, 'edge', 160, 1440) + windowAt(280, 26, 90, 54, v);
  o += line('M 440 22 H 780', 6) + line('M 440 22 H 780', 3, 1, 'roof');
  // on the rail: a hare, two birds, a ham, strings of onions
  o += line('M 470 22 V 34 M 520 22 V 32 M 566 22 V 34 M 626 22 V 32 M 676 22 V 30 M 716 22 V 30 M 752 22 V 30', 1.8) + drawn('M 466 34 C 460 48 460 66 466 80 L 464 92 L 470 84 L 476 92 L 474 80 C 480 66 480 48 474 34 Z', 'edge', 1.3) + drawn('M 520 32 C 508 44 508 64 520 74 C 532 64 532 44 520 32 Z M 520 72 l -4 12 h 8 Z', 'roof', 1.3) + drawn('M 566 34 C 554 46 554 66 566 76 C 578 66 578 46 566 34 Z M 566 74 l -4 12 h 8 Z', 'near', 1.3) + drawn('M 622 32 h 8 l 2 12 C 646 54 642 82 626 84 C 610 82 606 54 620 44 Z', 'red', 1.4);
  for (const x of [676, 716, 752]) o += drawn([0, 1, 2, 3, 4].map((i) => `M ${x + (i % 2 ? 5 : -5)} ${36 + i * 9} a 6 6 0 1 0 .1 0 Z`).join(' '), x === 716 ? 'gold' : 'toga2', 1.1);
  // the raised hearth, the wood under it, pots on their irons
  const hx = 800; o += drawn(rect(hx, 146, 330, 78), 'wall', 1.8) + hatch(rect(hx, 146, 330, 78), 'brick', 0.8) + drawn(rect(hx - 8, 138, 346, 11), 'stone', 1.5) + drawn(`M ${hx + 40} 224 V 188 a 34 28 0 0 1 68 0 V 224 Z M ${hx + 200} 224 V 188 a 34 28 0 0 1 68 0 V 224 Z`, 'hole', 1.5) + line(`M ${hx + 46} 218 h 56 M ${hx + 52} 209 h 46 M ${hx + 206} 218 h 56 M ${hx + 214} 209 h 44`, 6) + line(`M ${hx + 46} 218 h 56 M ${hx + 52} 209 h 46 M ${hx + 206} 218 h 56 M ${hx + 214} 209 h 44`, 3, 1, 'roof');
  for (const [x, k] of [[hx + 70, 1], [hx + 176, 1.2], [hx + 274, 0.9]] as Pt[]) o += put(drawn('M -24 0 C -20 -8 -12 -4 -8 -10 C -2 -4 6 -12 10 -5 C 16 -9 22 -5 24 0 Z', 'sun', 1.1) + line('M -20 0 L -16 -18 M 20 0 L 16 -18 M -18 -18 H 18', 2.8) + drawn('M -16 -20 C -22 -34 -16 -44 -12 -46 H 12 C 16 -44 22 -34 16 -20 Z', 'near', 1.4) + drawn('M -14 -49 H 14 V -44 H -14 Z', 'edge', 1.2), x, 138, k) + smoke(x, 138 - 50 * k, 0.8);
  o += drawn(rect(1180, 50, 170, 8), 'roof', 1.4) + drawn([0, 1, 2, 3, 4].map((i) => `M ${1190 + i * 32} 50 c -5 -8 -4 -18 2 -22 h 14 c 6 4 7 14 2 22 Z`).join(' '), 'gold', 1.2) + jar(1200, 178, 1.1) + jar(1236, 182, 1.2) + jar(1274, 178, 1.1);
  // the table: a fish, greens, bread, the cook with his knife
  o += table(496, 236, 250, 46, 'edge') + drawn('M 520 188 C 540 174 580 174 596 185 L 612 176 L 608 188 L 612 198 L 596 190 C 580 197 540 198 520 188 Z', 'stone', 1.3) + line('M 531 186 h 2 M 546 180 q 6 7 0 14 M 560 180 q 5 7 0 14 M 574 181 q 4 6 0 12', 1.2) + drawn('M 640 190 a 15 9 0 0 1 30 0 Z M 676 190 a 15 9 0 0 1 30 0 Z', 'gold', 1.2) + leafy(710, 730, 180, 9, 'leaf', 8);
  o += plain(464, 236, 1.14, 'toga2') + line('M 481 178 L 505 172', 6) + line('M 481 178 L 505 172', 3, 1, 'marble') + (v.turn ? lady({ cloth: 'edge', head: 'hair', arm: 'out' }, 660, 220, 1.04) : cit({ cloth: 'edge', arm: 'out', head: 'bald' }, 664, 222, 1.06));
  return o + lady({ cloth: 'toga2', head: 'hair', arm: 'out' }, 780, 238, 1.12) + kid(1160, 236, 1.14, 'edge', true, 'out') + basket(1100, 238, 1.1, 'leaf') + (v.night ? lamp(430, 216, 106) : '');
};
/** a small painted bedroom, one lamp, and two people who have something to say */
const chamber: Draw = (v) => {
  let o = room(2, 'red', 330, 1270);
  for (const [x, w] of [[466, 130], [640, 210]] as Pt[]) o += drawn(rect(x, 18, w, 84), v.turn ? 'gold' : 'roof', 1.3) + line(`M ${x + 7} 25 H ${x + w - 7} V 95 H ${x + 7} Z`, 1, 0.8, 'glint') + figureIn(x + w / 2, 88, 0.52, v.turn);
  o += v.night ? windowAt(960, 24, 60, 52, v) : windowAt(960, 24, 60, 52, v) + fill('M 962 78 L 780 210 H 960 L 1018 78 Z', 'glint', ' opacity=".35"');
  // the bed with its high end, a footstool, the coverlet turned back
  o += line('M 616 224 V 238 M 902 224 V 238', 10) + drawn('M 598 222 V 122 C 598 108 624 108 626 124 V 180 H 900 C 902 160 922 160 922 176 V 222 Z', 'roof', 1.9) + line('M 606 210 H 914', 2, 1, 'gold') + drawn('M 628 182 C 624 160 650 152 676 158 C 696 162 694 178 688 184 Z', 'marble', 1.5) + drawn('M 676 184 C 690 168 740 172 780 172 C 830 170 880 170 902 180 L 906 206 C 880 214 860 202 830 210 C 790 218 760 202 720 212 C 700 214 684 206 676 184 Z', 'toga2', 1.7) + line('M 720 174 C 724 188 718 200 722 211 M 774 172 C 782 186 774 200 778 208 M 838 171 C 846 186 838 198 842 207', 1.1, 0.7);
  o += sits({ cloth: 'toga', arm: 'down', beard: bearded(v) }, 760, 222, 1.24) + drawn(rect(770, 226, 62, 10), 'roof', 1.4) + lady({ cloth: v.turn ? 'toga2' : 'red', head: 'hair', arm: 'out' }, 966, 236, 1.2, true);
  o += curtain(330, 120, 166, 'edge') + curtain(1270, 130, 166, 'edge', -1) + drawn('M 1070 232 v -36 h 84 v 36 Z', 'roof', 1.6) + drawn('M 1064 196 l 8 -14 h 80 l 8 14 Z', 'roof', 1.5) + line('M 1092 182 v 50 M 1132 182 v 50', 1.6, 1, 'gold');
  return o + (v.night ? lamp(560, 214, 108) + drawn('M 1100 182 c -4 -9 18 -10 20 -3 l 8 -3 l -4 6 Z', 'gold', 1.2) + flame(1128, 175, 0.7) : lamp(560, 214, 108).replace(/<path[^>]*fill="var\(--ts-sun\)"[^>]*>|<path[^>]*lampline[^>]*>/g, ''));
};
/** the small figure in the middle of a painted panel */
const figureIn = (x: number, y: number, k: number, turn = 0): string => (turn ? lady({ cloth: 'toga2', arm: 'up' }, x, y, k) : lady({ cloth: 'toga', arm: 'out' }, x, y, k));
/** the couches carried out under the vine, as the sun goes down */
const summer: Draw = (v) => {
  let o = open(120, v.season, 9) + land(120, 'far', 14, v.season) + cypress([[90, 160, 2], [170, 164, 2.4], [1420, 162, 2.2], [1500, 166, 2.6]]);
  o += drawn(rect(250, 116, 1100, 52), 'wall', 1.5) + drawn(rect(244, 110, 1112, 9), 'marble', 1.4) + hatch(rect(250, 120, 1100, 48), 'h1', 0.6) + flags(168);
  for (const x of [330, 560, 1040, 1270]) o += column(x, 176, 20, 158);
  o += line('M 280 22 H 1320 M 280 12 H 1320', 7) + line('M 280 22 H 1320 M 280 12 H 1320', 3.6, 1, 'roof'); let beam = ''; for (let x = 300; x < 1320; x += 60) beam += `M ${x} 0 V 28 `; o += line(beam, 6) + line(beam, 3, 1, 'roof') + (v.season === 'winter' ? line('M 330 60 C 350 30 420 24 520 26 S 760 20 900 27 S 1200 20 1270 60', 3.2, 1, 'near') : leafy(290, 1310, 20, 17, v.season === 'autumn' ? 'roof' : 'leaf', 22) + drawn([410, 660, 850, 980, 1160].map((x) => [0, 1, 2, 3, 4, 5].map((i) => `M ${x + (i % 3) * 7 - 7 + (i > 2 ? 3 : 0)} ${40 + Math.floor(i / 3) * 7} a 4 4 0 1 0 .1 0 Z`).join(' ')).join(' '), 'red', 0.9));
  for (const x of [470, 800, 1130]) o += line(`M ${x} 22 V 66`, 1.6) + drawn(`M ${x - 12} 66 h 24 l -5 9 h -14 Z`, 'gold', 1.2) + flame(x, 66, 0.8) + shine(x, 56, 13, 30);
  const couch = (x: number, y: number, k: number, c: string, flip: boolean, w: boolean): string => put(F.seated({ cloth: c, arm: 'out', head: w ? 'hair' : 'laurel', beard: !w && bearded(v) }) + drawn('M -14 -40 C 8 -52 46 -46 84 -30 L 88 -20 H -16 Z', c, 1.5) + line('M 0 -42 C 24 -44 50 -38 76 -28 M -6 -34 C 20 -36 44 -30 66 -24', 1, 0.7) + drawn('M -34 -26 H 96 V 6 H -34 Z', 'marble', 1.7) + hatch('M -34 -14 H 96 V 6 H -34 Z', 'h1', 0.7) + drawn('M -36 -32 C -28 -40 -14 -36 -12 -24 H 92 V -16 H -36 Z', 'red', 1.3), x, y, k, flip);
  o += couch(690, 208, 1, v.turn ? 'edge' : 'toga2', false, false) + couch(912, 208, 1, v.turn ? 'red' : 'roof', true, !!v.turn);
  o += drawn('M 700 224 a 100 14 0 1 0 200 0 a 100 14 0 1 0 -200 0 Z', 'marble', 1.7) + drawn('M 700 224 V 236 a 100 14 0 0 0 200 0 V 224 a 100 14 0 0 1 -200 0 Z', 'marble', 1.5) + drawn('M 716 224 a 84 10 0 1 0 168 0 a 84 10 0 1 0 -168 0 Z', 'water', 1.1) + drawn('M 742 221 c 2 -8 26 -8 28 0 l -4 5 h -20 Z M 812 224 c 2 -8 30 -8 32 0 l -4 5 h -24 Z', 'gold', 1.2) + drawn('M 748 217 a 5 5 0 1 1 9 -2 a 5 5 0 1 1 8 3 Z M 820 219 a 6 6 0 1 1 12 0 Z', 'red', 1);
  return o + couch(500, 236, 1.18, 'toga', false, false) + couch(1100, 236, 1.18, v.turn ? 'toga2' : 'red', true, !v.turn) + plain(610, 196, 0.86, 'edge') + jar(1008, 196, 0.8);
};
/** the door of a house, from the street: the porter, the bench, and whoever has come */
const doorstep: Draw = (v) => {
  let o = front(196, -10) + flags(204) + drawn(rect(-10, 194, 1620, 13), 'marble', 1.4);
  // the door, one leaf open, between its pillars
  o += drawn(rect(690, 20, 160, 176), 'hole', 1.7) + (v.night ? fill('M 770 22 H 848 V 194 H 770 Z', 'lamp', ' opacity=".45"') : '') + drawn(rect(690, 20, 78, 176), 'roof', 1.7) + line('M 700 32 H 758 V 100 H 700 Z M 700 112 H 758 V 184 H 700 Z', 2) + line('M 729 36 v 60 M 729 116 v 64', 1, 0.7); let stud = ''; for (const y of [38, 94, 118, 178]) for (const x of [706, 720, 738, 752]) stud += `M ${x} ${y} h .1 `; o += line(stud, 4.4, 1, 'gold') + drawn('M 748 102 a 8 8 0 1 0 .1 0 Z', 'gold', 1.4) + drawn('M 850 20 L 884 34 V 206 L 850 196 Z', 'roof', 1.6);
  for (const x of [668, 896]) o += column(x, 196, 26, 190); o += drawn(rect(640, -2, 286, 12), 'marble', 1.5) + drawn(poly([676, 206], [866, 206], [880, 216], [662, 216]), 'marble', 1.4);
  // neighbours: a shop's shutter on one side, small high windows on the other
  o += drawn(rect(300, 58, 190, 138), 'hole', 1.6) + drawn(rect(290, 48, 210, 11), 'roof', 1.4); let sh = ''; for (let x = 306; x < 400; x += 16) sh += `${rect(x, 60, 14, 136)} `; o += drawn(sh, 'edge', 1.2) + drawn(rect(404, 150, 86, 46), 'wall', 1.4) + jar(426, 150, 0.7) + jar(454, 150, 0.7) + jar(478, 150, 0.6);
  o += drawn(`${rect(1010, 38, 26, 38)} ${rect(1110, 38, 26, 38)} ${rect(1210, 38, 26, 38)}`, v.night ? 'lamp' : 'hole', 1.4) + line('M 1010 57 h 26 M 1023 38 v 38 M 1110 57 h 26 M 1123 38 v 38 M 1210 57 h 26 M 1223 38 v 38', 1.8) + drawn(rect(990, 170, 200, 9), 'stone', 1.5) + drawn(`${rect(1004, 179, 16, 17)} ${rect(1160, 179, 16, 17)}`, 'stone', 1.3);
  // the porter with his staff in the doorway; those who wait on the bench; the caller
  o += line('M 836 206 V 104', 3.4) + line('M 836 206 V 104', 1.6, 1, 'roof') + plain(820, 210, 1.08, 'red', true);
  o += v.night ? '' : sits({ cloth: 'toga2', arm: 'down', beard: true }, 1050, 200, 1) + sits({ cloth: 'edge', arm: 'down', head: 'bald' }, 1110, 200, 1) + cit({ cloth: 'toga', arm: 'fold' }, 1236, 226, 1.08, true);
  o += v.turn ? cit({ cloth: 'edge', arm: 'out', head: 'covered', beard: true }, 640, 236, 1.2) + kid(590, 236, 1.14, 'toga2') : cit({ cloth: v.night ? 'edge' : 'toga2', arm: 'out', head: v.night ? 'covered' : 'bare' }, 630, 236, 1.2);
  // the dog on his chain
  o += put(drawn('M -24 -16 C -18 -26 2 -24 12 -26 L 18 -36 L 22 -34 L 24 -38 L 28 -32 L 38 -28 L 36 -23 L 26 -22 C 22 -14 20 -12 18 -10 L 18 0 H 13 L 12 -9 L -12 -9 L -14 0 H -19 L -19 -9 C -24 -10 -26 -12 -24 -16 Z', 'near', 1.3) + line('M -24 -16 C -32 -20 -34 -26 -32 -32', 3, 1, 'near') + line('M 28 -30 h 1', 1.6, 1, 'glint') + line('M 14 -24 L 22 -18', 2.4, 1, 'red'), 930, 226, 1.1, true) + line('M 910 206 C 906 214 902 216 894 200', 1.6);
  return o + (v.night ? line('M 660 60 h -22 v 10', 3) + drawn('M 628 70 h 20 l -4 9 h -12 Z', 'gold', 1.2) + flame(638, 70, 0.9) + shine(638, 60, 14, 38) : '');
};

// ————— the city —————
/** a wine-shop: jars let into the counter, benches, a game nobody admits to */
const tavern: Draw = (v) => {
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h2', 0.7) + drawn(rect(240, -8, 1120, 176), 'wall', 1.7) + fill(rect(240, 110, 1120, 58), 'red', ' opacity=".55"') + line('M 240 110 H 1360 M 240 105 H 1360 M 240 168 L 0 222 M 1360 168 L 1600 222', 1.4) + drawn('M 240 168 H 1360 L 1600 222 V 244 H 0 V 222 Z', 'stone', 1.4) + line('M 420 168 L 270 244 M 640 168 L 580 244 M 860 168 L 880 244 M 1080 168 L 1180 244 M 130 192 H 1480', 0.9, 0.4);
  o += drawn(rect(1090, 12, 180, 156), v.night ? 'hole' : 'low', 1.6) + (v.night ? '' : row(1096, 1262, 162, 77, 34, 74)) + drawn(rect(1080, 2, 200, 11), 'roof', 1.5) + drawn('M 1090 13 h 34 c -8 50 -20 80 -30 104 h -4 Z', 'edge', 1.4);
  // shelves of cups and jars over the counter, hams and lamps from the beam
  o += line('M 260 4 H 1070', 7) + line('M 260 4 H 1070', 3.4, 1, 'roof'); for (const [y, c] of [[44, 'roof'], [86, 'gold']] as [number, string][]) { o += drawn(rect(400, y, 300, 7), 'roof', 1.4); for (let i = 0; i < 9; i++) o += i % 4 === 3 ? jar(420 + i * 32, y, 0.62, c) : drawn(`M ${410 + i * 32} ${y} c -5 -7 -4 -14 0 -17 h 16 c 4 3 5 10 0 17 Z`, c, 1.1); }
  o += line('M 760 6 V 22 M 1020 6 V 24', 1.6) + drawn('M 754 22 h 12 l 2 10 C 780 42 776 66 760 68 C 744 66 740 42 752 32 Z', 'red', 1.3) + drawn('M 1008 24 h 24 l -5 9 h -14 Z', 'gold', 1.2) + (v.night ? flame(1020, 24, 0.8) + shine(1020, 14, 13, 40) : '') + drawn(rect(810, 34, 150, 60), 'gold', 1.3) + sits({ cloth: 'red', arm: 'out' }, 860, 90, 0.52) + sits({ cloth: 'toga', arm: 'out' }, 912, 90, 0.52, true) + line('M 879 74 h 14 M 886 74 V 90', 2);
  // the counter, and the woman who keeps it behind
  o += lady({ cloth: 'edge', head: 'hair', arm: 'out' }, 560, 204, 1.08) + drawn(poly([420, 158], [700, 158], [724, 172], [396, 172]), 'marble', 1.6) + drawn(rect(396, 172, 328, 54), 'wall', 1.7) + hatch(rect(396, 172, 328, 54), 'h1', 0.5) + drawn(`${rect(416, 182, 80, 34)} ${rect(520, 182, 80, 34)} ${rect(624, 182, 80, 34)}`, 'red', 1.2) + drawn('M 446 165 a 24 6 0 1 0 48 0 a 24 6 0 1 0 -48 0 Z M 528 165 a 24 6 0 1 0 48 0 a 24 6 0 1 0 -48 0 Z M 610 165 a 24 6 0 1 0 48 0 a 24 6 0 1 0 -48 0 Z', 'hole', 1.3);
  // the drinkers
  o += table(884, 236, 150, 44, 'edge') + drawn('M 906 192 c -4 -6 -4 -14 0 -17 h 12 c 4 3 4 11 0 17 Z M 1004 192 c -4 -6 -4 -14 0 -17 h 12 c 4 3 4 11 0 17 Z', 'roof', 1.2) + jar(980, 193, 0.62) + drawn('M 936 192 v -7 h 7 v 7 Z M 950 192 v -7 h 7 v 7 Z', 'marble', 1.1);
  o += stoolAt(852, 236, 1.1) + sits({ cloth: v.turn ? 'edge' : 'roof', arm: 'out', beard: true }, 850, 236, 1.16) + stoolAt(1070, 236, 1.1) + sits({ cloth: 'toga2', arm: 'out', head: 'bald' }, 1070, 236, 1.16, true) + cit({ cloth: v.turn ? 'toga2' : 'edge', arm: 'fold' }, 1150, 230, 1.1, true);
  return o + me(v, 780, 238, 1.18, 'out') ;
};
/** a bride brought home by torchlight: pipes, pine torches, the veil the colour of flame */
const wedding: Draw = (v) => {
  const r = series(64); let o = open(120, v.season, 7) + house(150, 178, 120, 104, r).still + house(330, 180, 90, 80, r).still + house(1130, 180, 110, 96, r).still + house(1280, 178, 130, 116, r).still + house(1470, 180, 120, 88, r).still + house(20, 180, 90, 90, r).still;
  // the bridegroom's door, wreathed, with a lamp each side
  o += drawn(rect(950, 66, 190, 116), 'wall', 1.7) + drawn(poly([938, 66], [962, 42], [1128, 42], [1152, 66]), 'roof', 1.5) + hatch(poly([938, 66], [962, 42], [1128, 42], [1152, 66]), 'tile') + drawn(rect(1014, 90, 62, 92), 'lamp', 1.6) + column(1004, 182, 13, 100) + column(1086, 182, 13, 100) + garland(990, 80, 110, 12);
  o += row(430, 960, 176, 83, 44, 56) + garland(440, 118, 160) + garland(600, 118, 160) + garland(760, 118, 170) + flags(182);
  const torch = (x: number, y: number, k: number): string => line(`M ${x} ${y} l ${6 * k} ${-46 * k}`, 5 * k) + line(`M ${x} ${y} l ${6 * k} ${-46 * k}`, 2.4 * k, 1, 'roof') + flame(x + 7 * k, y - 44 * k, 1.1 * k) + shine(x + 7 * k, y - 56 * k, 15 * k, 40 * k);
  o += cit({ cloth: 'toga2', arm: 'pipe' }, 868, 222, 1.02) + cit({ cloth: 'edge', arm: 'pipe' }, 926, 218, 0.98) + torch(836, 150, 1) + kid(810, 230, 1.12, 'toga', false, 'up') + torch(662, 148, 1) + kid(634, 230, 1.12, 'toga', false, 'up');
  // the bride between two boys
  const bride = F.woman({ cloth: 'toga', arm: 'fold' }).replace(/(M 6 -95 [^"]*" fill="var\(--ts-)toga2/, '$1sun');
  o += put(bride + drawn('M 5 -97 C 4 -104 -3 -106 -7 -102 C -13 -96 -13 -78 -18 -46 L -4 -44 C -5 -66 -2 -84 2 -93 Z', 'sun', 1.5) + line('M -8 -98 C -11 -84 -12 -66 -13 -50 M -4 -96 C -6 -82 -7 -64 -8 -48', 1, 0.7) + line('M -4 -102 C 0 -104 4 -102 6 -98', 3, 1, 'leaf'), 730, 236, 1.22);
  o += me(v, 1050, 236, 1.18, 'out').replace(/scale\(([\d.]+) /, 'scale(-$1 ') + lady({ cloth: 'red', arm: 'fold' }, 560, 232, 1.08) + cit({ cloth: 'toga', arm: 'up' }, 500, 234, 1.1) + lady({ cloth: 'toga2' }, 440, 228, 1.04) + torch(420, 158, 0.9);
  return o + walkers(v.turn ? [300, 360, 1200, 1260, 1330] : [240, 330, 1190, 1290], 224, 0.92, 52 + (v.turn ?? 0));
};
/** the speakers' platform with its bronze beaks, and the backs of the people */
const rostra: Draw = (v) => {
  let o = open(110, v.season, 4); const hill = 'M 700 150 C 740 96 820 70 900 66 L 1180 62 C 1260 68 1300 104 1340 150 Z'; o += drawn(hill, 'hill', 1.3) + hatch(hill, 'h1', 0.8) + temple(1000, 74, 130, 66, 6, 60) + row(720, 1340, 140, 58, 28, 28) + row(-20, 460, 176, 72, 44, 60) + temple(480, 176, 150, 134, 6, 50) + row(1300, 1620, 176, 73, 46, 62) + temple(1190, 178, 160, 130, 6, 60) + flags(178);
  // the platform
  o += drawn(poly([640, 134], [1010, 134], [1030, 146], [620, 146]), 'marble', 1.6) + drawn(rect(620, 146, 410, 62), 'stone', 1.7) + hatch(rect(620, 146, 410, 62), 'brick', 0.6) + drawn(rect(614, 144, 422, 7), 'marble', 1.3);
  for (let i = 0; i < 5; i++) { const x = 664 + i * 78; o += drawn(`M ${x} 164 C ${x + 14} 160 ${x + 22} 166 ${x + 40} 162 L ${x + 30} 171 L ${x + 42} 174 L ${x + 28} 178 L ${x + 38} 184 C ${x + 22} 186 ${x + 12} 184 ${x} 190 Z`, 'gold', 1.5) + line(`M ${x + 4} 170 H ${x + 26} M ${x + 4} 182 H ${x + 24}`, 1, 0.8); }
  o += cit({ border: true, arm: v.turn ? 'out' : 'up', beard: bearded(v) }, 812, 144, 1.02) + cit({ border: true, arm: 'fold', head: 'bald' }, 700, 142, 0.86) + cit({ border: true, arm: 'down' }, 656, 142, 0.84) + sits({ border: true }, 930, 146, 0.9, true) + put(F.lictor(), 984, 144, 0.84, true) + figure(1086, 178, 0.6, 'gold');
  // the crowd from behind
  const r = series(v.turn ? 23 : 5); for (const [y, k, gap] of [[222, 0.72, 40], [250, 0.98, 54]] as [number, number, number][]) for (let x = 30 + r() * 20; x < 1590; x += gap * (0.8 + r() * 0.4)) o += put(F.onlooker(1 + Math.floor(r() * 9)), x, y + r() * 6, k);
  return o;
};
/** a hall of justice: the nave, the platform at its end, the jurors' benches */
const basilica: Draw = (v) => {
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h1', 0.6) + drawn(rect(560, -10, 480, 158), 'wall', 1.5) + drawn('M 560 148 H 1040 L 1600 236 V 246 H 0 V 236 Z', 'stone', 1.4) + line('M 640 148 L 300 246 M 720 148 L 560 246 M 800 148 V 246 M 880 148 L 1040 246 M 960 148 L 1300 246 M 480 160 H 1120 M 380 178 H 1220 M 240 202 H 1360', 0.9, 0.4);
  // the end wall: a niche with a statue, high windows
  o += drawn('M 740 148 V 62 a 60 50 0 0 1 120 0 V 148 Z', 'hole', 1.6) + figure(798, 112, 0.6) + drawn('M 600 70 V 28 a 24 20 0 0 1 48 0 V 70 Z M 952 70 V 28 a 24 20 0 0 1 48 0 V 70 Z', 'low', 1.4) + line('M 624 10 V 70 M 976 10 V 70 M 600 44 h 48 M 952 44 h 48', 1.4);
  // the aisles going away: each bay nearer and taller, its gallery over it
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const t = i / 4, x = 800 + s * (262 + t * t * 420 + t * 60), foot = 150 + t * 72, h = 130 + t * 110; o += column(x, foot, 17 + t * 22, h, 'marble') + (i < 4 ? drawn(poly([x, foot - h - 2], [800 + s * (262 + ((i + 1) / 4) ** 2 * 420 + (i + 1) * 15), 150 + (i + 1) * 18 - 130 - (i + 1) * 27.5 - 2], [800 + s * (262 + ((i + 1) / 4) ** 2 * 420 + (i + 1) * 15), 150 + (i + 1) * 18 - 130 - (i + 1) * 27.5 - 14], [x, foot - h - 13]), 'marble', 1.2) : ''); }
  // the praetor on his platform
  o += drawn(poly([664, 158], [936, 158], [956, 170], [644, 170]), 'marble', 1.5) + drawn(rect(644, 170, 312, 20), 'marble', 1.5) + hatch(rect(644, 170, 312, 20), 'h1', 0.6) + line('M 786 168 L 806 150 M 806 168 L 786 150', 5) + line('M 786 168 L 806 150 M 806 168 L 786 150', 2.4, 1, 'marble') + sits({ border: true, arm: 'out', beard: bearded(v) }, 794, 168, 1) + put(F.lictor(), 712, 166, 0.82) + put(F.lictor(), 884, 166, 0.82, true) + drawn(rect(836, 146, 34, 5), 'roof', 1.2) + line('M 842 151 V 168 M 864 151 V 168', 3);
  for (const s of [-1, 1]) for (let j = 0; j < 2; j++) { const y = 200 + j * 24, x0 = 800 + s * (196 + j * 40); o += drawn(rect(Math.min(x0, x0 + s * 230), y - 9, 230, 7), 'roof', 1.2); for (let i = 0; i < 5; i++) o += sits({ border: (i + (v.turn ?? 0)) % 3 === 0, head: (i + j) % 4 === 1 ? 'bald' : 'bare', arm: i === 3 ? 'out' : 'down', beard: bearded(v) && i % 2 === 0, cloth: i % 4 === 2 ? 'toga2' : 'toga' }, x0 + s * (22 + i * 45), y + 10, 0.8 + j * 0.1, s > 0); }
  return o + cit({ arm: 'up', cloth: 'toga', beard: bearded(v) }, 690, 238, 1.16) + (v.turn ? lady({ cloth: 'edge' }, 920, 236, 1.08, true) : cit({ cloth: 'edge', arm: 'fold' }, 920, 238, 1.14, true)) + cit({ cloth: 'toga2', arm: 'out' }, 862, 238, 1.14, true);
};
/** the steps of a temple, seen from the bottom one: the altar stands in front, under the sky */
const steps: Draw = (v) => {
  let o = open(140, v.season, 6) + row(-20, 420, 176, 33, 44, 52) + row(1240, 1620, 176, 34, 44, 52) + cypress([[380, 178, 2.4], [430, 180, 2], [1230, 180, 2.4]]) + flags(178);
  o += fill(rect(560, -10, 540, 134), 'hole') + drawn(rect(770, 14, 120, 110), 'door', 1.6) + line('M 830 14 V 124 M 782 26 H 820 V 66 H 782 Z M 840 26 H 878 V 66 H 840 Z M 782 76 H 820 V 118 H 782 Z M 840 76 H 878 V 118 H 840 Z', 1.6, 1, 'gold');
  for (const x of [578, 676, 984, 1082]) o += drawn(poly([x - 18, -10], [x + 18, -10], [x + 20, 118], [x - 20, 118]), 'marble', 1.7) + line([-11, -4, 3, 10].map((d) => `M ${x + d} -10 V 118`).join(' '), 1, 0.7) + hatch(poly([x + 4, -10], [x + 18, -10], [x + 20, 118], [x + 5, 118]), 'v') + drawn(rect(x - 25, 116, 50, 9), 'marble', 1.4);
  for (let i = 0; i < 7; i++) o += drawn(rect(548 - i * 7, 124 + i * 10, 564 + i * 14, 11), i % 2 ? 'wall' : 'marble', 1.2); for (const x of [480, 1120]) o += drawn(rect(x, 122, 60, 76), 'marble', 1.6) + hatch(rect(x + 36, 122, 24, 76), 'h2') + drawn(rect(x - 5, 116, 70, 8), 'marble', 1.3); o += figure(508, 116, 0.62, 'gold') + figure(1148, 116, 0.62, 'gold');
  // the altar and its fire; the priest, his head covered
  o += smoke(742, 158, 1.05) + drawn('M 698 236 V 194 H 692 V 184 H 796 V 194 H 790 V 236 Z', 'marble', 1.7) + hatch(rect(762, 194, 28, 42), 'h2') + garland(700, 200, 88, 9) + drawn('M 724 184 C 714 168 730 162 730 148 C 738 154 738 162 742 166 C 746 156 742 148 748 138 C 752 152 764 160 760 172 C 764 170 766 164 766 160 C 772 170 768 180 762 184 Z', 'sun', 1.2);
  o += cit({ border: true, arm: 'out', head: 'covered', beard: bearded(v) }, 652, 238, 1.18) + kid(604, 236, 1.14, 'toga', false, 'out') + drawn(rect(624, 192, 18, 12), 'gold', 1.2);
  o += v.turn ? cit({ cloth: 'toga2', arm: 'pipe' }, 560, 234, 1.08) + lady({ cloth: 'red' }, 880, 236, 1.12, true) + lady({ cloth: 'toga2' }, 930, 232, 1.06, true) : put(F.ox(), 936, 236, 1.14, true) + put(F.warrior({ helm: 'bare', shield: 'none', tunic: 'toga2', arm: 'axe', stride: 0.5 }), 1006, 236, 1.08, true);
  return o + me(v, 1092, 236, 1.18, 'fold').replace(/scale\(([\d.]+) /, 'scale(-$1 ') + walkers([1180, 1240, 340], 226, 0.9, 87);
};
/** before the Senate house: the bronze doors, the steps, and the talk that decides things before the vote */
const comitium: Draw = (v) => {
  let o = open(120, v.season, 2) + row(-20, 560, 176, 91, 44, 56) + temple(330, 176, 170, 132, 6, 60) + row(1080, 1620, 176, 92, 44, 56);
  const bas = rect(1120, 90, 420, 90); o += drawn(bas, 'wall', 1.6) + drawn(poly([1108, 90], [1134, 66], [1526, 66], [1552, 90]), 'roof', 1.4) + hatch(poly([1108, 90], [1134, 66], [1526, 66], [1552, 90]), 'tile'); let a = ''; for (let i = 0; i < 9; i++) a += `M ${1132 + i * 46} 180 V 128 a 15 15 0 0 1 30 0 V 180 Z `; o += drawn(a, 'hole', 1.1) + flags(180);
  o += drawn(rect(640, 34, 320, 126), 'wall', 1.8) + line('M 640 50 H 960 M 640 66 H 960 M 640 82 H 960 M 640 98 H 960 M 640 114 H 960 M 640 130 H 960 M 640 146 H 960', 0.8, 0.45) + hatch(rect(880, 34, 80, 126), 'h2', 0.8) + drawn(poly([624, 34], [800, -26], [976, 34]), 'marble', 1.7) + drawn(poly([668, 28], [800, -16], [932, 28]), 'shade', 1.2) + drawn('M 676 78 V 54 a 14 13 0 0 1 28 0 V 78 Z M 786 58 V 46 a 14 11 0 0 1 28 0 V 58 Z M 896 78 V 54 a 14 13 0 0 1 28 0 V 78 Z', 'hole', 1.4) + drawn(rect(754, 72, 92, 88), 'gold', 1.7) + drawn(`${rect(762, 80, 34, 80)} ${rect(804, 80, 34, 80)}`, 'roof', 1.4); let st = ''; for (let y = 90; y < 156; y += 15) for (const x of [772, 786, 814, 828]) st += `M ${x} ${y} h .1 `; o += line(st, 3.6, 1, 'gold');
  for (let i = 0; i < 4; i++) o += drawn(rect(700 - i * 14, 158 + i * 8, 200 + i * 28, 9), i % 2 ? 'wall' : 'marble', 1.2);
  // the House in its knots of three and four
  const s = (x: number, y: number, k: number, i: number, flip = false): string => cit({ border: true, arm: (['fold', 'out', 'down', 'up'] as const)[(i + (v.turn ?? 0)) % 4], head: i % 4 === 1 ? 'bald' : 'bare', beard: bearded(v) && i % 3 !== 0 }, x, y, k, flip);
  o += s(744, 184, 0.84, 0) + s(790, 182, 0.84, 1, true) + s(866, 186, 0.84, 2, true) + put(F.lictor(), 676, 200, 0.86) + put(F.lictor(), 930, 200, 0.86, true);
  o += s(470, 226, 1.02, 3) + s(524, 230, 1.04, 0) + s(584, 226, 1.02, 1, true) + s(1010, 228, 1.04, 2) + s(1070, 232, 1.06, 5, true) + s(1126, 226, 1.02, 4, true) + (v.turn ? s(300, 226, 1, 1) + s(350, 228, 1, 2, true) : s(1290, 226, 1, 1) + s(1344, 228, 1, 2, true));
  return o + me(v, 770, 238, 1.18, 'out') + s(840, 238, 1.16, 4, true);
};
/** a schoolmaster's pitch between the columns of a square, with a cloth to keep out the street */
const portico: Draw = (v) => {
  let o = open(90, v.season, 8) + row(-20, 1620, 160, 66, 40, 56) + (v.land === 'north' ? '' : temple(1040, 158, 130, 100, 6, 40)) + flags(168) + drawn(poly([-10, 18], [1610, 18], [1610, 34], [-10, 34]), 'marble', 1.5) + drawn(rect(-10, -10, 1620, 29), 'roof', 1.4) + hatch(rect(-10, -10, 1620, 29), 'tile') + drawn(rect(-10, 172, 1620, 9), 'marble', 1.3);
  o += walkers([250, 1230, 1300], 176, 0.6, 14);
  const cloth = 'M 430 40 C 560 62 660 58 760 44 C 850 60 950 58 1010 42 L 1000 150 C 900 162 820 150 760 158 C 660 166 540 152 440 158 Z'; o += drawn(cloth, 'toga2', 1.6) + line('M 500 50 C 506 90 496 130 502 156 M 590 57 C 598 96 588 130 594 157 M 690 54 C 698 90 688 130 694 159 M 830 54 C 838 90 828 124 834 153 M 920 56 C 928 90 918 124 924 154', 1.1, 0.6);
  for (const x of [130, 420, 1020, 1330]) o += drawn(poly([x - 15, 44], [x + 15, 44], [x + 17, 182], [x - 17, 182]), 'marble', 1.7) + line([-8, -2, 5].map((d) => `M ${x + d} 46 V 180`).join(' '), 1, 0.7) + hatch(poly([x + 4, 44], [x + 15, 44], [x + 17, 182], [x + 5, 182]), 'v') + drawn(rect(x - 22, 34, 44, 11), 'marble', 1.4) + drawn(rect(x - 22, 180, 44, 9), 'marble', 1.4);
  // the master in his chair, the boys on their bench, tablets on their knees
  o += line('M 516 236 L 508 156', 8) + line('M 516 236 L 508 156', 4.2, 1, 'roof') + drawn(rect(508, 198, 62, 9), 'red', 1.4) + line('M 566 206 V 236', 6) + sits({ cloth: 'toga2', arm: 'out', beard: true, head: 'bald' }, 542, 236, 1.2) + line('M 576 164 L 634 146', 3.4) + line('M 576 164 L 634 146', 1.6, 1, 'roof');
  const pupil = (x: number, c: string, i: number): string => put(F.limb([[12, -12], [13, -1]], 4, 'skin') + drawn('M -6 -42 C -10 -32 -9 -22 -9 -14 H 13 L 13 -10 H 17 L 16 -20 C 10 -26 8 -28 7 -30 C 8 -36 7 -40 5 -42 Z', c, 1.4) + line('M -3 -36 C -2 -28 4 -24 10 -20', 0.9, 0.7) + F.limb([[2, -38], [8, -28], [15, -27]], 3.6, 'skin') + drawn(poly([12, -30], [24, -34], [27, -23], [15, -19]), 'gold', 1.2) + F.g(F.head('bare', false, 'red'), `translate(0 32) ${i === 2 ? 'rotate(4)' : ''} scale(.96)`), x, 232, 1.22, true);
  o += bench(690, 236, 250, 22) + ['toga', 'edge', 'toga2', 'toga', 'roof'].map((c, i) => pupil(724 + i * 46, i === 1 && v.turn ? 'red' : c, i)).join('');
  o += drawn('M 648 238 V 208 C 648 202 680 202 680 208 V 238 Z', 'roof', 1.5) + drawn('M 654 206 v -12 h 6 v 12 M 663 206 v -16 h 6 v 16', 'toga', 1.2);
  return o + kid(980, 236, 1.2, 'toga2', true, 'up') + cit({ cloth: 'edge', arm: 'fold', beard: true }, 1090, 236, 1.14, true) + (v.turn ? cit({ cloth: 'toga', arm: 'fold' }, 1146, 232, 1.1, true) : '');
};
/** the changing-room at the baths: a niche for each man's cloak, and the boy who is paid to watch them */
const cloakroom: Draw = (v) => {
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h1', 0.6) + drawn('M 200 170 V 40 C 420 -50 1180 -50 1400 40 V 170 Z', 'marble', 1.7) + line('M 200 40 C 420 -40 1180 -40 1400 40 M 200 48 H 1400', 1.2, 0.8);
  let ribs = ''; for (const x of [420, 610, 990, 1180]) ribs += `M ${x} 48 Q ${x + (x < 800 ? 30 : -30)} 10 ${800 + (x - 800) * 0.5} -30 `; o += line(ribs, 1.4, 0.6);
  o += drawn('M 770 48 a 30 30 0 1 1 60 0 Z', v.night ? 'hole' : 'low', 1.5) + line('M 800 18 V 48', 1.6);
  // the row of niches with what has been left in them
  const r = series(v.turn ? 47 : 21); let nic = '', post = ''; for (let i = 0; i < 17; i++) { const x = 226 + i * 68; if (i > 6 && i < 10) continue; nic += `${rect(x, 62, 52, 44)} `; post += `${rect(x + 53, 60, 14, 48)} `; } o += drawn(rect(200, 56, 1200, 6), 'marble', 1.3) + drawn(nic, 'hole', 1.4) + drawn(post, 'marble', 1.2) + drawn(rect(200, 106, 1200, 9), 'marble', 1.4);
  for (let i = 0; i < 17; i++) { if ((i > 6 && i < 10) || r() < 0.1) continue; const x = 226 + i * 68, c = ['toga', 'red', 'toga2', 'gold', 'roof'][Math.floor(r() * 5)]; o += r() < 0.6 ? drawn(`M ${x + 6} 106 v -13 q 20 -8 40 0 v 13 Z`, c, 1.2) + line(`M ${x + 7} 99 q 20 -6 38 0`, 1, 0.7) + (r() < 0.6 ? drawn(`M ${x + 12} 91 v -9 q 14 -6 28 0 v 9 q -14 -7 -28 0 Z`, 'toga2', 1.1) : '') : drawn(`M ${x + 14} 62 q 12 6 24 0 l 4 38 q -16 8 -32 0 Z`, c, 1.2) + line(`M ${x + 22} 66 l -3 34 M ${x + 31} 66 l 2 35`, 1, 0.7); }
  // the arch to the hall of the pool, with its steam
  o += drawn('M 712 168 V 108 a 88 58 0 0 1 176 0 V 168 Z', 'hole', 1.7) + drawn('M 724 168 V 110 a 76 48 0 0 1 152 0 V 168 Z', v.night ? 'near' : 'shade', 1.1) + drawn('M 726 168 V 150 H 874 V 168 Z', 'water', 1.2) + line('M 742 157 q 14 -4 28 0 t 28 0 t 28 0 M 760 164 q 14 -4 28 0 t 28 0', 1, 0.6) + line('M 762 150 C 752 132 778 122 766 96 M 800 150 C 790 128 816 116 802 88 M 838 150 C 828 132 852 122 842 100', 5, 0.45, 'smoke');
  o += drawn('M 200 170 H 1400 L 1600 216 V 244 H 0 V 216 Z', 'stone', 1.4) + line('M 100 194 H 1500 M 520 170 L 440 244 M 680 170 L 650 244 M 920 170 L 950 244 M 1080 170 L 1160 244', 0.9, 0.45) + drawn('M 760 184 L 840 184 L 852 194 L 748 194 Z', 'marble', 0.9);
  o += drawn(rect(300, 176, 390, 9), 'marble', 1.5) + drawn(rect(300, 185, 390, 16), 'marble', 1.4) + hatch(rect(300, 185, 390, 16), 'h1', 0.7) + drawn(rect(910, 176, 390, 9), 'marble', 1.5) + drawn(rect(910, 185, 390, 16), 'marble', 1.4) + hatch(rect(910, 185, 390, 16), 'h1', 0.7);
  // men in their tunics and wraps; the attendant with his folded towels
  o += sits({ cloth: 'marble', arm: 'down', head: 'bald' }, 560, 204, 1.08) + sits({ cloth: 'toga2', arm: 'out', beard: bearded(v) }, 1040, 204, 1.08, true) + plain(690, 232, 1.12, 'edge', true) + drawn('M 640 178 h 36 v 8 h -36 Z M 640 170 h 36 v 8 h -36 Z', 'marble', 1.2) + cit({ cloth: 'marble', arm: v.turn ? 'up' : 'fold' }, 890, 234, 1.14) + cit({ cloth: 'toga2', arm: 'out', head: 'bald' }, 962, 234, 1.12, true);
  return o + plain(470, 234, 1.12, v.turn ? 'red' : 'toga2') + jar(420, 236, 0.9) + kid(1130, 234, 1.18, 'edge', true, 'out') + (v.night ? lamp(740, 206, 100) + lamp(866, 206, 100) : '');
};
/** the Lupercalia: young men in goatskins with their thongs, and the street that gets out of the way */
const runners: Draw = (v) => {
  const r = series(18); let o = open(110, v.season, 5) + house(60, 176, 120, 90, r).still + house(230, 178, 110, 112, r).still + house(400, 176, 90, 84, r).still + house(1110, 178, 120, 104, r).still + house(1270, 176, 110, 88, r).still + house(1430, 178, 130, 110, r).still;
  const hill = 'M 500 176 C 560 118 640 92 730 88 L 960 86 C 1020 92 1060 126 1090 176 Z'; o += drawn(hill, 'hill', 1.4) + hatch(hill, 'h1', 0.8) + row(560, 1040, 136, 24, 34, 34) + drawn('M 760 176 C 764 140 836 136 846 176 Z', 'hole', 1.6) + cypress([[736, 178, 1.5], [874, 178, 1.6]]) + flags(178);
  o += walkers([310, 370, 430, 490, 1000, 1060, 1120, 1180, 1250], 206, 0.84, 35 + (v.turn ?? 0)) + lady({ cloth: 'red', arm: 'out' }, 560, 212, 0.94) + lady({ cloth: 'toga2', arm: 'out' }, 990, 214, 0.94, true);
  const run = (x: number, y: number, k: number, c: string, flip = false): string => put(F.warrior({ helm: 'hair', shield: 'none', tunic: 'toga2', arm: 'none', stride: 1.35, boots: 'skin' }) + drawn('M -8 -79 C -12 -68 -11 -56 -11 -46 L -14 -30 L -8 -34 L -3 -27 L 2 -33 L 8 -27 L 13 -32 L 9 -48 C 10 -56 9 -62 5 -68 Z', c, 1.4) + line('M -6 -70 l -2 6 M 0 -64 l -2 6 M -7 -54 l -2 6 M 2 -52 l -1 6 M -3 -44 l -2 6 M 6 -42 l 0 6', 1.2, 0.8) + F.limb([[4, -73], [15, -78], [21, -90]], 4.8, 'skin') + line('M 21 -92 C 32 -110 38 -90 50 -104 M 21 -92 C 30 -100 40 -84 48 -92', 2.6, 1, 'near') + line('M -5 -96 C 0 -99 5 -98 7 -96', 2.6, 1, 'leaf'), x, y, k, flip);
  return o + run(850, 234, 1.16, 'edge') + run(720, 238, 1.2, 'near') + run(620, 232, 1.12, 'edge') + (v.turn ? run(480, 236, 1.14, 'near') : '') + me(v, 1080, 238, 1.16, 'fold').replace(/scale\(([\d.]+) /, 'scale(-$1 ');
};

// ————— away from the house —————
/** the river port: sheds of brick, a ship at the quay, corn and oil going ashore on men's shoulders */
const docks: Draw = (v) => {
  let o = sky(110, v, 4) + (v.land === 'italy' || v.land === 'greek' ? '' : grove(v, [[1460, 120, 0.7], [1530, 122, 0.9]])) + fill(rect(0, 110, W, H), 'water') + line('M 0 110 H 1600', 1.2, 0.8); const r = series(29); let w = ''; for (let y = 118; y < 200; y += 8) for (let x = 760 + r() * 60; x < W;) { const l = 24 + r() * 50; w += `M ${n(x)} ${y} q ${n(l / 4)} -3 ${n(l / 2)} 0 t ${n(l / 2)} 0 `; x += l + 40 + r() * 90; } o += line(w, 1, 0.55);
  o += put(line('M 0 -6 V -96', 4) + drawn('M -44 -88 C -30 -84 30 -84 46 -88 C 54 -66 54 -46 46 -30 C 24 -36 -24 -36 -44 -30 C -36 -46 -36 -66 -44 -88 Z', 'toga2', 1.7) + drawn('M -84 -30 C -74 -12 -62 -2 -40 0 H 52 C 74 -2 86 -12 96 -28 C 84 -20 70 -16 56 -16 H -48 C -64 -16 -74 -20 -84 -30 Z', 'roof', 1.8), 1430, 128, 0.36) + put(drawn('M -84 -30 C -74 -12 -62 -2 -40 0 H 52 C 74 -2 86 -12 96 -28 C 84 -20 70 -16 56 -16 H -48 C -64 -16 -74 -20 -84 -30 Z', 'roof', 1.8) + line('M 0 -14 V -90 M -40 -84 H 40', 4), 1290, 126, 0.32);
  // the sheds
  const roof = poly([-20, 64], [10, 38], [560, 38], [590, 64]); o += drawn(rect(-10, 64, 580, 124), 'wall', 1.7) + hatch(rect(-10, 64, 580, 124), 'brick', 0.7) + drawn(roof, 'roof', 1.5) + hatch(roof, 'tile'); let a = ''; for (let i = 0; i < 6; i++) a += `M ${14 + i * 94} 188 V 124 a 32 30 0 0 1 64 0 V 188 Z `; o += drawn(a, 'hole', 1.5) + sack(420, 188, 0.9) + sack(446, 188, 0.8) + jar(516, 188, 0.9) + jar(538, 188, 0.9);
  // the ship, her mast lowered of its sail, and the plank
  o += line('M 1000 176 V -30 M 910 14 H 1090', 7) + line('M 1000 176 V -30 M 910 14 H 1090', 3.6, 1, 'roof') + drawn('M 912 16 C 940 32 960 20 980 30 C 1000 20 1020 34 1050 20 C 1070 32 1080 24 1088 16 Z', 'toga', 1.4) + line('M 1000 -20 L 800 150 M 1000 -20 L 1220 146', 1.4) + drawn('M 742 118 C 748 150 768 168 800 172 H 1200 C 1236 168 1262 146 1270 116 C 1284 124 1284 154 1266 180 C 1250 204 1226 214 1200 216 H 810 C 770 210 742 170 742 118 Z', 'roof', 2) + line('M 766 178 H 1258 M 782 192 H 1240 M 806 206 H 1210', 1.3, 0.8) + line('M 760 164 C 780 176 790 177 810 177 H 1200 C 1230 176 1250 164 1262 148', 3.4, 1, 'gold') + drawn('M 744 122 C 726 104 724 76 744 66 C 758 62 766 76 756 82 C 746 86 746 102 758 118 Z', 'gold', 1.5);
  o += plain(900, 174, 0.84, 'edge', true) + jar(1050, 174, 0.8) + jar(1074, 174, 0.8) + jar(1098, 174, 0.8) + jar(1122, 174, 0.8);
  // the quay
  o += drawn('M -10 188 H 740 L 760 206 H 1610 V 250 H -10 Z', 'stone', 1.7) + line('M -10 206 H 760 M -10 226 H 1610 M 120 188 L 90 250 M 300 188 L 280 250 M 480 188 L 470 250 M 640 188 L 650 250 M 830 206 L 850 250 M 1010 206 L 1040 250 M 1190 206 L 1230 250 M 1370 206 L 1420 250', 0.9, 0.5) + drawn(poly([800, 170], [828, 170], [716, 222], [676, 222]), 'edge', 1.5) + line('M 786 178 h 26 M 764 188 h 28 M 740 200 h 32 M 712 212 h 36', 1.2) + drawn('M 850 224 v -18 c 0 -8 18 -8 18 0 v 18 Z', 'stone', 1.5) + line('M 850 212 h 18', 1.4);
  o += bearer(742, 208, 0.98, 'toga2', true) + bearer(640, 236, 1.16, 'edge', true) + bearer(540, 232, 1.12, 'roof', true) + sack(930, 236, 1.2) + sack(964, 238, 1.1, 'edge') + sack(948, 212, 1.05) + jar(1016, 238, 1.2);
  return o + cit({ cloth: 'toga2', arm: 'out', beard: v.land !== 'italy' }, 1090, 238, 1.14, true) + drawn(poly([1040, 144], [1058, 140], [1062, 160], [1044, 164]), 'gold', 1.2) + me(v, 820, 239, 1.18, 'fold');
};
/** the yard of a country house at the press: vats sunk in the earth, hens, the bailiff counting */
const yard: Draw = (v) => {
  let o = sky(110, v, 3) + hills(128, 40, 29, v.season === 'winter' ? 'marble' : 'hill', 0.4) + soil(126, v, 13, 'far') + grove(v, [[80, 150, 1.4], [150, 154, 1.7], [1480, 152, 1.5], [1550, 156, 1.7]]);
  const wing = (x: number, w: number, h: number): string => { const t = poly([x - 10, 176 - h], [x + 16, 150 - h], [x + w - 16, 150 - h], [x + w + 10, 176 - h]); return drawn(rect(x, 176 - h, w, h), 'wall', 1.7) + drawn(t, 'roof', 1.5) + hatch(t, 'tile'); };
  o += wing(240, 360, 84) + wing(1000, 360, 84) + drawn(`${rect(280, 116, 20, 18)} ${rect(330, 116, 20, 18)} ${rect(380, 116, 20, 18)} ${rect(1200, 116, 20, 18)} ${rect(1250, 116, 20, 18)} ${rect(1300, 116, 20, 18)}`, 'hole', 1.2) + drawn('M 520 176 V 124 a 20 18 0 0 1 40 0 V 176 Z', 'door', 1.5);
  // the gate between the wings, the road through it
  o += drawn(rect(600, 108, 400, 68), 'wall', 1.6) + drawn(rect(594, 100, 412, 10), 'roof', 1.4) + drawn('M 752 176 V 116 a 48 44 0 0 1 96 0 V 176 Z', v.night ? 'hole' : 'low', 1.7) + fill('M 754 176 V 146 Q 800 134 846 146 V 176 Z', 'hill') + cypress([[782, 160, 0.9], [822, 160, 0.9]]) + drawn(rect(742, 60, 116, 18), 'wall', 1.4) + drawn('M 742 78 H 858 V 108 H 742 Z', 'wall', 1.5) + drawn(poly([732, 60], [800, 36], [868, 60]), 'roof', 1.5);
  o += soil(174, v, 19, 'hill');
  // the shed of the press, open in front: the beam, the baskets, the pull of the rope
  o += drawn(rect(1040, 98, 170, 82), 'hole', 1.7) + line('M 1052 180 V 100 M 1198 180 V 100', 9) + line('M 1052 180 V 100 M 1198 180 V 100', 5, 1, 'roof') + line('M 1050 120 L 1214 142', 11) + line('M 1050 120 L 1214 142', 7, 1, 'edge') + drawn('M 1086 180 V 146 h 44 V 180 Z', 'gold', 1.4) + line('M 1086 154 h 44 M 1086 163 h 44 M 1086 172 h 44', 1.6) + drawn('M 1076 180 h 66 l 6 8 h -78 Z', 'stone', 1.4) + line('M 1192 138 V 178', 2.2);
  // vats up to their necks in the ground
  for (const [x, y, k] of [[430, 196, 1], [492, 198, 1], [554, 196, 1], [400, 218, 1.2], [474, 220, 1.2], [548, 218, 1.2]]) o += put(drawn('M -22 2 C -26 -8 -18 -13 -15 -14 H 15 C 18 -13 26 -8 22 2 Z', 'roof', 1.5) + drawn('M -17 -14 a 17 5 0 1 0 34 0 a 17 5 0 1 0 -34 0 Z', 'hole', 1.4) + hatch('M 6 -10 C 24 -8 24 -2 22 2 H 8 Z', 'h2'), x, y, k);
  const hen = (x: number, y: number, k: number, c: string, flip = false): string => put(drawn('M -14 -16 C -20 -20 -18 -28 -14 -26 C -8 -20 2 -20 6 -24 C 6 -30 12 -32 14 -27 L 19 -25 L 14 -23 C 14 -14 8 -8 0 -8 C -8 -8 -13 -11 -14 -16 Z', c, 1.2) + line('M -2 -8 V 0 M 3 -8 V 0 M -5 0 h 4 M 1 0 h 5', 1.3) + drawn('M 9 -30 q 2 -4 4 -1 q 2 -3 3 1 Z', 'red', 0.8), x, y, k, flip);
  o += hen(900, 236, 1, 'toga') + hen(934, 230, 0.9, 'roof', true) + hen(622, 238, 1, 'edge') + (v.turn ? put(F.ox(), 960, 214, 0.92, true) : '');
  o += lady({ cloth: 'edge', head: 'hair', arm: 'out' }, 1130, 232, 1.06, true) + basket(1090, 234, 1.2, v.season === 'autumn' ? 'red' : 'leaf') + bearer(1210, 226, 1.02, 'toga2', true) + cit({ cloth: 'edge', arm: 'out', beard: true }, 850, 236, 1.14, true) + drawn(poly([800, 142], [818, 138], [822, 158], [804, 162]), 'gold', 1.2);
  return o + me(v, 720, 238, 1.18, 'fold');
};
/** the high road out of a town: the milestone, the tombs, a carriage going the other way */
const highway: Draw = (v) => {
  const winter = v.season === 'winter'; let o = sky(116, v, 9) + hills(130, 34, 51, v.land === 'east' ? 'sand' : winter ? 'marble' : 'hill', 0.4) + soil(128, v, 23, 'far');
  if (v.land === 'italy' && v.year >= -144) { let a = ''; for (let i = 0; i < 24; i++) a += `M ${960 + i * 28} 126 V 104 a 9 9 0 0 1 18 0 V 126 Z `; o += drawn(rect(950, 86, 680, 42), 'far2', 1.1) + drawn(a, 'far', 0.9) + line('M 950 92 H 1630', 0.9, 0.7); }
  // the road runs from the near left to the far right, slabs and a kerb
  o += drawn('M -20 214 C 300 196 640 176 960 148 C 1040 141 1090 136 1130 130 L 1146 130 C 1120 142 1090 152 1050 162 C 860 206 640 236 500 256 H -20 Z', 'stone', 1.6) + line('M -20 219 C 300 201 640 181 962 152 M 540 248 C 700 224 880 196 1054 158', 2.4, 0.8) + line('M 80 212 L 60 250 M 200 206 L 210 250 M 330 197 L 370 250 M 450 187 L 520 246 M 560 180 L 640 228 M 660 172 L 740 214 M 750 165 L 826 198 M 830 158 L 896 183 M 900 152 L 956 170 M 100 232 C 320 220 560 200 760 180 M 760 180 C 860 170 960 158 1030 148', 1, 0.5);
  const tomb = (x: number, y: number, k: number, kind: number): string => put(kind ? drawn('M -44 0 V -26 H 44 V 0 Z M -35 -26 V -74 C -35 -86 35 -86 35 -74 V -26 Z', 'wall', 1.6) + hatch('M 6 -26 V -83 C 22 -83 35 -81 35 -74 V -26 Z', 'h2') + line('M -35 -68 H 35', 1.3) : drawn(rect(-36, -62, 72, 62), 'marble', 1.6) + hatch(rect(8, -62, 28, 62), 'h2') + drawn(poly([-44, -62], [0, -92], [44, -62]), 'marble', 1.5) + line('M -22 -44 H 22 M -22 -34 H 22 M -22 -24 H 10', 1.8, 0.8), x, y, k);
  o += v.land === 'italy' || v.land === 'greek' ? tomb(520, 170, 0.92, 0) + tomb(660, 158, 0.76, 1) + tomb(780, 148, 0.6, 0) + tomb(330, 184, 1.15, 1) : grove(v, [[340, 184, 1.5], [520, 168, 1.2], [650, 158, 1]]);
  o += grove(v, [[430, 180, 1.8], [594, 166, 1.4], [722, 154, 1.1], [840, 144, 0.8], [900, 140, 0.7], [230, 196, 2.2]]);
  // the traveller's carriage and its mules
  const wheel = (x: number, y: number, q: number): string => `<circle cx="${x}" cy="${y}" r="${q}" fill="none" stroke="var(--ts-ink)" stroke-width="6"/><circle cx="${x}" cy="${y}" r="${q}" fill="none" stroke="var(--ts-roof)" stroke-width="3"/>` + line(`M ${x} ${y - q} V ${y + q} M ${x - q} ${y} H ${x + q} M ${n(x - q * 0.7)} ${n(y - q * 0.7)} L ${n(x + q * 0.7)} ${n(y + q * 0.7)} M ${n(x + q * 0.7)} ${n(y - q * 0.7)} L ${n(x - q * 0.7)} ${n(y + q * 0.7)}`, 1.8);
  o += put(put(F.horse('edge'), 116, -4, 0.8) + put(F.horse('roof'), 104, 2, 0.8) + line('M 30 -26 L 100 -40', 4) + drawn('M -60 -30 H 40 V -56 H -60 Z', 'roof', 1.7) + drawn('M -62 -56 C -62 -100 38 -100 38 -56 Z', v.turn ? 'red' : 'toga2', 1.7) + line('M -38 -56 C -38 -84 -34 -88 -30 -89 M -12 -56 V -89 M 14 -56 C 14 -84 10 -88 6 -89', 1.2, 0.7) + drawn('M -8 -56 V -76 a 12 8 0 0 1 24 0 V -56 Z', 'hole', 1.2) + wheel(-38, -18, 18) + wheel(20, -18, 18), 720, 214, 0.96);
  // the milestone in front
  o += drawn('M 1010 238 V 118 C 1010 98 1058 98 1058 118 V 238 Z', 'marble', 1.9) + hatch('M 1040 102 C 1052 104 1058 110 1058 118 V 238 H 1042 Z', 'h2') + line('M 1020 128 h 26 M 1020 140 h 26 M 1020 152 h 18', 2.4, 0.85) + line('M 1022 178 h 5 M 1024.500 178 V 200 M 1022 200 h 5 M 1034 178 h 5 M 1036.500 178 V 200 M 1034 200 h 5', 2.4, 0.9, 'red') + drawn('M 1000 238 h 68 v 8 h -68 Z', 'stone', 1.4);
  return o + me(v, 940, 239, 1.18, 'fold') + plain(570, 232, 1.06, 'edge') + (v.turn ? put(F.ox(), 1170, 226, 0.9, true) + plain(1230, 230, 1, 'toga2', true) : plain(1110, 238, 1.1, 'toga2', true) + sack(1150, 240, 1));
};
/** three men round a fire, or two and a story */
const ring = (x: number, y: number, k: number, v: PlaceView, i: number): string => {
  const m = ages(v), low = (o: F.Look, dx: number, flip: boolean): string => put(F.seated({ cloth: o.tunic ?? 'red', arm: (dx + i) % 3 ? 'out' : 'down', head: 'hair', beard: !!o.beard || v.year > 117 }), x + dx * k, y + 2, k, flip);
  return low(m[0], -62, false) + low(m[1], 62, true) + (i % 2 ? low(m[2], -100, false) : '');
};
/** the camp after the evening trumpet: watch-fires, the tents in their streets, one man awake on the bank */
const watchfires: Draw = (v) => {
  let o = sky(118, v, 7) + hills(132, 36, 61, 'far', 0.4) + soil(130, v, 33);
  let st = ''; for (let x = -10; x < 1610; x += 11) st += `M ${x} 152 V 122 l 4 -7 l 4 7 V 152 Z `; o += drawn(st, 'roof', 0.9) + tower(1040, 154, 54, 74).replace(/--ts-(wall|marble)/g, '--ts-roof') + put(guard(0, 0, 1, v.year), 1066, 80, 0.5) + flame(1052, 78, 0.8) + shine(1052, 66, 11, 26) + soil(154, v, 8);
  const tentIn = (x: number, y: number, k: number, lit = false): string => put(drawn('M -46 0 L -30 -46 L 34 -46 L 52 0 Z', 'toga2', 1.6) + drawn('M -46 0 L -30 -46 L -14 0 Z', lit ? 'lamp' : 'wall', 1.5) + drawn('M -36 0 L -30 -38 L -24 0 Z', 'hole', 1.1) + hatch('M 10 -46 L 34 -46 L 52 0 H 20 Z', 'h2') + line('M -10 -44 L 2 0 M 12 -44 L 26 0 M -46 0 l -12 4 M 52 0 l 12 4', 1.2, 0.8), x, y, k);
  for (let i = 0; i < 13; i++) o += tentIn(70 + i * 122, 178, 0.74, i % 4 === 1);
  for (const x of [130, 300, 1330, 1500]) o += tentIn(x, 224, 1.2, x === 300 || x === 1330);
  o += F.g(F.eagle(), 'translate(560 206) scale(.86)') + F.g(F.standard(), 'translate(592 204) scale(.82)') + F.g(F.banner(), 'translate(528 204) scale(.82)') + fire(980, 206, 0.8) + ring(980, 212, 0.82, v, 1) + fire(760, 232, 1.15) + ring(756, 238, 1.12, v, v.turn ?? 0) + smoke(764, 168, 0.8);
  // his own tent-door, and the sentry
  return o + guard(470, 236, 1.12, v.year) + (v.border ? me(v, 1100, 238, 1.14, 'fold').replace(/scale\(([\d.]+) /, 'scale(-$1 ') : put(F.warrior({ ...ages(v)[2], shield: 'none', arm: 'none', helm: 'hair', cloak: 'red', stride: 0.5 }), 1100, 238, 1.14, true));
};
/** a line drawn up on open ground, and far off across it the other one */
const field: Draw = (v) => {
  const sandy = v.land === 'east'; let o = sky(112, v, 6) + hills(128, 44, 43, sandy ? 'sand' : v.season === 'winter' ? 'marble' : 'hill', 0.4) + soil(126, v, 17, 'far');
  // the enemy, a long way off: points and dust
  const r = series(83); let sp = '', men = ''; for (let i = 0; i < 90; i++) { const x = 900 + i * 6.2 + r() * 4, y = 138 + r() * 5; sp += `M ${n(x)} ${n(y - 8)} l ${n(r() * 3)} -15 `; men += `M ${n(x - 3)} ${n(y)} v -8 q 3 -5 6 0 v 8 Z `; } o += line(sp, 1, 0.9) + drawn(men, 'near', 0.5) + drawn('M 880 144 c 30 -14 80 -6 120 -10 c 60 -8 120 4 190 -2 c 80 -8 160 2 270 0 c 30 6 20 16 -20 16 H 900 Z', 'cloud', 0.7).replace('/>', ' opacity=".6"/>') + grove(v, [[1500, 146, 0.8], [1550, 150, 1], [60, 148, 0.8], [120, 150, 1]]) + soil(148, v, 29, 'hill');
  // ours, in their ranks
  const m = ages(v); const rank = (y: number, k: number, x0: number, x1: number, step: number, from: number): void => { let i = from; for (let x = x0; x < x1; x += step) { o += put(F.warrior({ ...m[i % 2], arm: i % 3 ? 'none' : 'stand', stride: 0.5 }), x, y + (i % 2) * 2, k); i++; } };
  rank(180, 0.62, 40, 760, 27, 0); rank(200, 0.76, 20, 700, 34, 1); rank(224, 0.96, 0, 620, 43, 0);
  o += F.g(F.standard(), 'translate(724 190) scale(.8)') + F.g(F.eagle(), 'translate(690 214) scale(.98)') + F.g(F.banner(), 'translate(640 226) scale(1.02)');
  let dry = ''; for (let i = 0; i < 40; i++) dry += `M ${n(720 + r() * 860)} ${n(172 + r() * 60)} q ${n(4 + r() * 5)} ${n(-6 - r() * 6)} ${n(9 + r() * 4)} ${n(-3)} `; o += line(dry, 1.1, 0.6);
  o += put(F.rider({ ...m[2], shield: 'none', arm: 'none', cloak: 'red' }, 'toga'), 850, 236, 1.06) + (v.turn ? put(F.rider({ ...m[0], shield: 'none', arm: 'none' }, 'roof'), 1080, 206, 0.84, true) : put(F.warrior({ helm: 'bare', shield: 'none', tunic: 'red', arm: 'none', stride: 0.6 }) + line('M 8 -86 L 44 -92', 3.4) + drawn('M 42 -97 C 52 -100 56 -104 58 -106 V -80 C 54 -86 50 -88 42 -89 Z', 'gold', 1.3), 990, 226, 1, false));
  return `<clipPath id="st-seat"><rect x="-80" y="-200" width="260" height="170"/></clipPath>${o}`;
};
/** a town that will not open: its wall, the bank going up to it, the engines */
const siege: Draw = (v) => {
  let o = sky(120, v, 8) + hills(134, 40, 37, v.land === 'east' ? 'sand' : 'hill', 0.4) + soil(130, v, 12, 'far');
  const rock = 'M 640 188 C 690 150 720 120 790 112 H 1610 V 200 H 640 Z'; o += drawn(rock, v.land === 'east' ? 'sand' : 'hill', 1.6) + hatch(rock, 'h1', 0.9) + row(900, 1580, 74, 96, 36, 34) + (v.land === 'north' ? '' : temple(1150, 74, 100, 62, 6, 34)) + wall(800, 128, 800, 62) + tower(782, 132, 60, 88) + tower(1010, 132, 60, 88) + tower(1240, 132, 60, 88) + tower(1470, 132, 60, 88);
  let sp = '', men = ''; for (let x = 860; x < 1600; x += 21) { if (x % 230 < 40) continue; men += `M ${x - 4} 66 v -7 q 4 -6 8 0 v 7 Z M ${x} 57 a 2.6 3 0 1 1 .1 0 Z `; sp += `M ${x + 6} 66 l 2 -22 `; } o += line(sp, 1.3) + drawn(men, 'near', 0.5) + line('M 930 40 C 916 18 940 6 928 -20 M 1360 44 C 1346 22 1370 10 1358 -16', 6, 0.4, 'smoke');
  // the bank of earth and timber, and the men on it
  o += soil(186, v, 21, 'hill') + drawn('M 380 236 L 760 122 H 812 L 860 236 Z', 'edge', 1.8) + hatch('M 380 236 L 760 122 H 812 L 860 236 Z', 'h2', 0.7) + line('M 470 210 L 838 210 M 560 183 H 832 M 650 156 H 824 M 700 142 V 232 M 620 166 V 234 M 540 190 V 236 M 780 124 V 234', 1.6, 0.8);
  o += put(drawn('M -40 0 V -104 H 34 V 0 Z', 'roof', 1.8) + hatch('M -40 0 V -104 H 34 V 0 Z', 'v', 0.7) + line('M -40 -34 H 34 M -40 -70 H 34 M -40 0 L 34 -34 M -40 -34 L 34 -70 M -40 -70 L 34 -104', 2) + drawn('M -46 -104 H 40 V -112 H -46 Z', 'roof', 1.5) + drawn('M 34 -96 H 62 V -90 H 34 Z', 'edge', 1.4) + drawn('M -26 2 a 9 9 0 1 0 .1 0 Z M 22 2 a 9 9 0 1 0 .1 0 Z', 'roof', 1.6), 700, 146, 0.9);
  const m = ages(v); for (const [x, y, k] of [[470, 212, 0.66], [510, 200, 0.64], [552, 188, 0.62], [592, 176, 0.6]]) o += bearer(x, y, k, 'edge');
  // the stone-thrower, its arm drawn back
  o += put(line('M -60 -8 H 50 M -44 -8 L -8 -58 L 28 -8', 9) + line('M -60 -8 H 50 M -44 -8 L -8 -58 L 28 -8', 5, 1, 'roof') + line('M -8 -14 L -66 -52', 8) + line('M -8 -14 L -66 -52', 4.4, 1, 'edge') + drawn('M -74 -62 C -62 -66 -58 -52 -64 -46 C -74 -46 -80 -54 -74 -62 Z', 'stone', 1.5) + drawn('M -14 -8 a 9 9 0 1 0 14 0 Z', 'gold', 1.4) + drawn('M -46 8 a 11 11 0 1 0 .1 0 Z M 34 8 a 11 11 0 1 0 .1 0 Z', 'roof', 1.8), 1010, 218, 1.1);
  o += plain(1096, 236, 1.06, 'red', true) + plain(906, 234, 1.02, 'toga2') + drawn('M 1130 238 a 9 9 0 1 1 18 0 Z M 1150 238 a 9 9 0 1 1 18 0 Z M 1140 224 a 9 9 0 1 1 18 0 Z', 'stone', 1.3);
  return o + guard(440, 238, 1.1, v.year) + put(F.warrior({ ...m[2], shield: 'none', arm: 'none', cloak: 'red', stride: 0.5 }), 820, 239, 1.16) + (v.turn ? guard(1210, 234, 1, v.year, true) : '');
};
/** the bank of a great river, where the empire stops: a watchtower, a boat, and the woods on the other side */
const river: Draw = (v) => {
  let o = sky(96, v, 2); const cold = v.season === 'winter' && v.land !== 'east';
  if (v.land === 'east') o += hills(112, 30, 13, 'sand', 0.4) + grove(v, [[500, 116, 0.6], [560, 118, 0.7], [980, 116, 0.6], [1300, 118, 0.7]]); else { o += hills(104, 34, 19, 'far', 0.4); const r = series(15); for (let x = -10; x < 1610; x += 20 + r() * 16) o += fir(x, 116 + r() * 5, 0.42 + r() * 0.2, cold && r() < 0.4); }
  o += line('M 640 84 C 628 64 650 54 638 30 M 1120 84 C 1108 60 1132 48 1118 22', 6, 0.4, 'smoke') + drawn('M -10 120 C 400 112 1200 116 1610 118 V 186 H -10 Z', cold ? 'marble' : 'water', 1.4); const q = series(44); let w = ''; for (let y = 126; y < 184; y += 7) for (let x = q() * 80; x < W;) { const l = 26 + q() * 60; w += cold ? `M ${n(x)} ${y} l ${n(l * 0.4)} -2 l ${n(l * 0.6)} 3 ` : `M ${n(x)} ${y} q ${n(l / 4)} -3 ${n(l / 2)} 0 t ${n(l / 2)} 0 `; x += l + 50 + q() * 120; } o += line(w, 1, 0.55);
  o += put(drawn('M -70 -12 C -56 0 48 0 66 -14 L 60 4 C 40 10 -44 10 -60 4 Z', 'edge', 1.6) + line('M 20 -6 L 40 18 M -14 -4 L -2 20', 2.4) + F.g(F.warrior({ helm: v.land === 'east' ? 'bashlyk' : 'long', beard: true, shield: 'none', tunic: 'leaf', arm: 'none', stride: 0.2 }), 'translate(-24 -2) scale(.5)') + F.g(F.warrior({ helm: 'cap', shield: 'none', tunic: 'edge', arm: 'none', stride: 0.2 }), 'translate(16 -2) scale(.5)'), 790, 158, 1);
  // our bank: the tower with its gallery and signal, the palisade
  o += soil(184, v, 31, 'hill') + drawn(rect(1040, 60, 92, 132), 'wall', 1.8) + hatch(rect(1096, 60, 36, 132), 'h2') + hatch(rect(1040, 60, 56, 132), 'brick', 0.6) + drawn(rect(1028, 92, 116, 7), 'roof', 1.5) + line('M 1030 92 V 74 H 1142 V 92 M 1052 92 V 74 M 1074 92 V 74 M 1096 92 V 74 M 1120 92 V 74', 2.4) + drawn(poly([1024, 60], [1086, 22], [1148, 60]), 'roof', 1.6) + hatch(poly([1024, 60], [1086, 22], [1148, 60]), 'tile') + drawn(`${rect(1076, 122, 18, 22)} ${rect(1074, 158, 22, 34)}`, 'hole', 1.4) + line('M 1144 82 L 1184 66', 4) + flame(1186, 66, 1) + (v.night ? shine(1186, 54, 14, 40) : '');
  let st = ''; for (let x = 1150; x < 1610; x += 12) st += `M ${x} 200 V 162 l 4 -8 l 4 8 V 200 Z `; for (let x = -10; x < 420; x += 12) st += `M ${x} 200 V 162 l 4 -8 l 4 8 V 200 Z `; o += drawn(st, 'roof', 1) + soil(198, v, 6, 'hill');
  const folk = v.land === 'east' ? { helm: 'bashlyk' as const, tunic: 'toga2', trousers: 'red' } : { helm: 'long' as const, tunic: 'edge', trousers: 'toga2' };
  o += v.turn ? put(F.horse('roof'), 640, 232, 1) + put(F.warrior({ ...folk, beard: true, shield: 'none', arm: 'none', cloak: 'leaf', stride: 0.5 }), 700, 236, 1.1) : put(F.warrior({ ...folk, beard: true, shield: 'none', arm: 'none', cloak: 'leaf', stride: 0.5 }), 650, 236, 1.12) + put(F.warrior({ ...folk, beard: true, shield: 'none', arm: 'stand', cloak: 'near', stride: 0.4 }), 590, 232, 1.08);
  return o + (v.border ? me(v, 880, 238, 1.16, 'out').replace(/scale\(([\d.]+) /, 'scale(-$1 ') : put(F.warrior({ ...ages(v)[2], shield: 'none', arm: 'none', cloak: 'red', stride: 0.5 }), 880, 238, 1.14, true)) + guard(960, 234, 1.08, v.year, true) + guard(500, 232, 1.06, v.year);
};

export { basket, bearer, bench, bust, cypress, figure, garland, jar, kid, leafy, sack, smoke, stoolAt, table };
// ————— where the men of the ranks live: eight to a tent, or to a room in a fort —————
/** a man asleep on the ground or on a plank bed, under his cloak */
export const asleep = (x: number, y: number, k: number, c = 'toga2', flip = false): string => put(drawn('M -96 -14 H 92 L 98 0 H -100 Z', 'gold', 1.4) + line('M -84 -6 h 22 M -40 -8 h 26 M 6 -6 h 24 M 50 -8 h 22', 1, 0.7) + F.g(lying(), 'translate(-4 18)')
  + drawn('M -58 -14 C -60 -36 -34 -42 -12 -38 C 18 -34 54 -36 74 -30 C 88 -28 94 -22 94 -8 C 60 -4 20 -6 -10 -2 C -30 -2 -46 -4 -58 -14 Z', c, 1.6) + line('M -34 -37 C -30 -26 -34 -14 -38 -6 M 0 -37 C 6 -26 0 -14 -2 -4 M 36 -35 C 44 -26 38 -14 36 -5', 1.1, 0.7), x, y, k, flip);
/** a mess-mate with his armour off, and his cloak on if it is cold */
export const mate = (x: number, y: number, k: number, tunic = 'red', flip = false, cloak?: string): string => put(F.warrior({ helm: 'hair', shield: 'none', tunic, arm: 'none', cloak, stride: 0.5 }), x, y, k, flip);
/** the kit of a mess: a helmet, a sword on its belt */
export const helmet = (x: number, y: number, k: number): string => put(drawn('M -16 0 C -18 -26 16 -26 16 0 L 22 5 H -18 Z', 'stone', 1.4) + drawn('M -12 3 V 14 L -2 9 V 3 Z', 'stone', 1.2) + drawn('M -4 -20 C -4 -28 5 -28 5 -20 Z', 'gold', 1.1) + line('M -14 -4 H 15', 1), x, y, k);
export const swordOn = (x: number, y: number, k: number): string => put(line('M 0 0 C -14 10 -12 22 0 26 C 12 22 14 10 0 0', 2.2) + drawn('M -4 24 H 4 V 62 L 0 68 L -4 62 Z', 'red', 1.3) + drawn('M -7 20 H 7 V 25 H -7 Z M -2.5 10 H 2.5 V 20 H -2.5 Z', 'gold', 1.1), x, y, k);
/** his shield, in the shape of the year */
export const shieldAt = (x: number, y: number, k: number, year: number): string => put(year >= 200 || year < -20 ? drawn('M 0 -74 C 22 -72 24 -50 24 -37 C 24 -20 20 -2 0 0 C -20 -2 -24 -20 -24 -37 C -24 -50 -22 -72 0 -74 Z', 'red', 1.7) + line('M 0 -68 V -6', 2.2, 1, 'gold') + drawn('M 0 -45 a 8 8 0 1 0 .1 0 Z', 'gold', 1.4) : drawn('M -22 -74 H 22 V 0 H -22 Z', 'red', 1.7) + line('M -16 -68 H 16 V -6 H -16 Z M 0 -66 V -8 M -14 -37 H 14', 1.6, 1, 'gold') + drawn('M 0 -45 a 8 8 0 1 0 .1 0 Z', 'gold', 1.4), x, y, k);
/** the leather tent of eight men: ten feet across, and all of them in it */
const mess: Draw = (v) => {
  const skin = 'M 150 206 L 520 -8 H 1080 L 1450 206 Z';
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h2', 0.7) + drawn(skin, 'edge', 1.8) + line('M 640 -8 L 520 206 M 960 -8 L 1080 206 M 800 -8 V 40 M 250 148 H 610 M 990 148 H 1350 M 360 84 H 660 M 940 84 H 1240', 1.2, 0.65) + hatch('M 150 206 L 520 -8 H 640 L 520 206 Z', 'h1', 0.8);
  // the flap, tied back, and the next tents of the row
  o += drawn('M 690 200 L 750 34 H 850 L 910 200 Z', v.night ? 'hole' : 'low', 1.7) + (v.night ? line('M 776 70 h .1 M 806 56 h .1 M 836 82 h .1', 2.6, 1, 'glint') : '') + tentAt(770, 168, 0.6) + tentAt(838, 168, 0.6) + fill('M 692 194 L 702 168 H 898 L 908 194 V 202 H 690 Z', 'hill') + drawn('M 690 200 L 750 34 L 770 34 C 762 96 744 150 712 200 Z M 910 200 L 850 34 L 832 34 C 838 96 856 150 888 200 Z', 'edge', 1.5);
  o += drawn('M 130 200 H 1470 L 1600 214 V 244 H 0 V 214 Z', 'hill', 1.4) + line('M 800 8 V 34 M 560 212 V 10 M 1040 212 V 10', 8) + line('M 560 212 V 10 M 1040 212 V 10', 4.4, 1, 'roof') + line('M 560 36 H 1040', 5) + line('M 560 36 H 1040', 2.4, 1, 'roof');
  o += swordOn(610, 36, 0.9) + swordOn(660, 36, 0.9) + swordOn(936, 36, 0.9) + sackHung(988, 36) + shieldAt(456, 208, 0.98, v.year) + shieldAt(1150, 208, 0.98, v.year) + shieldAt(1190, 210, 0.98, v.year) + helmet(414, 200, 1) + helmet(1232, 204, 1);
  o += asleep(620, 214, 0.9, 'toga2') + asleep(990, 214, 0.9, 'near', true) + sits({ cloth: v.turn ? 'edge' : 'red', head: 'hair', arm: 'out' }, 726, 234, 1.12) + sits({ cloth: 'toga2', head: 'hair', arm: 'out' }, 880, 234, 1.12, true);
  o += drawn('M 774 236 H 836 L 830 222 H 780 Z', 'roof', 1.5) + line('M 792 227 h .1 M 806 229 h .1 M 818 226 h .1', 4.4, 1, 'marble') + asleep(470, 240, 1.06, 'roof') + mate(1040, 238, 1.04, 'red', true) + basket(1110, 238, 1.1, 'gold') + sack(1150, 240, 1);
  return o + (v.night ? lamp(960, 240, 74) : '');
};
const sackHung = (x: number, y: number): string => put(line('M 0 0 V 12', 2.2) + drawn('M -10 12 H 10 C 20 26 18 44 0 46 C -18 44 -20 26 -10 12 Z', 'toga2', 1.4) + line('M -7 14 C -10 26 -8 36 -4 42 M 6 14 C 9 26 8 36 5 42', 1, 0.7), x, y, 1);
/** two beds, one over the other, against the wall of a barrack room */
const bunks = (x: number, y: number, k: number, who: boolean, flip = false): string => put(line('M -104 0 V -128 M 104 0 V -128', 9) + line('M -104 0 V -128 M 104 0 V -128', 5, 1, 'roof') + drawn('M -108 -34 H 108 V -24 H -108 Z M -108 -100 H 108 V -90 H -108 Z', 'roof', 1.6) + F.g(asleep(0, 0, 1, 'toga2'), 'translate(0 -34)')
  + (who ? F.g(asleep(0, 0, 1, 'near'), 'translate(0 -100)') : F.g(drawn('M -92 -12 H 92 V 0 H -92 Z', 'gold', 1.3) + drawn('M 40 -28 C 56 -34 84 -32 90 -12 H 34 Z', 'near', 1.4), 'translate(0 -100)')), x, y, k, flip);
/** a room of a barrack block: a hearth, beds along the walls, the kit on its pegs, and the tiles overhead */
const barrack: Draw = (v) => {
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h2', 0.7) + drawn(rect(250, 26, 1100, 150), 'wall', 1.7) + hatch(rect(250, 26, 1100, 40), 'h1', 0.7) + fill(rect(250, 132, 1100, 44), 'roof', ' opacity=".55"') + line('M 250 132 H 1350 M 250 26 L 0 -30 M 1350 26 L 1600 -30 M 250 176 L 0 222 M 1350 176 L 1600 222', 1.4);
  let beam = ''; for (let i = -5; i <= 5; i++) beam += `M ${800 + i * 104 - 7} 26 L ${800 + i * 140 - 12} -6 H ${800 + i * 140 + 12} L ${800 + i * 104 + 7} 26 Z `; o += drawn(beam, 'roof', 1.3) + drawn(rect(240, 20, 1120, 9), 'roof', 1.4) + drawn('M 250 176 H 1350 L 1600 222 V 244 H 0 V 222 Z', 'edge', 1.4) + line('M 300 188 H 1300 M 200 206 H 1400 M 120 226 H 1480', 0.9, 0.45);
  // the hearth in the back wall, a pot on its irons, a shelf over it
  o += drawn(rect(728, 70, 144, 110), 'stone', 1.7) + hatch(rect(728, 70, 144, 110), 'brick', 0.8) + drawn('M 748 180 V 122 a 52 34 0 0 1 104 0 V 180 Z', 'hole', 1.6) + fire(800, 178, 0.92) + line('M 760 134 H 840', 2.4) + drawn('M 786 134 C 780 148 786 158 792 158 H 812 C 818 158 822 148 816 134 Z', 'near', 1.3) + drawn(rect(716, 60, 168, 11), 'roof', 1.5) + jar(744, 60, 0.6) + drawn('M 778 60 c -5 -4 -5 -11 -1 -14 h 16 c 4 3 4 10 -1 14 Z M 812 60 v -11 h 20 v 11 Z', 'toga2', 1.2) + helmet(858, 56, 0.72);
  o += windowAt(1052, 44, 54, 40, v) + line('M 520 50 H 700 M 900 50 H 1020', 4) + line('M 520 50 H 700 M 900 50 H 1020', 2, 1, 'roof') + swordOn(546, 50, 0.96) + swordOn(596, 50, 0.96) + shieldAt(660, 128, 0.92, v.year) + swordOn(926, 50, 0.96) + sackHung(976, 50);
  o += bunks(500, 222, 1.02, !v.turn) + bunks(1140, 222, 1.02, !!v.turn, true);
  o += bench(690, 238, 100, 18) + sits({ cloth: 'red', head: 'hair', arm: 'out' }, 726, 226, 1.1) + table(784, 238, 104, 34) + line('M 812 200 h .1 M 826 201 h .1 M 852 200 h .1', 4.4, 1, 'marble') + drawn('M 864 204 v -11 h 12 v 11 Z', 'edge', 1.2) + sits({ cloth: 'toga2', head: 'hair', arm: 'out' }, 934, 238, 1.1, true) + mate(1010, 238, 1.04, 'red', true, v.season === 'winter' ? 'near' : undefined);
  return o + (v.night ? lamp(630, 238, 92) : '');
};

// ————— by the water, over the roofs, and the open Field —————
/** a quiet bank: at home the Tiber with its bridge and the city over it, elsewhere a river of the country; no frontier in it */
const bank: Draw = (v) => {
  const city = v.land === 'italy' || v.land === 'greek', cold = v.season === 'winter' && v.land === 'north';
  let o = sky(92, v, 3) + hills(112, 34, 61, v.land === 'east' ? 'sand' : 'far', 0.4);
  if (city) o += row(-10, 1610, 116, 58, 34, 44); else o += grove(v, [[210, 122, 0.8], [330, 120, 1], [470, 122, 0.8], [620, 120, 0.7], [1010, 122, 0.8], [1190, 120, 1], [1370, 122, 0.9]]);
  o += drawn('M -10 118 H 1610 V 196 H -10 Z', cold ? 'marble' : 'water', 1.4); const q = series(37); let w = ''; for (let y = 126; y < 190; y += 8) for (let x = q() * 90; x < W;) { const l = 26 + q() * 60; w += `M ${n(x)} ${y} q ${n(l / 4)} -3 ${n(l / 2)} 0 t ${n(l / 2)} 0 `; x += l + 50 + q() * 110; } o += line(w, 1, 0.55);
  if (city) { let a = ''; for (let i = 0; i < 5; i++) a += `M ${1024 + i * 116} 150 V 132 a 42 34 0 0 1 84 0 V 150 Z `; o += drawn('M 990 154 V 92 C 1200 78 1400 78 1620 92 V 154 Z', 'wall', 1.7) + drawn(a, 'water', 1.4) + line('M 990 98 C 1200 84 1400 84 1620 98', 2.4) + cit({ cloth: 'toga2' }, 1180, 84, 0.3) + cit({ cloth: 'edge' }, 1310, 82, 0.3, true); }
  o += put(drawn('M -70 -12 C -56 0 48 0 66 -14 L 60 4 C 40 10 -44 10 -60 4 Z', 'roof', 1.6) + line('M 24 -6 L 46 20', 2.6) + F.g(F.citizen({ cloth: 'edge', arm: 'out' }), 'translate(-6 -2) scale(.5)'), 620, 158, 1.1);
  o += soil(188, v, 47, 'hill'); let reed = ''; for (const x0 of [430, 470, 1130, 1165, 1190]) for (let i = 0; i < 5; i++) reed += `M ${x0 + i * 5} 206 q ${i - 2} -22 ${(i - 2) * 4} -${34 + (i % 3) * 8} `; o += line(reed, 2.6) + line(reed, 1.2, 1, 'leaf');
  o += put(drawn('M -70 -12 C -56 0 48 0 66 -14 L 60 4 C 40 10 -44 10 -60 4 Z', 'edge', 1.6) + line('M -40 -8 L -30 4 M 30 -8 L 22 5', 1.6), 960, 226, 1.2) + basket(1064, 234, 1.1, 'stone') + (v.turn ? lady({ cloth: 'edge', arm: 'out' }, 560, 232, 1.02) + basket(604, 236, 1.1, 'toga') : plain(560, 232, 1.04, 'edge') + line('M 584 196 L 668 150 L 672 176', 1.8));
  return o + me(v, 780, 238, 1.12);
};
/** over the tops of the houses: tiles, a lane between two walls, and the hill beyond */
const roofs: Draw = (v) => {
  let o = sky(120, v, 5) + drawn('M 520 128 C 580 88 640 70 700 66 L 900 64 C 980 72 1040 96 1100 128 Z', 'hill', 1.4) + temple(716, 70, 150, 48, 6, 14) + row(-10, 1610, 146, 17, 46, 58);
  const top = (x: number, y: number, w: number, h: number, c = 'wall'): string => { const d = poly([x - 16, y], [x + 26, y - h], [x + w - 26, y - h], [x + w + 16, y]); return drawn(rect(x, y, w, H - y + 6), c, 1.6) + hatch(rect(x, y, w, 14), 'h2') + drawn(d, 'roof', 1.6) + hatch(d, 'tile') + line(`M ${x + 26} ${y - h} H ${x + w - 26}`, 3.4); };
  o += top(90, 172, 300, 44, 'toga2') + top(1180, 168, 330, 46, 'toga2') + top(430, 214, 330, 58) + top(836, 212, 330, 58, 'edge');
  o += fill(rect(777, 160, 42, 84), 'hole') + line('M 700 156 v -26 h 16 v 26 M 1080 154 v -24 h 16 v 24', 1.6) + smoke(708, 130, 0.5) + (v.night ? shine(930, 222, 16, 34) + drawn(rect(920, 222, 20, 16), 'sun', 1.2) : drawn(rect(920, 222, 20, 16), 'hole', 1.2));
  for (const [x, y] of [[1010, 154], [1030, 154], [640, 156]]) o += drawn(`M ${x} ${y} c -8 -6 -12 -2 -14 -8 c 6 0 10 -4 14 -4 c 4 -6 8 -4 8 0 l 4 2 l -4 1 c 0 6 -4 9 -8 9 Z`, 'stone', 1);
  return o + (v.turn ? plain(610, 190, 0.92, 'edge') : kid(900, 188, 1, 'edge', true)) + me(v, 700, 192, 0.94);
};
/** the open Field: grass, a turning post, horses being ridden, and no voting pens */
const mars: Draw = (v) => {
  let o = sky(112, v, 6) + hills(128, 30, 67, 'far', 0.4) + row(980, 1610, 132, 23, 40, 40) + drawn(rect(-10, 126, 1620, 12), 'water', 1.1) + soil(136, v, 33, 'hill') + grove(v, [[260, 150, 1.3], [350, 146, 1], [1270, 150, 1.2], [1390, 156, 1.5]]);
  o += line('M 470 176 C 700 150 940 150 1130 178 M 400 232 C 700 196 960 196 1220 232', 1.4, 0.5) + drawn(rect(1088, 92, 10, 84), 'marble', 1.5) + drawn('M 1084 92 L 1093 74 L 1102 92 Z', 'gold', 1.3);
  o += put(F.horse('roof'), 560, 172, 0.7) + put(F.horse('edge'), 690, 168, 0.66) + kid(880, 170, 0.8, 'toga2') + kid(930, 172, 0.8, 'edge') + cit({ cloth: 'toga', arm: 'fold' }, 1150, 184, 0.76, true) + cit({ cloth: 'toga2', arm: 'out' }, 1190, 186, 0.76, true);
  return o + (v.turn ? kid(620, 234, 1.2, 'edge') + kid(980, 236, 1.2, 'toga2', true) : put(F.horse('gold'), 930, 236, 1.05, true) + plain(1010, 236, 1.02, 'edge', true)) + me(v, 780, 238, 1.12);
};

export const MORE: Partial<Record<PlaceId, Draw>> = { bank, roofs, mars, morning, loom, library, desk, kitchen, chamber, summer, doorstep, tavern, wedding, rostra, basilica, steps, comitium, mess, barrack, portico, cloakroom, runners, docks, yard, highway, watchfires, field, siege, river };
