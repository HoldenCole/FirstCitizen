// Plates for an exile (engine/vitae.ts ruina, engine/versurae.ts ver_damno, engine/exReditus.ts): the hall while it is being
// emptied, a dinner laid for nine, the gate before it is light, and the same gate on the day he comes back. Only those who
// are there are drawn: his own people from the house as it stands, the guest if one came, the man across the street.
import { drawn, fill, hatch, house, line, n, poly, rect, series, cloud } from './titleScene';
import * as F from './stageFigures';
import { type Cast, H, hills, shine, sky, tower, W, wall } from './stageKit';
import { column, crowdFront, paving } from './stageArt';
import type { StageView } from '../engine/stage';

/** the people of his house, standing together: x is where the wife stands, the children nearer to him */
function folk(v: StageView, c: Cast, x: number, y: number, k: number, flip: boolean, dir = 1): string {
  const l = v.look; let o = '';
  if (l.mother) o += c.put('mother', () => F.woman({ cloth: 'edge', head: 'veil' }), x + 64 * dir, y - 8, k * 0.94, flip);
  if (l.wife) o += c.wife('wife', () => F.woman({ cloth: 'roof', head: 'long' }), x, y, k, flip);
  for (let i = 0; i < Math.max(0, l.children ?? 0); i++) o += c.put(`kid${i}`, () => F.warrior({ helm: 'hair', shield: 'none', tunic: i % 2 ? 'toga2' : 'toga', arm: 'none', stride: 0.3 }), x - (46 + i * 34) * dir, y + 10, k * (0.74 - i * 0.09), flip);
  return o;
}
const wheel = (x: number, y: number, r: number): string => { let d = ''; for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; d += `M ${n(x - Math.cos(a) * r)} ${n(y - Math.sin(a) * r)} L ${n(x + Math.cos(a) * r)} ${n(y + Math.sin(a) * r)} `; } return drawn(`M ${x - r} ${y} a ${r} ${r} 0 1 0 ${r * 2} 0 a ${r} ${r} 0 1 0 ${-r * 2} 0 Z`, 'roof', 2) + drawn(`M ${x - r + 6} ${y} a ${r - 6} ${r - 6} 0 1 0 ${r * 2 - 12} 0 a ${r - 6} ${r - 6} 0 1 0 ${-r * 2 + 12} 0 Z`, 'shade', 1.4) + line(d, 3, 1, 'roof'); };
/** One cart, with a bed on it, and a ham. */
const cart = (x: number, y: number, k: number): string => F.g(
  drawn(rect(-86, -62, 172, 26), 'roof', 1.8) + line('M 86 -48 H 150', 5) + line('M 86 -48 H 150', 2.6, 1, 'roof')
  + drawn('M -78 -62 V -92 H 60 V -62 Z', 'edge', 1.7) + line('M -78 -76 H 60', 1.2) + line('M -84 -62 V -108 M 66 -62 V -100', 5) + line('M -84 -62 V -108 M 66 -62 V -100', 2.4, 1, 'roof')
  + drawn(rect(-62, -114, 52, 22), 'marble', 1.5) + line('M -62 -103 H -10 M -36 -114 V -92', 1.1) + drawn('M 6 -92 C 2 -112 26 -118 34 -106 C 42 -104 44 -96 40 -92 Z', 'skin', 1.5) + drawn(rect(44, -40, 10, 18), 'marble', 1)
  + wheel(-46, -24, 24) + wheel(46, -24, 24), `translate(${x} ${y}) scale(${k})`);

