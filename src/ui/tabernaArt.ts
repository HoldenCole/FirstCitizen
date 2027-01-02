// The street of his firms, drawn (R899; the rules are engine/societas.ts): one house for each, as large as it has grown, with
// what it lives by standing in front of it, and a shuttered one where the next could be. The hand is the title plate's
// (titleScene.ts). Nothing here is left to chance.
import type { FirmKey } from '../data/societas';
import * as F from './stageFigures';
import { DEFS, cloud, drawn, fill, hatch, line, n, poly, rect } from './titleScene';

export const TH = 300, GROUND = 262;
export const SHOP_W = [150, 190, 236, 292, 356] as const;
const HIGH = [84, 104, 132, 158, 182] as const;
const put = (d: string, x: number, y: number, k: number, flip?: boolean): string => F.g(d, `translate(${n(x)} ${n(y)}) scale(${flip ? -k : k} ${k})`);
const many = (a: number, b: number, k: number): number[] => Array.from({ length: k }, (_, i) => a + ((b - a) * (i + 0.5)) / k);
const jar = (x: number, y: number, c = 'roof', k = 1): string => put(drawn('M -4 0 C -10 -8 -11 -20 -6 -26 L -4 -34 H 4 L 6 -26 C 11 -20 10 -8 4 0 Z', c, 1.2) + line('M -5 -32 q -7 2 -4 9 M 5 -32 q 7 2 4 9', 1.3), x, y, k);
const roll = (x: number, y: number): string => drawn(`M ${n(x)} ${n(y)} a 3.6 3.6 0 1 0 0.1 0 Z`, 'marble', 0.8);
const coin = (x: number, y: number): string => drawn(`M ${n(x - 4)} ${n(y)} a 4 1.8 0 1 0 8 0 a 4 1.8 0 1 0 -8 0 Z`, 'gold', 0.8);

