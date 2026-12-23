// The first picture of a life that begins at sixteen (R598): the morning on which he puts on his father's toga. The hall of
// the house, with the sun coming down through the roof on to him, everybody there to see what he looks like, and either the
// man with the present or the empty chair; or the one room up four flights, with the neighbours in it and Rome in the
// window. The light, the smoke and the pigeons move (moments.css .tg-*). The words are engine/togaDay.ts.
import { drawn, fill, hatch, house, line, n, poly, rect, series, temple } from './titleScene';
import * as F from './stageFigures';
import { Cast, H, W } from './stageKit';
import { column } from './stageArt';
import type { StageView } from '../engine/stage';

/** motes in a shaft of light */
const motes = (x0: number, x1: number, y0: number, y1: number, seed: number): string => { const r = series(seed); return [0, 1, 2].map((k) => { let d = ''; for (let i = 0; i < 16; i++) d += `M ${n(x0 + r() * (x1 - x0))} ${n(y0 + r() * (y1 - y0))} h .1 `; return `<g class="tg-mote tg-mote${k}">${line(d, 3.2, 1, 'marble')}</g>`; }).join(''); };
const wisp = (x: number, y: number, h: number): string => `<g class="ts-smoke">${line(`M ${x} ${y} C ${x - 12} ${y - h * 0.3} ${x + 14} ${y - h * 0.5} ${x} ${y - h * 0.72} C ${x - 9} ${y - h * 0.86} ${x + 7} ${y - h * 0.95} ${x + 2} ${y - h}`, 2.4, 0.8, 'smoke')}</g>`;
const mask = (x: number, y: number): string => drawn(rect(x - 30, y - 42, 60, 86), 'roof', 1.6) + drawn(poly([x - 36, y - 42], [x, y - 62], [x + 36, y - 42]), 'roof', 1.5) + drawn(rect(x - 23, y - 34, 46, 70), 'hole', 1.2) + drawn(`M ${x - 15} ${y - 12} C ${x - 15} ${y - 30} ${x + 15} ${y - 30} ${x + 15} ${y - 12} C ${x + 17} ${y + 12} ${x + 8} ${y + 28} ${x} ${y + 28} C ${x - 8} ${y + 28} ${x - 17} ${y + 12} ${x - 15} ${y - 12} Z`, 'glint', 1.4) + line(`M ${x - 9} ${y - 7} h 6 M ${x + 4} ${y - 7} h 6 M ${x} ${y - 5} v 11 M ${x - 5} ${y + 15} h 10`, 1.5);
const chair = (x: number, y: number, k: number): string => F.g(drawn('M -26 -44 H 26 V -36 H -26 Z', 'roof', 1.7) + drawn('M -26 -36 C -34 -18 -36 -8 -34 0 H -26 C -26 -14 -20 -26 -14 -36 Z M 26 -36 C 34 -18 36 -8 34 0 H 26 C 26 -14 20 -26 14 -36 Z', 'roof', 1.7) + drawn('M -24 -44 C -28 -70 -34 -86 -40 -96 H 40 C 34 -86 28 -70 24 -44 Z', 'roof', 1.7) + line('M -30 -88 H 30 M -24 -58 H 24 M -12 -90 L -9 -46 M 12 -90 L 9 -46', 1.2) + drawn('M -24 -52 H 24 V -44 H -24 Z', 'red', 1.4), `translate(${x} ${y}) scale(${k})`);

/** He holds his arm out, and somebody is at the last pin. */
const dressing = (v: StageView, c: Cast, x: number, y: number, k: number): string =>
  c.must('mum', () => (v.look.mother ? F.woman({ cloth: 'roof', arm: 'out', head: 'knot' }) : F.woman({ cloth: 'edge', arm: 'out' })), x - 60, y - 2, k * 0.98) + c.mine('you', (own, d) => F.citizen({ arm: 'down', ...d, ...own }), x, y, k);
