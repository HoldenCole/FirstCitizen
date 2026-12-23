// Three plates for the end of a head of the house (R588): his bed, with those who stand at it; the house when the news of a
// sudden death comes to it at dusk; and the hall of a house that has no one left. The same sheet, cast and line as
// ui/stageArt.ts; night scenes, lit by lamps. All that matters stands between x 380 and 1220, which a phone shows.
import { drawn, fill, hatch, line, n, poly, rect, series } from './titleScene';
import * as F from './stageFigures';
import { Cast, H, shine, W } from './stageKit';
import { column } from './stageArt';
import type { BedFigure, StageView } from '../engine/stage';

/** a stand with a lamp on it, burning or out */
const lamp = (x: number, y: number, h: number, lit = true): string => (lit ? shine(x, y - h - 14, 22, 62) : '') + line(`M ${x} ${y} V ${y - h} M ${x - 16} ${y + 2} L ${x} ${y - 12} L ${x + 16} ${y + 2} M ${x - 13} ${y - h} H ${x + 13}`, 5) + line(`M ${x} ${y} V ${y - h}`, 2.2, 1, 'gold')
  + (lit ? drawn(`M ${x} ${y - h - 4} c -9 -10 -2 -18 0 -28 c 3 10 10 18 0 28 Z`, 'lamp', 1.1) : line(`M ${x} ${y - h - 4} C ${x - 12} ${y - h - 30} ${x + 14} ${y - h - 46} ${x} ${y - h - 78} C ${x - 8} ${y - h - 96} ${x + 8} ${y - h - 108} ${x + 2} ${y - h - 126}`, 2, 0.7, 'smoke'));
/** a cupboard of the atrium with the wax face of an ancestor in it */
const mask = (x: number, y: number, k = 1): string => F.g(drawn(rect(-30, -44, 68, 92), 'roof', 1.6) + drawn(poly([-36, -44], [4, -64], [44, -44]), 'roof', 1.5) + drawn(rect(-23, -36, 54, 76), 'hole', 1.2)
  + drawn('M -11 -14 C -11 -32 20 -32 20 -14 C 22 12 13 30 4.5 30 C -4 30 -13 12 -11 -14 Z', 'glint', 1.4) + line('M -5 -8 h 6 M 8 -8 h 6 M 4 -6 v 11 M 0 16 h 9 M -8 -18 C -4 -24 12 -24 17 -18', 1.5) + drawn('M -24 56 H 32 V 64 H -24 Z', 'marble', 1.1) + line('M -16 60 H 24', 1), `translate(${n(x)} ${n(y)}) scale(${k})`);
/** where there are no masks: an urn in a niche */
const urn = (x: number, y: number, k = 1): string => F.g(drawn('M -30 48 V -14 a 34 34 0 0 1 68 0 V 48 Z', 'hole', 1.5) + drawn('M -8 -14 H 16 L 14 -6 C 30 4 26 30 12 42 H -4 C -18 30 -22 4 -6 -6 Z', 'marble', 1.4) + line('M -12 12 H 20 M -10 20 H 18', 1.1), `translate(${n(x)} ${n(y)}) scale(${k})`);

