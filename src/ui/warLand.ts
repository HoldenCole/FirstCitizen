// The ground of a battle seen from a hill (R737): the sky and the far hills, the fields that grow smaller as they go, the river,
// the rise, the crags and the wood that the rules know (engine/acies.ts Land), the trees of the country, snow or sand. Drawn once
// for a battle and left alone; what stands nearer than the men is a sheet of its own. Plain inputs only.
import type { Land } from '../engine/acies';
import { area, path, series, type Plan } from './fieldArt';
import { H, W } from './stageKit';
import { DEFS, n } from './titleScene';

export type Clime = 'south' | 'north' | 'east';
/** what kind of country it is; `far`: something that stands on the horizon (a town, ui/warWalls.ts), about 0,0 */
export interface Scene { ground: string; clime: Clime; year: number; winter?: boolean; dry?: true | 'vines'; far?: string }
export const HORIZON = { wide: 128, tall: 172 };
const ink = (d: string, c: string, w = 1.4): string => `<path d="${d}" fill="var(--fg-${c})" stroke="var(--fg-line)" stroke-width="${w}" stroke-linejoin="round"/>`;

export type TreeKind = 'round' | 'cypress' | 'fir' | 'palm' | 'bare' | 'scrub';
/** a tree as it stands, its foot on x, y, some ninety units tall at 1 */
export function tree(x: number, y: number, k: number, kind: TreeKind): string {
  const at = (body: string) => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k)})">${area('M-16 1c0 -7 44 -7 52 0c0 6 -46 7 -52 0z', 'shade', 0.45)}${body}</g>`;
  const trunk = (h: number, w = 6) => `<path d="M0 0C1 -${h * 0.4} -1 -${h * 0.7} 1 -${h}" fill="none" stroke="var(--fg-line)" stroke-width="${w + 2.4}" stroke-linecap="round"/><path d="M0 0C1 -${h * 0.4} -1 -${h * 0.7} 1 -${h}" fill="none" stroke="var(--fg-beam)" stroke-width="${w - 0.6}" stroke-linecap="round"/>`;
  switch (kind) {
    case 'cypress': return at(trunk(14) + ink('M0 -98C10 -76 13 -44 10 -18C7 -8 -7 -8 -10 -18C-13 -44 -9 -76 0 -98Z', 'tree', 1.6) + path('M4 -76C7 -56 8 -36 5 -18M0 -66C2 -50 3 -36 1 -20', 'line', 0.9));
    case 'fir': return at(trunk(16) + ink('M0 -100L11 -76L6 -77L18 -54L10 -55L26 -28L13 -30L28 -10H-28L-13 -30L-26 -28L-10 -55L-18 -54L-6 -77L-11 -76Z', 'tree', 1.6) + path('M4 -84L9 -76M4 -62L14 -54M5 -38L20 -28M6 -18L20 -12M0 -18L10 -12', 'line', 1));
    case 'palm': return at(trunk(70, 5) + ink('M1 -70C-6 -84 -22 -86 -34 -74C-24 -78 -12 -76 -4 -70C-18 -72 -28 -64 -30 -52C-22 -62 -10 -66 0 -68C-6 -60 -8 -52 -4 -44C0 -52 2 -60 2 -68C12 -66 22 -60 26 -48C28 -62 18 -70 6 -70C16 -76 28 -76 36 -68C28 -84 10 -86 1 -70Z', 'tree', 1.4) + path('M-3 -20h6M-3 -32h6M-3 -44h6M-2 -56h6', 'line', 1));
    case 'bare': return at(path('M0 0C1 -20 -1 -36 1 -52M0 -30L-15 -52M-8 -41L-20 -46M1 -40L17 -62M9 -51L22 -54M1 -52L-6 -76M1 -52L9 -80M-15 -52L-17 -64M17 -62L16 -74', 'line', 3.4) + path('M0 -6L1 -48', 'beam', 1.8));
    case 'scrub': return at(ink('M-16 0C-22 -10 -12 -18 -6 -14C-4 -22 8 -22 10 -14C20 -16 24 -4 16 0Z', 'tree', 1.4) + path('M-8 -7q4 -5 8 -1M4 -8q4 -4 8 0', 'line', 1));
    default: return at(trunk(30) + ink('M-22 -26C-34 -36 -30 -54 -18 -56C-18 -74 2 -82 13 -72C28 -74 36 -58 28 -48C34 -34 20 -24 8 -28C0 -20 -14 -20 -22 -26Z', 'tree', 1.7) + path('M-16 -40q7 -8 14 -2M2 -58q8 -7 14 0M8 -38q7 -6 13 0M-8 -58q4 -6 9 -4', 'line', 1.1) + area('M8 -28C20 -24 34 -34 28 -48C28 -40 16 -32 -6 -30C-2 -25 4 -26 8 -28Z', 'shade', 0.6));
  }
}
export const treesOf = (s: Scene): TreeKind[] => (s.winter ? (s.clime === 'north' ? ['fir', 'bare', 'bare'] : ['bare', 'cypress', 'bare']) : s.dry === 'vines' ? ['scrub', 'round', 'cypress'] /* the plain by the Aufidus in August: no palm grows there (R789) */ : s.dry ? ['palm', 'scrub', 'scrub'] : s.clime === 'north' ? ['round', 'fir', 'round'] : s.clime === 'east' ? ['round', 'cypress', 'scrub'] : ['round', 'cypress', 'round']);
const rock = (x: number, y: number, k: number, r: () => number): string => { const h = 26 * k * (0.8 + r() * 0.5), w = 20 * k; return area(`M${n(x - w)} ${n(y + 2)}q${n(w)} ${n(8 * k)} ${n(w * 2.6)} 0z`, 'shade', 0.5) + ink(`M${n(x - w)} ${n(y)}L${n(x - w * 0.6)} ${n(y - h * 0.8)}L${n(x + w * 0.05)} ${n(y - h)}L${n(x + w * 0.7)} ${n(y - h * 0.62)}L${n(x + w)} ${n(y)}Z`, 'rock', 1.5) + path(`M${n(x + w * 0.05)} ${n(y - h)}L${n(x + w * 0.2)} ${n(y - h * 0.4)}L${n(x + w * 0.05)} ${n(y - 2)}M${n(x + w * 0.44)} ${n(y - h * 0.5)}l${n(w * 0.16)} ${n(h * 0.34)}M${n(x + w * 0.62)} ${n(y - h * 0.4)}l${n(w * 0.12)} ${n(h * 0.24)}`, 'line', 1); };
/** a house in the fields, far off */
const farm = (x: number, y: number, k: number): string => `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k)})">${ink('M-14 0V-13H16V0Z', 'house', 1.6)}${ink('M-18 -12L-9 -22H11L20 -12Z', 'roof', 1.6)}${path('M-6 0v-7M4 -8v3', 'line', 2.4)}</g>`;

