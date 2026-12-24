// The field of battle from a height (R719): the sheet on which everything is measured, laid out for a wide window or for a tall
// one, and what is drawn over the men: the orders of both sides, dust, and what a turn cost. The ground is ui/warLand.ts and the
// men are ui/warMen.ts; ui/fieldGame.tsx lays the buttons over it.
import type { Acies, Order } from '../engine/acies';
import { n } from './titleScene';

/** the same field every time it is drawn */
export function series(seed: number): () => number { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export interface Plan { W: number; H: number; /** what must be seen: left, top, width, height */ core: [number, number, number, number]; bw: number; bh: number; fy: number; my: number; ry: number; sy: number; step: number; cx: (i: number, foe?: boolean) => number }
export function planOf(lanes: number, tall: boolean): Plan {
  const pitch = tall ? (lanes === 3 ? 180 : 116) : lanes === 3 ? 392 : 284, W = tall ? 1200 : 2200, H = tall ? 1040 : 820, mid = (lanes - 1) / 2;
  const cw = pitch * lanes + (tall ? 8 : 60), h = tall ? 700 : 652;
  return { W, H, core: [W / 2 - cw / 2, tall ? 130 : 64, cw, h], bw: tall ? (lanes === 3 ? 140 : 96) : lanes === 3 ? 290 : 216, bh: tall ? 78 : 74, fy: tall ? 330 : 270, my: tall ? 590 : 500, ry: tall ? 760 : 652, sy: tall ? 180 : 138, step: tall ? 24 : 22, cx: (i, foe) => W / 2 + (i - mid) * pitch * (foe ? 0.94 : 1) };
}
export const path = (d: string, c: string, w: number, cls = ''): string => `<path d="${d}" fill="none" stroke="var(--fg-${c})" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${cls ? ` class="${cls}"` : ''}/>`;
export const area = (d: string, c: string, o = 1): string => `<path d="${d}" fill="var(--fg-${c})"${o < 1 ? ` opacity="${o}"` : ''}/>`;

/** a tree as it is seen from a hill: a round head, its shade beside it */
export const treeTop = (x: number, y: number, k: number): string => area(`M ${n(x - 9 * k)} ${n(y + 7 * k)} q ${n(14 * k)} ${n(9 * k)} ${n(32 * k)} ${n(1 * k)} q ${n(-8 * k)} ${n(-10 * k)} ${n(-20 * k)} ${n(-8 * k)} Z`, 'shade', 0.5)
  + `<path d="M ${n(x - 13 * k)} ${n(y)} c ${n(-7 * k)} ${n(-12 * k)} ${n(4 * k)} ${n(-22 * k)} ${n(12 * k)} ${n(-20 * k)} c ${n(11 * k)} ${n(-5 * k)} ${n(20 * k)} ${n(5 * k)} ${n(16 * k)} ${n(14 * k)} c ${n(3 * k)} ${n(10 * k)} ${n(-22 * k)} ${n(16 * k)} ${n(-28 * k)} ${n(6 * k)} Z" fill="var(--fg-tree)" stroke="var(--fg-line)" stroke-width="1.3"/>` + path(`M ${n(x - 4 * k)} ${n(y - 5 * k)} q ${n(5 * k)} ${n(-5 * k)} ${n(9 * k)} 0 M ${n(x - 1 * k)} ${n(y + 1 * k)} q ${n(6 * k)} ${n(-4 * k)} ${n(10 * k)} ${n(-1 * k)}`, 'line', 1);

export const tip = (x: number, y: number, dx: number, dy: number, k: number): string => { const l = Math.hypot(dx, dy) || 1, u = dx / l, v = dy / l; return `M ${n(x)} ${n(y)} L ${n(x - u * k - v * k * 0.62)} ${n(y - v * k + u * k * 0.62)} L ${n(x - u * k + v * k * 0.62)} ${n(y - v * k - u * k * 0.62)} Z`; };
/** an arrow with a bend in it */
export function arrow(x0: number, y0: number, x1: number, y1: number, c: string, w: number, bend = 0, cls = ''): string {
  const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2, k = w * 2.6, dx = x1 - mx, dy = y1 - my, l = Math.hypot(dx, dy) || 1;
  return path(`M ${n(x0)} ${n(y0)} Q ${n(mx)} ${n(my)} ${n(x1 - dx / l * k * 0.8)} ${n(y1 - dy / l * k * 0.8)}`, c, w, cls) + area(tip(x1, y1, dx, dy, k), c);
}
export const puffs = (x: number, y: number, w: number, seed: number): string => { const r = series(seed); let d = ''; for (let i = 0; i < 9; i++) { const a = x - w / 2 + (i / 8) * w, b = y + (r() - 0.5) * 12, k = 9 + r() * 9; d += `M ${n(a - k)} ${n(b)} a ${n(k)} ${n(k * 0.7)} 0 1 0 ${n(k * 2)} 0 a ${n(k)} ${n(k * 0.7)} 0 1 0 ${n(-k * 2)} 0 Z `; } return `<path d="${d}" fill="var(--fg-dust)" opacity=".75" class="fg-dust"/>`; };

/** What the enemy is about to do, as far as it can be seen. */
export function theirArt(p: Plan, a: Acies, sees: (i: number) => boolean): string {
  let o = '';
  const y0 = (i: number) => p.fy + a.foe[i].pos * p.step + p.bh / 2 + 6, y1 = (i: number) => p.my - a.mine[i].pos * p.step - p.bh / 2 - 12;
  a.plan.forEach((q, i) => {
    if (!a.foe[i].up) return;
    const x = p.cx(i, true), t = p.cx(i), end = y0(i) + (y1(i) - y0(i)) * 0.62;
    if (!sees(i)) { o += puffs(x, p.fy + 8, p.bw, i + 5) + puffs(x, p.fy + 34, p.bw * 0.8, i + 9); return; }
    if (q.act === 'press') o += arrow(x, y0(i), t, end, 'foe', 7);
    if (q.act === 'charge') o += puffs(x, p.fy - p.bh / 2, p.bw, i + 3) + arrow(x - p.bw * 0.26, y0(i), t - p.bw * 0.24, y1(i), 'foe', 9) + arrow(x, y0(i), t, y1(i) + 4, 'foe', 12) + arrow(x + p.bw * 0.26, y0(i), t + p.bw * 0.24, y1(i), 'foe', 9);
    if (q.act === 'shoot') for (const k of [-0.36, -0.12, 0.12, 0.36]) o += path(`M ${n(x + p.bw * k)} ${n(y0(i))} Q ${n(t + p.bw * k + 12)} ${n(y0(i) + 10)} ${n(t + p.bw * k)} ${n(y1(i))}`, 'foe', 2.4, 'fg-shot');
    if (q.act === 'feign' || q.act === 'rest') o += arrow(x, p.fy + a.foe[i].pos * p.step - p.bh / 2 + 4, x, p.fy + a.foe[i].pos * p.step - p.bh / 2 - 34, 'foe', 5);
    if ((q.act === 'flank' || q.act === 'close') && q.to !== undefined && a.mine[q.to]?.up) { const s = q.to < i ? 1 : -1, tx = p.cx(q.to) + s * p.bw * (q.act === 'flank' ? 0.52 : 0.3); o += q.act === 'flank' ? path(`M ${n(x)} ${n(y0(i))} C ${n(p.cx(i) + s * p.bw * 0.5)} ${n(p.my - 70)} ${n(p.cx(i) + s * p.bw * 0.3)} ${n(p.my + 66)} ${n(tx + 20 * s)} ${n(p.my + 34)}`, 'foe', 7) + area(tip(tx, p.my + 26, -s, -0.3, 20), 'foe') : arrow(x, y0(i), tx, y1(q.to), 'foe', 9); }
    if (q.act === 'beasts') o += arrow(x, y0(i) + 44, t, y1(i), 'foe', 12);
  });
  if (a.second !== undefined && a.foeReserve) o += path(`M ${n(p.W / 2)} ${n(p.sy + 20)} L ${n(p.cx(a.second, true))} ${n(p.fy - p.bh / 2 - 16)}`, 'foe', 5, 'fg-dots') + area(tip(p.cx(a.second, true), p.fy - p.bh / 2 - 10, p.cx(a.second, true) - p.W / 2, p.fy - p.sy - p.bh / 2, 16), 'foe');
  return o;
}
/** ...and what he has been told to do about it. */
export function ourArt(p: Plan, a: Acies, orders: readonly Order[], from: number): string {
  let o = '';
  for (const q of orders) {
    const x = p.cx(q.lane), y = p.my - a.mine[q.lane].pos * p.step, top = y - p.bh / 2 - 4, up = top - (p.my - p.fy) * 0.24;
    if (q.act === 'press') o += arrow(x, top, x, up, 'us', 9);
    if (q.act === 'hold') o += path(`M ${n(x - p.bw / 2)} ${n(top - 6)} H ${n(x + p.bw / 2)} M ${n(x - p.bw / 2)} ${n(top - 6)} v 14 M ${n(x + p.bw / 2)} ${n(top - 6)} v 14`, 'us', 7);
    if (q.act === 'give') o += arrow(x, y + p.bh / 2 + 4, x, y + p.bh / 2 + 44, 'us', 8);
    if (q.act === 'wheel' && q.to !== undefined && Math.abs(q.to - q.lane) > 1) { const s = q.to > q.lane ? 1 : -1, u = p.cx(q.lane, true), t = p.cx(q.to, true) - s * p.bw * 0.36, z = p.fy - p.bh * 1.86; /* over the words of their signs */ o += path(`M ${n(x)} ${n(top)} C ${n(u)} ${n(p.fy)} ${n(u)} ${n(z)} ${n(u + s * p.bw * 0.6)} ${n(z)} H ${n(t - s * 44)} Q ${n(t)} ${n(z)} ${n(t)} ${n(z + 22)}`, 'us', 9) + area(tip(t, z + 42, 0, 1, 23), 'us'); } else if (q.act === 'wheel' && q.to !== undefined) o += arrow(x, top, p.cx(q.to, true) + (q.to > q.lane ? -1 : 1) * p.bw * 0.3, p.fy + p.bh / 2 + 10, 'us', 9, (q.to > q.lane ? -1 : 1) * 40);
    if (q.act === 'reserve') o += arrow(p.W / 2, p.ry - 30, x, y + p.bh / 2 + 8, 'us', 9);
    if (q.act === 'volley') for (const k of [-0.36, -0.12, 0.12, 0.36]) o += path(`M ${n(x + p.bw * k)} ${n(top)} Q ${n(x + p.bw * k - 12)} ${n(p.fy)} ${n(p.cx(q.lane, true) + p.bw * k)} ${n(p.fy + p.bh / 2)}`, 'us', 2.6, 'fg-shot');
    if (q.act === 'loose') o += arrow(p.W / 2 - p.bw * 1.1, p.ry - 60, x, top - 60, 'us', 12, 30);
    if (q.act === 'ride') o += arrow(from, p.ry - 24, x + p.bw * 0.2, y + p.bh / 2 + 8, 'us', 4, 24);
  }
  return o;
}
/** a hit, told in the picture: how much heart it cost */
export const blowArt = (x: number, y: number, k: number, foe: boolean): string => (k < 1 ? '' : `<text x="${n(x)}" y="${n(y)}" class="fg-blow ${foe ? 'good' : 'bad'}">−${Math.round(k)}</text>`);