/** What stands before the door: x runs from -w/2 to w/2, the ground is 0. */
const FRONT: Record<FirmKey, (w: number, z: number) => string> = {
  law: (w, z) => drawn(rect(-w * 0.3, -14, w * 0.34, 4), 'roof', 1) + line(`M ${n(-w * 0.28)} -10 V 0 M ${n(w * 0.02)} -10 V 0`, 2.4) + put(F.citizen({ border: true, arm: 'out' }), w * 0.16, 2, 0.5) + put(F.citizen({ cloth: 'toga2', arm: 'fold' }), w * 0.34, 2, 0.48, true) + (z > 1 ? put(F.woman({ cloth: 'red' }), -w * 0.4, 2, 0.48) : ''),
  medica: (w, z) => many(-w * 0.46, -w * 0.12, 2 + z).map((x, i) => drawn(rect(x - 6, -9, 12, 9), 'roof', 1) + line(`M ${n(x)} -9 v -${8 + (i % 3) * 4} M ${n(x)} -14 l -5 -5 M ${n(x)} -16 l 5 -5`, 2, 1, 'leaf')).join('') + drawn(rect(w * 0.06, -16, w * 0.3, 5), 'wall', 1.1) + line(`M ${n(w * 0.08)} -11 V 0 M ${n(w * 0.34)} -11 V 0`, 2.2) + put(F.citizen({ cloth: 'gold', beard: true, arm: 'out' }), w * 0.42, 2, 0.5, true),
  fabri: (w, z) => many(-w * 0.48, -w * 0.2, 2 + z).map((x, i) => drawn(rect(x - 11, -12, 21, 12), 'marble', 1.1) + (i % 2 ? drawn(rect(x - 9, -23, 18, 11), 'marble', 1.1) : '')).join('') + line(`M ${n(w * 0.2)} 0 L ${n(w * 0.34)} -${86 + z * 12} L ${n(w * 0.46)} 0 M ${n(w * 0.34)} -${86 + z * 12} L ${n(w * 0.08)} -${62 + z * 8} V -34`, 3, 1, 'edge') + drawn(rect(w * 0.08 - 8, -34, 16, 12), 'marble', 1) + put(F.citizen({ cloth: 'gold', arm: 'up' }), -w * 0.06, 2, 0.48),
  merces: (w, z) => many(-w * 0.48, w * 0.02, 5 + z * 2).map((x, i) => jar(x, 1 - (i % 2) * 2, i % 3 ? 'roof' : 'wall', 0.8)).join('') + put(F.ox(), w * 0.3, 2, 0.42, true) + put(F.citizen({ cloth: 'toga2', arm: 'carry' }), w * 0.12, 2, 0.48),
  mensa: (w, z) => drawn(rect(-w * 0.3, -24, w * 0.4, 5), 'marble', 1.2) + drawn(rect(-w * 0.28, -19, w * 0.36, 19), 'red', 1.1) + many(-w * 0.26, w * 0.04, 3 + z).map((x, i) => Array.from({ length: 1 + (i % 3) + (z > 2 ? 2 : 0) }, (_q, j) => coin(x, -26 - j * 2.6)).join('')).join('') + put(F.seated({ border: true, arm: 'out' }), -w * 0.4, 2, 0.48) + put(F.citizen({ cloth: 'toga2', arm: 'out' }), w * 0.24, 2, 0.48, true) + (z > 1 ? put(F.citizen({ cloth: 'gold' }), w * 0.38, 2, 0.48, true) : ''),
  schola: (w, z) => many(-w * 0.46, w * 0.14, 3 + z).map((x, i) => put(F.seated({ cloth: i % 2 ? 'toga2' : 'gold' }), x, 2, 0.34)).join('') + put(F.citizen({ cloth: 'toga', beard: true, arm: 'up' }), w * 0.34, 2, 0.5, true),
  libri: (w, z) => [0, 1, 2].map((r) => line(`M ${n(-w * 0.44)} ${-6 - r * 13} H ${n(-w * 0.1)}`, 2.2, 1, 'edge') + many(-w * 0.43, -w * 0.11, 4 + z).map((x) => roll(x, -8 - r * 13)).join('')).join('') + put(F.seated({ cloth: 'toga2', arm: 'out' }), w * 0.12, 2, 0.46) + put(F.citizen({ arm: 'carry' }), w * 0.34, 2, 0.48, true),
  figlina: (w, z) => many(-w * 0.44, -w * 0.02, 1 + Math.min(2, z)).map((x) => drawn(`M ${n(x - 24)} 0 V -22 C ${n(x - 24)} -54 ${n(x + 24)} -54 ${n(x + 24)} -22 V 0 Z`, 'roof', 1.4) + hatch(`M ${n(x - 24)} 0 V -22 C ${n(x - 24)} -54 ${n(x + 24)} -54 ${n(x + 24)} -22 V 0 Z`, 'h1', 0.6) + fill(`M ${n(x - 9)} 0 V -11 A 9 9 0 0 1 ${n(x + 9)} -11 V 0 Z`, 'lamp') + cloud(x + 6, -66, 34, 6).replace(/--ts-cloud/g, '--ts-smoke')).join('') + many(w * 0.16, w * 0.34, 3).map((x, i) => [0, 1, 2].slice(0, 3 - (i % 2)).map((r) => drawn(rect(x - 8, -6 - r * 6, 16, 6), 'roof', 0.8)).join('')).join('') + put(F.citizen({ cloth: 'gold', arm: 'carry' }), w * 0.43, 2, 0.46, true),
  lana: (w, z) => line(`M ${n(-w * 0.46)} -44 Q ${n(-w * 0.16)} -36 ${n(w * 0.14)} -44 M ${n(-w * 0.46)} 0 V -48 M ${n(w * 0.14)} 0 V -48`, 1.8) + many(-w * 0.44, w * 0.12, 3 + z).map((x, i) => drawn(`M ${n(x - 9)} -40 H ${n(x + 9)} L ${n(x + 8)} -10 Q ${n(x)} -14 ${n(x - 8)} -10 Z`, ['red', 'marble', 'gold', 'leaf'][i % 4], 1)).join('') + put(F.woman({ cloth: 'toga2', arm: 'out' }), w * 0.28, 2, 0.48, true) + (z > 0 ? put(F.woman({ cloth: 'gold', arm: 'carry' }), w * 0.42, 2, 0.48, true) : ''),
};
const SIGN: Record<FirmKey, string> = {
  law: line('M 0 -9 V 7 M -8 -6 H 8 M -8 -6 l -4 8 h 8 Z M 8 -6 l -4 8 h 8 Z', 1.5), medica: line('M 0 -10 V 9', 2) + line('M -3 7 q 7 -3 0 -6 q -7 -3 2 -6 q 6 -3 1 -5', 1.4, 1, 'red'), fabri: line('M -9 7 L 0 -9 L 9 7 M -5 1 H 5', 1.8), merces: put(jar(0, 0), 0, 9, 0.55), mensa: coin(0, 5) + coin(0, 2) + coin(0, -1) + coin(0, -4), schola: line('M -8 -6 H 8 V 7 H -8 Z M 0 -6 V 7', 1.5), libri: roll(-5, 4) + roll(5, 4) + roll(0, -4), figlina: drawn(rect(-9, -5, 18, 10), 'roof', 1.2) + line('M -5 0 H 5', 1.2), lana: line('M 0 -10 V 9', 1.6) + drawn('M -6 -4 Q 0 -9 6 -4 Q 7 4 0 6 Q -7 4 -6 -4 Z', 'marble', 1),
};
const AWN: Record<FirmKey, string> = { law: 'red', medica: 'leaf', fabri: 'gold', merces: 'water', mensa: 'red', schola: 'gold', libri: 'leaf', figlina: 'roof', lana: 'gold' };
function shop(k: FirmKey, z: number, on: boolean): string {
  const w = SHOP_W[z] - 18, h = HIGH[z], low = 62, l = -w / 2, body = rect(l, -h, w, h), doors = 1 + z;
  let o = drawn(body, 'wall', 1.4) + hatch(rect(l + w - 16, -h, 16, h), 'h1', 0.7);
  o += drawn(poly([l - 8, -h], [l + 6, -h - 17], [l + w - 6, -h - 17], [l + w + 8, -h]), 'roof', 1.4) + line(many(l + 2, l + w - 2, Math.round(w / 9)).map((x) => `M ${n(x)} ${-h - 16} V ${-h - 1}`).join(' '), 0.9, 0.7);
  for (const x of many(l + 8, l + w - 8, doors)) { const q = Math.min(25, (w - 16) / doors / 2 - 4); o += fill(rect(x - q, -low + 8, q * 2, low - 8), 'hole') + line(`M ${n(x - q)} 0 V ${-low + 8} H ${n(x + q)} V 0`, 1.3); }
  o += drawn(poly([l + 2, -low + 8], [l + w - 2, -low + 8], [l + w + 9, -low + 24], [l - 9, -low + 24]), AWN[k], 1.3) + line(many(l, l + w, Math.round(w / 14)).map((x) => `M ${n(x)} ${-low + 9} V ${-low + 23}`).join(' '), 0.9, 0.55);
  const rows = Math.floor((h - low - 6) / 32); for (let r = 0; r < rows; r++) for (const x of many(l + 6, l + w - 6, 2 + z)) o += fill(rect(x - 6, -low - 24 - r * 32, 12, 17), 'hole') + line(`M ${n(x - 8)} ${-low - 7 - r * 32} H ${n(x + 8)}`, 1.6);
  if (z >= 3) { o += many(l + 2, l + w - 2, 4 + z).map((x) => drawn(rect(x - 4, -low + 20, 8, low - 20), 'marble', 1.1) + drawn(rect(x - 6, -low + 17, 12, 4), 'marble', 0.9)).join(''); o += drawn(poly([-w * 0.24, -h - 15], [0, -h - 46], [w * 0.24, -h - 15]), 'marble', 1.4) + put(SIGN[k], 0, -h - 25, 0.8); }
  o += line(`M ${n(l + w - 5)} ${-low - 20} h 17`, 2) + drawn(rect(l + w - 7, -low - 18, 24, 26), on ? 'glint' : 'marble', 1.3) + put(SIGN[k], l + w + 5, -low - 5, 0.95);
  return o + FRONT[k](w, z);
}
const shut = (): string => { const w = 122, h = 74; return drawn(rect(-w / 2, -h, w, h), 'shade', 1.2) + hatch(rect(-w / 2, -h, w, h), 'h1', 0.7) + drawn(poly([-w / 2 - 7, -h], [-w / 2 + 6, -h - 14], [w / 2 - 6, -h - 14], [w / 2 + 7, -h]), 'roof', 1.2) + drawn(rect(-32, -50, 64, 50), 'edge', 1.2) + line('M -16 -50 V 0 M 0 -50 V 0 M 16 -50 V 0', 1.1); };

