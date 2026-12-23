// A battle on the stage: the ground and the sky it was fought under, the two armies as they stood, and what the day has
// done to them so far. The picture is made of sheets of one size laid over one another, so that the stylesheet can close
// the lines, scatter them and let the mist drift without drawing anything again:
//   the country · the enemy (waiting, fighting, running) · ours (the same three) · what lies between · the near edge · the air.
// ui/stage.tsx writes the moment (engine/stageField.ts Moment) and the place where the lines meet on the box round them;
// styles.css shows the sheets that belong to it. Before the shock nobody has fallen and nothing flies.
import { cloud, DEFS, drawn, fill, hatch, house, line, n, poly, rect, series, tree } from './titleScene';
import * as F from './stageFigures';
import { afterBattle } from './stageAfter';
import type { StageView } from '../engine/stage';
import { Cast, dust, fir, ground, H, hills, sky, tower, W, wall } from './stageKit';

export type LookOf = StageView['look'];
/** Where the lines meet for a tide of 0..1. */
export const frontAt = (tide: number): number => 800 + (Math.max(0.05, Math.min(0.95, tide)) - 0.5) * 420;

const cypress = (x: number, y: number, k: number): string => tree(x, y, k);
/** a tree of the river bank in winter, without leaves */
const willow = (x: number, y: number, k: number): string => line(`M ${n(x)} ${n(y)} C ${n(x - 2 * k)} ${n(y - 26 * k)} ${n(x + 3 * k)} ${n(y - 40 * k)} ${n(x)} ${n(y - 58 * k)} M ${n(x)} ${n(y - 34 * k)} C ${n(x - 12 * k)} ${n(y - 48 * k)} ${n(x - 16 * k)} ${n(y - 58 * k)} ${n(x - 18 * k)} ${n(y - 76 * k)} M ${n(x + k)} ${n(y - 40 * k)} C ${n(x + 12 * k)} ${n(y - 52 * k)} ${n(x + 14 * k)} ${n(y - 66 * k)} ${n(x + 20 * k)} ${n(y - 80 * k)} M ${n(x)} ${n(y - 56 * k)} C ${n(x - 4 * k)} ${n(y - 70 * k)} ${n(x + 2 * k)} ${n(y - 80 * k)} ${n(x + 3 * k)} ${n(y - 92 * k)}`, 3.6 * k, 1, 'near')
  + line(`M ${n(x - 14 * k)} ${n(y - 58 * k)} l ${n(-14 * k)} ${n(-10 * k)} M ${n(x - 17 * k)} ${n(y - 68 * k)} l ${n(6 * k)} ${n(-18 * k)} M ${n(x + 14 * k)} ${n(y - 62 * k)} l ${n(16 * k)} ${n(-8 * k)} M ${n(x + 17 * k)} ${n(y - 72 * k)} l ${n(-6 * k)} ${n(-16 * k)} M ${n(x + 2 * k)} ${n(y - 80 * k)} l ${n(-9 * k)} ${n(-14 * k)}`, 1.6 * k, 1, 'near');
function reeds(x0: number, x1: number, y: number, k: number, count: number, r: () => number): string {
  let stem = '', top = '';
  for (let i = 0; i < count; i++) { const x = x0 + r() * (x1 - x0), h = (46 + r() * 40) * k, lean = (r() - 0.4) * 18 * k, yy = y + r() * 14 * k; stem += `M ${n(x)} ${n(yy)} Q ${n(x + lean * 0.2)} ${n(yy - h * 0.6)} ${n(x + lean)} ${n(yy - h)} `; if (r() < 0.55) top += `M ${n(x + lean)} ${n(yy - h)} l ${n(lean * 0.12)} ${n(-13 * k)} `; }
  return line(stem, 2 * k, 1, 'near') + line(stem, 0.9 * k, 1, 'leaf') + line(top, 4.4 * k, 1, 'near') + line(top, 2.4 * k, 1, 'roof');
}
const ripples = (x0: number, x1: number, y0: number, y1: number, many: number, r: () => number): string => { let d = ''; for (let i = 0; i < many; i++) { const t = r(), y = y0 + t * (y1 - y0), len = 18 + t * 40 + r() * 40; d += `M ${n(x0 + r() * (x1 - x0))} ${n(y)} q ${n(len / 4)} ${n(-3 - t * 3)} ${n(len / 2)} 0 t ${n(len / 2)} 0 `; } return line(d, 1, 0.6); };
/** a camp far off: tents behind a bank with stakes */
export function camp(x: number, y: number, k: number, roman: boolean): string {
  let o = ''; for (let i = 0; i < 6; i++) { const tx = x + i * 30 * k + (i % 2) * 6 * k, ty = y - (i % 2) * 7 * k; o += drawn(poly([tx, ty], [tx + 15 * k, ty - 24 * k], [tx + 30 * k, ty]), roman ? 'toga' : 'roof', 1.2) + hatch(poly([tx + 15 * k, ty - 24 * k], [tx + 30 * k, ty], [tx + 18 * k, ty]), 'h2'); }
  let st = ''; for (let i = 0; i <= 32; i++) st += `M ${n(x - 12 * k + i * 6.6 * k)} ${n(y + 9 * k)} l ${n((i % 3) - 1)} ${n(-13 * k)} `;
  return o + drawn(`M ${n(x - 20 * k)} ${n(y + 12 * k)} C ${n(x + 20 * k)} ${n(y + 2 * k)} ${n(x + 170 * k)} ${n(y + 2 * k)} ${n(x + 208 * k)} ${n(y + 12 * k)} Z`, 'hill', 1.1) + line(st, 1.8);
}
/** a camp or a town on fire: flames, and smoke that leans with the wind */
export const blaze = (x: number, y: number, k: number): string => F.g(line('M 0 -30 C -18 -66 24 -96 4 -140 C -14 -176 30 -206 14 -250', 24, 0.5, 'smoke') + line('M 34 -24 C 22 -60 58 -84 42 -128 C 32 -160 62 -182 56 -220', 16, 0.45, 'smoke') + line('M -6 -40 C -20 -72 16 -100 -2 -142 M 10 -44 C 0 -78 34 -104 16 -150 M 40 -36 C 30 -66 62 -90 48 -132', 1.3, 0.6)
  + drawn('M -34 0 C -44 -22 -24 -30 -28 -50 C -12 -40 -10 -28 -4 -18 C 0 -34 -4 -46 8 -62 C 12 -44 26 -36 24 -20 C 32 -28 32 -38 32 -46 C 46 -30 50 -14 44 0 Z', 'sun', 1.3) + fill('M -14 0 C -20 -14 -6 -20 -6 -30 C 4 -22 14 -14 12 0 Z M 24 0 C 22 -10 30 -14 30 -20 C 36 -12 38 -6 36 0 Z', 'lamp'), `translate(${x} ${y}) scale(${k})`);

