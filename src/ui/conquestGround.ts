// What Conquest lays on the field that a life does not have (R736): soft ground, a ditch before their line, a bridge, and the
// thing that both sides want. Plain drawing over ui/warLand.ts fieldLand, in the measure of the same plan.
import type { Acies, Land } from '../engine/acies';
import type { Prize } from '../engine/consilia';
import { area, path, series, type Plan } from './fieldArt';
import { n } from './titleScene';

/** the middle of the thing on the field that is worth having */
export const prizeAt = (p: Plan, z: Pick<Prize, 'lane' | 'k'>): [number, number] => z.k === 'camp' ? [p.cx(z.lane + 0.5, true), p.fy - p.bh * 0.5 - 70] : [p.cx(z.lane), (p.fy + p.my) / 2 + 4]; // his camp lies behind the gap beside that part of his line, so that his men do not hide it

export function groundMore(p: Plan, land: readonly Land[], prize?: Prize): string {
  const r = series(land.join('').length * 17 + 5), mid = (p.fy + p.my) / 2, w = p.cx(1) - p.cx(0); let o = '';
  land.forEach((l, i) => {
    const x = p.cx(i);
    if (l === 'marsh') {
      let pools = '', reeds = '';
      for (let k = 0; k < 7; k++) { const px = x + (r() - 0.5) * w * 0.86, py = p.fy + 20 + r() * (p.my - p.fy + 40), q = 24 + r() * 34; pools += `M ${n(px - q)} ${n(py)} c ${n(q * 0.4)} ${n(-q * 0.42)} ${n(q * 1.6)} ${n(-q * 0.36)} ${n(q * 2)} 0 c ${n(-q * 0.3)} ${n(q * 0.4)} ${n(-q * 1.6)} ${n(q * 0.4)} ${n(-q * 2)} 0 Z `; }
      for (let k = 0; k < 26; k++) { const px = x + (r() - 0.5) * w * 0.94, py = p.fy + 6 + r() * (p.my - p.fy + 60); reeds += `M ${n(px)} ${n(py)} l -3 -15 M ${n(px + 4)} ${n(py)} l 0 -19 M ${n(px + 8)} ${n(py)} l 4 -14 `; }
      o += `<path d="${pools}" fill="var(--fg-water)" stroke="var(--fg-line)" stroke-width="1.2"/>` + path(reeds, 'tree', 2);
    }
    if (l === 'bridge') { const h = 104, b = p.bw * 0.52; let planks = ''; for (let k = 1; k < 9; k++) planks += `M ${n(x - b)} ${n(mid - h / 2 + (k * h) / 9)} h ${n(b * 2)} `; o += area(`M ${n(x - b)} ${n(mid - h / 2)} h ${n(b * 2)} v ${h} h ${n(-b * 2)} Z`, 'rock') + path(planks, 'line', 1.1) + path(`M ${n(x - b)} ${n(mid - h / 2 - 8)} v ${h + 16} M ${n(x + b)} ${n(mid - h / 2 - 8)} v ${h + 16}`, 'line', 5); }
  });
  const a = land.indexOf('ditch'), z = land.lastIndexOf('ditch');
  if (a >= 0) { // the bank behind, the stakes on it, and the shadow in the ditch
    const x0 = p.cx(a, true) - p.bw * 0.6, x1 = p.cx(z, true) + p.bw * 0.6, y = p.fy + p.bh / 2 + 22; let stakes = ''; for (let x = x0 + 6; x < x1; x += 15) stakes += `M ${n(x)} ${n(y - 6)} l ${n(3 + r() * 3)} -17 `;
    o += area(`M ${n(x0)} ${n(y + 12)} L ${n(x0 + 10)} ${n(y - 8)} H ${n(x1 - 10)} L ${n(x1)} ${n(y + 12)} Z`, 'rise') + path(stakes, 'line', 2.6) + area(`M ${n(x0)} ${n(y + 12)} H ${n(x1)} L ${n(x1 - 12)} ${n(y + 27)} H ${n(x0 + 12)} Z`, 'shade') + path(`M ${n(x0)} ${n(y + 12)} H ${n(x1)}`, 'line', 1.6);
  }
  if (prize) {
    const [x, y] = prizeAt(p, prize);
    if (prize.k === 'hill') { const w2 = p.bw * 0.6; for (let k = 0; k < 3; k++) { const q = w2 * (1 - k * 0.26), b = y + 26 - k * 13; o += (k ? '' : area(`M ${n(x - q)} ${n(b)} C ${n(x - q * 0.6)} ${n(b - 74)} ${n(x + q * 0.6)} ${n(b - 74)} ${n(x + q)} ${n(b)} Z`, 'rise')) + path(`M ${n(x - q)} ${n(b)} C ${n(x - q * 0.6)} ${n(b - 74 + k * 14)} ${n(x + q * 0.6)} ${n(b - 74 + k * 14)} ${n(x + q)} ${n(b)}`, 'line', k ? 1 : 1.8); } }
    if (prize.k === 'camp') { const t = (q: number, d: number) => area(`M ${n(x + q)} ${n(y + 14 + d)} l 17 -25 l 17 25 Z`, 'white') + path(`M ${n(x + q)} ${n(y + 14 + d)} l 17 -25 l 17 25 Z M ${n(x + q + 17)} ${n(y - 11 + d)} v 25`, 'line', 1.5); o += path(`M ${n(x - 76)} ${n(y + 22)} h 152 M ${n(x - 76)} ${n(y + 22)} v -34 M ${n(x + 76)} ${n(y + 22)} v -34`, 'line', 3) + [-64, -26, 12].map((q) => t(q, -9)).join('') + [-45, -7, 31].map((q) => t(q, 2)).join(''); }
    if (prize.k === 'ford' && land[prize.lane] !== 'bridge') { let st = ''; for (let k = 0; k < 9; k++) st += `<ellipse cx="${n(x + (k % 2 ? 15 : -15) + (r() - 0.5) * 9)}" cy="${n(y - 44 + k * 11)}" rx="${n(10 + r() * 4)}" ry="5" fill="var(--fg-rock)" stroke="var(--fg-line)" stroke-width="1.3"/>`; o += st; }
  }
  return o;
}
/** Whose it is, as a small flag that stands on it. */
export function prizeFlag(p: Plan, a: Pick<Acies, 'prize'>): string {
  const z = a.prize; if (!z?.by) return ''; const [x, y] = prizeAt(p, z), s = z.by === 'mine' ? 'our' : 'their';
  return path(`M ${n(x)} ${n(y - 8)} v -46`, 'line', 3) + `<path d="M ${n(x)} ${n(y - 54)} l 34 9 l -34 10 Z" fill="var(--fg-${s}-flag)" stroke="var(--fg-line)" stroke-width="1.6"/>`;
}
/** What each is called on the field, and what it does for the side that has it (engine/consilia.ts HILL, CAMP, shut). */
export const PRIZE = { hill: ['the hill', 'From the hill, five heart a turn from those beside it.'], ford: ['the crossing', 'Hold the crossing, and his second line stays behind.'], camp: ['his camp', 'Reach his camp, and every man of his sees it.'] } as const;