/** The hall: a wall painted red below, the opening in its roof with the night in it, a door at the back. */
function atrium(stars: boolean, dusk = false): string {
  const r = series(606);
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h2') + drawn(rect(300, 40, 1000, 370), 'wall', 1.8) + fill(rect(300, 262, 1000, 148), 'roof', ' opacity=".6"') + line('M 300 262 H 1300 M 300 270 H 1300 M 300 60 H 1300 M 300 40 L 0 -40 M 1300 40 L 1600 -40 M 300 410 L 0 520 M 1300 410 L 1600 520', 1.5);
  o += drawn('M 640 0 H 960 L 910 52 H 690 Z', 'low', 1.6) + (dusk ? fill('M 640 0 H 960 L 910 52 H 690 Z', 'lamp', ' opacity=".25"') : '') + line('M 640 0 L 690 52 M 960 0 L 910 52', 2);
  if (stars) { let st = ''; for (let i = 0; i < 12; i++) st += `M ${n(690 + r() * 220)} ${n(4 + r() * 38)} h .1 `; o += line(st, 2.6, 0.9, 'glint'); }
  const fl = 'M 300 410 H 1300 L 1600 520 V 620 H 0 V 520 Z'; o += drawn(fl, 'stone', 1.5); let m = ''; for (let i = -10; i <= 10; i++) m += `M ${800 + i * 50} 410 L ${800 + i * 110} 620 `; for (const y of [430, 458, 498, 552]) m += `M 0 ${y} H 1600 `;
  return o + line(m, 0.9, 0.4);
}
const doorway = (x: number, w: number, c = 'hole'): string => drawn(rect(x, 130, w, 282), c, 1.8) + drawn(rect(x - 11, 118, w + 22, 14), 'marble', 1.5);
/** the canvas of a tent, for a man who dies in camp */
function tent(): string {
  let o = fill(rect(0, 0, W, H), 'shade') + drawn('M 0 0 H 1600 V 420 H 0 Z', 'toga2', 1.4), f = '';
  for (let i = -9; i <= 9; i++) f += `M ${800 + i * 30} -10 C ${800 + i * 70} 120 ${800 + i * 92} 260 ${800 + i * 100} 420 `;
  o += line(f, 1.3, 0.6) + hatch('M 0 0 H 560 L 300 420 H 0 Z M 1040 0 H 1600 V 420 H 1300 Z', 'h2') + drawn('M 730 420 C 760 300 780 200 800 120 C 820 200 840 300 870 420 Z', 'hole', 1.6) + line('M 560 -10 V 440 M 1040 -10 V 440', 11) + line('M 560 -10 V 440 M 1040 -10 V 440', 6, 1, 'roof');
  return o + fill(rect(0, 418, W, H - 418), 'hill') + line(Array.from({ length: 60 }, (_, i) => `M ${(i * 137) % 1600} ${440 + ((i * 53) % 170)} h ${30 + ((i * 17) % 60)} `).join(''), 1, 0.5);
}

/** the frame of the bed and its covers, and the man in it: his head on two pillows, his hand on the blanket */
const COUCH = drawn('M -180 -40 V -8 H -166 V -34 H 166 V -8 H 180 V -40 Z', 'gold', 1.7) + drawn('M -186 -132 C -198 -104 -192 -62 -182 -36 H -168 V -74 C -170 -104 -164 -122 -186 -132 Z', 'gold', 1.7) + drawn('M -172 -58 H 172 V -34 H -172 Z', 'red', 1.7) + hatch('M -172 -58 H 172 V -34 H -172 Z', 'v', 0.7);
const PILLOWS = drawn('M -170 -56 C -176 -84 -156 -96 -136 -92 C -118 -90 -104 -76 -100 -58 Z', 'toga2', 1.5) + drawn('M -172 -84 C -178 -116 -156 -126 -138 -116 C -124 -108 -116 -92 -118 -80 C -132 -74 -158 -74 -172 -84 Z', 'marble', 1.5);
const lying = (own?: F.Own): string => PILLOWS + drawn('M -128 -92 C -112 -104 -96 -100 -84 -90 L -70 -60 H -118 C -126 -70 -130 -80 -128 -92 Z', 'toga', 1.5) + F.g(F.head('hair', false, 'red', own), 'translate(-48 -40) rotate(-52) scale(1.1)')
  + drawn('M -98 -58 C -92 -84 -62 -92 -34 -88 C 10 -84 60 -90 104 -82 C 124 -80 134 -98 148 -96 C 164 -94 168 -76 172 -56 Z', 'edge', 1.7) + line('M -80 -64 C -50 -78 0 -72 40 -76 M -50 -60 C 0 -66 60 -64 120 -72 M 96 -78 C 110 -70 128 -66 150 -64 M -30 -84 C -26 -76 -26 -68 -30 -60 M 44 -84 C 50 -76 50 -68 46 -60', 1.1, 0.8)
  + F.limb([[-92, -86], [-66, -78], [-44, -90]], 6, 'toga') + F.limb([[-50, -87], [-38, -92]], 4.6, 'skin') + drawn('M -98 -58 C -96 -72 -86 -82 -72 -86 L -64 -84 C -78 -78 -84 -68 -86 -58 Z', 'marble', 1.2);

