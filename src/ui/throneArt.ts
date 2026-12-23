// Plates for the way to the throne and for the boy who sits on it (R554): the field at night, the camp by day, the line at
// which the city begins, a room of the palace, the beaten man in the middle of the floor, the Guard, the council's table.
// The same sheet, cast and line as ui/momentArt.ts; all that matters stands between x 380 and 1220, which a phone shows.
import { cloud, drawn, fill, hatch, house, line, n, poly, rect, series, temple, tree } from './titleScene';
import * as F from './stageFigures';
import { Cast, ground, H, hills, shine, sky, W } from './stageKit';
import { column, crowdFront, curia, paving } from './stageArt';
import type { StageView } from '../engine/stage';

const men = (v: StageView): F.Look => F.romansOf(v.look.age, v.look.year)[0];
const soldier = (v: StageView, o: Partial<F.Look> = {}) => (): string => F.warrior({ ...men(v), arm: 'stand', stride: 0.1, ...o });
const small = (v: StageView): boolean => !!v.look.boy;
/** Himself: a man in a cloak or a toga, or the boy, who comes up to other men's belts. */
const you = (v: StageView, c: Cast, x: number, y: number, k: number, o: { cloak?: boolean; arm?: 'fold' | 'down' | 'out' | 'up'; flip?: boolean } = {}): string =>
  c.mine(`you${o.arm ?? 'fold'}`, (own, d) => F.citizen({ cloth: o.cloak ? 'red' : 'toga', border: !o.cloak, arm: o.arm ?? 'fold', ...(o.cloak ? {} : d), ...own }), x, y, small(v) ? k * 0.66 : k, o.flip);
const fire = (x: number, y: number, k: number): string => shine(x, y - 16 * k, 20 * k, 52 * k) + line(`M ${n(x - 18 * k)} ${n(y)} L ${n(x + 16 * k)} ${n(y - 7 * k)} M ${n(x + 18 * k)} ${n(y)} L ${n(x - 16 * k)} ${n(y - 7 * k)}`, 4 * k)
  + drawn(`M ${n(x - 11 * k)} ${n(y - 4 * k)} C ${n(x - 18 * k)} ${n(y - 20 * k)} ${n(x - 4 * k)} ${n(y - 24 * k)} ${n(x - 3 * k)} ${n(y - 40 * k)} C ${n(x + 6 * k)} ${n(y - 30 * k)} ${n(x + 5 * k)} ${n(y - 24 * k)} ${n(x + 10 * k)} ${n(y - 28 * k)} C ${n(x + 18 * k)} ${n(y - 14 * k)} ${n(x + 14 * k)} ${n(y - 6 * k)} ${n(x + 9 * k)} ${n(y - 3 * k)} Z`, 'lamp', 1.1);
const lampStand = (x: number, y: number, h = 150): string => shine(x, y - h - 12, 20, 58) + line(`M ${x} ${y} V ${y - h} M ${x - 15} ${y + 2} L ${x} ${y - 12} L ${x + 15} ${y + 2} M ${x - 12} ${y - h} H ${x + 12}`, 5) + line(`M ${x} ${y} V ${y - h}`, 2.2, 1, 'gold') + drawn(`M ${x} ${y - h - 4} c -9 -10 -2 -17 0 -26 c 2 9 9 16 0 26 Z`, 'lamp', 1);

