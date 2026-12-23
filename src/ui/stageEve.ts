// The evening before a battle, for the window a battle fills (ui/stage.tsx): the camp with two hours of light left, the
// supper fires, the general's tent with his officers round it, and no enemy to be seen; before an assault, the town over
// the rampart. Drawn on the same sheet as the battles, 1600 by 620.
import type { StageView } from '../engine/stage';
import * as F from './stageFigures';
import { Cast, hills, tower, wall } from './stageKit';
import { put } from './pageArt';
import { fire } from './placeMore';
import { DEFS, cloud, drawn, fill, hatch, line, n, poly, rect, series } from './titleScene';

const tent = (x: number, y: number, k: number): string => put(drawn('M -46 0 L -30 -46 L 34 -46 L 52 0 Z', 'toga2', 1.6) + drawn('M -46 0 L -30 -46 L -14 0 Z', 'wall', 1.5) + drawn('M -36 0 L -30 -38 L -24 0 Z', 'hole', 1.1) + hatch('M 10 -46 L 34 -46 L 52 0 H 20 Z', 'h2') + line('M -10 -44 L 2 0 M 12 -44 L 26 0 M -46 0 l -12 4 M 52 0 l 12 4', 1.2, 0.8), x, y, k);

/** the camp's gate towers are of timber, like the rest of it */
const gate = (x: number): string => tower(x, 308, 46, 78).replace(/--ts-(wall|marble)/g, '--ts-roof');

export function evePlate(v: StageView): string {
  const l = v.look, r = series(l.ground.length * 7 + 3), dry = !!l.dry, men = F.romansOf(l.age, l.year), town = l.ground === 'walls' || l.ground === 'rampart', far = l.winter ? 'marble' : dry ? 'sand' : 'hill';
  let sky = ''; for (let y = 16; y < 230; y += 15) for (let x = r() * 80; x < 1600;) { const w = 110 + r() * 300; sky += `M ${n(x)} ${y} h ${n(w)} `; x += w + 24 + r() * 110; }
  let o = fill(rect(-10, -10, 1620, 640), 'low') + '<circle cx="1210" cy="206" r="46" fill="var(--ts-sun)"/>' + line(sky, 1, 0.26) + cloud(420, 90, 300, 16) + cloud(960, 60, 240, 14) + hills(250, 70, 29, far, 0.5) + drawn(rect(-10, 246, 1620, 400), far, 1.4);
  if (town) o += drawn('M 560 262 C 620 226 700 214 780 212 H 1100 C 1160 216 1220 236 1260 262 Z', far, 1.4) + wall(690, 214, 470, 44) + tower(680, 218, 44, 66) + tower(850, 218, 44, 66) + tower(1010, 218, 44, 66) + tower(1150, 218, 44, 66);
  let grass = ''; for (let i = 0; i < 150; i++) { const y = 340 + r() * 270; grass += `M ${n(r() * 1600)} ${n(y)} l 5 5 l 5 -6 `; } o += line(grass, 1.2, 0.5);
  let stakes = ''; for (let x = -10; x < 1610; x += 13) { if (x > 1010 && x < 1100) continue; stakes += `M ${x} 304 V 268 l 5 -9 l 5 9 V 304 Z `; } o += drawn('M -10 312 V 298 H 1010 V 312 Z M 1100 312 V 298 H 1610 V 312 Z', 'edge', 1.3) + drawn(stakes, 'roof', 1) + gate(980) + gate(1086);
  o += put(F.warrior({ ...men[1], arm: 'stand', stride: 0.3 }), 1040, 330, 0.62) + put(F.warrior({ ...men[1], arm: 'stand', stride: 0.3 }), 1072, 330, 0.62, true);
  for (let i = 0; i < 15; i++) if (i < 9 || i > 10) o += tent(40 + i * 110, 352, 0.8);
  for (const x of [80, 220, 1220, 1370, 1520]) o += tent(x, 420, 1.2);
  // the general's tent, its flaps tied back, the standards beside it
  o += drawn(poly([430, 440], [468, 322], [700, 322], [738, 440]), 'toga2', 2) + drawn(poly([446, 332], [584, 262], [722, 332]), 'red', 1.9) + hatch(poly([584, 262], [722, 332], [600, 332]), 'h2') + drawn(poly([540, 440], [556, 336], [612, 336], [628, 440]), 'hole', 1.7) + drawn('M 556 336 C 552 370 540 400 524 440 H 544 C 556 404 566 370 570 336 Z M 612 336 C 616 370 628 400 644 440 H 624 C 612 404 602 370 598 336 Z', 'red', 1.6) + line('M 584 262 V 238 M 430 440 l -26 10 M 738 440 l 26 10', 3) + drawn('M 584 240 h 34 l -8 8 l 8 8 h -34 Z', 'red', 1.4) + hatch(poly([660, 332], [700, 322], [738, 440], [676, 440]), 'h2');
  o += F.g(F.banner(), 'translate(790 456) scale(1.2)') + F.g(F.eagle(), 'translate(830 460) scale(1.24)') + F.g(F.standard(), 'translate(872 456) scale(1.2)');
  // two of the staff who have come out; the suppers; the man who is to have the left wing
  o += put(F.warrior({ ...men[2], shield: 'none', arm: 'none', cloak: 'red', stride: 0.5 }), 500, 480, 1.24) + put(F.warrior({ ...men[2], shield: 'none', arm: 'none', helm: 'hair', cloak: 'toga2', stride: 0.4 }), 560, 484, 1.24, true);
  const sat = (x: number, y: number, k: number, c: string, flip: boolean, out: boolean): string => put(F.seated({ cloth: c, arm: out ? 'out' : 'down', head: 'hair', beard: l.year > 117 && l.year < 312 }), x, y, k, flip);
  o += fire(1140, 470, 1.2) + sat(1070, 476, 1.24, 'red', false, true) + sat(1212, 476, 1.24, 'toga2', true, false) + fire(330, 500, 1.3) + sat(252, 508, 1.36, 'toga2', false, true) + sat(408, 508, 1.36, 'red', true, true) + fire(930, 556, 1.6) + sat(836, 566, 1.6, 'red', false, true) + sat(1022, 566, 1.6, 'edge', true, true) + sat(1092, 572, 1.6, 'red', true, false);
  const c = new Cast('st', v.me);
  o += c.mine('you', (own) => F.warrior({ ...men[2], helm: 'hair', shield: 'none', arm: 'none', cloak: 'red', stride: 0.6, ...own }), 690, 560, 1.66) + put(F.warrior({ ...men[0], arm: 'stand', stride: 0.3 }), 1330, 560, 1.5, true) + put(F.warrior({ ...men[0], arm: 'stand', stride: 0.3 }), 150, 580, 1.6);
  return `<svg class="st-plate" data-set="eve" data-box="${c.subject().join(' ')}" viewBox="0 0 1600 620" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${DEFS}${c.defs()}${o}</svg>`;
}
