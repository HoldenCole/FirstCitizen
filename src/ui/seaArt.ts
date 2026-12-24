// A battle at sea from a height (R732): where the squadrons lie on the sheet, the wind that runs over the water the way it blows,
// and the signals of both sides. The ships and the sea are ui/warSea.tsx; ui/seaGame.tsx lays the buttons over it.
import { LANES, type Navalia, type Signal, type Wind } from '../engine/navalia';
import { area, arrow, path, series, tip, type Plan } from './fieldArt';
import { n } from './titleScene';

/** where a squadron lies: grappled ships lie bow over bow in the middle */
export const seaY = (p: Plan, g: Navalia, i: number, foe: boolean): number => { const b = (foe ? g.foe : g.mine)[i], mid = (p.fy + p.my) / 2; return g.locked[i] ? mid + (foe ? -34 : 34) : foe ? p.fy + b.pos * p.step * 0.8 : p.my - b.pos * p.step * 0.8; };

/** long streaks the way the wind goes */
export function windArt(p: Plan, w: Wind): string {
  if (w === 'still') return '';
  const r = series(w === 'ours' ? 5 : 8), up = w === 'ours' ? -1 : 1; let d = '', t = '';
  for (let k = 0; k < 22; k++) { const x = p.core[0] - 160 + r() * (p.core[2] + 320), y = 60 + r() * (p.H - 120), h = 60 + r() * 60; d += `M ${n(x)} ${n(y)} q ${n(7 - r() * 14)} ${n(up * h * 0.5)} 0 ${n(up * h)} `; if (k % 3 === 0) t += tip(x, y + up * (h + 9), 0, up, 9); }
  return `<g class="fg-wind ${w}" opacity=".8">${path(d, 'white', 2)}${area(t, 'white')}</g>`;
}
const flame = (x: number, y: number, k: number): string => `<g class="fg-fire" transform="translate(${n(x)} ${n(y)}) scale(${n(k)})"><path d="M -13 0 c -9 -15 3 -21 1 -37 c 10 8 9 15 12 18 c 3 -7 1 -13 -1 -19 c 15 10 20 26 9 38 Z" fill="var(--fg-fire)" stroke="var(--fg-line)" stroke-width="1.2"/><path d="M -5 0 c -4 -9 3 -12 3 -20 c 9 7 10 13 5 20 Z" fill="var(--fg-gold)"/></g>`;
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
export const allLanes = Array.from({ length: LANES }, (_x, i) => i);