/** After the battle: fires, torches, the dead between them, and nobody cheering. */
function field(v: StageView, c: Cast): string {
  const r = series(41), late = v.look.year >= 312;
  let o = sky(318, [1130, 92, 27], true) + cloud(640, 96, 300, 16) + cloud(1290, 132, 200, 12) + hills(326, 74, 17, 'shade', 0.5) + ground(334, 'near', 9);
  for (let i = 0; i < 26; i++) { const x = 40 + r() * 1520, y = 352 + r() * 40; o += r() < 0.4 ? fire(x, y, 0.34) : c.put('far', soldier(v, { arm: 'none', shield: 'none' }), x, y, 0.32, r() < 0.5); }
  const lie: [number, number, number, boolean][] = [[430, 432, 0.9, false], [612, 420, 0.82, true], [986, 428, 0.86, false], [1168, 446, 0.96, true], [300, 486, 1.1, true], [1330, 492, 1.14, false], [520, 548, 1.36, false], [1080, 566, 1.44, true], [180, 580, 1.5, false], [1450, 590, 1.5, true]];
  // the same tunic, the same shield: only the paint on it tells the two armies apart
  o += lie.map(([x, y, k, f], i) => c.put(`dead${i % 2}`, () => F.fallen('red', men(v).shield, i % 2 ? 'hill' : 'red'), x, y, k, f)).join('');
  o += fire(420, 508, 1.05) + c.put('sit', () => F.seated({ cloth: 'edge' }), 346, 520, 1.2) + c.put('sit2', () => F.seated({ cloth: 'red' }), 492, 516, 1.2, true);
  // men without belts, in rows
  for (let i = 0; i < 9; i++) o += c.put(`pris${i % 2}`, () => F.seated({ cloth: i % 2 ? 'red' : 'toga2' }), 1000 + (i % 5) * 62 + Math.floor(i / 5) * 30, 500 + Math.floor(i / 5) * 30, 0.98, i % 3 === 0);
  o += c.put('gd', soldier(v), 960, 512, 1.16) + c.put('gd', soldier(v), 1332, 520, 1.16, true) + (late ? c.put('std', F.standard, 604, 470, 1.1) : c.put('egl', F.eagle, 604, 470, 1.1));
  o += c.put('lampman', () => F.warrior({ ...men(v), shield: 'none', arm: 'none', helm: 'hair' }), 706, 588, 1.48) + line('M 722 498 L 752 486 V 502', 4) + shine(752, 512, 15, 44) + drawn(rect(745, 502, 14, 19), 'lamp', 1.3);
  return o + you(v, c, 830, 596, 1.62, { cloak: true, flip: true }) + c.put('pref', () => F.citizen({ cloth: 'edge', arm: 'carry', head: 'bald' }) + drawn(rect(17, -98, 16, 22), 'roof', 1.3), 920, 600, 1.5, true);
}

const tent = (x: number, y: number, w: number, h: number, ink = 'toga'): string => { const d = poly([x, y], [x + w * 0.2, y - h * 0.62], [x + w * 0.5, y - h], [x + w * 0.8, y - h * 0.62], [x + w, y]); return drawn(d, ink, 1.8) + hatch(poly([x + w * 0.5, y - h], [x + w * 0.8, y - h * 0.62], [x + w, y], [x + w * 0.62, y]), 'h1') + drawn(poly([x + w * 0.38, y], [x + w * 0.5, y - h * 0.72], [x + w * 0.62, y]), 'hole', 1.4) + line(`M ${n(x + w * 0.5)} ${n(y - h)} v -16 M ${x} ${y} l -26 8 M ${x + w} ${y} l 26 8`, 1.8); };
/** Before his tent: somebody has come a long way with something for him. */
function camp(v: StageView, c: Cast): string {
  const alone = v.look.act === 'throne_ring', letters = v.look.act === 'throne_box';
  let o = sky(300, [420, 104, 44]) + cloud(880, 86, 380, 28) + cloud(300, 150, 260, 18) + hills(306, 60, 27, 'far', 0.4) + ground(320, 'hill', 21);
  for (const [x, y, w] of [[60, 360, 130], [220, 352, 118], [1240, 354, 120], [1400, 364, 136], [390, 346, 100], [1120, 346, 100]]) o += tent(x, y, w, w * 0.7, 'toga2');
  o += tent(560, 452, 480, 310) + line('M 560 334 H 700 M 900 334 H 1040', 1.2, 0.6) + c.put('egl', F.eagle, 540, 470, 1.24) + c.put('std', F.standard, 1062, 470, 1.24);
  o += c.put('gd', soldier(v), 600, 486, 1.24) + c.put('gd', soldier(v), 1002, 486, 1.24, true);
  // the folding table, a loaf, and the thing on it
  o += drawn(rect(742, 498, 128, 12), 'roof', 1.6) + line('M 752 510 L 852 574 M 860 510 L 760 574', 5) + line('M 752 510 L 852 574 M 860 510 L 760 574', 2, 1, 'roof') + drawn('M 758 498 C 758 484 794 484 794 498 Z', 'sand', 1.3) + drawn('M 812 498 L 818 482 H 852 L 858 498 Z', 'marble', 1.3) + (alone ? `<circle cx="835" cy="481" r="7" fill="none" stroke="var(--ts-gold)" stroke-width="3.4"/>` : '');
  if (!alone && !letters) for (let i = 0; i < 6; i++) o += c.put(`sen${i % 3}`, () => F.citizen({ border: true, arm: (['down', 'fold', 'down'] as const)[i % 3], head: i % 3 === 1 ? 'bald' : 'bare', beard: v.look.year > 117 && i % 3 === 0 }), 992 + i * 46, 556 + (i % 2) * 22, 1.32, true);
  return o + you(v, c, 690, 592, 1.62, { cloak: true }) + (alone ? c.put('trib', () => F.warrior({ ...men(v), helm: 'hair', shield: 'none', arm: 'none', cloak: 'toga2', stride: 0.3 }), 918, 588, 1.52, true)
    : c.must('spk', () => F.citizen({ border: !letters, cloth: letters ? 'edge' : 'toga', arm: 'carry', head: 'bald' }), 918, 588, 1.52, true));
}