const SMALL = (tunic: string): string => F.warrior({ helm: 'hair', shield: 'none', tunic, arm: 'none', stride: 0.3 });
const AT: Record<BedFigure, [draw: () => string, k: number]> = {
  wife: [() => F.woman({ cloth: 'roof', head: 'long', arm: 'out' }), 1.5], son: [() => F.citizen({ cloth: 'toga', arm: 'fold' }), 1.52], daughter: [() => F.woman({ cloth: 'toga2', head: 'long' }), 1.44],
  boy: [() => SMALL('toga'), 1.06], girl: [() => F.woman({ cloth: 'toga2', head: 'long' }), 0.98], physician: [() => F.citizen({ cloth: 'hill', arm: 'fold', beard: true, head: 'bald' }), 1.48],
  freedman: [() => F.citizen({ cloth: 'edge', arm: 'down', head: 'felt' }), 1.46], friend: [() => F.citizen({ cloth: 'toga2', arm: 'down' }), 1.52], slave: [() => F.warrior({ helm: 'hair', shield: 'none', tunic: 'edge', arm: 'none', stride: 0.2 }) + F.limb([[4, -72], [15, -66], [26, -62]], 4.6, 'skin') + drawn('M 18 -62 H 36 C 34 -52 20 -52 18 -62 Z', 'gold', 1.2), 1.42],
};

/** The bed: they stand round it as the text names them, the wife by his head and the heir where he can see him. */
function bed(v: StageView, c: Cast): string {
  const l = v.look, camp = l.act === 'camp', at = [...(l.at ?? [])], noble = l.rite === 'noble' && l.act !== 'away', chr = l.rite === 'christian';
  let o = camp ? tent() : atrium(true);
  if (!camp) {
    o += doorway(1010, 170);
    for (const x of [400, 610, 960, 1220]) o += column(x, 412, 34, 330);
    if (noble) for (const x of [466, 536, 700, 780, 860]) o += mask(x, 176);
    if (chr) o += F.g(line('M 0 -34 V 34 M 0 -34 C 22 -36 24 -8 0 -8 M -24 -14 L 24 26 M 24 -14 L -24 26', 5, 1, 'red'), 'translate(780 176)');
    // the witnesses, waiting in the door until they are wanted
    for (const [i, x] of [1036, 1072, 1112, 1150].entries()) o += c.put(`wit${i % 2}`, () => F.citizen({ cloth: i % 2 ? 'toga2' : 'edge', arm: i % 2 ? 'fold' : 'down' }), x, 424 + (i % 2) * 4, 0.94, true);
  }
  // behind the bed: whoever wets his lips, and those of the family who stand nearest
  const take = (k: BedFigure): boolean => { const i = at.indexOf(k); if (i < 0) return false; at.splice(i, 1); return true; };
  const put = (k: BedFigure, x: number, y: number, flip: boolean, i = 0): string => { const [draw, size] = AT[k]; return c.put(`${k}${i}`, draw, x, y, size, flip); };
  o += lamp(470, 470, 170) + lamp(1230, 480, 170);
  if (take('slave')) o += put('slave', 640, 500, false);
  const wife = take('wife'), heir: BedFigure | undefined = (['son', 'daughter', 'boy', 'girl'] as const).find((k) => take(k));
  // at a young heir's side the bed would hide him: he stands at the foot of it
  const small = heir === 'boy' || heir === 'girl';
  if (heir && !small) o += `<g class="st-key" data-who="heir">${put(heir, 880, 506, true)}</g>`;
  const behind = at.splice(0, 1); if (behind[0]) o += put(behind[0], 990, 500, true, 1);
  o += F.g(COUCH, 'translate(800 584) scale(1.42)') + c.mine('dying', (own) => lying(own.own), 800, 584, 1.42, false, [800, 588, 3.1]);
  c.box(536, 340, 1070, 600);
  if (small) c.box(1096 - 32, 480, 1096 + 32, 598);
  if (small) o += `<g class="st-key" data-who="heir">${put(heir!, 1096, 592, true)}</g>`;
  if (wife) o += `<g class="st-key" data-who="wife">${c.wife('wife', AT.wife[0], 500, 588, 1.5)}</g>`;
  const seats: [number, number, boolean][] = [[1150, 578, true], [420, 574, false], [1220, 592, true], [350, 590, false]];
  at.slice(0, seats.length).forEach((k, i) => { o += put(k, seats[i][0] + (small && i === 0 ? 20 : 0), seats[i][1], seats[i][2], 2 + i); });
  return o;
}

