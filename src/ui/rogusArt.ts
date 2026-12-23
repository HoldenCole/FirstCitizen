// March 44 BC, in the Forum (R600): the benches, the judges' platform and the shutters of the shops, piled under a bier and
// burning, with the whole city trying to stand further off. The words are engine/finisRei.ts hg_fin_pyre.
import { drawn, fill, line, n, poly, rect, series, temple } from './titleScene';
import * as F from './stageFigures';
import { Cast, dust, H, shine, sky, W } from './stageKit';
import { paving } from './stageArt';
import type { StageView } from '../engine/stage';

/** one tongue of the fire, from its foot at (x, y), `w` wide and `h` high, leaning by `s` */
const tongue = (x: number, y: number, w: number, h: number, s: number, c: string): string =>
  drawn(`M ${n(x - w)} ${n(y)} C ${n(x - w * 1.5)} ${n(y - h * 0.34)} ${n(x - w * 0.2)} ${n(y - h * 0.42)} ${n(x - w * 0.35 + s * 0.6)} ${n(y - h * 0.72)} C ${n(x + s * 0.4)} ${n(y - h * 0.8)} ${n(x + s * 0.8)} ${n(y - h * 0.9)} ${n(x + s)} ${n(y - h)} C ${n(x + w * 0.7 + s * 0.5)} ${n(y - h * 0.7)} ${n(x + w * 0.3)} ${n(y - h * 0.5)} ${n(x + w * 1.1)} ${n(y - h * 0.4)} C ${n(x + w * 1.6)} ${n(y - h * 0.2)} ${n(x + w * 1.3)} ${n(y - h * 0.06)} ${n(x + w)} ${n(y)} Z`, c, 1.7);

const bench = (x: number, y: number, tilt: number, k = 1): string => F.g(drawn('M -46 -6 H 46 V 4 H -46 Z', 'roof', 1.6) + line('M -36 4 L -40 26 M 36 4 L 40 26', 5) + line('M -36 4 L -40 26 M 36 4 L 40 26', 2.4, 1, 'roof'), `translate(${x} ${y}) rotate(${tilt}) scale(${k})`);

const FOLK: (() => string)[] = [
  () => F.citizen({ cloth: 'edge', arm: 'up' }), () => F.citizen({ cloth: 'toga2', arm: 'out' }), () => F.woman({ cloth: 'hill', arm: 'up' }),
  () => F.citizen({ cloth: 'toga', arm: 'up', head: 'bald' }), () => F.woman({ cloth: 'red', arm: 'out', head: 'veil' }), () => F.citizen({ cloth: 'red', arm: 'fold', beard: true })];