/** The country behind the armies. */
export function country(l: LookOf, r: () => number, c: Cast): string {
  const night = l.sky === 'night', grey = l.sky === 'fog' || l.sky === 'sleet' || l.sky === 'snow' || l.sky === 'storm', dry = !!l.dry || l.ground === 'desert';
  const white = l.sky === 'snow' || l.sky === 'sleet';
  const sun: [number, number, number] | undefined = grey ? undefined : night ? [1080, 176, 24] : l.sky === 'dusk' ? [1040, 236, 58] : dry ? [1100, 178, 54] : undefined; // a red sun is for the end of a day, and for hot countries
  let o = sky(300, sun, night);
  if (l.sky === 'storm') { let heavy = ''; for (const [x, y, w, k] of [[-60, 150, 520, 60], [330, 176, 560, 70], [780, 150, 500, 64], [1160, 180, 520, 72]] as [number, number, number, number][]) heavy += dust(x, y, w, k, 'smoke'); o += heavy + drawn('M 1010 172 L 984 214 L 1002 212 L 976 262 L 1026 204 L 1006 206 L 1030 172 Z', 'glint', 1.2); }
  else if (grey) o += dust(-40, 172, 520, 40) + dust(420, 156, 620, 46) + dust(980, 176, 660, 42);
  else o += cloud(210, 168, 300, 24) + cloud(880, 150, 220, 16);
  const ground0 = (y: number, tint: string, seed = 7) => ground(y, tint, seed, white);
  const earth = dry ? 'toga2' : 'hill';
  switch (l.ground) {
    case 'hills': o += hills(250, 100, 9, 'far', 0.5) + hills(290, 84, 27, white ? 'marble' : 'shade', 0.7) + ground0(300, earth); break;
    case 'pass': {
      o += hills(262, 70, 14, 'far', 0.4);
      const a = 'M 0 0 L 390 0 C 430 60 412 120 460 176 C 500 214 500 262 540 330 L 0 420 Z', b = 'M 1600 0 L 1190 0 C 1170 70 1170 130 1120 184 C 1090 222 1090 270 1050 330 L 1600 420 Z';
      let k = ''; for (let i = 0; i < 120; i++) { const left = i % 2 === 0, x = left ? r() * 430 : 1160 + r() * 420, y = 60 + r() * 250; k += `M ${n(x)} ${n(y)} l ${n(left ? 14 + r() * 14 : -14 - r() * 14)} ${n(34 + r() * 46)} l ${n(left ? -5 : 5)} ${n(10 + r() * 12)} `; }
      o += drawn(a, 'shade', 1.6) + hatch(a, 'h2', 0.8) + drawn(b, 'shade', 1.6) + hatch(b, 'h1', 0.9) + line(k, 1.3, 0.8);
      for (const [x, y, s] of [[452, 176, 0.5], [420, 128, 0.42], [1128, 180, 0.52], [1176, 120, 0.44]] as [number, number, number][]) o += fir(x, y, s);
      if (white) o += fill('M 0 0 L 390 0 C 430 60 412 120 460 176 L 420 170 C 400 130 392 90 330 60 L 0 70 Z M 1600 0 L 1190 0 C 1170 70 1170 130 1120 184 L 1170 170 C 1196 130 1210 90 1270 66 L 1600 80 Z', 'marble', ' opacity=".8"');
      o += ground0(304, earth); break;
    }
    case 'forest':
      o += hills(258, 46, 9, 'far', 0.4);
      for (const [y, k, step] of [[288, 1.05, 34], [308, 1.6, 58]] as [number, number, number][]) for (let x = -10; x < W + 20; x += step * (0.7 + r() * 0.6)) o += fir(x, y + r() * 8, k * (0.8 + r() * 0.5), white && r() < 0.5);
      o += ground0(300, earth);
      // boughs brought down by the wind
      if (l.sky === 'storm') o += line('M 560 384 L 660 366 M 598 378 l -10 -22 M 622 373 l 16 -22 M 1010 372 L 1110 392 M 1048 380 l 14 -24 M 1076 386 l 20 -14', 7) + line('M 560 384 L 660 366 M 1010 372 L 1110 392', 3.4, 1, 'roof');
      break;
    case 'river':
      if (l.sky === 'sleet') {
        // the river they were sent across lies behind them, with ice along its banks
        o += hills(252, 34, 21, 'far', 0.35) + ground0(262, earth, 7);
        const w = 'M 0 268 C 300 256 560 274 820 262 S 1320 252 1600 266 V 306 C 1300 296 1080 306 820 312 S 280 298 0 318 Z';
        o += drawn(w, 'water', 1.4) + ripples(0, 1580, 272, 306, 70, r);
        let ice = ''; for (let i = 0; i < 22; i++) { const x = r() * 1560, y = 274 + r() * 26; ice += `M ${n(x)} ${n(y)} l ${n(12 + r() * 16)} ${n(-3)} l ${n(10 + r() * 10)} 4 l ${n(-14)} 5 Z `; } o += drawn(ice, 'marble', 0.8);
        for (const [x, k] of [[96, 1.1], [250, 0.8], [470, 0.7], [700, 0.62], [1010, 0.66], [1180, 0.9], [1370, 0.76], [1540, 1.2]]) o += willow(x, 266 + k * 4, k);
      } else {
        o += hills(256, 60, 33, 'far', 0.4) + hills(276, 24, 6, 'far2', 0.3) + ground0(300, earth);
        const w = 'M 782 300 C 770 330 742 352 700 390 C 640 446 580 520 500 640 H 1100 C 1020 520 962 446 900 390 C 866 352 846 330 838 300 Z';
        o += drawn(w, 'water', 1.6) + ripples(770, 846, 304, 348, 14, r) + ripples(700, 890, 352, 410, 26, r) + ripples(560, 1010, 420, 610, 60, r);
        if (white) { let ice = ''; for (let i = 0; i < 26; i++) { const t = r(), y = 320 + t * 280, half = 30 + t * 230, x = 800 + (r() - 0.5) * 2 * half, s = 0.6 + t; ice += `M ${n(x)} ${n(y)} l ${n(18 * s)} ${n(-5 * s)} l ${n(20 * s)} ${n(6 * s)} l ${n(-16 * s)} ${n(8 * s)} Z `; } o += drawn(ice, 'marble', 1); }
        else { for (const [x, y, k] of [[640, 304, 0.8], [560, 300, 0.6], [1000, 304, 0.9], [1090, 300, 0.6]]) o += cypress(x, y, k * 1.5); o += reeds(560, 640, 470, 0.7, 26, r) + reeds(960, 1040, 474, 0.7, 26, r); }
      }
      break;
    case 'lake': {
      // Trasimene: the water on one hand, the hill on the other, and between them the road
      o += hills(214, 26, 17, 'far', 0.25);
      o += drawn('M 0 214 H 1100 V 330 H 0 Z', 'water', 1.2) + ripples(0, 940, 226, 316, 120, r);
      const hill = 'M 560 336 C 640 320 700 292 790 250 C 880 206 960 188 1060 166 C 1180 138 1300 110 1420 92 C 1500 82 1560 84 1620 90 V 420 H 560 Z';
      o += ground0(320, earth) + drawn(hill, 'hill', 1.6) + hatch(hill, 'soft', 0.5);
      let cut = ''; for (let i = 0; i < 120; i++) { const x = 720 + r() * 880, top = 300 - (x - 560) * 0.19; const y = top + r() * (380 - top); cut += `M ${n(x)} ${n(y)} q 12 ${n(4 + r() * 4)} ${n(22 + r() * 18)} ${n(-3 + r() * 4)} `; } o += line(cut, 1, 0.55);
      for (const [x, y, k] of [[900, 210, 1.5], [936, 200, 1.2], [1130, 156, 1.7], [1166, 148, 1.3], [1350, 112, 1.8], [1390, 106, 1.4], [1250, 134, 1.1]]) o += cypress(x, y, k);
      o += drawn('M 0 352 C 300 340 560 348 760 340 C 980 330 1200 344 1600 338 V 372 C 1200 380 900 372 700 380 C 460 390 220 384 0 396 Z', 'stone', 0.9) + reeds(20, 420, 332, 0.7, 70, r);
      break;
    }
    case 'marsh': {
      o += hills(262, 40, 21, 'far', 0.4) + hills(280, 20, 5, 'far2', 0.3) + ground0(300, earth);
      for (const [x, y, w] of [[110, 352, 190], [470, 338, 150], [860, 352, 210], [1230, 340, 170], [330, 430, 260], [980, 440, 300], [1400, 430, 210]]) o += drawn(`M ${x} ${y} C ${x + w * 0.2} ${y - 13} ${x + w * 0.8} ${y - 12} ${x + w} ${y} C ${x + w * 0.8} ${y + 14} ${x + w * 0.25} ${y + 15} ${x} ${y} Z`, 'water', 1.2) + line(`M ${x + w * 0.2} ${y} h ${w * 0.3} M ${x + w * 0.45} ${y + 6} h ${w * 0.3}`, 1, 0.6);
      o += reeds(0, 1600, 306, 0.75, 220, r) + reeds(0, 1600, 384, 0.95, 90, r); break;
    }
    case 'desert': {
      const dune = (y: number, rise: number, s: number, tint: string) => hills(y, rise, s, tint, 0.3);
      o += dune(268, 34, 44, 'far2') + dune(290, 26, 12, 'toga2') + fill(rect(0, 296, W, H - 296), 'toga2');
      let d = ''; for (let i = 0; i < 90; i++) { const t = r(), y = 306 + t * 300, w = 60 + t * 160; d += `M ${n(r() * W)} ${n(y)} q ${n(w / 2)} ${n(-5 - t * 8)} ${n(w)} 0 `; } o += line(d, 1, 0.45);
      let st = ''; for (let i = 0; i < 26; i++) { const x = r() * W, y = 330 + r() * 250; st += `M ${n(x)} ${n(y)} l 5 -5 l 8 1 l 4 5 Z `; } o += drawn(st, 'stone', 0.9);
      if (l.folk === 'parthians') for (const [x, k] of [[1290, 0.62], [1356, 0.6], [1424, 0.64], [1490, 0.6]]) o += c.put('camel', F.camel, x, 312, k, true);
      break;
    }
    case 'sea': {
      // a landing: the ships as near as their keels allow, and the cliffs behind the beach
      o += drawn(rect(0, 236, W, H - 236 + 10), 'water', 1.2) + ripples(0, 1000, 244, 330, 110, r);
      const cliff = 'M 860 330 C 880 270 900 236 960 214 L 1040 206 L 1090 190 L 1190 184 L 1250 168 L 1390 160 L 1460 148 L 1620 142 V 420 H 860 Z';
      let k = ''; for (let i = 0; i < 70; i++) { const x = 910 + r() * 690, top = 300 - (x - 860) * 0.2; k += `M ${n(x)} ${n(top + r() * 40)} l ${n(-4 + r() * 8)} ${n(30 + r() * 50)} `; }
      o += drawn(cliff, 'marble', 1.7) + line(k, 1.1, 0.55) + hatch('M 860 330 C 880 270 900 236 960 214 L 960 330 Z', 'h2') + drawn('M 700 336 C 860 316 1200 318 1600 312 V 640 H 420 C 520 520 560 380 700 336 Z', dry ? 'toga2' : 'stone', 1.4);
      let sh = ''; for (let i = 0; i < 120; i++) sh += `M ${n(720 + r() * 860)} ${n(350 + r() * 240)} h ${n(3 + r() * 9)} `; o += line(sh, 1.5, 0.5);
      const ship = (x: number, y: number, s: number) => F.g(drawn('M -150 0 C -160 -22 -176 -40 -166 -62 C -150 -54 -140 -34 -118 -30 H 96 C 122 -32 136 -46 140 -66 C 156 -48 150 -18 128 4 L 158 14 L 118 18 C 40 30 -90 30 -150 0 Z', 'roof', 1.8) + line('M -140 -8 C -60 8 60 8 130 -6 M -118 -30 C -40 -18 40 -18 96 -30', 1.2) + line(Array.from({ length: 13 }, (_, i) => `M ${-104 + i * 16} -10 l -16 40 `).join(''), 2.6) + line('M 0 -30 V -170', 5) + line('M 0 -30 V -170', 2.4, 1, 'wall') + drawn('M -62 -164 C -20 -158 20 -158 62 -164 C 52 -130 54 -100 58 -74 C 20 -66 -20 -66 -58 -74 C -54 -100 -52 -130 -62 -164 Z', 'toga', 1.6) + line('M -30 -160 C -26 -130 -26 -100 -28 -70 M 0 -159 V -68 M 30 -160 C 26 -130 26 -100 28 -70', 1, 0.6), `translate(${x} ${y}) scale(${s})`);
      o += ship(250, 262, 0.62) + ship(560, 256, 0.5) + ship(60, 330, 0.95) + ship(420, 330, 0.85) + ripples(0, 640, 336, 440, 60, r) + ripples(0, 460, 440, 610, 50, r); break;
    }
    case 'walls': case 'rampart': {
      o += hills(262, 60, 12, 'far', 0.4) + ground0(300, earth);
      const held = l.ground === 'rampart', defenders = held ? F.romansOf(l.age, l.year) : F.foesOf(l.foe, l.age, l.year, l.folk), land = o;
      o = '';
      let men = ''; for (let i = 0; i < 34; i++) if (l.did !== 'breach' || i < 3 || i > 10) men += c.put(`d${i % 3}`, () => F.warrior({ ...defenders[i % 3], stride: 0.4 }), 752 + i * 26 + (i % 2) * 4, 216 + (i % 3) * 2, 0.5, true);
      if (held) men += himself(c, defenders[0], 'wait', true, 1090, 218, 0.72, true);
      o += `<g class="st-shut">${men}</g>`;
      const down = l.did === 'breach', stuff = dry ? 'toga2' : 'wall';
      if (down) { // the tower has gone, and a length of the wall with it: the town through the gap, and a slope of blocks
        for (let i = 0; i < 5; i++) o += house(846 + i * 34, 300 + (i % 2) * 5, 34, 44 + (i * 17) % 30, r).still;
        o += wall(730, 322, 110, 124, stuff) + wall(1010, 322, 620, 124, stuff) + drawn('M 838 184 L 852 206 L 844 226 L 868 246 L 862 270 L 890 296 L 884 326 L 836 326 Z M 1012 184 L 996 212 L 1004 232 L 980 256 L 984 282 L 958 304 L 962 326 L 1014 326 Z', stuff, 1.6);
        let blocks = ''; for (let i = 0; i < 90; i++) { const p = r(), x = 922 + (r() - 0.5) * (120 + p * 330), y = 292 + p * 96, w = 12 + r() * 20 + p * 10; blocks += `M ${n(x)} ${n(y)} l ${n(w)} ${n(-5 + r() * 10)} l ${n(-2 + r() * 4)} ${n(9 + p * 7)} l ${n(-w)} ${n(-3 + r() * 6)} Z `; }
        o += drawn('M 850 326 C 872 290 960 288 990 326 L 1100 384 C 1000 404 820 404 740 384 Z', 'stone', 1.3) + drawn(blocks, stuff, 1.2) + cloud(920, 250, 190, 16);
      } else o += wall(730, 322, 900, 124, stuff);
      for (const x of down ? [716, 1290, 1540] : [716, 1010, 1290, 1540]) o += tower(x, 326, 84, 178, dry ? 'toga2' : 'wall');
      // the gate, and the ram's shed against the wall
      o += drawn('M 1130 322 V 262 a 34 34 0 0 1 68 0 V 322 Z', 'hole', 1.6) + `<g class="st-shut">${drawn('M 1136 322 V 264 a 28 28 0 0 1 56 0 V 322 Z', 'roof', 1.4)}${line('M 1164 236 V 322 M 1136 270 H 1192 M 1136 296 H 1192', 1.6)}</g>`;
      // a wall that Rome holds stands on our side of the picture, with a ditch before it
      o = held ? land + F.g(o, `translate(${W} 0) scale(-1 1)`) + drawn('M 0 336 C 300 344 620 342 868 334 L 872 344 C 620 356 300 358 0 350 Z', 'hole', 1.2) : land + o;
      break;
    }
    default: o += hills(262, 40, 21, 'far', 0.4) + hills(282, 22, 5, 'far2', 0.3) + ground0(300, earth);
  }
  return o;
}