/** Dusk: a man in a wet cloak in the door, the women with their hands up, and a chair with nobody in it. */
function news(v: StageView, c: Cast): string {
  let o = atrium(false, true) + doorway(716, 168, 'door') + fill(rect(716, 250, 168, 162), 'lamp', ' opacity=".34"') + fill(rect(716, 330, 168, 82), 'lamp', ' opacity=".4"') + line('M 716 250 H 884 M 716 272 H 884 M 716 292 H 884 M 716 310 H 884 M 716 326 H 884 M 716 340 H 884 M 716 353 H 884', 1, 0.6);
  for (const x of [400, 600, 1000, 1200]) o += column(x, 412, 34, 330);
  if (v.look.rite === 'noble') for (const x of [466, 536, 1066, 1136]) o += mask(x, 176);
  o += lamp(320, 500, 170) + lamp(1290, 500, 170);
  o += c.put('sl', () => SMALL('edge'), 660, 446, 1.02) + c.put('sl2', () => F.woman({ cloth: 'edge', head: 'long', arm: 'up' }), 930, 450, 1.1, true);
  o += c.must('news', () => F.warrior({ helm: 'cap', shield: 'none', tunic: 'edge', arm: 'none', cloak: 'near', stride: 0.7 }) + F.limb([[4, -72], [15, -74], [25, -82]], 4.6, 'skin'), 790, 494, 1.36);
  o += c.put('w1', () => F.woman({ cloth: 'edge', head: 'long', arm: 'up' }), 1050, 548, 1.46, true) + c.put('w2', () => F.woman({ cloth: 'near', head: 'long', arm: 'up' }), 1136, 566, 1.5, true) + c.put('w3', () => F.woman({ cloth: 'toga2', head: 'veil' }), 1216, 556, 1.44, true);
  o += c.must('heir', () => F.citizen({ cloth: 'toga2', arm: 'down' }), 930, 566, 1.54, true);
  // his chair, his toga over the back of it
  o += c.mark(560, 588, 2.2) + F.g(line('M -34 0 L -26 -46 H 30 L 38 0 M -26 -46 C -32 -76 -32 -96 -38 -112', 8) + line('M -34 0 L -26 -46 H 30 L 38 0 M -26 -46 C -32 -76 -32 -96 -38 -112', 4.4, 1, 'roof') + drawn('M -32 -52 H 36 V -42 H -32 Z', 'red', 1.5)
    + drawn('M -44 -114 C -30 -120 -22 -112 -22 -100 C -20 -76 -12 -60 12 -56 C 28 -52 34 -40 32 -18 L 18 -14 C 16 -30 6 -38 -8 -40 C -26 -42 -34 -52 -36 -70 L -46 -20 L -56 -22 C -54 -60 -54 -90 -44 -114 Z', 'toga', 1.7) + line('M -36 -106 C -32 -80 -26 -62 -4 -52 C 10 -48 22 -40 24 -20 M -46 -90 C -50 -66 -52 -44 -52 -28', 1.1, 0.8) + line('M -24 -108 C -20 -78 -10 -62 12 -57 C 27 -53 32 -40 31 -20', 3, 1, 'red'), 'translate(560 586) scale(1.5)');
  c.box(480, 400, 640, 596);
  return o + c.put('v1', () => F.citizen({ cloth: 'edge', arm: 'fold' }), 420, 566, 1.48) + c.put('v2', () => SMALL('toga2'), 350, 578, 1.34);
}

