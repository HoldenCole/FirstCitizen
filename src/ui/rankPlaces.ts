// Where the front rank stands when it is not in a field (R744): in an open gate, in a breach, or on two decks that are held together by
// their hooks. Drawn behind the men (ui/rankArt.ts), in the measure of its sheet, and with the lines of the other plates.
import { cloud, drawn, fill, hatch, house, line, n, rect, series } from './titleScene';
import * as F from './stageFigures';
import { ground, H, hills, sky, tower, W, wall } from './stageKit';
import type { LookOf } from './stageBattle';

const waves = (x0: number, x1: number, y0: number, y1: number, many: number, r: () => number): string => { let d = ''; for (let i = 0; i < many; i++) { const t = r(), l = 14 + t * 30; d += `M ${n(x0 + r() * (x1 - x0 - l))} ${n(y0 + t * (y1 - y0))} q ${n(l / 4)} -4 ${n(l / 2)} 0 t ${n(l / 2)} 0 `; } return line(d, 1.2, 0.6); };
const ship = (x: number, y: number, s: number, dir = 1): string => F.g(drawn('M -150 0 C -160 -22 -176 -40 -166 -62 C -150 -54 -140 -34 -118 -30 H 96 C 122 -32 136 -46 140 -66 C 156 -48 150 -18 128 4 L 158 14 L 118 18 C 40 30 -90 30 -150 0 Z', 'roof', 1.8) + line(Array.from({ length: 13 }, (_, i) => `M ${-104 + i * 16} -10 l -16 40 `).join(''), 2.6) + line('M 0 -30 V -170', 4) + drawn('M -62 -164 C -20 -158 20 -158 62 -164 C 52 -130 54 -100 58 -74 C 20 -66 -20 -66 -58 -74 C -54 -100 -52 -130 -62 -164 Z', 'toga', 1.6), `translate(${x} ${y}) scale(${s * dir} ${s})`);
/** Two decks side by side, and the water between them. */
export function decks(): string {
  const r = series(19), far = 338; let o = sky(262) + cloud(230, 150, 300, 24) + cloud(1010, 120, 260, 20) + drawn(rect(-10, 250, W + 20, H - 240), 'water', 1.2) + waves(0, W, 258, 334, 120, r);
  o += ship(300, 292, 0.5) + ship(560, 284, 0.36) + ship(1080, 286, 0.4, -1) + ship(1370, 296, 0.56, -1);
  const deck = (left: boolean): string => {
    const x = (t: number): number => (left ? 792 - t * 24 : 808 + t * 40), edge = left ? -20 : W + 20, d = `M ${edge} ${far} H ${x(0)} L ${x(1)} ${H + 10} H ${edge} Z`; let planks = '';
    for (const y of [356, 380, 410, 446, 490, 542, 602]) planks += `M ${edge} ${y} H ${n(x((y - far) / (H - far)))} `;
    for (let i = 0; i < 46; i++) { const k = [356, 380, 410, 446, 490, 542][i % 6], to = [380, 410, 446, 490, 542, 602][i % 6], q = left ? r() * 760 : 850 + r() * 740; planks += `M ${n(q)} ${k} L ${n(q + (q - 800) * 0.02)} ${to} `; }
    // the rail on the far side, with the shields hung on it, and the mast with its ropes
    let rail = drawn(rect(left ? -20 : 812, far - 20, left ? 806 : 820, 22), 'roof', 1.6); for (let i = 0; i < 12; i++) { const q = left ? 40 + i * 62 : 850 + i * 62; rail += `<circle cx="${q}" cy="${far - 12}" r="13" fill="var(--ts-${left ? 'red' : 'stone'})" stroke="var(--ts-ink)" stroke-width="1.4"/><circle cx="${q}" cy="${far - 12}" r="3.4" fill="var(--ts-marble)" stroke="var(--ts-ink)"/>`; }
    const m = left ? 420 : 1200; return drawn(d, 'toga2', 1.6) + line(planks, 1.2, 0.5) + rail + drawn(`M ${m - 11} ${far + 26} L ${m - 7} -10 H ${m + 7} L ${m + 11} ${far + 26} Z`, 'roof', 1.6) + line(`M ${m} 10 L ${left ? 60 : 860} ${far - 18} M ${m} 10 L ${left ? 750 : 1570} ${far - 18}`, 2, 0.8) + drawn(`M ${m - 190} 30 C ${m - 60} 44 ${m + 60} 44 ${m + 190} 30 V 86 C ${m + 60} 104 ${m - 60} 104 ${m - 190} 86 Z`, 'toga', 1.6);
  };
  o += deck(true) + deck(false);
  // the hooks, and the ropes that hold her
  for (const y of [372, 470, 588]) { const t = (y - far) / (H - far), a = 792 - t * 24 - 34, b = 808 + t * 40 + 30; o += line(`M ${n(a)} ${y} Q ${n((a + b) / 2)} ${y + 8} ${n(b)} ${y - 2}`, 3) + line(`M ${n(b)} ${y - 2} l 9 -8 M ${n(b)} ${y - 2} l 11 5`, 3.4); }
  return o;
}
/** The gate, with its leaves thrown back and the street behind it; or the gap where the wall has come down. */
export function opening(l: LookOf, what: 'gate' | 'breach'): string {
  const r = series(23), dry = !!l.dry, stuff = dry ? 'toga2' : 'wall', foot = 392; let o = sky(300) + cloud(210, 150, 300, 24) + hills(262, 60, 12, 'far', 0.4) + ground(300, dry ? 'toga2' : 'hill', 7, !!l.winter);
  for (let i = 0; i < 9; i++) o += house(842 + i * 32, 356 + (i % 2) * 6, 40, 74 + (i * 23) % 46, r).still;
  if (what === 'gate') {
    // the wall is whole on both sides of it, and goes over it
    o += wall(748, foot, 112, 250, stuff) + wall(1060, foot, 600, 250, stuff);
    const over = 'M 858 142 H 1062 V 262 C 1062 196 1020 172 960 172 S 858 196 858 262 Z'; o += drawn(over, stuff, 1.4) + hatch(over, 'brick', 0.6) + line('M 858 392 V 262 C 858 196 900 172 960 172 S 1062 196 1062 262 V 392', 5) + tower(724, foot + 6, 92, 330, stuff) + tower(1100, foot + 6, 92, 330, stuff);
    const leaf = (x: number, d: number): string => drawn(`M ${x} 246 L ${x + d * 40} 262 V 412 L ${x} 392 Z`, 'roof', 1.8) + line(`M ${x + d * 13} 252 V 398 M ${x + d * 27} 257 V 405 M ${x} 292 L ${x + d * 40} 306 M ${x} 344 L ${x + d * 40} 358`, 1.6); o += leaf(866, 1) + leaf(1054, -1);
  } else {
    o += wall(700, foot, 150, 250, stuff) + wall(1080, foot, 600, 250, stuff);
    const torn = 'M 848 142 L 862 176 L 852 204 L 878 236 L 868 272 L 900 310 L 892 352 L 850 394 Z M 1082 142 L 1062 186 L 1072 214 L 1044 250 L 1050 290 L 1016 326 L 1024 362 L 1084 394 Z'; o += drawn(torn, stuff, 1.6) + hatch(torn, 'brick', 0.6) + tower(1180, foot + 6, 92, 330, stuff);
    o += drawn('M 830 404 C 870 352 1040 350 1096 404 L 1150 430 C 1020 452 880 450 792 428 Z', 'stone', 1.4); let blocks = ''; for (let i = 0; i < 80; i++) { const p = r(), x = 962 + (r() - 0.5) * (170 + p * 260), y = 366 + p * 66, w = 14 + r() * 22; blocks += `M ${n(x)} ${n(y)} l ${n(w)} ${n(-4 + r() * 8)} l ${n(-2 + r() * 4)} ${n(9 + p * 7)} l ${n(-w)} ${n(-3 + r() * 6)} Z `; } o += drawn(blocks, stuff, 1.2) + cloud(960, 300, 200, 16);
  }
  return o + fill('M 700 398 H 1600 V 404 H 700 Z', 'ink', ' opacity=".12"');
}