export function rogus(_v: StageView, c: Cast): string {
  const r = series(600);
  let o = sky(300) + dust(700, 118, 520, 60, 'smoke') + dust(860, 60, 640, 58, 'smoke');
  // the Forum round it: a temple at each side, and the long hall with its shutters gone
  o += temple(96, 356, 300, 250, 6, 60) + temple(1230, 356, 290, 240, 6, 60);
  o += drawn(rect(440, 206, 720, 150), 'wall', 1.6) + drawn(poly([426, 206], [1174, 206], [1130, 172], [470, 172]), 'roof', 1.6);
  for (let i = 0; i < 9; i++) o += drawn(`M ${464 + i * 78} 356 V 268 C ${464 + i * 78} 236 ${512 + i * 78} 236 ${512 + i * 78} 268 V 356 Z`, 'hole', 1.4);
  o += fill(rect(0, 356, W, H - 356), 'stone') + paving(356);
  // those who stand furthest off, between the columns
  for (let i = 0; i < 24; i++) { const x = 60 + i * 64 + r() * 20; if (x > 600 && x < 1000) continue; o += c.put(`f${i % 6}`, FOLK[i % 6], x, 402 + (i % 3) * 9, 0.8, x > 800); }
  // the pile, and the bier on it with ivory at its corners and a purple cloth
  o += `<g class="ts-smoke">${dust(730, 226, 150, 34, 'smoke')}${dust(850, 176, 190, 38, 'smoke')}</g>`;
  o += tongue(800, 470, 92, 390, 34, 'red') + tongue(706, 480, 52, 270, -22, 'red') + tongue(904, 480, 56, 300, 30, 'red');
  o += drawn(poly([600, 508], [650, 414], [950, 414], [1004, 508]), 'near', 1.6);
  for (const [x, y, t, k] of [[668, 490, 14, 1], [760, 494, -9, 1.05], [860, 492, 8, 1.05], [944, 488, -18, 1], [700, 452, -20, 0.95], [792, 456, 6, 1], [892, 450, 17, 0.95]] as const) o += bench(x, y, t, k);
  // a shutter, a table, a shield and a judge's chair have gone on with the rest
  o += F.g(drawn('M -30 -40 H 30 V 34 H -30 Z', 'edge', 1.6) + line('M -30 -22 H 30 M -30 -4 H 30 M -30 14 H 30', 1.3), 'translate(628 470) rotate(-28)') + F.g(drawn('M -22 -34 C 0 -40 0 -40 22 -34 V 34 C 0 40 0 40 -22 34 Z', 'red', 1.6) + drawn('M -6 -6 H 6 V 6 H -6 Z', 'gold', 1.1), 'translate(990 470) rotate(24)');
  o += drawn(poly([688, 414], [700, 384], [900, 384], [912, 414]), 'gold', 1.7) + drawn('M 694 386 C 740 366 860 366 906 386 L 916 412 C 850 398 750 398 684 412 Z', 'red', 1.6) + line('M 704 384 V 366 M 896 384 V 366', 5, 1, 'marble');
  o += `<g class="rg-near">${tongue(664, 508, 26, 128, -12, 'sun')}${tongue(742, 510, 30, 176, 10, 'gold')}${tongue(822, 510, 34, 214, -10, 'sun')}${tongue(902, 508, 28, 150, 14, 'gold')}${tongue(962, 508, 22, 104, 10, 'sun')}</g>`;
  o += shine(800, 330, 250, 330);
  let sparks = ''; for (let i = 0; i < 40; i++) sparks += `M ${n(600 + r() * 420)} ${n(40 + r() * 330)} h .1 `; o += `<g class="tg-mote">${line(sparks, 4, 1, 'sun')}</g>`;
  // the front of the crowd is trying to be the back of it; an old soldier throws his arms in, a woman what was round her child's neck
  for (let i = 0; i < 6; i++) o += c.put(`f${(i + 1) % 6}`, FOLK[(i + 1) % 6], 90 + i * 74, 500 + (i % 2) * 22, 1.3) + c.put(`f${(i + 4) % 6}`, FOLK[(i + 4) % 6], 1520 - i * 74, 500 + (i % 2) * 22, 1.3, true);
  o += c.must('old', () => F.warrior({ helm: 'bare', shield: 'none', tunic: 'red', arm: 'throw', stride: 0.5, beard: true }), 548, 560, 1.5);
  o += c.must('her', () => F.woman({ cloth: 'edge', arm: 'up', head: 'knot' }), 1072, 556, 1.46, true) + c.put('kid', () => F.warrior({ helm: 'hair', shield: 'none', tunic: 'toga2', arm: 'none', stride: 0.2 }), 1124, 562, 0.9, true);
  // the small man with his cloak over his head, and himself beside him
  o += c.must('cinna', () => F.woman({ cloth: 'hill', arm: 'fold', head: 'veil' }), 900, 602, 1.46, true);
  o += c.mine('you', (own, d) => F.citizen({ arm: 'fold', ...d, ...own }), 806, 604, 1.72);
  return o + fill(rect(0, H - 4, W, 4), 'shade');
}
