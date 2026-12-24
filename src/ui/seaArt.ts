// A battle at sea from a height (R732): two lines of warships, bow to bow. What is left can be seen: ships that are gone, decks
// that are empty, oars that are stumps, and two squadrons lashed together. The wind runs over the water the way it blows.
// ui/seaGame.tsx lays the buttons over it.
import { LANES, type Navalia, type Signal, type Squad, type Wind } from '../engine/navalia';
import { area, arrow, path, series, tip, type Plan } from './fieldArt';
import { n } from './titleScene';

const fill = (d: string, c: string, w = 1.4): string => `<path d="${d}" fill="var(--fg-${c})" stroke="var(--fg-line)" stroke-width="${w}" stroke-linejoin="round"/>`;
/** where a squadron lies: grappled ships lie bow over bow in the middle */
export const seaY = (p: Plan, g: Navalia, i: number, foe: boolean): number => { const b = (foe ? g.foe : g.mine)[i], mid = (p.fy + p.my) / 2; return g.locked[i] ? mid + (foe ? -34 : 34) : foe ? p.fy + b.pos * p.step * 0.8 : p.my - b.pos * p.step * 0.8; };

/** The water, the shore on the left if there is one, and the rocks under the first lane. */
export function waterArt(p: Plan, shallows: boolean, seed: number): string {
  const r = series(seed + 3); let s = `<rect width="${p.W}" height="${p.H}" fill="var(--fg-water)"/>`, d = '';
  for (let k = 0; k < p.W * p.H / 5200; k++) { const x = r() * p.W, y = r() * p.H, q = 7 + r() * 8; d += `M ${n(x)} ${n(y)} q ${n(q)} -5 ${n(2 * q)} 0 t ${n(2 * q)} 0 `; }
  for (let k = 0; k < 6; k++) { const y = 60 + k * p.H / 6 + r() * 40; s += path(`M -20 ${n(y)} q ${n(p.W * 0.25)} ${n(20 - r() * 50)} ${n(p.W * 0.5)} 0 t ${n(p.W * 0.55)} ${n(r() * 20)}`, 'swell', 16 + r() * 20); }
  s += path(d, 'glint', 1.3);
  if (!shallows) return s;
  const x = p.cx(0) - (p.cx(1) - p.cx(0)) * 0.62; let edge = `M 0 0 H ${n(x - 40)} `, y = 0; while (y < p.H) { const h = 60 + r() * 70, q = x + (r() - 0.6) * 44; edge += `Q ${n(q + 30)} ${n(y + h / 2)} ${n(q - 22)} ${n(y + h)} `; y += h; }
  s += `<g transform="translate(34 0)">${area(`${edge} L 0 ${p.H} Z`, 'shoal')}</g>` + fill(`${edge} L 0 ${p.H} Z`, 'ground', 1.6);
  for (let k = 0; k < 7; k++) { const a = p.cx(0) - p.bw * 0.5 + r() * p.bw * 0.7, b = (k % 2 ? p.my : p.fy) - 90 + r() * 200, q = 8 + r() * 9; s += area(`M ${n(a - q * 1.8)} ${n(b + 5)} q ${n(q * 1.8)} 12 ${n(q * 3.6)} 0 Z`, 'glint') + fill(`M ${n(a - q)} ${n(b + 5)} l ${n(q * 0.5)} ${n(-q)} l ${n(q * 0.8)} ${n(q * 0.3)} l ${n(q * 0.6)} ${n(q * 0.7)} Z`, 'rock', 1.2); }
  let t = ''; for (let k = 0; k < 40; k++) { const a = r() * Math.max(10, x - 70), b = r() * p.H; t += `M ${n(a)} ${n(b)} l -2 -6 M ${n(a + 3)} ${n(b)} l 1 -7 M ${n(a + 6)} ${n(b)} l 3 -5 `; } return s + path(t, 'shade', 1.3);
}
/** long streaks the way the wind goes */
export function windArt(p: Plan, w: Wind): string {
  if (w === 'still') return '';
  const r = series(w === 'ours' ? 5 : 8), up = w === 'ours' ? -1 : 1; let d = '', t = '';
  for (let k = 0; k < 22; k++) { const x = p.core[0] - 160 + r() * (p.core[2] + 320), y = 60 + r() * (p.H - 120), h = 60 + r() * 60; d += `M ${n(x)} ${n(y)} q ${n(7 - r() * 14)} ${n(up * h * 0.5)} 0 ${n(up * h)} `; if (k % 3 === 0) t += tip(x, y + up * (h + 9), 0, up, 9); }
  return `<g class="fg-wind ${w}" opacity=".8">${path(d, 'white', 2)}${area(t, 'white')}</g>`;
}
const flame = (x: number, y: number, k: number): string => `<g class="fg-fire" transform="translate(${n(x)} ${n(y)}) scale(${n(k)})"><path d="M -13 0 c -9 -15 3 -21 1 -37 c 10 8 9 15 12 18 c 3 -7 1 -13 -1 -19 c 15 10 20 26 9 38 Z" fill="var(--fg-fire)" stroke="var(--fg-line)" stroke-width="1.2"/><path d="M -5 0 c -4 -9 3 -12 3 -20 c 9 7 10 13 5 20 Z" fill="var(--fg-gold)"/></g>`;
/** One warship from above, bow up the sheet, about its middle. */
function ship(b: Squad, side: 'our' | 'their', r: () => number, crow: boolean): string {
  const big = b.kind === 'heavy', L = big ? 112 : 90, w = big ? 13 : 8.5, y0 = -L / 2, y1 = L / 2, k = big ? 11 : 9; let oars = '', blades = '', men = '';
  for (let i = 0; i < k; i++) for (const s of [-1, 1]) { const y = y0 + L * (0.26 + 0.56 * i / k), whole = r() * 100 < b.oars, len = whole ? (big ? 17 : 13) : 4 + r() * 3; oars += `M ${n(s * w * 0.9)} ${n(y)} l ${n(s * len)} ${n(whole ? 7 : 2 + r() * 5)} `; if (whole) blades += `M ${n(s * (w * 0.9 + len))} ${n(y + 7)} l ${n(s * 4)} 2 `; }
  const hull = `M 0 ${n(y0 - 11)} L 2.6 ${n(y0 + 3)} C ${n(w * 0.8)} ${n(y0 + L * 0.12)} ${n(w)} ${n(y0 + L * 0.24)} ${n(w)} ${n(y0 + L * 0.45)} C ${n(w)} ${n(y1 - L * 0.2)} ${n(w * 0.8)} ${n(y1 - 6)} 0 ${n(y1 + 5)} C ${n(-w * 0.8)} ${n(y1 - 6)} ${n(-w)} ${n(y1 - L * 0.2)} ${n(-w)} ${n(y0 + L * 0.45)} C ${n(-w)} ${n(y0 + L * 0.24)} ${n(-w * 0.8)} ${n(y0 + L * 0.12)} -2.6 ${n(y0 + 3)} Z`;
  const deck = `M 0 ${n(y0 + 12)} C ${n(w * 0.5)} ${n(y0 + L * 0.2)} ${n(w * 0.58)} ${n(y0 + L * 0.35)} ${n(w * 0.58)} ${n(y0 + L * 0.5)} L ${n(w * 0.42)} ${n(y1 - 8)} H ${n(-w * 0.42)} L ${n(-w * 0.58)} ${n(y0 + L * 0.5)} C ${n(-w * 0.58)} ${n(y0 + L * 0.35)} ${n(-w * 0.5)} ${n(y0 + L * 0.2)} 0 ${n(y0 + 12)} Z`;
  const crew = Math.round((big ? 15 : 8) * Math.min(1.1, b.men / 100)); for (let i = 0; i < crew; i++) men += `M ${n((i % 2 ? 1 : -1) * w * 0.26 + (r() - 0.5) * 2)} ${n(y0 + L * (0.27 + 0.6 * i / (big ? 15 : 8)))} h .1 `;
  return path(oars, 'line', 1.5) + path(blades, 'white', 2.4) + fill(hull, 'beam', 1.6) + fill(deck, side, 1) + path(`M -2.5 ${n(y0 + 4)} L 0 ${n(y0 - 12)} L 2.5 ${n(y0 + 4)}`, 'gold', 2.4)
    + (big ? fill(`M -8 ${n(y0 + 25)} h 16 v 15 h -16 Z`, 'hide', 1.4) + path(`M -8 ${n(y0 + 25)} v -4 M -3 ${n(y0 + 25)} v -4 M 3 ${n(y0 + 25)} v -4 M 8 ${n(y0 + 25)} v -4`, 'line', 2.4) : '')
    + path(men, `${side}-head`, big ? 5 : 4.4) + path(`M 0 ${n(y1 - 2)} q 7 5 3 13`, 'line', 2) + (crow ? path(`M 0 ${n(y0 + 24)} V ${n(y0 - 16)}`, 'line', 7) + path(`M 0 ${n(y0 + 24)} V ${n(y0 - 14)}`, 'white', 4) + area(tip(0, y0 - 26, 0, -1, 9), 'line') : '');
}
const wreck = (x: number, y: number, a: number): string => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(a)})" opacity=".8">${fill('M -7 -26 C -9 -8 -8 6 -3 14 L 2 6 L 5 13 C 9 2 8 -12 2 -28 Z', 'beam', 1.3)}${path('M -15 -8 l 8 3 M 9 0 l 10 6 M -12 20 l 13 -3', 'line', 2)}</g>`;
/** One squadron about its own middle: ours bows up, theirs bows down. */
export function squadArt(p: Plan, g: Navalia, i: number, foe: boolean): string {
  const b = (foe ? g.foe : g.mine)[i], big = b.kind === 'heavy', of = big ? 3 : 4, tall = p.bw < 120, pitch = (tall ? 32 : big ? 60 : 47) * (big || !tall ? 1 : 0.8), k = tall ? (big ? 0.62 : 0.6) : 1, r = series((foe ? 71 : 23) + i * 7);
  const here = b.up ? Math.max(1, Math.ceil(of * Math.min(1, b.hull / 100 + 0.08))) : 0; let s = '';
  for (let j = 0; j < of; j++) {
    const x = (j - (of - 1) / 2) * pitch, y = (j % 2 ? 9 : -5) * k; if (j >= here) { s += wreck(x, y * 2, r() * 160 - 80); continue; }
    const one = `<g transform="translate(${n(x)} ${n(y)}) scale(${k} ${n(foe ? -k : k)})">${path(`M ${big ? -15 : -11} 66 q 9 16 -5 30 M ${big ? 15 : 11} 66 q -9 16 5 30`, 'glint', 2)}${ship(b, foe ? 'their' : 'our', r, !!(foe ? g.foeCrow : g.crow) && big)}</g>`;
    s += one + (b.burning ? flame(x - 3, y + 8, 0.8 * k + 0.2) : '');
  }
  return s;
}
/** the planks and hooks between two that are fast to each other */
export const grappleArt = (p: Plan, g: Navalia): string => g.locked.map((l, i) => { if (!l) return ''; const y = (p.fy + p.my) / 2, x = p.cx(i); return [-0.3, 0, 0.3].map((k) => path(`M ${n(x + p.bw * k - 9)} ${n(y - 26)} L ${n(x + p.bw * k + 9)} ${n(y + 26)}`, 'line', 7) + path(`M ${n(x + p.bw * k - 9)} ${n(y - 26)} L ${n(x + p.bw * k + 9)} ${n(y + 26)}`, 'gold', 3.6)).join(''); }).join('');