/** The hall, with pale places on the wall where something hung. */
export function packing(v: StageView, c: Cast): string {
  const noble = v.look.rite === 'noble';
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h1', 0.7) + drawn(rect(220, 30, 1160, 380), 'wall', 1.8) + fill(rect(220, 276, 1160, 134), 'red', ' opacity=".5"') + line('M 220 276 H 1380 M 220 284 H 1380 M 220 52 H 1380', 1.4);
  for (const [x, y, w, h] of [[300, 96, 110, 130], [450, 110, 90, 90], [1150, 96, 130, 120]]) o += fill(rect(x, y, w, h), 'low', ' opacity=".8"') + line(`M ${x} ${y} h ${w} v ${h} h ${-w} Z`, 1, 0.4) + line(`M ${x + w / 2} ${y - 12} v 8`, 3);
  // the street door, wide open, and the cart in the light
  o += drawn(rect(610, 86, 400, 326), 'marble', 1.8) + fill(rect(632, 106, 356, 306), 'low') + drawn(rect(632, 330, 356, 82), 'stone', 1.2);
  const r = series(707); for (let x = 640; x < 980;) { const w = 54 + r() * 30, q = house(x + w * 0.3, 330, w, 70 + r() * 60, r); o += q.still; x += w * 1.15; }
  o += cart(800, 420, 1.06) + c.put('mule', () => F.horse('edge'), 954, 420, 0.94, true);
  for (const x of [560, 1060]) o += column(x, 414, 44, 372);
  const fl = 'M 220 410 H 1380 L 1600 520 V 620 H 0 V 520 Z'; o += drawn(fl, 'stone', 1.5); let m = ''; for (let i = -11; i <= 11; i++) m += `M ${800 + i * 54} 410 L ${800 + i * 116} 620 `; for (const y of [430, 460, 502, 560]) m += `M 0 ${y} H 1600 `; o += line(m, 0.9, 0.35);
  // the cupboard of the ancestors, open; chests; straw
  if (noble) o += drawn(rect(300, 250, 190, 180), 'roof', 1.8) + fill(rect(312, 262, 166, 156), 'hole') + [340, 394, 448].map((x) => drawn(`M ${x - 15} 330 C ${x - 18} 296 ${x + 18} 296 ${x + 15} 330 C ${x + 10} 350 ${x - 10} 350 ${x - 15} 330 Z`, 'gold', 1.5) + line(`M ${x - 7} 320 h 4 M ${x + 4} 320 h 4 M ${x - 4} 336 h 8`, 1.6)).join('');
  const chest = (x: number, y: number, k: number): string => F.g(drawn(rect(-52, -44, 104, 44), 'roof', 1.8) + drawn(poly([-52, -44], [-62, -84], [42, -84], [52, -44]), 'roof', 1.7) + drawn('M -44 -44 C -30 -62 -10 -52 4 -58 C 20 -64 34 -54 44 -44 Z', 'marble', 1.4), `translate(${x} ${y}) scale(${k})`);
  o += chest(1200, 500, 1.2) + chest(300, 540, 1.3) + line('M 640 560 l 30 -8 M 660 572 l 34 4 M 700 556 l 20 -14 M 720 580 l 36 -6 M 610 576 l 22 6', 2.4, 1, 'gold');
  o += c.put('carry1', () => F.warrior({ helm: 'hair', shield: 'none', tunic: 'edge', arm: 'none', stride: 0.7 }) + drawn(rect(4, -86, 40, 26), 'marble', 1.5), 500, 520, 1.34) + c.put('carry2', () => F.warrior({ helm: 'hair', shield: 'none', tunic: 'toga2', arm: 'none', stride: 0.7, beard: true }) + drawn('M 0 -96 h 44 v 12 h -44 Z M 6 -84 v 26 M 38 -84 v 26', 'roof', 1.6), 1080, 490, 1.2, true);
  o += c.put('steward', () => F.citizen({ arm: 'carry', cloth: 'edge', head: 'bald' }) + drawn(rect(10, -100, 18, 24), 'marble', 1.4), 910, 566, 1.56, true) + c.mine('you', (own, d) => F.citizen({ arm: 'fold', cloth: 'toga', ...d, ...own }), 760, 588, 1.76);
  c.box(560, 300, 1130, 596);
  return o + folk(v, c, 1210, 594, 1.44, true);
}