/** The hall of a house with no one in it: a face on the wall for each head it had, one lamp just out, the door shut. */
function end(v: StageView, c: Cast): string {
  const many = Math.max(1, Math.min(9, v.look.heads ?? 1)), noble = v.look.rite === 'noble', r = series(77);
  let o = atrium(true) + drawn(rect(700, 130, 200, 282), 'roof', 1.8) + drawn(rect(690, 118, 220, 14), 'marble', 1.5) + line('M 800 130 V 412 M 716 150 H 784 V 260 H 716 Z M 816 150 H 884 V 260 H 816 Z M 716 280 H 784 V 396 H 716 Z M 816 280 H 884 V 396 H 816 Z', 1.6) + drawn(rect(690, 300, 220, 13), 'wall', 1.6);
  for (const x of [350, 650, 950, 1250]) o += column(x, 412, 32, 330);
  // from the door outwards, the first of them nearest to it
  const at = [596, 1004, 516, 1084, 436, 1164, 596, 1004, 516].slice(0, many);
  at.forEach((x, i) => { o += (noble ? mask : urn)(x, i < 6 ? 182 : 330, i < 6 ? 1 : 0.86); });
  // moonlight through the roof on the basin and the floor; leaves that nobody has swept
  o += fill('M 690 52 H 910 L 1000 470 H 600 Z', 'glint', ' opacity=".08"') + drawn('M 600 470 H 1000 L 1050 548 H 550 Z', 'marble', 1.7) + drawn('M 622 480 H 978 L 1016 538 H 584 Z', 'low', 1.4) + line('M 660 500 H 760 M 800 494 H 900 M 700 522 H 860 M 900 516 H 960', 1.3, 0.8, 'glint');
  let leaves = ''; for (let i = 0; i < 40; i++) { const x = 330 + r() * 940, y = 430 + r() * 170; leaves += `M ${n(x)} ${n(y)} q ${n(5 + r() * 4)} ${n(-6 - r() * 3)} ${n(12 + r() * 5)} 0 q ${n(-6)} ${n(4)} ${n(-12)} 0 Z `; } o += drawn(leaves, 'leaf', 0.9);
  // the bed frame against the wall, a chair turned over, the lamp
  o += lamp(470, 548, 170, false) + F.g(line('M -40 0 L 30 -10 M -36 -4 L -30 -40 M 26 -12 L 34 -48 M -30 -40 L 34 -48 M 30 -10 L 66 -6 M 34 -48 L 72 -46', 7) + line('M -40 0 L 30 -10 M -36 -4 L -30 -40 M 26 -12 L 34 -48 M -30 -40 L 34 -48 M 30 -10 L 66 -6 M 34 -48 L 72 -46', 3.6, 1, 'roof'), 'translate(1130 574) scale(1.3)');
  c.box(400, 110, 1200, 500);
  return o;
}

export function deathPlate(v: StageView, c: Cast): string {
  return v.look.set === 'news' ? news(v, c) : v.look.set === 'end' ? end(v, c) : bed(v, c);
}