const FOLK: (() => string)[] = [() => F.citizen({ cloth: 'toga', arm: 'fold' }), () => F.citizen({ cloth: 'toga2', head: 'bald' }), () => F.citizen({ cloth: 'edge', arm: 'fold', beard: true }), () => F.citizen({ cloth: 'toga2', arm: 'down' }), () => F.citizen({ cloth: 'toga', arm: 'carry', head: 'bald' }), () => F.citizen({ cloth: 'hill', arm: 'fold' })];

/** The hall. `act` is 'gift' when the enemy's man has come, and the row of the dead looks on if the house has any. */
export function togaHall(v: StageView, c: Cast): string {
  const noble = v.look.rite === 'noble', r = series(598);
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h2') + drawn(rect(260, 26, 1080, 374), 'wall', 1.8) + fill(rect(260, 258, 1080, 142), 'red', ' opacity=".62"') + line('M 260 258 H 1340 M 260 266 H 1340 M 260 48 H 1340 M 260 26 L 0 -60 M 1340 26 L 1600 -60 M 260 400 L 0 506 M 1340 400 L 1600 506', 1.6);
  // the garden behind, through the open end of the hall
  o += drawn(rect(676, 96, 248, 304), 'low', 1.8) + `<g class="ts-birds tg-birds">${line('M 720 150 q 7 -8 12 0 q 6 -8 13 0 M 752 164 q 5 -6 9 0 q 5 -6 10 0', 2)}</g>` + drawn('M 676 330 C 720 316 860 316 924 330 V 400 H 676 Z', 'leaf', 1.3) + [706, 756, 846, 894].map((x, i) => drawn(`M ${x} 344 C ${x - 15} 300 ${x - 9} 236 ${x} 204 C ${x + 9} 236 ${x + 15} 300 ${x} 344 Z`, i % 2 ? 'leaf' : 'hill', 1.4)).join('') + drawn('M 790 400 V 352 H 812 V 400 Z', 'marble', 1.3) + drawn('M 776 352 H 826 L 820 342 H 782 Z', 'marble', 1.3) + drawn(rect(662, 82, 276, 16), 'marble', 1.6) + drawn('M 676 98 C 704 160 700 270 684 330 L 676 330 Z M 924 98 C 896 160 900 270 916 330 L 924 330 Z', 'red', 1.5);
  if (noble) for (const x of [452, 544, 1056, 1148]) o += mask(x, 172);
  else for (const x of [498, 1102]) o += drawn(rect(x - 86, 106, 172, 122), 'edge', 1.5) + drawn(rect(x - 74, 118, 148, 98), 'low', 1.1) + temple(x - 30, 210, 60, 50, 4, 14) + line(`M ${x - 70} 206 H ${x + 70}`, 1.2);
  for (const x of [390, 630, 970, 1210]) o += column(x, 404, 40, 356);
  const fl = 'M 260 400 H 1340 L 1600 506 V 620 H 0 V 506 Z'; o += drawn(fl, 'stone', 1.5);
  let m = ''; for (let i = -11; i <= 11; i++) m += `M ${800 + i * 50} 400 L ${800 + i * 112} 620 `; for (const y of [420, 448, 488, 544]) m += `M ${n(260 - (y - 400) * 2.45)} ${y} H ${n(1340 + (y - 400) * 2.45)} `; o += line(m, 0.9, 0.4);
  // the little house of the gods, with something burning before it
  o += drawn(rect(1262, 236, 68, 160), 'marble', 1.6) + drawn(poly([1252, 238], [1296, 204], [1340, 238]), 'marble', 1.6) + drawn(rect(1274, 250, 44, 62), 'red', 1.2) + c.put('lar', () => F.citizen({ cloth: 'gold', arm: 'up' }), 1296, 312, 0.5) + drawn('M 1280 332 H 1312 L 1306 346 H 1286 Z', 'gold', 1.3) + wisp(1296, 330, 150);
  // those who have come to look: two crowds at the sides, talking, and turned to him
  const n0 = noble ? 11 : 6;
  for (let i = 0; i < n0; i++) { const x = 324 + i * 31, y = 432 + (i % 3) * 12; o += c.put(`f${i % 6}`, FOLK[i % 6], x, y, 0.98 + (i % 3) * 0.05, false) + c.put(`f${(i + 2) % 6}`, FOLK[(i + 2) % 6], 1282 - i * 31, y + 4, 0.98 + (i % 3) * 0.05, true); }
  for (let i = 0; i < (noble ? 5 : 3); i++) o += c.put(`f${(i + 3) % 6}`, FOLK[(i + 3) % 6], 120 + i * 78 + r() * 12, 540 + (i % 2) * 18, 1.42) + c.put(`f${(i + 1) % 6}`, FOLK[(i + 1) % 6], 1490 - i * 78 - r() * 12, 540 + (i % 2) * 18, 1.42, true);
  // the sun comes in through the roof
  const beam = 'M 690 0 H 910 L 1010 600 H 610 Z';
  o += `<path class="tg-beam" d="${beam}" fill="var(--ts-marble)" opacity=".34"/>` + drawn('M 660 0 H 940 L 912 28 H 688 Z', 'low', 1.6) + drawn('M 610 592 C 610 562 1010 562 1010 592 C 1010 614 610 614 610 592 Z', 'marble', 1.1);
  if (v.look.act === 'gift') o += c.must('gift', () => F.citizen({ cloth: 'edge', arm: 'carry', head: 'bald' }) + drawn(rect(10, -98, 26, 14), 'glint', 1.3) + line('M 10 -91 H 36', 1), 1000, 588, 1.6, true);
  else o += chair(1060, 566, 1.3), c.box(1000, 440, 1120, 570);
  return o + motes(640, 980, 60, 560, 61) + dressing(v, c, 806, 594, 1.82);
}