/** The gate: a stall of oil on the line, the consuls under the arch, the legions behind. */
function city(v: StageView, c: Cast): string {
  const r = series(53), walls = v.look.year >= 275;
  let o = sky(300, [520, 108, 48]) + cloud(260, 82, 300, 22) + cloud(1220, 74, 260, 18) + drawn('M 860 312 C 940 214 1030 184 1160 176 H 1390 C 1470 186 1540 240 1600 312 Z', 'hill', 1.4) + temple(1130, 180, 180, 130, 6, 84) + tree(1080, 190, 1);
  for (let x = 860; x < 1640;) { const w = 44 + r() * 34, b = house(x, 326 + r() * 6, w, 62 + r() * 62, r); o += b.still + fill(b.lamp || 'M 0 0', 'hole'); x += w * 1.28; }
  if (walls) o += drawn(rect(0, 214, 640, 132), 'wall', 1.6) + hatch(rect(0, 214, 640, 132), 'brick', 0.6);
  o += paving(340);
  const arch = 'M 636 470 V 70 H 1052 V 470 H 954 V 250 C 954 168 734 168 734 250 V 470 Z';
  o += drawn(arch, 'marble', 2) + hatch(arch, 'brick', 0.5) + drawn(rect(616, 52, 456, 22), 'marble', 1.8) + drawn(rect(640, 6, 408, 46), 'wall', 1.6) + line('M 700 24 H 988 M 740 38 H 948', 2, 0.6);
  for (const x of [648, 968]) o += column(x + 14, 470, 22, 380);
  // the line, which nobody can see
  o += line(`M 300 560 H 1300`, 2, 0.5) + line('M 300 566 H 1300', 1, 0.35);
  for (const [x, y] of [[790, 470], [846, 466], [900, 472]]) o += c.put(`con${x % 2}`, () => F.citizen({ border: true, arm: x % 2 ? 'fold' : 'down', head: x % 2 ? 'bald' : 'bare' }), x, y, 1.1, true);
  o += c.put('lic', F.lictor, 744, 476, 1.06) + c.put('lic', F.lictor, 946, 478, 1.06, true) + c.put('wom', () => F.woman({ cloth: 'toga2' }), 1020, 486, 1.06, true);
  // the stall
  o += drawn(rect(1090, 494, 150, 14), 'roof', 1.6) + line('M 1100 508 V 566 M 1230 508 V 566 M 1096 494 V 416 M 1234 494 V 416', 5) + drawn(poly([1078, 424], [1096, 396], [1234, 396], [1252, 424]), 'red', 1.6) + [1112, 1142, 1172, 1202].map((x) => drawn(`M ${x} 494 C ${x - 9} 482 ${x - 6} 470 ${x + 3} 468 V 460 H ${x + 13} V 468 C ${x + 22} 470 ${x + 25} 482 ${x + 16} 494 Z`, 'sand', 1.2)).join('');
  o += c.put('oil', () => F.citizen({ cloth: 'edge', arm: 'out', head: 'bald', beard: true }), 1282, 572, 1.36, true);
  for (let i = 0; i < 12; i++) o += c.put('leg', soldier(v, { stride: 0.4 }), 40 + (i % 6) * 66 + Math.floor(i / 6) * 30, 520 + Math.floor(i / 6) * 48, 1.2 + Math.floor(i / 6) * 0.14);
  return o + c.put('egl', F.eagle, 452, 560, 1.36) + (v.look.year < 312 ? '' : c.put('drc', F.draco, 402, 566, 1.3)) + you(v, c, 640, 604, 1.66, { cloak: true });
}

