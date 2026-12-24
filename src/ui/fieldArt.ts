// The field of battle from a height (R719): the ground, and on it the bodies of men, drawn man by man, so that what a body has
// left can be seen in it: gaps where men were, a line that shakes, a standard that leans. ui/fieldGame.tsx lays the buttons
// over it. Everything is measured on one sheet, laid out for a wide window or for a tall one.
import type { Acies, Body, Land, Order } from '../engine/acies';
import type { Pugna } from '../engine/pugna';
import { n } from './titleScene';

/** the same field every time it is drawn */
export function series(seed: number): () => number { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export interface Plan { W: number; H: number; /** what must be seen: left, top, width, height */ core: [number, number, number, number]; bw: number; bh: number; fy: number; my: number; ry: number; sy: number; step: number; cx: (i: number, foe?: boolean) => number }
export function planOf(lanes: number, tall: boolean): Plan {
  const pitch = tall ? (lanes === 3 ? 180 : 116) : lanes === 3 ? 330 : 252, W = tall ? 1200 : 2200, H = tall ? 1040 : 820, mid = (lanes - 1) / 2;
  const cw = pitch * lanes + (tall ? 8 : 60), h = tall ? 700 : 620;
  return { W, H, core: [W / 2 - cw / 2, tall ? 130 : 96, cw, h], bw: tall ? (lanes === 3 ? 140 : 96) : lanes === 3 ? 230 : 186, bh: tall ? 78 : 74, fy: tall ? 330 : 270, my: tall ? 590 : 500, ry: tall ? 760 : 652, sy: tall ? 180 : 138, step: tall ? 24 : 22, cx: (i, foe) => W / 2 + (i - mid) * pitch * (foe ? 0.94 : 1) };
}
export const path = (d: string, c: string, w: number, cls = ''): string => `<path d="${d}" fill="none" stroke="var(--fg-${c})" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${cls ? ` class="${cls}"` : ''}/>`;
export const area = (d: string, c: string, o = 1): string => `<path d="${d}" fill="var(--fg-${c})"${o < 1 ? ` opacity="${o}"` : ''}/>`;

/** a tree as it is seen from a hill: a round head, its shade beside it */
export const treeTop = (x: number, y: number, k: number): string => area(`M ${n(x - 9 * k)} ${n(y + 7 * k)} q ${n(14 * k)} ${n(9 * k)} ${n(32 * k)} ${n(1 * k)} q ${n(-8 * k)} ${n(-10 * k)} ${n(-20 * k)} ${n(-8 * k)} Z`, 'shade', 0.5)
  + `<path d="M ${n(x - 13 * k)} ${n(y)} c ${n(-7 * k)} ${n(-12 * k)} ${n(4 * k)} ${n(-22 * k)} ${n(12 * k)} ${n(-20 * k)} c ${n(11 * k)} ${n(-5 * k)} ${n(20 * k)} ${n(5 * k)} ${n(16 * k)} ${n(14 * k)} c ${n(3 * k)} ${n(10 * k)} ${n(-22 * k)} ${n(16 * k)} ${n(-28 * k)} ${n(6 * k)} Z" fill="var(--fg-tree)" stroke="var(--fg-line)" stroke-width="1.3"/>` + path(`M ${n(x - 4 * k)} ${n(y - 5 * k)} q ${n(5 * k)} ${n(-5 * k)} ${n(9 * k)} 0 M ${n(x - 1 * k)} ${n(y + 1 * k)} q ${n(6 * k)} ${n(-4 * k)} ${n(10 * k)} ${n(-1 * k)}`, 'line', 1);

export function landArt(p: Plan, land: readonly Land[], look: Pugna['look']): string {
  const r = series(land.join('').length * 31 + look.year * 7 + 11), pitch = p.cx(1) - p.cx(0);
  let o = `<rect width="${p.W}" height="${p.H}" fill="var(--fg-ground)"/>`;
  // the country beyond, and the long lie of the ground
  o += area(`M 0 0 H ${p.W} V 66 ${Array.from({ length: 9 }, (_, i) => `Q ${n(p.W * (1 - (i + 0.5) / 9))} ${n(30 + r() * 50)} ${n(p.W * (1 - (i + 1) / 9))} ${n(58 + r() * 22)}`).join(' ')} Z`, 'far');
  for (let k = 0; k < 7; k++) { const y = 110 + (k + r() * 0.6) * (p.H - 120) / 7, a = 20 + r() * 34; o += path(`M ${n(-20 + r() * 200)} ${n(y)} q ${n(p.W * 0.22)} ${n(-a)} ${n(p.W * 0.45)} ${n(a * 0.4)} t ${n(p.W * 0.42)} ${n(-a * 0.3)}`, 'fold', 1.2); }
  // old plough-land, as a stripe of furrows here and there
  if (look.ground === 'plain' || look.ground === 'river') for (let k = 0; k < 5; k++) { const x = r() * p.W, y = 120 + r() * (p.H - 260), w = 150 + r() * 160, h = 50 + r() * 44, q = 30 + r() * 40; let d = ''; for (let j = 1; j < 8; j++) d += `M ${n(x + q * (1 - j / 8))} ${n(y + (h * j) / 8)} h ${n(w)} `; o += area(`M ${n(x + q)} ${n(y)} h ${n(w)} l ${n(-q)} ${n(h)} h ${n(-w)} Z`, 'rise', 0.7) + path(d, 'fold', 1); }
  let tufts = ''; for (let k = 0; k < p.W / 7; k++) { const x = r() * p.W, y = 96 + r() * (p.H - 100); tufts += `M ${n(x)} ${n(y)} l ${n(-2 - r() * 2)} -6 M ${n(x + 3)} ${n(y)} l 1 -7 M ${n(x + 6)} ${n(y)} l ${n(2 + r() * 2)} -5 `; }
  o += path(tufts, 'shade', 1.3);
  if (land.includes('ford')) {
    const y = (p.fy + p.my) / 2 + 6, all = land.every((l) => l === 'ford' || l === 'wood'), x0 = all ? -20 : p.cx(land.indexOf('ford')) - pitch * 2.2, x1 = all ? p.W + 20 : p.cx(land.lastIndexOf('ford')) + pitch * 0.5, w = x1 - x0;
    const top = `M ${n(x0)} ${n(y - 24)} C ${n(x0 + w * 0.3)} ${n(y - 52)} ${n(x0 + w * 0.6)} ${n(y + 2)} ${n(x1)} ${n(y - 28)}`, back = `L ${n(x1)} ${n(y + 22)} C ${n(x0 + w * 0.6)} ${n(y + 52)} ${n(x0 + w * 0.3)} ${n(y - 2)} ${n(x0)} ${n(y + 28)} Z`;
    o += area(`${top} ${back}`, 'water') + path(top, 'line', 1.8) + path(`M ${n(x0)} ${n(y + 28)} C ${n(x0 + w * 0.3)} ${n(y - 2)} ${n(x0 + w * 0.6)} ${n(y + 52)} ${n(x1)} ${n(y + 22)}`, 'line', 1.8);
    let rip = ''; for (let k = 0; k < w / 46; k++) { const t = r(), x = x0 + t * w, m = y + Math.sin(t * Math.PI * 2 - 0.6) * -14 + (r() - 0.5) * 22; rip += `M ${n(x)} ${n(m)} q 9 -5 18 0 t 18 0 `; } o += path(rip, 'glint', 1.4);
  }
  land.forEach((l, i) => {
    const x = p.cx(i), w = p.bw;
    if (l === 'rise') for (let k = 0; k < 4; k++) { const a = w * (0.86 - k * 0.14), y = p.my + 62 - k * 17; o += (k ? '' : area(`M ${n(x - a)} ${n(y)} C ${n(x - a * 0.7)} ${n(y - 124)} ${n(x + a * 0.7)} ${n(y - 124)} ${n(x + a)} ${n(y)} Z`, 'rise')) + path(`M ${n(x - a)} ${n(y)} C ${n(x - a * 0.7)} ${n(y - 124 + k * 22)} ${n(x + a * 0.7)} ${n(y - 124 + k * 22)} ${n(x + a)} ${n(y)}`, 'line', k ? 1 : 1.6); }
    if (l === 'crag') { let d = ''; for (let k = 0; k < 9; k++) { const q = x - w * 0.64 + k * w * 0.16, y = p.fy + 50 + (k % 2) * 12 + r() * 6, h = 20 + r() * 18; o += `<path d="M ${n(q - 13)} ${n(y)} l ${n(7 + r() * 5)} ${n(-h)} l ${n(9 + r() * 4)} ${n(6 + r() * 5)} l 12 ${n(h - 8)} Z" fill="var(--fg-rock)" stroke="var(--fg-line)" stroke-width="1.5"/>`; d += `M ${n(q + 5)} ${n(y - h + 9)} l 4 ${n(h - 14)} M ${n(q + 9)} ${n(y - h + 13)} l 5 ${n(h - 18)} `; } o += path(d, 'line', 1); }
    if (l === 'wood') { const at: [number, number][] = []; for (let k = 0; k < 22; k++) { const left = k % 2 ? 1 : -1; at.push([x + left * w * (0.52 + r() * 0.16), p.fy - 60 + r() * (p.my - p.fy + 130)]); } for (let k = 0; k < 9; k++) at.push([x + (r() - 0.5) * w * 1.1, (p.fy + p.my) / 2 + (r() - 0.5) * 70]); for (let k = 0; k < 9; k++) at.push([x + (r() - 0.5) * w * 1.3, k % 2 ? p.fy - 78 - r() * 60 : p.my + 84 + r() * 70]); o += at.sort((a, b) => a[1] - b[1]).map(([a, b]) => treeTop(a, b, 0.95 + r() * 0.6)).join(''); }
  });
  return o;
}

/** where each man of a body stands, and in what order they are missed */
const PLACES = new Map<string, { x: number; y: number; q: number; w: number }[]>();
function places(w: number, h: number, horse: boolean, seed: number): { x: number; y: number; q: number; w: number }[] {
  const key = `${w}.${h}.${horse}.${seed}`, have = PLACES.get(key); if (have) return have;
  const r = series(seed), dx = horse ? 20 : 11.4, dy = horse ? 19 : 13, cols = Math.floor(w / dx), rows = Math.floor(h / dy), out: { x: number; y: number; q: number; w: number }[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) out.push({ x: (i - (cols - 1) / 2) * dx + (r() - 0.5) * 2.4 + (horse ? (j % 2) * 7 - 3 : 0), y: (j - (rows - 1) / 2) * dy + (r() - 0.5) * 2, q: r() * 0.8 + (j / rows) * 0.2, w: r() * 6.28 });
  if (out.length) PLACES.set(key, out);
  return out;
}
/** One body of men, about its own middle. `up` is the way it faces: -1 up the sheet (ours), 1 down it. */
export function bodyArt(p: Plan, b: Body, i: number, foe: boolean, look: Pugna['look'], fresh = false, dir = foe ? 1 : -1): string {
  const all = places(p.bw, p.bh, !!b.horse, (foe ? 91 : 17) + i * 13), shake = Math.max(0, 62 - b.nerve) / 62, left = b.up ? Math.max(0.16, Math.min(1, (b.str - 8) / 92)) : 0;
  const cut = [...all].map((m) => m.q).sort((x, y) => x - y)[Math.min(all.length - 1, Math.floor(all.length * left))] ?? 1;
  let shade = '', a = '', c = '', heads = '', lain = '';
  for (const m of all) {
    const x = m.x + Math.cos(m.w) * shake * 7, y = m.y + Math.sin(m.w * 1.7) * shake * 7 - dir * shake * (m.w > 4 ? 8 : 0);
    if (!b.up || (m.q > cut && left < 1)) { if (m.w < (b.up ? 1.6 : 3.2)) lain += `M ${n(m.x + 4 * Math.cos(m.w))} ${n(m.y + dir * 5)} l ${n(5 * Math.cos(m.w))} ${n(3 * Math.sin(m.w))} `; continue; }
    if (b.horse) { shade += `M ${n(x - 2)} ${n(y + 5)} h 11 `; a += `M ${n(x)} ${n(y - 7)} c 5 1 5 13 0 15 c -5 -2 -5 -14 0 -15 Z M ${n(x - 1.5)} ${n(y + dir * 7)} l 1.5 ${n(dir * 6)} l 1.5 ${n(-dir * 6)} Z `; heads += `M ${n(x)} ${n(y)} h .1 `; } else {
      shade += `M ${n(x - 1)} ${n(y + 4.6)} h 7 `;
      const s = (foe ? look.foe : look.us ?? 'romans') !== 'romans' ? `M ${n(x)} ${n(y + dir * 3.6 - 3.6)} c 4.4 0 4.4 7 0 7 c -4.4 0 -4.4 -7 0 -7 Z ` : `M ${n(x - 4)} ${n(y + dir * 3.8 - 2.9)} h 8 v 5.8 h -8 Z `;
      if (m.w > 4.4) c += s; else a += s;
      heads += `M ${n(x)} ${n(y - dir * 1.8)} h .1 `;
    }
  }
  const side = foe ? 'their' : 'our', pole = b.up ? (() => { const lean = (100 - b.nerve) * 0.42 * (i % 2 ? 1 : -1), y = foe ? 6 : p.bh / 2 - 6; return `<g transform="translate(0 ${n(y)}) rotate(${n(lean)})" ${b.nerve < 42 ? 'class="fg-sway"' : ''}>${path('M 0 0 V -46', 'line', 3)}<path d="M -13 -46 H 13 V -28 L 6 -32 L 0 -27 L -6 -32 L -13 -28 Z" fill="var(--fg-${side}-flag)" stroke="var(--fg-line)" stroke-width="1.4"/></g>`; })() : '';
  return `${lain ? path(lain, `${side}-dim`, 3.4) : ''}${shade ? path(shade, 'shade', 3) : ''}<path d="${a}" fill="var(--fg-${side}${b.horse ? '-horse' : ''})" stroke="var(--fg-line)" stroke-width=".8"/><path d="${c}" fill="var(--fg-${side}2)" stroke="var(--fg-line)" stroke-width=".8"/>${path(heads, b.horse ? side : `${side}-head`, b.horse ? 7 : 4.6)}${fresh ? '' : pole}`;
}

export const tip = (x: number, y: number, dx: number, dy: number, k: number): string => { const l = Math.hypot(dx, dy) || 1, u = dx / l, v = dy / l; return `M ${n(x)} ${n(y)} L ${n(x - u * k - v * k * 0.62)} ${n(y - v * k + u * k * 0.62)} L ${n(x - u * k + v * k * 0.62)} ${n(y - v * k - u * k * 0.62)} Z`; };
/** an arrow with a bend in it */
export function arrow(x0: number, y0: number, x1: number, y1: number, c: string, w: number, bend = 0, cls = ''): string {
  const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2, k = w * 2.6, dx = x1 - mx, dy = y1 - my, l = Math.hypot(dx, dy) || 1;
  return path(`M ${n(x0)} ${n(y0)} Q ${n(mx)} ${n(my)} ${n(x1 - dx / l * k * 0.8)} ${n(y1 - dy / l * k * 0.8)}`, c, w, cls) + area(tip(x1, y1, dx, dy, k), c);
}
export const puffs = (x: number, y: number, w: number, seed: number): string => { const r = series(seed); let d = ''; for (let i = 0; i < 9; i++) { const a = x - w / 2 + (i / 8) * w, b = y + (r() - 0.5) * 12, k = 9 + r() * 9; d += `M ${n(a - k)} ${n(b)} a ${n(k)} ${n(k * 0.7)} 0 1 0 ${n(k * 2)} 0 a ${n(k)} ${n(k * 0.7)} 0 1 0 ${n(-k * 2)} 0 Z `; } return `<path d="${d}" fill="var(--fg-dust)" opacity=".75" class="fg-dust"/>`; };
const beast = (x: number, y: number): string => `<g transform="translate(${n(x)} ${n(y)})"><path d="M -15 6 c -5 -18 6 -26 16 -25 c 12 0 18 9 16 25 l -7 3 h -18 Z" fill="var(--fg-beast)" stroke="var(--fg-line)" stroke-width="1.6"/><path d="M -8 8 c 0 10 14 10 15 0 l -3 14 c -2 6 -7 6 -6 0 Z M -14 0 c -9 2 -8 14 0 13 Z M 14 0 c 9 2 8 14 0 13 Z" fill="var(--fg-beast)" stroke="var(--fg-line)" stroke-width="1.5"/><path d="M -7 -20 h 15 v -11 h -15 Z" fill="var(--fg-their)" stroke="var(--fg-line)" stroke-width="1.4"/></g>`;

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
    if (q.act === 'beasts') for (const k of [-0.32, 0, 0.32]) o += beast(x + p.bw * k, y0(i) + 24);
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
    if (q.act === 'wheel' && q.to !== undefined) o += arrow(x, top, p.cx(q.to, true) + (q.to > q.lane ? -1 : 1) * p.bw * 0.3, p.fy + p.bh / 2 + 10, 'us', 9, (q.to > q.lane ? -1 : 1) * 40);
    if (q.act === 'reserve') o += arrow(p.W / 2, p.ry - 30, x, y + p.bh / 2 + 8, 'us', 9);
    if (q.act === 'volley') for (const k of [-0.36, -0.12, 0.12, 0.36]) o += path(`M ${n(x + p.bw * k)} ${n(top)} Q ${n(x + p.bw * k - 12)} ${n(p.fy)} ${n(p.cx(q.lane, true) + p.bw * k)} ${n(p.fy + p.bh / 2)}`, 'us', 2.6, 'fg-shot');
    if (q.act === 'loose') for (const k of [-0.24, 0.24]) o += `<g transform="translate(0 ${n(2 * top - 16)}) scale(1 -1)">${beast(x + p.bw * k, top + 8)}</g>`;
    if (q.act === 'ride') o += arrow(from, p.ry - 24, x + p.bw * 0.2, y + p.bh / 2 + 8, 'us', 4, 24);
  }
  return o;
}
/** himself, on a white horse in a red cloak */
export const generalArt = (): string => `<path d="M -22 12 h 46" stroke="var(--fg-shade)" stroke-width="5" stroke-linecap="round"/><path d="M -20 -4 c 2 -9 24 -9 30 -4 l 10 -13 l 8 4 l -4 7 l -7 2 c 0 7 -5 10 -9 11 l 1 11 h -4 l -3 -10 h -13 l -5 10 h -4 l 2 -11 c -3 -2 -3 -5 -2 -7 Z" fill="var(--fg-white)" stroke="var(--fg-line)" stroke-width="1.7" stroke-linejoin="round"/><path d="M -3 -26 c -7 3 -14 16 -18 22 l 16 2 l 9 -10 Z" fill="var(--fg-us)" stroke="var(--fg-line)" stroke-width="1.5"/><path d="M -3 -25 c 7 0 8 12 7 17 h -9 Z" fill="var(--fg-our-head)" stroke="var(--fg-line)" stroke-width="1.4"/><circle cx="0" cy="-31" r="5.4" fill="var(--fg-our-head)" stroke="var(--fg-line)" stroke-width="1.5"/><path d="M -7 -34 c 2 -8 12 -8 13 0" fill="none" stroke="var(--fg-us)" stroke-width="4"/>`;
/** a hit, told in the picture: how much heart it cost */
export const blowArt = (x: number, y: number, k: number, foe: boolean): string => (k < 1 ? '' : `<text x="${n(x)}" y="${n(y)}" class="fg-blow ${foe ? 'good' : 'bad'}">−${Math.round(k)}</text>`);