export type Pose = 'wait' | 'fight' | 'run';
/** one rank after another, three deep into the picture: [feet, size, gap, how many, first step] */
const ROWS: [number, number, number, number, number][] = [[346, 0.56, 25, 30, 26], [414, 0.86, 37, 24, 8], [512, 1.34, 58, 17, -14]];
/** how a man of the line stands while he waits, and how he runs */
export function posed(m: F.Look, pose: Pose): F.Look {
  if (pose === 'run') return { ...m, arm: 'none', stride: 1.25 };
  return pose === 'wait' ? { ...m, stride: 0.45, arm: m.arm === 'pike' ? 'pikeup' : m.arm === 'bow' ? 'bowdown' : m.arm === 'falx' || m.arm === 'axe' ? 'none' : 'stand' } : m;
}
/** the player among them: in the front of the nearest rank, a horsehair crest and a red cloak if men are under him */
const himself = (c: Cast, man: F.Look, pose: Pose, chief: boolean, x: number, y: number, k: number, flip = false): string =>
  c.mine(`you${pose[0]}`, (own) => F.warrior({ ...posed(man, pose), ...(chief ? { cloak: 'red', helm: man.helm === 'ridge' ? 'ridge' as const : 'crested' as const, plume: 'red' } : {}), ...(pose === 'run' ? { shield: 'none' as const } : {}), ...own }), x, y, k, flip);