/** One room, up four flights: everybody who has ever borrowed his father's ladder, and the city in the window. */
export function togaRoom(v: StageView, c: Cast): string {
  const r = series(599);
  let o = fill(rect(0, 0, W, H), 'shade') + drawn(poly([330, 90], [800, 14], [1270, 90], [1270, 404], [330, 404]), 'wall', 1.8) + hatch(poly([330, 90], [800, 14], [1270, 90], [1270, 404], [330, 404]), 'h1', 0.35) + drawn(poly([0, 140], [330, 90], [330, 404], [0, 520]), 'edge', 1.6) + hatch(poly([0, 140], [330, 90], [330, 404], [0, 520]), 'h2') + drawn(poly([1600, 140], [1270, 90], [1270, 404], [1600, 520]), 'edge', 1.6);
  // rafters
  o += drawn(poly([0, 0], [1600, 0], [1600, 128], [1270, 80], [800, 4], [330, 80], [0, 128]), 'roof', 1.6) + line('M 0 60 L 330 80 M 1600 60 L 1270 80 M 160 0 L 420 66 M 420 0 L 560 44 M 1440 0 L 1180 66 M 1180 0 L 1040 44', 6) + line('M 0 60 L 330 80 M 1600 60 L 1270 80 M 160 0 L 420 66 M 420 0 L 560 44 M 1440 0 L 1180 66 M 1180 0 L 1040 44', 3, 1, 'edge');
  // the window: roofs down to the Forum, a temple, and pigeons
  o += drawn(rect(620, 96, 360, 214), 'low', 1.8) + '<g class="st-drift">' + drawn('M 660 142 C 690 128 760 128 800 138 C 840 130 900 134 930 146 C 880 150 700 150 660 142 Z', 'cloud', 0.8) + '</g>' + temple(740, 236, 120, 86, 6, 40);
  for (let x = 622; x < 940;) { const w = 34 + r() * 24, b = house(x, 310, w, 34 + r() * 52, r); o += b.still + fill(b.lamp || 'M 0 0', 'hole'); x += w * 1.24; }
  o += `<g class="ts-birds tg-birds">${line('M 650 220 q 8 -9 14 0 q 7 -9 15 0 M 690 238 q 6 -7 11 0 q 6 -7 12 0 M 668 252 q 5 -6 9 0 q 5 -6 10 0', 2.2)}</g>`;
  o += fill('M 608 84 H 992 V 322 H 608 Z M 620 96 V 310 H 980 V 96 Z', 'roof', ' fill-rule="evenodd"') + line('M 608 84 H 992 V 322 H 608 Z M 620 96 H 980 V 310 H 620 Z', 1.6) + drawn(rect(596, 310, 408, 14), 'roof', 1.5) + drawn(poly([620, 96], [560, 112], [560, 326], [620, 310]), 'roof', 1.6) + drawn(poly([980, 96], [1040, 112], [1040, 326], [980, 310]), 'roof', 1.6);
  // what he left: a jar on a shelf, a cloak on a nail, a bed rolled up
  o += drawn(rect(380, 214, 130, 10), 'roof', 1.5) + drawn('M 420 214 C 404 196 408 172 426 168 V 158 H 446 V 168 C 464 172 468 196 452 214 Z', 'red', 1.5) + drawn('M 480 214 V 194 H 500 V 214 Z', 'sand', 1.2) + line('M 1140 150 v 8', 4) + drawn('M 1126 158 H 1154 C 1164 210 1168 262 1160 300 H 1116 C 1110 260 1116 206 1126 158 Z', 'edge', 1.5);
  o += drawn('M 330 404 H 1270 L 1600 520 V 620 H 0 V 520 Z', 'sand', 1.5); let m = ''; for (let i = -10; i <= 10; i++) m += `M ${800 + i * 46} 404 L ${800 + i * 108} 620 `; o += line(m, 1.2, 0.5);
  o += drawn('M 1170 508 H 1390 V 522 H 1170 Z', 'roof', 1.6) + line('M 1190 522 V 590 M 1370 522 V 590', 7) + drawn('M 1230 508 C 1230 486 1276 486 1276 508 Z', 'sand', 1.3) + drawn('M 1310 508 L 1316 488 H 1342 L 1348 508 Z', 'red', 1.3);
  const near: (() => string)[] = [() => F.woman({ cloth: 'edge' }), () => F.citizen({ cloth: 'toga2', arm: 'fold', head: 'felt' }), () => F.woman({ cloth: 'hill', head: 'knot', arm: 'out' }), () => F.citizen({ cloth: 'edge', arm: 'fold', beard: true, head: 'bald' })];
  for (let i = 0; i < 5; i++) o += c.put(`n${i % 4}`, near[i % 4], 356 + i * 58, 448 + (i % 2) * 14, 1.14) + c.put(`n${(i + 1) % 4}`, near[(i + 1) % 4], 1236 - i * 56, 446 + (i % 2) * 14, 1.14, true);
  o += c.put('n0', near[0], 250, 560, 1.5) + c.put('n3', near[3], 340, 580, 1.54) + c.put('kid', () => F.warrior({ helm: 'hair', shield: 'none', tunic: 'toga2', arm: 'none', stride: 0.3 }), 430, 584, 1.02) + c.put('n2', near[2], 1450, 576, 1.52, true);
  // the baker, with flour to the elbows
  o += c.must('baker', () => F.warrior({ helm: 'bare', shield: 'none', tunic: 'marble', arm: 'none', stride: 0.2, beard: true }) + F.limb([[4, -72], [16, -66], [30, -70]], 4.8, 'skin'), 1010, 590, 1.62, true);
  o += '<path class="tg-beam" d="M 640 110 H 960 L 1080 600 H 560 Z" fill="var(--ts-marble)" opacity=".3"/>';
  return o + motes(600, 1000, 130, 560, 62) + dressing(v, c, 806, 594, 1.82);
}