/** What a side means to do, in its own colour. */
export function signalsArt(p: Plan, g: Navalia, list: readonly Signal[], c: 'us' | 'foe'): string {
  const foe = c === 'foe', dir = foe ? 1 : -1, reach = p.bw < 120 ? 48 : 66; let s = '';
  for (const o of list) {
    const x = p.cx(o.lane, foe), y = seaY(p, g, o.lane, foe) + dir * reach, end = seaY(p, g, o.lane, !foe) - dir * (reach + 4), w = p.bw;
    switch (o.act) {
      case 'ram': for (const k of [-0.24, 0.24]) s += arrow(x + w * k, y, x + w * k, end, c, 11); break;
      case 'shear': { const a = x + w * 0.44; s += arrow(a, y, a, end + dir * 40, c, 8); for (const k of [0.3, 0.5, 0.7]) s += path(`M ${n(a - 12)} ${n(y + (end - y) * k - 7)} l 24 14`, c, 4); break; }
      case 'board': if (g.locked[o.lane]) { s += arrow(x - w * 0.42, y - dir * 36, x - w * 0.42, y + dir * 30, c, 8) + arrow(x + w * 0.42, y - dir * 36, x + w * 0.42, y + dir * 30, c, 8); break; } for (const k of [-0.32, 0, 0.32]) { const a = x + w * k, z = y + (end - y) * 0.86; s += path(`M ${n(a)} ${n(y)} V ${n(z)} m -10 ${n(-dir * 9)} q 0 ${n(dir * 15)} 10 ${n(dir * 9)} q 10 ${n(dir * 6)} 10 ${n(-dir * 9)}`, c, 5); } break;
      case 'fire': for (const k of [-0.3, 0, 0.3]) s += path(`M ${n(x + w * k)} ${n(y)} Q ${n(x + w * k + 16)} ${n((y + end) / 2)} ${n(x + w * k)} ${n(end)}`, c, 3.4, 'fg-shot') + flame(x + w * k, end + dir * 6 + 14, 0.75); break;
      case 'back': s += arrow(x, y - dir * reach * 2 - dir * 4, x, y - dir * reach * 2 - dir * 46, c, 8); break;
      case 'cut': s += path(`M ${n(x - w * 0.4)} ${n(y + dir * 4)} L ${n(x + w * 0.4)} ${n(y - dir * 14)}`, c, 7); break;
      case 'round': if (o.to !== undefined) { const t = p.cx(o.to, !foe), q = o.to > o.lane ? -1 : 1, ty = seaY(p, g, o.to, !foe); s += path(`M ${n(x)} ${n(y)} C ${n(x + q * -20)} ${n(ty + dir * 10)} ${n(t + q * w * 0.8)} ${n(ty + dir * 34)} ${n(t + q * w * 0.62)} ${n(ty)}`, c, 8) + area(tip(t + q * w * 0.46, ty - dir * 8, -q, -dir * 0.5, 22), c); } break;
      case 'reserve': s += arrow(p.W / 2, p.ry - 40, p.cx(o.lane), seaY(p, g, o.lane, false) + reach + 12, c, 9); break;
      default: break;
    }
  }
  if (foe && g.second !== undefined && g.foeReserve) s += path(`M ${n(p.W / 2)} ${n(p.sy + 30)} L ${n(p.cx(g.second, true))} ${n(seaY(p, g, g.second, true) - reach - 16)}`, 'foe', 5, 'fg-dots');
  return s;
}
/** the second line, small, behind the first */
export const secondArt = (p: Plan, foe: boolean): string => { const r = series(foe ? 4 : 6), b: Squad = { hull: 100, men: 100, oars: 100, kind: 'light', q: 1, up: true, pos: 0 }; return [-1.5, -0.5, 0.5, 1.5].map((k) => `<g transform="translate(${n(p.W / 2 + k * 62)} ${foe ? p.sy - 20 : p.ry + 14}) scale(.6 ${foe ? -0.6 : 0.6})">${ship(b, foe ? 'their' : 'our', r, false)}</g>`).join(''); };
export const allLanes = Array.from({ length: LANES }, (_x, i) => i);