/** Three couches for nine, and who is on them. `late`: the same room when the lamps have been filled again. */
export function lastDinner(v: StageView, c: Cast): string {
  const guest = v.us.length > 1, over = v.them.length > 0;
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h2') + drawn(rect(200, 20, 1200, 360), 'wall', 1.8) + fill(rect(200, 240, 1200, 140), 'red', ' opacity=".6"') + line('M 200 240 H 1400 M 200 248 H 1400 M 200 44 H 1400', 1.4) + hatch(rect(200, 20, 1200, 360), 'h1', 0.4);
  // the door on the street, and the other side of it
  o += drawn(rect(1090, 78, 210, 304), 'marble', 1.8) + fill(rect(1106, 94, 178, 288), 'hole') + drawn(rect(1106, 330, 178, 52), 'far', 1);
  if (over) o += c.put('across', () => F.citizen({ arm: 'fold', cloth: 'hill' }), 1196, 376, 1.02, true);
  o += drawn('M 200 380 H 1400 L 1600 500 V 620 H 0 V 500 Z', 'stone', 1.5);
  const lamp = (x: number, y: number): string => line(`M ${x} ${y} V ${y - 190} M ${x - 24} ${y} L ${x} ${y - 14} L ${x + 24} ${y}`, 5) + line(`M ${x} ${y} V ${y - 190}`, 2.4, 1, 'gold') + shine(x, y - 206, 16, 46) + fill(`M ${x} ${y - 190} c -9 -9 -3 -17 1 -28 c 4 10 10 17 -1 28 Z`, 'sun');
  o += lamp(420, 420) + lamp(1010, 420);
  /** a couch with its three cushions */
  const couch = (x: number, y: number, k: number): string => F.g(line('M -150 0 V -34 M 150 0 V -34', 8) + line('M -150 0 V -34 M 150 0 V -34', 4.4, 1, 'gold') + drawn(rect(-166, -56, 332, 26), 'edge', 1.8) + line('M -166 -43 H 166', 1.1) + drawn('M -166 -56 C -178 -92 -160 -96 -150 -86 V -56 Z', 'gold', 1.6) + [-104, 0, 104].map((d) => drawn(`M ${d - 36} -56 C ${d - 42} -76 ${d + 42} -76 ${d + 36} -56 Z`, 'red', 1.5)).join(''), `translate(${x} ${y}) scale(${k})`);
  o += couch(720, 442, 1.0) + couch(420, 552, 1.24) + couch(1060, 556, 1.24);
  // the table, and a great deal of fish
  const fish = (x: number, y: number, k: number): string => F.g(drawn('M -34 0 C -20 -12 12 -12 26 0 L 40 -9 V 9 L 26 0 C 12 12 -20 12 -34 0 Z', 'glint', 1.4) + line('M -26 -2 h .1', 4), `translate(${x} ${y}) scale(${k})`);
  o += drawn('M 604 512 C 604 494 836 494 836 512 C 836 530 604 530 604 512 Z', 'roof', 1.8) + line('M 640 526 L 628 586 M 800 526 L 812 586 M 720 528 V 592', 6) + fish(668, 508, 0.9) + fish(734, 504, 0.9) + fish(780, 514, 0.8) + drawn('M 700 520 h 30 v -8 h -30 Z', 'marble', 1.2);
  o += c.mine('you', (own, d) => F.seated({ arm: 'fold', cloth: 'toga', ...d, ...own }), 700, 440, 1.52);
  if (v.look.wife) o += c.wife('wife', () => F.woman({ cloth: 'roof', head: 'long' }), 860, 470, 1.36, true);
  if (guest) o += c.put('guest', () => F.citizen({ arm: 'carry', cloth: 'toga2' }) + drawn('M 6 -84 h 34 l -5 22 h -24 Z', 'gold', 1.5) + line('M 8 -84 C 14 -104 32 -104 38 -84', 2.2), 930, 566, 1.64, true);
  o += c.put('boy', () => F.warrior({ helm: 'hair', shield: 'none', tunic: 'toga2', arm: 'none', stride: 0.2 }), 500, 474, 1.1);
  c.box(560, 250, 1130, 596);
  return o;
}