export interface Plot { k?: FirmKey; size: number; x: number; w: number }
/** Where each of them stands, and how wide the street is. */
export function plotsOf(firms: { k: FirmKey; size: number }[], more: boolean): { plots: Plot[]; width: number } {
  let x = 24; const plots: Plot[] = []; for (const f of firms) { plots.push({ k: f.k, size: f.size, x, w: SHOP_W[f.size] }); x += SHOP_W[f.size] + 26; }
  if (more) { plots.push({ size: 0, x, w: 140 }); x += 160; } return { plots, width: Math.max(1240, x + 10) };
}
export function streetPlate(plots: Plot[], width: number, on?: FirmKey): string {
  const W = width, back = many(-20, W + 20, Math.round(W / 74)).map((x, i) => { const h = 96 + ((i * 37) % 5) * 17, w = 58 + ((i * 23) % 4) * 9; return drawn(rect(x - w / 2, GROUND - 30 - h, w, h), i % 2 ? 'far' : 'far2', 0.7) + drawn(poly([x - w / 2 - 3, GROUND - 30 - h], [x, GROUND - 42 - h], [x + w / 2 + 3, GROUND - 30 - h]), 'hill', 0.7) + fill(many(x - w / 2 + 4, x + w / 2 - 4, 3).map((q) => rect(q - 3, GROUND - 16 - h, 6, 9)).join(' '), 'hill'); }).join('');
  const road = fill(rect(0, GROUND - 2, W, TH - GROUND + 2), 'stone') + line(`M 0 ${GROUND - 2} H ${W}`, 1.5) + line(many(0, W, Math.round(W / 46)).map((x, i) => `M ${n(x)} ${GROUND + 10 + (i % 2) * 12} h 30`).join(' '), 1, 0.45);
  const sky = fill(rect(0, 0, W, TH), 'low') + line(many(10, 120, 9).map((y, i) => `M ${(i * 67) % 90} ${n(y)} H ${W - ((i * 41) % 80)}`).join(' '), 0.7, 0.28) + cloud(W * 0.24, 42, 180, 14) + cloud(W * 0.72, 58, 150, 11);
  return `<svg viewBox="0 0 ${n(W)} ${TH}" aria-hidden="true" focusable="false">${DEFS}${sky}${back}${road}${plots.map((p) => put(p.k ? shop(p.k, p.size, p.k === on) : shut(), p.x + p.w / 2, GROUND, 1)).join('')}</svg>`;
}