function room(c: Cast, tall = 0): string {
  let o = fill(rect(0, 0, W, H), 'shade') + hatch(rect(0, 0, W, H), 'h2') + drawn(rect(280, 30, 1040, 380), 'wall', 1.8) + fill(rect(280, 262, 1040, 148), 'roof', ' opacity=".5"') + line('M 280 262 H 1320 M 280 270 H 1320 M 280 52 H 1320', 1.6);
  for (const x of [330, 1000]) o += drawn(rect(x, 86, 250, 156), 'edge', 1.4) + drawn(rect(x + 16, 100, 218, 128), 'hill', 1.1) + tree(x + 70, 226, 1.1) + temple(x + 120, 224, 74, 62, 4, 20);
  for (const x of [300, 620, 980, 1300]) o += column(x, 412, 34, 352 + tall);
  const fl = 'M 280 410 H 1320 L 1600 520 V 620 H 0 V 520 Z'; o += drawn(fl, 'stone', 1.5); let m = ''; for (let i = -10; i <= 10; i++) m += `M ${800 + i * 52} 410 L ${800 + i * 112} 620 `; for (const y of [430, 458, 498, 552]) m += `M ${280 - (y - 410) * 2.4} ${y} H ${1320 + (y - 410) * 2.4} `;
  void c; return o + line(m, 1, 0.55);
}
const doorway = (x: number, w: number): string => drawn(rect(x, 122, w, 288), 'hole', 1.8) + drawn(rect(x - 12, 108, w + 24, 16), 'marble', 1.5);
const bed = (x: number, y: number, k: number): string => F.g(drawn('M -170 -58 H 170 V -34 H -170 Z', 'red', 1.8) + drawn('M -170 -78 C -120 -92 100 -90 170 -74 V -54 H -170 Z', 'toga', 1.7) + drawn('M -168 -80 C -166 -104 -112 -104 -108 -84 C -120 -74 -156 -72 -168 -80 Z', 'marble', 1.5) + drawn('M -178 -126 C -188 -100 -184 -60 -176 -34 H -164 V -70 C -166 -100 -160 -116 -178 -126 Z M 178 -110 C 188 -90 184 -60 176 -34 H 164 V -60 C 166 -80 162 -100 178 -110 Z', 'gold', 1.6)
  + drawn('M -168 -34 L -172 0 H -158 L -154 -34 Z M 168 -34 L 172 0 H 158 L 154 -34 Z', 'gold', 1.5) + hatch('M -170 -58 H 170 V -34 H -170 Z', 'v', 0.7), `translate(${x} ${y}) scale(${k})`);