/** The gate. He goes out by it before it is light, or comes in by it on a morning when it is known that he is coming. */
export function exileGate(v: StageView, c: Cast): string {
  const home = v.look.set === 'gatein', r = series(home ? 708 : 709), guest = v.us.length > 1;
  let o = home ? sky(306, [330, 110, 48]) + cloud(620, 80, 300, 22) + cloud(1260, 70, 220, 16) : sky(306, [250, 292, 40], true);
  o += hills(310, 50, 5, 'far', 0.4);
  if (home) for (let x = 1130; x < 1640;) { const w = 60 + r() * 40, q = house(x + w * 0.3, 260, w, 60 + r() * 60, r); o += q.still; x += w * 1.12; }
  o += wall(880, 392, 720, 176) + tower(850, 396, 92, 250) + tower(1236, 396, 92, 250);
  o += drawn('M 926 396 V 170 H 1252 V 396 H 1190 V 296 C 1186 214 992 214 988 296 V 396 Z', 'wall', 1.8) + hatch('M 926 396 V 170 H 1252 V 396 H 1190 V 296 C 1186 214 992 214 988 296 V 396 Z', 'brick', 0.7) + fill('M 988 396 V 296 C 992 214 1186 214 1190 296 V 396 Z', home ? 'low' : 'hole') + drawn(rect(916, 156, 346, 18), 'marble', 1.6);
  o += paving(390);
  if (home) {
    // tombs by the road, and people who have come out as far as the tombs
    for (const [x, h] of [[70, 90], [180, 64], [300, 80]]) o += drawn(rect(x - 34, 396 - h, 68, h), 'marble', 1.6) + drawn(poly([x - 42, 396 - h], [x, 372 - h], [x + 42, 396 - h]), 'marble', 1.6) + line(`M ${x - 20} ${420 - h} h 40 M ${x - 20} ${430 - h} h 34`, 1.2, 0.7);
    for (let i = 0; i < 26; i++) { const id = i % 6; o += c.put(`w${id}`, () => (id === 4 ? F.woman({ cloth: 'toga2', arm: 'up' }) : F.citizen({ cloth: ['toga', 'edge', 'toga2', 'hill', '', 'toga'][id], arm: id % 2 ? 'up' : 'out', head: id === 3 ? 'bald' : 'bare' })), 900 + i * 27 + r() * 8, 436 + (i % 3) * 16, 0.98 + (i % 3) * 0.06, true); }
    o += c.put('mule', () => F.horse('edge'), 520, 560, 1.36) + cart(350, 576, 1.24);
    o += c.mine('you', (own, d) => F.citizen({ arm: 'out', cloth: 'toga', ...d, ...own }), 720, 584, 1.76);
    if (guest) o += c.put('guest', () => F.citizen({ arm: 'out', cloth: 'toga2' }), 852, 580, 1.68, true);
    c.box(640, 300, 1200, 596);
    return o + folk(v, c, 960, 588, 1.5, true) + crowdFront(c, 664, 1.5, 74, 1130, W, 9);
  }
  for (let x = -60; x < 850;) { const w = 80 + r() * 50, q = house(x + w * 0.3, 396, w, 110 + r() * 90, r); o += q.still + (r() < 0.25 ? q.lamp : ''); x += w * 1.14; }
  // the cart has gone ahead; the guard has a lantern, and the drain drips
  o += cart(1090, 430, 0.86) + line('M 1002 250 V 300 M 1002 316 v 8 M 1002 344 v 6 M 1002 372 v 6', 2, 0.8, 'glint');
  o += c.put('guard', () => F.warrior({ helm: 'imperial', shield: 'none', arm: 'stand', stride: 0.2, cloak: 'edge' }), 960, 520, 1.36) + shine(1006, 462, 12, 38) + drawn(rect(998, 448, 16, 24), 'sun', 1.6);
  o += c.mine('you', (own, d) => F.citizen({ arm: 'down', cloth: 'edge', ...d, ...own }), 800, 586, 1.76, true);
  if (guest) o += c.put('guest', () => F.citizen({ arm: 'fold', cloth: 'toga2' }), 430, 572, 1.5);
  c.box(520, 300, 1130, 596);
  return o + folk(v, c, 640, 590, 1.56, false, -1);
}