/** Sky, far country and the ground to the foot of the sheet. `hz` is where the ground begins. */
export function countryside(W: number, H: number, hz: number, s: Scene, seed: number): string {
  const r = series(seed), size = (y: number) => 0.32 + 0.78 * (y - hz) / (H - hz); let o = `<rect width="${W}" height="${hz + 4}" fill="var(--fg-sky)"/>`;
  let ruled = ''; for (let y = 6; y < hz - 14; y += 6.5) for (let x = -r() * 240; x < W; x += 40 + r() * 120) { const w = 120 + r() * 300; ruled += `M${n(x)} ${n(y)}h${n(w)}`; x += w; } o += path(ruled, 'ridge', 0.8);
  const ridge = (y: number, rise: number, c: string, steep: boolean) => { let d = `M0 ${hz + 3}V${n(y)}`, cut = '', x = 0; while (x < W) { const w = (steep ? 70 : 150) + r() * (steep ? 110 : 220), t = y - rise * (0.3 + r() * 0.7); d += steep ? `L${n(x + w * 0.45)} ${n(t)}L${n(x + w * 0.6)} ${n(t + rise * 0.14)}L${n(x + w)} ${n(y - rise * r() * 0.2)}` : `C${n(x + w * 0.3)} ${n(y - rise * 0.1)} ${n(x + w * 0.34)} ${n(t)} ${n(x + w * 0.55)} ${n(t)}S${n(x + w * 0.85)} ${n(y - rise * 0.2)} ${n(x + w)} ${n(y - rise * 0.1)}`; for (let q = 0; q < 5; q++) cut += `M${n(x + w * (0.5 + q * 0.08))} ${n(t + 3 + q * rise * 0.12)}l${n(6 + rise * 0.1)} ${n(rise * 0.28)}`; x += w; } return `<path d="${d}V${hz + 3}Z" fill="var(--fg-${c})" stroke="var(--fg-line)" stroke-width="1.1"/>${path(cut, 'line', 0.7)}`; };
  o += ridge(hz - 6, s.ground === 'hills' ? 62 : 38, s.winter ? 'snow' : 'ridge', s.ground === 'hills' || !!s.winter) + ridge(hz + 2, s.ground === 'hills' ? 34 : 17, 'far', false);
  if (s.far) o += s.far;
  o += `<path d="M0 ${hz}Q${n(W * 0.3)} ${hz - 5} ${n(W * 0.55)} ${hz}T${W} ${hz - 1}V${H}H0Z" fill="var(--fg-ground)"/>` + path(`M0 ${hz}Q${n(W * 0.3)} ${hz - 5} ${n(W * 0.55)} ${hz}T${W} ${hz - 1}`, 'line', 1.1);
  // the near ground is darker, as the eye comes down to it
  o += area(`M0 ${n(H * 0.86)}Q${n(W * 0.3)} ${n(H * 0.8)} ${n(W * 0.6)} ${n(H * 0.86)}T${W} ${n(H * 0.83)}V${H}H0Z`, 'near', 0.75);
  // plough-land and pasture, in strips that run to one point behind the horizon
  if (s.ground !== 'forest' && !s.dry) for (let k = 0; k < 11; k++) {
    const y = hz + 8 + r() * (H - hz) * (k < 7 ? 0.24 : 0.7), h = 10 + 46 * size(y) * r() + 6, x = r() * W, w = (70 + r() * 150) * (0.5 + size(y)), lean = (q: number) => (q - W / 2) * h * 0.0021;
    let d = ''; for (let j = 1; j < 9; j++) { const a = x + (w * j) / 9; d += `M${n(a)} ${n(y)}l${n(lean(a))} ${n(h)}`; }
    o += area(`M${n(x)} ${n(y)}h${n(w)}l${n(lean(x + w))} ${n(h)}H${n(x + lean(x))}Z`, k % 3 ? 'rise' : 'near', 0.62) + path(d, 'fold', 0.9);
  }
  if (s.dry) for (let k = 0; k < 9; k++) { const y = hz + 16 + r() * (H - hz) * 0.85, w = 130 + 260 * size(y), x = r() * W - 60; o += path(`M${n(x)} ${n(y)}q${n(w * 0.4)} ${n(-w * 0.09)} ${n(w)} 0M${n(x + w * 0.3)} ${n(y + 5)}q${n(w * 0.3)} ${n(-w * 0.05)} ${n(w * 0.7)} 2`, 'fold', 1.3); }
  // the farms and hedges of the country
  if (!s.dry) for (let k = 0; k < 5; k++) { const x = r() * W, y = hz + 6 + r() * 12; if (Math.abs(x - W / 2) > 260 || k > 2) o += farm(x, y, 0.55 + r() * 0.2); }
  const kinds = treesOf(s); for (let k = 0; k < 40; k++) { const y = hz + 3 + r() * 18; o += tree(r() * W, y, 0.16 + r() * 0.1, kinds[k % 3]); }
  // grass, stones, and the strokes that make it lie flat
  let tufts = '', fine = '', stones = '';
  for (let k = 0; k < W / 5.2; k++) { const y = hz + 14 + r() ** 0.8 * (H - hz - 14), q = size(y), x = r() * W; if (k % 3) tufts += `M${n(x)} ${n(y)}l${n(-3 * q)} ${n(-8 * q)}M${n(x + 2.4 * q)} ${n(y)}l${n(0.6 * q)} ${n(-10 * q)}M${n(x + 5 * q)} ${n(y)}l${n(3.6 * q)} ${n(-7 * q)}`; else fine += `M${n(x)} ${n(y)}q${n(22 * q)} ${n(-3 * q)} ${n(50 * q)} 0`; if (k % 23 === 0) stones += `M${n(x)} ${n(y)}q${n(2 * q)} ${n(-7 * q)} ${n(8 * q)} ${n(-6 * q)}q${n(7 * q)} 0 ${n(7 * q)} ${n(6 * q)}z`; }
  return o + path(fine, 'fold', 1) + path(tufts, s.winter ? 'fold' : 'shade', 1.3) + ink(stones, 'rock', 1);
}