/** A room of the palace at night: too large, with a bed in it, and two men at the door. */
function chamber(v: StageView, c: Cast): string {
  let o = room(c) + doorway(716, 168) + c.put('gd', soldier(v), 694, 446, 1.24) + c.put('gd', soldier(v), 906, 446, 1.24, true);
  o += c.put('slave', () => F.citizen({ cloth: 'edge', arm: 'fold' }), 800, 430, 1.04);
  o += bed(1120, 562, 1.12) + lampStand(938, 560) + lampStand(400, 500, 140);
  // his slave with a bag packed, and two to see him out; or the lights in the passage, and everybody up
  if (v.look.act === 'puer_order') return o + you(v, c, 760, 590, 1.62, { arm: 'down' }) + c.put('xeno', () => F.citizen({ cloth: 'edge', arm: 'down', head: 'bald', beard: true }), 640, 590, 1.5) + drawn('M 566 592 C 554 566 562 552 580 548 C 600 552 608 568 598 592 Z', 'sand', 1.6) + line('M 572 552 Q 581 540 590 552', 3) + c.put('reg', () => (v.look.woman ? F.woman({ arm: 'fold' }) : F.citizen({ border: true, arm: 'fold' })), 880, 592, 1.5, true);
  if (v.look.act === 'puer_night') return o + [738, 772, 838, 868].map((x, i) => shine(x, 330 + (i % 2) * 14, 9, 30) + drawn(`M ${x} ${338 + (i % 2) * 14} c -6 -7 -1 -12 0 -18 c 1 6 6 11 0 18 Z`, 'lamp', 0.9)).join('') + [744, 852].map((x) => c.put('gdn', soldier(v), x, 424, 0.98, x > 800)).join('') + you(v, c, 770, 592, 1.62, { arm: 'down', flip: true }) + c.put('hand', () => (v.look.woman ? F.woman({ arm: 'out' }) : F.citizen({ cloth: 'toga2', arm: 'out' })), 868, 594, 1.5, true);
  if (small(v)) return o + you(v, c, 744, 590, 1.62, { arm: 'down' }) + c.put('knee', () => F.warrior({ ...men(v), helm: 'hair', shield: 'none', arm: 'none', cloak: 'red', stride: 0.3 }), 640, 596, 1.5) + c.put('hand', () => (v.look.woman ? F.woman({ arm: 'out' }) : F.citizen({ cloth: 'toga2', arm: 'out' })), 848, 594, 1.5, true) + c.put('hand2', () => F.citizen({ border: true, arm: 'out' }), 540, 580, 1.44);
  return o + you(v, c, 740, 594, 1.64, { arm: 'down' }) + (v.them.length ? c.put('kn', () => (v.look.woman ? F.woman({ arm: 'down' }) : F.citizen({ cloth: 'toga2', arm: 'carry' })), 596, 590, 1.52) : c.put('trib', () => F.warrior({ ...men(v), shield: 'none', arm: 'none', cloak: 'red', stride: 0.1 }), 580, 588, 1.52));
}
/** The beaten man in the middle of the floor, in somebody else's cloak. */
function beatenMan(v: StageView, c: Cast): string {
  let o = room(c) + doorway(716, 168) + lampStand(400, 480, 140) + lampStand(1200, 480, 140);
  for (const [x, f] of [[420, false], [512, false], [606, false], [994, true], [1088, true], [1180, true]] as [number, boolean][]) o += c.put('gd', soldier(v), x, 486 + (x % 3) * 8, 1.32, f);
  const k = v.look.children === -1 ? 1.1 : 1.5;
  o += drawn('M 690 536 C 740 520 860 520 910 536 C 860 552 740 552 690 536 Z', 'shade', 0.6) + c.must('foe', () => F.citizen({ cloth: 'edge', arm: 'down' }), 800, 540, k, true);
  if (k < 1.5) o += c.put('dog', () => limbDog(), 858, 542, 1.1);
  return o + you(v, c, 610, 604, 1.72, { cloak: true }) + c.put('cen', () => F.warrior({ ...men(v), helm: 'hair', shield: 'none', arm: 'none', cloak: 'red', stride: 0.2 }), 1010, 604, 1.6, true) + crowdFront(c, 660, 1.4, 90, 1180, W, 9) + crowdFront(c, 660, 1.4, 90, -20, 440, 5);
}
const limbDog = (): string => drawn('M -26 -26 C -10 -32 12 -30 20 -28 L 28 -42 L 34 -46 L 36 -40 L 46 -36 L 44 -31 L 32 -28 C 28 -18 24 -14 22 -12 L 23 0 H 17 L 14 -12 L -14 -13 L -17 0 H -23 L -22 -16 C -30 -18 -32 -26 -36 -36 C -32 -32 -30 -28 -26 -26 Z', 'sand', 1.5) + line('M 38 -40 h 2', 2);
/** The Guard drawn up in its court, and a platform of turf. */
function guards(v: StageView, c: Cast): string {
  let o = sky(280, [1090, 98, 42]) + cloud(420, 84, 340, 24) + drawn(rect(0, 176, W, 168), 'wall', 1.6) + hatch(rect(0, 176, W, 168), 'brick', 0.6) + drawn(poly([0, 176], [20, 146], [1580, 146], [1600, 176]), 'roof', 1.5) + hatch(poly([0, 176], [20, 146], [1580, 146], [1600, 176]), 'tile');
  let doors = ''; for (let x = 40; x < W; x += 104) doors += `M ${x} 344 V 262 a 22 22 0 0 1 44 0 V 344 Z `; o += drawn(doors, 'hole', 1.3) + paving(340);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 13; i++) { const x = 60 + i * 124 + row * 34, y = 384 + row * 40; if (row > 0 && x > 560 && x < 1040) continue; o += c.put('gd', soldier(v), x, y, 0.92 + row * 0.16, x > 800); }
  o += drawn('M 590 560 L 640 446 H 960 L 1010 560 Z', 'hill', 1.8) + hatch('M 590 560 L 640 446 H 960 L 1010 560 Z', 'h1') + drawn(rect(632, 436, 336, 14), 'near', 1.4);
  o += (v.look.year < 312 ? c.put('egl', F.eagle, 660, 440, 1.2) : c.put('std', F.standard, 660, 440, 1.2)) + c.put('std', F.standard, 944, 440, 1.2) + you(v, c, 790, 438, 1.5, { arm: 'out' });
  if (small(v)) o += c.put('reg', () => (v.look.woman ? F.woman({ arm: 'down' }) : F.citizen({ border: true, arm: 'down' })), 724, 438, 1.36) + c.put('oth', () => F.warrior({ helm: 'hair', shield: 'none', tunic: 'toga2', arm: 'sword', stride: 0.6 }), 880, 438, 1.06, true);
  else o += c.put('trib', () => F.warrior({ ...men(v), shield: 'none', arm: 'none', cloak: 'red', stride: 0.1 }), 884, 440, 1.4, true);
  for (let i = 0; i < 8; i++) if (i < 3 || i > 4) o += c.put('back', soldier(v, { arm: 'spear' }), 120 + i * 196, 612, 1.56, i > 3);
  return o;
}
/** The council's table: a chair too large for him, and others standing about it. */
function council(v: StageView, c: Cast): string {
  let o = room(c) + lampStand(420, 480, 140) + lampStand(1180, 480, 140) + drawn('M 716 452 V 196 C 716 160 884 160 884 196 V 452 Z', 'red', 1.8) + drawn('M 730 440 V 204 C 730 178 870 178 870 204 V 440 Z', 'gold', 1.4) + hatch('M 730 440 V 204 C 730 178 870 178 870 204 V 440 Z', 'v', 0.6);
  const paper = v.look.act === 'puer_signa'; // there he sits in it himself, and signs
  o += paper ? c.mine('sat', (own, d) => F.seated({ cloth: 'toga', border: true, ...d, ...own }), 792, 470, 1.04, false, [800, 562, 1.4]) : c.must('sat', () => F.seated({ cloth: 'toga', border: true }), 792, 470, 1.46);
  o += drawn(poly([480, 486], [1120, 486], [1190, 540], [410, 540]), 'roof', 1.8) + drawn(rect(410, 540, 780, 16), 'edge', 1.6) + line('M 440 556 V 604 M 1160 556 V 604', 9) + drawn(`${poly([600, 500], [664, 496], [672, 516], [604, 520])} ${poly([930, 500], [990, 506], [982, 524], [922, 516])}`, 'marble', 1.3) + (paper ? drawn(poly([772, 498], [832, 498], [838, 526], [770, 526]), 'marble', 1.3) + line('M 784 507 H 822 M 784 516 H 806', 1.4) : `<circle cx="800" cy="512" r="13" fill="none" stroke="var(--ts-gold)" stroke-width="4"/>` + line('M 813 512 H 846 M 834 512 v 9 M 843 512 v 9', 4, 1, 'gold'));
  for (const [x, f, i] of [[520, false, 0], [604, false, 1], [992, true, 2], [1076, true, 0]] as [number, boolean, number][]) o += c.put(`old${i}`, () => F.citizen({ border: true, arm: (['fold', 'down', 'fold'] as const)[i], head: i === 1 ? 'bare' : 'bald', beard: v.look.year > 117 && i === 2 }), x, 480, 1.24, f);
  return o + (paper ? '' : you(v, c, 690, 612, 1.7, { arm: 'down' })) + c.put('reg', () => (v.look.woman ? F.woman({ arm: 'fold' }) : F.citizen({ border: true, arm: 'fold' })), 940, 610, 1.6, true);
}
/** The boy in the Senate: a chair, and a box under his feet. */
const boySits = (v: StageView, c: Cast): string => curia(v, c, 'full') + drawn('M 742 560 V 420 C 742 396 858 396 858 420 V 560 H 842 V 510 H 758 V 560 Z', 'gold', 1.8) + c.mine('boyseat', (own, d) => F.seated({ border: true, ...d, ...own }), 792, 548, 1.24, false, [820, 584, 1.4]) + drawn(rect(796, 546, 56, 34), 'roof', 1.6) + line('M 796 558 H 852 M 822 550 v 10', 1.6);

export function thronePlate(v: StageView, c: Cast): string {
  switch (v.look.set) {
    case 'field': return field(v, c);
    case 'camp': return camp(v, c);
    case 'city': return city(v, c);
    case 'fallen': return beatenMan(v, c);
    case 'guards': return guards(v, c);
    case 'council': return council(v, c);
    case 'curia': return small(v) ? boySits(v, c) : curia(v, c);
    default: return chamber(v, c);
  }
}