function ours(l: LookOf, c: Cast, pose: Pose, chief = false): string {
  if (l.ground === 'rampart') return ''; // they stand on the wall
  const r = series(91), men = F.romansOf(l.age, l.year); let out = '';
  ROWS.forEach(([y, k, gap, many, off], ri) => {
    let a = '', st = '';
    if (pose === 'run') {
      for (let i = 0; i < Math.round(many * 0.55); i++) { const p = i % 3, x = -i * gap * 1.75 - 50 * k + (r() - 0.5) * gap, yy = y + (r() - 0.5) * 30 * k; a += c.put(`ur${p}`, () => F.g(F.warrior({ ...posed(men[p], 'run'), shield: p ? men[p].shield : 'none' }), 'rotate(7)'), x, yy, k, true); }
      if (ri === 2) a += himself(c, men[0], pose, chief, -gap * 2.6, y + 8, k * 1.06, true);
      out += a; return;
    }
    for (let i = 0; i < many; i++) {
      const j = (r() - 0.5) * gap * (pose === 'wait' ? 0.12 : 0.3), yy = y + (r() - 0.5) * (pose === 'wait' ? 3 : 9) * k, p = i < 2 ? 0 : i < 6 ? (i % 2 ? 1 : 2) : (i + ri) % 3, x = -i * gap - 26 * k + j + off;
      a = (ri === 2 && i === 1 ? himself(c, men[0], pose, chief, x, yy + 4, k * 1.06) : c.put(`u${pose[0]}${p}`, () => F.warrior(posed(men[p], pose)), x, yy, k)) + a;
      if (i === 3 || i === 11) st += i === 3 ? (ri === 1 && l.year >= -103 ? c.put('eagle', F.eagle, x - 8 * k, yy - 24 * k, k * 0.95) : c.put('std', F.standard, x - 8 * k, yy - 24 * k, k * 0.95)) : c.put('banner', () => (l.age === 'late' ? F.draco() : F.banner()), x - 8 * k, yy - 24 * k, k * 0.95);
    }
    out += st + a;
  });
  return out;
}
/** what the enemy carries over his ranks */
export function sign(l: LookOf): string {
  switch (l.foe) {
    case 'romans': return F.banner('near');
    case 'dacians': case 'mailed': return F.draco();
    case 'riders': return l.folk === 'parthians' ? F.draco() : line('M 0 0 V -130', 3.6) + drawn('M -8 -130 C -10 -112 -4 -104 0 -98 C 4 -104 10 -112 8 -130 Z', 'near', 1.2);
    case 'punic': return line('M 0 0 V -140', 3.8) + drawn('M 0 -160 a 10 10 0 1 0 .1 0 Z', 'gold', 1.4) + line('M -10 -158 C -8 -172 8 -172 10 -158', 2.6, 1, 'gold');
    case 'pikes': return F.banner('gold');
    case 'slaves': case 'hillmen': return line('M 0 0 V -130', 3.6) + drawn('M 0 -130 C 14 -136 24 -122 40 -130 L 36 -108 C 24 -102 12 -114 0 -108 Z', 'edge', 1.3);
    default: return line('M 0 0 V -128', 3.8) + drawn('M -16 -130 C -10 -142 6 -144 12 -138 L 18 -141 L 17 -134 L 22 -130 L 14 -126 L 10 -118 L 7 -126 L -6 -126 L -10 -118 L -13 -126 Z', 'gold', 1.4);
  }
}
function theirs(l: LookOf, c: Cast, pose: Pose): string {
  if (l.ground === 'walls') return '';
  const r = series(l.ground.length * 131 + l.foe.length * 17 + 5), men = F.foesOf(l.foe, l.age, l.year, l.folk), rides = l.foe === 'riders' || l.foe === 'mailed', shot = l.folk === 'parthians', drilled = l.foe === 'romans' || l.foe === 'pikes';
  const down = (x: number, k: number) => (l.ground === 'lake' ? Math.max(0, x) * 0.17 * (0.5 + k * 0.4) : 0); // they come down the hill
  let out = '';
  ROWS.forEach(([y, k, gap, many, off], ri) => {
    let a = '', st = '';
    const up = rides && (ri !== 1 || shot);
    const horse = (p: number, q: Pose) => () => F.rider({ ...men[l.foe === 'mailed' && p === 1 && !shot ? 0 : p], ...(q === 'fight' ? {} : { arm: q === 'run' ? 'none' : men[p].arm === 'bow' ? 'bowdown' : 'none' }) }, ['edge', 'roof', 'shade'][p], l.foe === 'mailed' && (!shot || p === 2));
    if (pose === 'run') {
      for (let i = 0; i < Math.round(many * 0.5); i++) { const p = i % 3, x = i * gap * (up ? 2.6 : 1.9) + 60 * k + (r() - 0.5) * gap, yy = y + (r() - 0.5) * 30 * k - down(x, k); if (x < 1300) a += up ? c.put(`hr${p}`, horse(p, 'run'), x + 40 * k, yy, k * 0.92) : c.put(`tr${p}`, () => F.g(F.warrior({ ...posed(men[p], 'run'), shield: p ? men[p].shield : 'none' }), 'rotate(7)'), x, yy, k); }
      out += a; return;
    }
    for (let i = 0; i < many; i++) {
      const wide = up ? 2.1 : l.foe === 'pikes' ? 1.05 : 1.14, still = pose === 'wait' ? 0.6 : 1, j = (r() - 0.5) * gap * (drilled ? 0.25 : 0.7) * still, p = l.foe === 'pikes' ? (i < 8 ? i % 2 : i % 3) : (i * 2 + ri) % 3, x = i * gap * wide + 26 * k + j + off, yy = y + (r() - 0.5) * (drilled ? 8 : 18) * k * still - down(x, k);
      if (x > 1300) break;
      a = (up ? c.put(`h${pose[0]}${p}`, horse(p, pose), x + 40 * k, yy, k * 0.92, true) : c.put(`t${pose[0]}${p}`, () => F.warrior(posed(men[p], pose)), x, yy, k, true)) + a;
      if (i === 4 || i === 10) st += c.put('fstd', () => sign(l), x, yy - 24 * k, k * 0.95, l.foe === 'dacians' || rides);
    }
    out += st + a;
    if (ri === 1 && l.elephants) out += c.put('ele', F.elephant, 250, y + 14, 1.12, true) + c.put('ele', F.elephant, 520, y + 6, 1.02, true);
  });
  return out;
}
/** The dead and their gear, first a few and then more; and what is in the air at the shock. */
function between(l: LookOf, c: Cast, r: () => number): { few: string; many: string; air: string } {
  const them = F.foesOf(l.foe, l.age, l.year, l.folk), red = l.age === 'manipular' || l.year < 1;
  const a = (x: number, y: number, k: number, flip = false) => c.put('fu', () => F.fallen(red ? 'stone' : 'red', l.age === 'late' ? 'oval' : l.year < 1 ? 'scutum' : 'tile'), x, y, k, flip);
  const b = (x: number, y: number, k: number, flip = true) => c.put('ft', () => F.fallen(them[0].tunic ?? 'edge', them[0].shield, them[0].paint), x, y, k, flip);
  const spears = (d: string) => line(d, 3.4) + line(d, 1.4, 1, 'roof');
  let air = ''; for (let i = 0; i < 26; i++) { const x = -360 + r() * 720, y = 226 + r() * 74, d = x < 0 ? 1 : -1; air += `M ${n(x)} ${n(y)} l ${n(d * 30)} ${n(5 + r() * 9)} `; }
  if (l.ground === 'rampart') return { few: b(-60, 372, 0.72) + b(60, 430, 0.95), many: b(-150, 366, 0.7) + b(10, 380, 0.74, false) + b(-90, 440, 0.95) + spears('M -140 400 l 50 -12 M 40 392 l 40 6'), air: '' };
  if (l.ground === 'walls') return { few: a(-120, 356, 0.7) + a(-220, 440, 0.95), many: a(-60, 366, 0.72, true) + a(-330, 372, 0.7) + spears('M -160 420 l 50 -12 M -40 382 l 40 6'), air: '' };
  return { few: a(-150, 446, 0.95) + spears('M -60 440 l 54 -20 M 60 452 l 50 -8'),
    many: a(-190, 500, 1.24) + b(120, 446, 0.95) + b(170, 504, 1.22) + a(-20, 494, 1.2, true) + b(30, 380, 0.7) + a(-90, 384, 0.7) + spears('M -100 492 l 74 -30 M 70 500 l 60 -8 M -270 506 l 60 -12 M 210 470 l 40 -24'),
    air: line(air, 1.9, 0.9) };
}
/** Ladders, laid in the grass at first and then against the wall; a tower on wheels, a ram under its shed. */
function siege(l: LookOf, c: Cast): { laid: string; up: string; taken: string } {
  const ladder = (x: number, y: number, dx: number, dy: number): string => { let d = `M ${x} ${y} L ${x + dx} ${y + dy} M ${x + 17} ${y + 3} L ${x + dx + 15} ${y + dy + 3} `; for (let i = 1; i < 10; i++) d += `M ${n(x + dx * (i / 10))} ${n(y + dy * (i / 10))} l 16 3 `; return line(d, 4) + line(d, 1.9, 1, 'roof'); };
  const held = l.ground === 'rampart', men = held ? F.foesOf(l.foe, l.age, l.year, l.folk) : F.romansOf(l.age, l.year), who = held ? 'tf' : 'uf', climb = (x: number, y: number): string => [0.28, 0.56, 0.84].map((t, i) => c.put(`${who}${i}`, () => F.warrior(men[i]), x + 46 * t + 6, y - 150 * t, 0.5)).join('');
  let up = ''; for (const x of l.did === 'breach' ? [1090, 1226] : [850, 930, 1226]) up += ladder(x, 352, 46, -158) + climb(x, 352);
  const flat = (x: number, y: number): string => { let d = `M ${x} ${y} L ${x + 150} ${y - 12} M ${x + 6} ${y + 12} L ${x + 156} ${y} `; for (let i = 1; i < 9; i++) d += `M ${x + i * 17} ${n(y - i * 1.35)} l 6 12 `; return line(d, 3.6) + line(d, 1.7, 1, 'roof'); };
  return { laid: flat(620, 400) + flat(560, 462), up, taken: held ? '' : c.put('banner', () => F.banner(), 758, 146, 0.7) + c.put('banner', () => F.banner(), 1052, 146, 0.7) + [772, 800, 1060, 1090, 880, 930].map((x, i) => c.put(`uw${i % 3}`, () => F.warrior(posed(men[i % 3], 'wait')), x, x > 850 && x < 1000 ? 216 : 150, 0.5)).join('') };
}
/** The nearest edge: what the painter stands behind. */
function near(l: LookOf, r: () => number): string {
  let o = '';
  if (l.ground === 'sea') return '';
  if (l.ground === 'forest') return fir(330, 640, 2.1) + fir(1290, 650, 2.3, l.sky === 'snow') + fir(60, 640, 2.4) + fir(1540, 640, 2);
  if (l.ground === 'marsh') return reeds(0, 560, 612, 1.7, 90, r) + reeds(1060, 1600, 612, 1.7, 90, r);
  if (l.ground === 'lake') return drawn('M 0 520 C 300 508 560 530 800 540 C 1000 552 1200 566 1600 560 V 640 H 0 Z', 'water', 1.4) + ripples(0, 1580, 536, 600, 60, r) + reeds(0, 470, 530, 1.5, 80, r) + reeds(1240, 1600, 566, 1.3, 40, r);
  if (l.ground === 'desert') return '';
  for (let i = 0; i < 26; i++) { const gx = r() * W; o += line(`M ${n(gx)} 622 q -4 -16 -10 -24 M ${n(gx)} 622 q 0 -18 3 -30 M ${n(gx)} 622 q 6 -12 13 -18`, 2, 0.9, 'near'); }
  return o;
}
/** Mist or dust in level bands, cut as an engraver cuts them: a pale shape and ruled lines. */
function bands(list: [number, number, number, number, number][], tint: string, r: () => number): string {
  let o = '';
  for (const [x, y, w, h, op] of list) {
    const d = `M ${x} ${y} C ${n(x + w * 0.12)} ${n(y - h * 1.1)} ${n(x + w * 0.3)} ${n(y - h * 0.5)} ${n(x + w * 0.46)} ${n(y - h)} S ${n(x + w * 0.86)} ${n(y - h * 0.7)} ${x + w} ${y} C ${n(x + w * 0.8)} ${n(y + h * 0.9)} ${n(x + w * 0.62)} ${n(y + h * 0.4)} ${n(x + w * 0.44)} ${n(y + h * 0.85)} S ${n(x + w * 0.1)} ${n(y + h * 0.7)} ${x} ${y} Z`;
    let ru = ''; for (let i = 0; i < 7; i++) { const yy = y - h * 0.6 + (i / 6) * h * 1.2, len = w * (0.25 + r() * 0.4); ru += `M ${n(x + w * 0.12 + r() * w * 0.36)} ${n(yy)} h ${n(len)} `; }
    o += fill(d, tint, ` opacity="${op}"`) + line(ru, 0.9, 0.3);
  }
  return o;
}
function air(l: LookOf, r: () => number): [cls: string, body: string][] {
  if (l.sky === 'fog') {
    const deep = l.ground === 'lake';
    return [['st-drift', bands([[-160, 262, 900, 34, 0.9], [420, 292, 1000, 30, deep ? 0.86 : 0.7], [980, 250, 760, 28, 0.7], [-60, 330, 760, 24, 0.62], [760, 350, 940, 24, 0.6]], 'mist', r)], ['st-drift st-back', bands([[-140, 400, 820, 24, 0.5], [620, 430, 1060, 26, 0.52], [100, 476, 900, 18, 0.42], [900, 204, 700, 22, 0.6]], 'mist', r)]];
  }
  if (l.sky === 'dust') return [['st-drift', bands([[-120, 300, 720, 26, 0.62], [560, 318, 860, 30, 0.6], [1080, 286, 620, 24, 0.6]], 'sand', r)], ['st-drift st-back', bands([[160, 424, 720, 20, 0.42], [860, 452, 800, 22, 0.46], [-120, 486, 640, 18, 0.4]], 'sand', r)]];
  if (l.sky === 'sleet' || l.sky === 'snow' || l.sky === 'storm') {
    // one sheet, drawn twice, so that it can fall for ever
    let d = '', dots = ''; const wet = l.sky !== 'snow';
    for (let i = 0; i < 150; i++) { const x = -60 + r() * (W + 160), y = r() * H; if (wet) d += `M ${n(x)} ${n(y)} l ${n(-7 - r() * 4)} ${n(26 + r() * 20)} `; if (l.sky !== 'storm' && r() < 0.8) dots += `M ${n(x + 30)} ${n(y + 11)} h .1 `; }
    const one = (l.sky === 'storm' ? line(d, 1.3, 0.55, 'glint') + line(d, 0.5, 0.4) : line(d, 1.3, 0.7, 'snow')) + line(dots, wet ? 3.4 : 4.6, 0.95, 'snow');
    return [['', `<g class="st-fall${wet ? ' fast' : ''}">${one}${F.g(one, `translate(0 ${-H})`)}</g>`]];
  }
  return [];
}