/** A river before the bodies from `a` to `b`: -1 and the number of bodies are the edges of the sheet, any other end winds away to the horizon. */
function river(p: Plan, a: number, b: number, of: number, hz: number, r: () => number): string {
  const y = (p.fy + p.my) / 2 + 4, ways: [number, number][] = [], wide = p.W < 1400 ? 24 : 27; let at = 0;
  const bend = (q: [number, number][]) => { for (let k = at ? 1 : 0; k <= 14; k++) { const t = k / 14, u = 1 - t; ways.push([0, 1].map((v) => u ** 3 * q[0][v] + 3 * u * u * t * q[1][v] + 3 * u * t * t * q[2][v] + t ** 3 * q[3][v]) as [number, number]); } at = 1; };
  const arm = (i: number, s: number): [number, number][][] => { const g = p.cx(i, true), foot = p.cx(i), low = p.fy + p.bh * 0.5 + 12; return [[[g + s * 56, hz + 2], [g + s * 120, hz + 26], [g + s * 6, p.fy - p.bh], [g, p.fy - 10]], [[g, p.fy - 10], [g - s * 4, low + 20], [foot + s * 2, y + 2], [foot - s * 62, y]]]; };
  const left = a < 0 ? -30 : p.cx(a - 0.5) + 62, right = b >= of ? p.W + 30 : p.cx(b + 0.5) - 62, w = right - left;
  if (a >= 0) arm(a - 0.5, -1).forEach(bend);
  if (w > 40) bend([[left, y], [left + w * 0.3, y - 26], [left + w * 0.7, y + 26], [right, y]]);
  if (b < of) arm(b + 0.5, 1).reverse().forEach((q) => bend([...q].reverse()));
  const half = (v: number) => 1.6 + (wide - 1.6) * Math.min(1, Math.max(0, (v - hz) / (y - 20 - hz))) ** 1.25, one: string[] = [], two: string[] = [];
  ways.forEach(([x, v], i) => { const [ax, ay] = ways[Math.max(0, i - 1)], [bx, by] = ways[Math.min(ways.length - 1, i + 1)], d = Math.hypot(bx - ax, by - ay) || 1, h = half(v), nx = -(by - ay) / d, ny = (bx - ax) / d; one.push(`${n(x - nx * h)} ${n(v - ny * h)}`); two.push(`${n(x + nx * h)} ${n(v + ny * h)}`); });
  const top = `M${one.join('L')}`, low = `M${two.join('L')}`, all = `${top}L${[...two].reverse().join('L')}Z`, some = () => ways[Math.floor(r() * ways.length)], many = ways.length * 0.9 + w / 40;
  let rip = '', bed = '', reeds = '';
  for (let k = 0; k < many; k++) { const [x, v] = k % 3 && w > 40 ? [left + r() * w, y] : some(), h = half(v), q = h / wide, m = v + (r() - 0.5) * h; if (q < 0.4) continue; if (k % 7) rip += `M${n(x - 18 * q)} ${n(m)}q${n(9 * q)} ${n(-4 * q)} ${n(18 * q)} 0t${n(18 * q)} 0`; else bed += `M${n(x)} ${n(m)}q3 -6 9 -5q8 0 7 5z`; }
  for (let k = 0; k < many * 0.8; k++) { const i = Math.floor(r() * ways.length), [x, v] = (k % 2 ? one : two)[i].split(' ').map(Number), q = half(ways[i][1]) / wide; if (q > 0.3) reeds += `M${n(x)} ${n(v)}l${n(-3 * q)} ${n(-15 * q)}M${n(x + 3 * q)} ${n(v)}l${n(q)} ${n(-19 * q)}M${n(x + 6 * q)} ${n(v)}l${n(4 * q)} ${n(-14 * q)}`; }
  return `<g transform="translate(0 7)">${area(all, 'shade', 0.8)}</g>` + area(all, 'water') + path(top, 'line', 2) + path(low, 'line', 1.6) + `<g class="wl-stream">${path(rip, 'glint', 1.5)}</g>` + ink(bed, 'rock', 1) + path(reeds, 'tree', 1.8);
}
/** The field with all that the rules know of it, and what stands before the men (`front`). */
export function fieldLand(p: Plan, land: readonly Land[], s: Scene): { back: string; front: string } {
  const r = series(land.join('').length * 31 + s.year * 7 + 11), pitch = p.cx(1) - p.cx(0), hz = p.W < 1400 ? HORIZON.tall : HORIZON.wide, kinds = treesOf(s); let o = countryside(p.W, p.H, hz, s, land.join('').length * 31 + s.year * 7 + 11), front = '';
  // the water: a stretch that reaches the end of the line runs on over the edge, any other comes down between two bodies from far off
  const wet = land.map((l) => l === 'ford' || l === 'bridge'), whole = wet.includes(true) && land.every((l, i) => wet[i] || l === 'wood'), last = land.length - 1;
  if (whole) o += river(p, -1, last + 1, last + 1, hz, r); else for (let a = 0; a <= last; a++) if (wet[a]) { let b = a; while (wet[b + 1]) b++; o += river(p, a ? a : -1, b < last ? b : last + 1, last + 1, hz, r); a = b; }
  const trees: [number, number, number, TreeKind][] = [];
  land.forEach((l, i) => {
    const x = p.cx(i), w = p.bw;
    if (l === 'rise') {
      const a = w * 0.84, y = p.my + 66, tone = s.winter ? 'snow' : 'rise'; let cut = '';
      o += area(`M${n(x - a)} ${n(y - 8)}C${n(x - a * 0.7)} ${n(y - 30)} ${n(x - a * 0.62)} ${n(y - 116)} ${n(x - a * 0.2)} ${n(y - 118)}C${n(x + a * 0.2)} ${n(y - 122)} ${n(x + a * 0.44)} ${n(y - 116)} ${n(x + a * 0.62)} ${n(y - 82)}S${n(x + a * 0.84)} ${n(y - 20)} ${n(x + a)} ${n(y - 8)}Q${n(x)} ${n(y + 30)} ${n(x - a)} ${n(y - 8)}Z`, tone)
        + path(`M${n(x - a)} ${n(y - 8)}C${n(x - a * 0.7)} ${n(y - 30)} ${n(x - a * 0.62)} ${n(y - 116)} ${n(x - a * 0.2)} ${n(y - 118)}C${n(x + a * 0.2)} ${n(y - 122)} ${n(x + a * 0.44)} ${n(y - 116)} ${n(x + a * 0.62)} ${n(y - 82)}S${n(x + a * 0.84)} ${n(y - 20)} ${n(x + a)} ${n(y - 8)}`, 'line', 1.3);
      for (let k = 0; k < 34; k++) { const t = -0.9 + (1.8 * k) / 33, q = x + t * a, h = 96 * Math.cos(t * 1.42), top = y - 14 - h * (0.2 + r() * 0.55); cut += `M${n(q)} ${n(top)}q${n(t * 7)} ${n(8)} ${n(t * 15)} ${n(14 + r() * 14)}`; }
      o += path(cut, 'fold', 1.3);
    }
    if (l === 'crag') for (let k = 0; k < 9; k++) o += rock(x - w * 0.62 + k * w * 0.155, p.fy + 62 + (k % 2) * 13 + r() * 6, 0.86 + r() * 0.4, r);
    if (l === 'wood') { for (let k = 0; k < 12; k++) trees.push([x + (k % 2 ? 1 : -1) * w * (0.54 + r() * 0.13), p.fy - 46 + r() * (p.my - p.fy + 96), 0.7 + r() * 0.35, kinds[k % 3]]); for (let k = 0; k < 9; k++) trees.push([x + (r() - 0.5) * w * 1.3, p.fy - 66 - r() * 50, 0.55 + r() * 0.2, kinds[k % 3]]); for (let k = 0; k < 3; k++) trees.push([x + (r() - 0.5) * w * 1.1, p.my + 158 + r() * 40, 0.95 + r() * 0.25, kinds[k % 3]]); }
  });
  // the country goes on to either side of the armies
  const edge = p.cx(0) - pitch * 0.62, far = p.cx(land.length - 1) + pitch * 0.62, many = s.ground === 'forest' ? 34 : s.dry ? 9 : 17;
  for (let k = 0; k < many; k++) { const left = k % 2, out = r() * 300, y = hz + 40 + r() * (p.H - hz - 90); trees.push([left ? edge - out : far + out, y, 0.42 + 0.72 * (y - hz) / (p.H - hz), kinds[k % 3]]); }
  if (s.ground === 'hills') for (let k = 0; k < 10; k++) { const left = k % 2; o += rock(left ? edge - 30 - r() * 260 : far + 30 + r() * 260, hz + 60 + r() * (p.H - hz - 120), 0.8 + r() * 0.9, r); }
  o += trees.sort((a, b) => a[1] - b[1]).filter((t) => t[1] < p.my + 120).map((t) => tree(...t)).join('');
  front += trees.filter((t) => t[1] >= p.my + 120 && (t[0] < edge || t[0] > far)).map((t) => tree(...t)).join('');
  // what is nearest of all, at the foot of the picture
  let blades = ''; for (const [a, b] of [[p.core[0] - 90, p.core[0] + 130], [p.core[0] + p.core[2] - 130, p.core[0] + p.core[2] + 90]]) for (let k = 0; k < 26; k++) { const x = a + r() * (b - a), y = p.core[1] + p.core[3] + 6 + r() * 12, h = 20 + r() * 30; blades += `M${n(x)} ${n(y)}q${n((r() - 0.5) * 10)} ${n(-h * 0.6)} ${n((r() - 0.5) * 22)} ${n(-h)}`; }
  front += path(blades, s.winter ? 'fold' : 'tree', 2.6);
  return { back: o, front };
}
/** An army that is hidden in its own dust: a bank of it along his whole line, and evenly above it spears and standards, so that nobody can count by them. */
export function dustBank(p: Plan): string {
  const r = series(77), x0 = p.cx(0, true) - p.bw * 0.6, x1 = p.cx(4, true) + p.bw * 0.6, k = p.W < 1400 ? 0.8 : 1; let spears = '', o = '';
  for (let x = x0 + 16; x < x1 - 12; x += (8 + r() * 6) * k) spears += `M${n(x)} ${n(p.fy)}l${n((r() - 0.5) * 5)} ${n(-(58 + r() * 15) * k)}`;
  o += path(spears, 'line', 1.7); for (let i = 0; i < 7; i++) { const x = x0 + ((i + 0.5) / 7) * (x1 - x0), y = p.fy - 82 * k; o += path(`M${n(x)} ${n(p.fy)}V${n(y)}`, 'line', 2.2) + ink(`M${n(x)} ${n(y)}h${n(19 * k)}v${n(17 * k)}h${n(-19 * k)}Z`, 'their-flag', 1.3); }
  for (let row = 0; row < 3; row++) {
    const y = p.fy - (26 - row * 25) * k, a = x0 - 14 + r() * 30, b = x1 + 14 - r() * 30; let top = `M${n(a)} ${n(y + 22 * k)}`, foot = '', curl = '', x = a;
    while (x < b - 12) {
      const w = Math.min(b - x, (22 + r() ** 1.6 * 62) * k), up = (r() - 0.6) * 15 * k, h = w * (0.42 + r() * 0.24), end = y + (r() - 0.5) * 12 * k;
      top += `C${n(x - 4 * k)} ${n(y - h + up)} ${n(x + w + 4 * k)} ${n(y - h + up)} ${n(x + w)} ${n(end)}`; foot = `Q${n(x + w * 0.5)} ${n(y + (24 + r() * 17) * k)} ${n(x)} ${n(y + (15 + r() * 7) * k)}${foot}`;
      if (w > 38 * k && r() > 0.3) curl += `M${n(x + w * 0.3)} ${n(y + 2 * k + up * 0.5)}q${n(w * 0.05)} ${n(-w * 0.24)} ${n(w * 0.28)} ${n(-w * 0.2)}t${n(w * 0.12)} ${n(w * 0.15)}`; x += w;
    }
    o += `<path d="${top}L${n(x)} ${n(y + 18 * k)}${foot}Z" fill="var(--fg-dust)"${row === 2 ? ' opacity=".94"' : ''}/>` + path(top, 'shade', 1.5) + path(curl, 'shade', 1.3);
  }
  let wisps = ''; for (let i = 0; i < 16; i++) { const x = x0 + r() * (x1 - x0), y = p.fy + (48 + r() * 20) * k, w = (24 + r() * 46) * k; wisps += `M${n(x)} ${n(y)}q${n(w * 0.3)} ${n(-7 * k)} ${n(w * 0.6)} ${n(-1 * k)}t${n(w * 0.4)} ${n(-1 * k)}`; } o += path(wisps, 'dust', 4 * k);
  return o;
}
/** Snow that falls over the whole sheet, in two depths: each a sheet drawn twice, one above the other (ui/war.css .wl-snow). */
export function snowfall(W: number, H: number): string {
  const sheet = (seed: number, count: number, w: number): string => { const r = series(seed); let d = ''; for (let i = 0; i < count; i++) d += `M${n(r() * W)} ${n(r() * H)}h.1`; return path(d, 'white', w) + `<g transform="translate(0 ${-H})">${path(d, 'white', w)}</g>`; };
  return `<g class="wl-snow" style="--h:${H}px">${sheet(3, 90, 4)}</g><g class="wl-snow far" style="--h:${H}px">${sheet(8, 130, 2.6)}</g>`;
}

/** A sheet in the style of the stage's plates, to be laid over the whole width of a page; and one of those plates made into one. */
export const plate = (cls: string, body: string): string => `<svg class="ws-plate st-plate ${cls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${DEFS}${body}</svg>`;
export const asPlate = (svg: string): string => svg.replace('class="st-plate', 'class="ws-plate st-plate').replace('xMidYMid slice', 'xMidYMax slice');