/** The sheets of a battle, one over another. */
export function battlePlate(v: StageView, key: string): string {
  const after = v.end ? afterBattle(v, key) : undefined; if (after) return after; // when it is over the sheets of the fight give way to the field after it
  const l = v.look, c = new Cast(key, v.me), chief = !/^(|.*(miles|soldier|legionary|recruit).*)$/i.test(v.us[0]?.role ?? ''), r = series(l.ground.length * 131 + l.foe.length * 17 + 5);
  const back = country(l, r, c), held = l.ground === 'rampart', walls = l.ground === 'walls' || held, sg = walls ? siege(l, c) : undefined, mid = between(l, c, r);
  const open = !walls && l.ground !== 'lake' && l.ground !== 'forest' && l.ground !== 'pass' && l.ground !== 'sea' && l.ground !== 'river';
  const theirCamp = open ? camp(1130, l.ground === 'desert' ? 290 : 284, 0.8, l.foe === 'romans') : '', ourCamp = open ? camp(330, 288, 0.8, true) : '';
  const men: [string, string][] = [['st-theirs st-wait', theirs(l, c, 'wait')], ['st-theirs st-fight', theirs(l, c, 'fight')], ['st-theirs st-run', theirs(l, c, 'run')], ['st-ours st-wait', ours(l, c, 'wait', chief)], ['st-ours st-fight', ours(l, c, 'fight', chief)], ['st-ours st-run', ours(l, c, 'run', chief)]];
  const skyCls = ` st-sky-${l.sky ?? 'clear'}${l.sky === 'night' ? ' st-dark' : ''}`;
  const sheet = (cls: string, body: string): string => (body ? `<svg class="st-plate ${cls}${skyCls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${body}</svg>` : '');
  const moved = (body: string) => (body ? `<g class="st-shift">${body}</g>` : '');
  const sheets = men.map(([cls, body]) => sheet(cls, moved(body)));
  const airs = air(l, r).map(([cls, body]) => sheet(`st-air ${cls}`, body));
  // the cast is known only when all have been placed: it stands in the first sheet
  const fires = open ? sheet('st-only won', blaze(1200, 292, 0.8)) + sheet('st-only lost', blaze(400, 296, 0.8)) : '';
  const turned = (body: string) => (held ? F.g(body, `translate(${W} 0) scale(-1 1)`) : body);
  const extra = sg ? sheet('st-only laid', turned(sg.laid)) + sheet(`st-only up${held ? ' foes' : ''}`, turned(sg.up)) + (held ? sheet('st-only lost', blaze(240, 200, 0.8)) : sheet('st-only won', sg.taken + blaze(1420, 200, 0.8))) : '';
  const rest = `${fires}${extra}${sheets.slice(0, 3).join('')}${sheet('st-only few', moved(mid.few))}${sheet('st-only many', moved(mid.many))}${sheets.slice(3).join('')}${sheet('st-only shot', moved(mid.air))}${sheet('st-near', near(l, r))}${airs.join('')}`;
  return `<div class="st-field st-on-${l.ground}">${sheet('st-land', `${DEFS}${c.defs()}${F.g(back + theirCamp + ourCamp)}`)}${rest}</div>`;
}
