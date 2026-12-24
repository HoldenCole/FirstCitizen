// A siege from a height (R732): the town behind its wall, three places on it, and before each what has been brought against it.
// What is left can be seen: a wall that comes down in the middle, men missing from the battlements, a ram that is charred, a
// mine that creeps nearer. The men outside are the bodies of ui/fieldArt.ts. ui/siegeGame.tsx lays the buttons over it.
import { access, BREACH, isReady, readyIn, ringFull, seesMine, type Move, type Obsidio } from '../engine/obsidio';
import type { Pugna } from '../engine/pugna';
import { area, arrow, bodyArt, path, puffs, series, tip, treeTop, type Plan } from './fieldArt';
import { n } from './titleScene';

export interface Ground { p: Plan; /** the foot of the wall, its height, half the width of a place */ wy: number; h: number; half: number; /** where the army stands */ camp: number }
export const groundOf = (p: Plan, tall: boolean): Ground => ({ p, wy: tall ? 400 : 336, h: tall ? 96 : 92, half: (p.cx(1) - p.cx(0)) / 2, camp: tall ? 660 : 560 });
const fill = (d: string, c: string, w = 1.5): string => `<path d="${d}" fill="var(--fg-${c})" stroke="var(--fg-line)" stroke-width="${w}" stroke-linejoin="round"/>`;

/** A legion's own rampart, not a town: turf and stakes, and tents behind it. */
export const isCamp = (o: Obsidio, look: Pugna['look']): boolean => look.ground === 'rampart' && o.site !== 'harbour';
/** The country, the roofs of the town and its temple; for a harbour town, the sea behind it. */
export function townArt(g: Ground, o: Obsidio, look: Pugna['look']): string {
  const { p, wy, h } = g, r = series(look.year * 13 + 5), top = wy - h - 118;
  let s = `<rect width="${p.W}" height="${p.H}" fill="var(--fg-ground)"/>` + area(`M 0 0 H ${p.W} V ${top + 20} ${Array.from({ length: 9 }, (_, i) => `Q ${n(p.W * (1 - (i + 0.5) / 9))} ${n(top - 30 + r() * 40)} ${n(p.W * (1 - (i + 1) / 9))} ${n(top + 6 + r() * 22)}`).join(' ')} Z`, 'far');
  if (o.site === 'harbour') { s += area(`M 0 ${top - 34} H ${p.W} V ${top + 34} H 0 Z`, 'water'); let d = ''; for (let k = 0; k < 60; k++) { const x = r() * p.W, y = top - 26 + r() * 52; d += `M ${n(x)} ${n(y)} q 9 -5 18 0 t 18 0 `; } s += path(d, 'glint', 1.3) + ship(p.W / 2 - g.half * 1.7, top + 4) + ship(p.W / 2 + g.half * 1.5, top - 8); }
  for (let k = 0; k < 6; k++) { const y = wy + 60 + (k + r() * 0.6) * (p.H - wy - 60) / 6, a = 18 + r() * 26; s += path(`M ${n(-20 + r() * 160)} ${n(y)} q ${n(p.W * 0.22)} ${n(-a)} ${n(p.W * 0.45)} ${n(a * 0.4)} t ${n(p.W * 0.42)} ${n(-a * 0.3)}`, 'fold', 1.2); }
  let tufts = ''; for (let k = 0; k < p.W / 9; k++) { const x = r() * p.W, y = wy + 24 + r() * (p.H - wy - 30); tufts += `M ${n(x)} ${n(y)} l ${n(-2 - r() * 2)} -6 M ${n(x + 3)} ${n(y)} l 1 -7 M ${n(x + 6)} ${n(y)} l ${n(2 + r() * 2)} -5 `; }
  s += path(tufts, 'shade', 1.3);
  if (o.site === 'rock') for (let k = 0; k < 26; k++) { const x = p.W * (k + r()) / 26, y = wy + 16 + r() * 26, q = 16 + r() * 18; s += fill(`M ${n(x - q)} ${n(y + 8)} l ${n(q * 0.5)} ${n(-q)} l ${n(q * 0.7)} ${n(q * 0.3)} l ${n(q * 0.6)} ${n(q * 0.7)} Z`, 'rock', 1.3); }
  // roofs, row behind row
  const x0 = p.cx(0) - g.half * 1.5, x1 = p.cx(2) + g.half * 1.5;
  if (isCamp(o, look)) { for (let row = 0; row < 4; row++) for (let x = x0 + (row % 2) * 26; x < x1 - 40; x += 58) { const y = wy - h - 66 + row * 20; s += fill(`M ${n(x)} ${n(y + 22)} L ${n(x + 9)} ${n(y - 6)} H ${n(x + 39)} L ${n(x + 48)} ${n(y + 22)} Z`, 'house', 1.2) + path(`M ${n(x + 9)} ${n(y - 6)} L ${n(x + 17)} ${n(y + 22)} M ${n(x + 13)} ${n(y + 22)} L ${n(x + 9)} ${n(y + 2)} L ${n(x + 4)} ${n(y + 22)}`, 'line', 1); } } else for (let row = 0; row < 4; row++) for (let x = x0 + r() * 30; x < x1 - 40;) { const w = 34 + r() * 44, y = wy - h - 84 + row * 24 + r() * 8, k = 11 + r() * 8, q = r() * 9; s += fill(`M ${n(x)} ${n(y)} h ${n(w)} v 40 h ${n(-w)} Z`, 'house', 1.1) + fill(`M ${n(x - 4)} ${n(y + 2)} L ${n(x + 6)} ${n(y - k)} H ${n(x + w - 6)} L ${n(x + w + 4)} ${n(y + 2)} Z`, 'roof', 1.2) + (w > 52 ? path(`M ${n(x + w * 0.3)} ${n(y + 9)} v 9 M ${n(x + w * 0.66)} ${n(y + 9)} v 9`, 'line', 3) : ''); x += w + 3 + q; }
  // the temple on its height
  const tx = p.cx(2) - g.half * 0.55, ty = wy - h - 92; let col = ''; for (let k = 0; k < 6; k++) col += `M ${n(tx - 45 + k * 18)} ${n(ty)} v 34 `;
  if (!isCamp(o, look)) s += fill(`M ${n(tx - 60)} ${n(ty + 44)} h 120 v -9 h -120 Z`, 'stone') + path(col, 'line', 8) + path(col, 'white', 5.6) + fill(`M ${n(tx - 60)} ${n(ty)} L ${n(tx)} ${n(ty - 26)} L ${n(tx + 60)} ${n(ty)} Z`, 'white');
  for (let k = 0; k < 16; k++) { const left = k % 2 ? 1 : -1; s += treeTop(p.W / 2 + left * (g.half * 3.5 + r() * 340), wy - 40 + r() * (p.H - wy), 1 + r() * 0.6); }
  return s;
}
const ship = (x: number, y: number): string => fill(`M ${n(x - 26)} ${n(y)} q 26 16 54 -3 l 3 -9 l -8 6 H ${n(x - 24)} Z`, 'beam', 1.2) + path(`M ${n(x)} ${n(y - 2)} v -30`, 'line', 2) + fill(`M ${n(x - 15)} ${n(y - 30)} h 30 q -4 11 0 20 h -30 q 4 -10 0 -20 Z`, 'white', 1.2);

/** how far the wall has come down at each point along a place: most in the middle */
const sunk = (t: number, wall: number): number => { const d = Math.max(0, 100 - wall) / 100, open = wall <= BREACH ? 1 : 0; return Math.max(0, Math.min(0.94, (open ? 0.95 : d * 0.55) * Math.max(0, 1 - Math.abs(t) * (open ? 1.25 : 1.7)) ** 0.8)); };
/** One place on the wall: the stone, the gate, the men behind the battlements, and the heap where it has fallen. */
export function wallArt(g: Ground, o: Obsidio, i: number): string {
  const { p, wy, h, half } = g, x = p.cx(i), post = o.posts[i], w = half - 22, r = series(i * 37 + 9), gate = i === 1, wall = gate && post.wall > BREACH ? Math.max(BREACH + 1, post.wall / 0.7) : post.wall;
  const at = (t: number): [number, number] => [x + t * w, wy - h * (1 - sunk(t, wall))];
  let d = `M ${n(x - w)} ${wy}`, blocks = ''; const M = 22;
  for (let k = 0; k <= M; k++) { const t = -1 + (2 * k) / M, [a, b] = at(t), j = sunk(t, wall) > 0.06 ? (r() - 0.5) * 12 : 0, up = sunk(t, wall) < 0.05 && k % 2 ? 11 : 0; d += ` L ${n(a - w / M)} ${n(b - up + j)} L ${n(a + w / M)} ${n(b - up + j)}`; }
  d += ` L ${n(x + w)} ${wy} Z`;
  for (let row = 1; row < 6; row++) for (let k = 0; k < 9; k++) { const t = -1 + (2 * (k + (row % 2) * 0.5)) / 9, y = wy - (row / 6) * h; if (Math.abs(t) < 0.97 && y > at(t)[1] + 8) blocks += `M ${n(x + t * w)} ${n(y)} v ${n(h / 6)} M ${n(x + t * w)} ${n(y)} h ${n(w / 5.5)} `; }
  const side = o.side === 'in' ? 'our' : 'their', men = Math.max(0, Math.min(1.35, post.men / 100)), count = Math.round(men * w / 6.4);
  let sh = '', heads = '', spears = ''; for (let k = 0; k < count; k++) { const t = -0.96 + (1.92 * (k + 0.5)) / count + (r() - 0.5) * 0.02, [a, b] = at(t), y = b - (k % 2 ? 9 : 14) + (sunk(t, wall) > 0.3 ? -4 : 0); spears += `M ${n(a + 5)} ${n(y + 8)} l ${n(1 + r() * 3)} -29 `; heads += `M ${n(a)} ${n(y - 4)} h .1 `; sh += `M ${n(a - 5)} ${n(y)} h 10 v 13 h -10 Z `; }
  let s = area(`M ${n(x - w)} ${n(wy - h)} v -30 h ${n(2 * w)} v 30 Z`, 'walk') + path(spears, 'line', 1.3) + path(heads, `${side}-head`, 7) + `<path d="${sh}" fill="var(--fg-${side})" stroke="var(--fg-line)" stroke-width=".9"/>` + fill(d, 'stone', 1.8) + path(blocks, 'shade', 1);
  if (gate && wall > BREACH) { const b = Math.max(0, 1 - wall / 100); s += fill(`M ${n(x - 34)} ${wy} v -44 a 34 26 0 0 1 68 0 v 44 Z`, 'beam', 2.2) + path(`M ${n(x)} ${wy} v -68 M ${n(x - 17)} ${wy} v -62 M ${n(x + 17)} ${wy} v -62 M ${n(x - 33)} ${n(wy - 20)} h 66 M ${n(x - 33)} ${n(wy - 42)} h 66`, 'line', 1.6) + (b > 0.15 ? area(`M ${n(x - 14)} ${wy} l ${n(-6 * b * 2)} -20 l 9 -${n(24 * b + 6)} l 10 14 l 9 -${n(14 * b)} l 3 ${n(30 + b * 6)} Z`, 'line') : ''); }
  if (wall < 82 && wall > BREACH) { let c = ''; for (let k = 0; k < Math.round((100 - wall) / 13); k++) { let a = x + (r() - 0.5) * w * 1.1, b = wy - h * (0.35 + r() * 0.4); c += `M ${n(a)} ${n(b)} `; for (let q = 0; q < 3; q++) c += `l ${n((r() - 0.5) * 22)} ${n(9 + r() * 9)} `; } s += path(c, 'line', 2); }
  if (post.wall <= BREACH || post.fell) { for (let k = 0; k < 22; k++) { const a = x + (r() + r() - 1) * w * 0.95, b = wy + 6 + r() * 26, q = 9 + r() * 12; s += fill(`M ${n(a - q)} ${n(b)} l ${n(q * 0.4)} ${n(-q * 0.9)} l ${n(q * 0.9)} ${n(q * 0.1)} l ${n(q * 0.7)} ${n(q * 0.8)} Z`, 'stone', 1.2); } }
  return s;
}
/** the towers that part one place from the next */
export function towersArt(g: Ground): string {
  const { p, wy, h, half } = g; let s = '';
  for (const x of [p.cx(0) - half, p.cx(0) + half, p.cx(1) + half, p.cx(2) + half]) {
    const w = 25, y = wy - h - 34; let d = `M ${n(x - w)} ${wy + 4} V ${n(y)}`; for (let k = 0; k < 5; k++) d += ` h ${n(w * 0.4)} v ${k % 2 ? -10 : 10}`; d += ` V ${wy + 4} Z`;
    s += fill(d, 'stone', 1.9) + area(`M ${n(x + w * 0.35)} ${n(y + 12)} H ${n(x + w)} V ${wy + 3} H ${n(x + w * 0.35)} Z`, 'shade', 0.4) + path(`M ${n(x - 5)} ${n(y + 34)} v 15 M ${n(x - 5)} ${n(y + 70)} v 13`, 'line', 5);
  }
  const l = p.cx(0) - half, r = p.cx(2) + half; // and so round the town
  return fill(`M ${n(l - 25)} ${wy} L ${n(l - 200)} ${n(wy - 64)} v ${n(-h * 0.6)} L ${n(l - 25)} ${n(wy - h)} Z M ${n(r + 25)} ${wy} L ${n(r + 200)} ${n(wy - 64)} v ${n(-h * 0.6)} L ${n(r + 25)} ${n(wy - h)} Z`, 'stone', 1.6) + s;
}
const flame = (x: number, y: number, k: number): string => `<g class="fg-fire" transform="translate(${n(x)} ${n(y)}) scale(${n(k)})"><path d="M -13 0 c -9 -15 3 -21 1 -37 c 10 8 9 15 12 18 c 3 -7 1 -13 -1 -19 c 15 10 20 26 9 38 Z" fill="var(--fg-fire)" stroke="var(--fg-line)" stroke-width="1.2"/><path d="M -5 0 c -4 -9 3 -12 3 -20 c 9 7 10 13 5 20 Z" fill="var(--fg-gold)"/></g>`;
const wheel = (x: number, y: number, q = 9): string => `<circle cx="${n(x)}" cy="${n(y)}" r="${q}" fill="var(--fg-beam)" stroke="var(--fg-line)" stroke-width="2"/>` + path(`M ${n(x - q)} ${n(y)} h ${2 * q} M ${n(x)} ${n(y - q)} v ${2 * q}`, 'line', 1.2);
/** What has been brought against a place. */
export function workArt(g: Ground, o: Obsidio, i: number): string {
  const w = o.posts[i].work; if (!w) return '';
  const { p, wy } = g, x = p.cx(i), t = Math.min(1, w.done / readyIn(o, w.kind)), char = w.hp < 70, from = g.camp - 70, near = isReady(o, i);
  if (w.kind === 'mine') {
    if (!seesMine(o, i)) return '';
    const y = from + 10, end = wy + 24 + (y - wy - 40) * (1 - t);
    return fill(`M ${n(x + 58)} ${n(y + 22)} q 26 -34 58 -2 q 10 8 -2 9 h -52 Z`, 'rise', 1.4) + `<g class="fg-mine">${path(`M ${n(x)} ${n(y)} L ${n(x)} ${n(end)}`, 'line', 9)}${path(`M ${n(x)} ${n(y)} L ${n(x)} ${n(end)}`, 'rise', 4, 'fg-dots')}</g>` + fill(`M ${n(x - 26)} ${n(y + 22)} v -24 q 26 -24 52 0 v 24 Z`, 'line') + path(`M ${n(x - 26)} ${n(y + 22)} v -26 h 52 v 26 M ${n(x - 32)} ${n(y - 5)} h 64`, 'beam', 5);
  }
  const y = from - (from - wy - 14) * t + (near ? 16 : 10);
  if (w.kind === 'ram') return `<g class="fg-body" style="transform:translate(${n(x)}px,${n(y)}px)"><g class="${near ? 'fg-ram' : ''}">${path('M 0 8 V -36', 'line', 13)}${path('M 0 8 V -32', 'beam', 9)}${fill('M -8 -30 q 8 -18 16 0 v 10 h -16 Z', 'rock')}</g>${fill('M -40 34 L -33 -16 H 33 L 40 34 Z', char ? 'char' : 'hide', 2)}${path('M 0 -16 V 34 M -20 -16 L -24 34 M 20 -16 L 24 34', 'line', 1.6)}${path('M -36 10 H 36', 'line', 1.2)}${wheel(-34, 36)}${wheel(34, 36)}${char ? flame(-14, 10, 0.8) + flame(18, 22, 0.6) : ''}</g>`;
  let slats = ''; for (let k = 1; k < 5; k++) slats += `M ${-34 - k * 1.5} ${-150 + k * 34} h ${68 + k * 3} `;
  return area(`M ${n(x - 34)} ${n(from + 30)} L ${n(x - 26)} ${n(wy + 14)} H ${n(x + 26)} L ${n(x + 34)} ${n(from + 30)} Z`, 'rise', 0.9) + `<g class="fg-body" style="transform:translate(${n(x)}px,${n(y + 22)}px)">${near ? fill('M -22 -146 L -18 -176 H 18 L 22 -146 Z', 'beam') : ''}${fill('M -42 6 L -32 -152 h 64 L 42 6 Z', char ? 'char' : 'hide', 2.2)}${path(slats, 'line', 1.7)}${path('M -14 -100 v 13 M 14 -100 v 13 M -14 -60 v 13 M 14 -60 v 13', 'line', 6)}${fill('M -36 -152 v -13 h 13 v 7 h 13 v -7 h 20 v 7 h 13 v -7 h 13 v 13 Z', 'beam')}${wheel(-30, 9)}${wheel(30, 9)}${char ? flame(-12, -60, 1) + flame(16, -20, 0.8) : ''}</g>`;
}
/** the ditch and the bank round the town, as far as they are dug */
export function ringArt(g: Ground, o: Obsidio): string {
  if (!o.ring) return '';
  const { p, camp } = g, t = o.ring / ringFull(o), y = camp + 78, w = (g.half * 3 + 180) * t; let s = '';
  s += area(`M ${n(p.W / 2 - w)} ${n(y)} q ${n(w)} 26 ${n(2 * w)} 0 v 13 q ${n(-w)} 26 ${n(-2 * w)} 0 Z`, 'shade'); let st = ''; for (let a = -w; a <= w; a += 13) st += `M ${n(p.W / 2 + a)} ${n(y + 13 * (1 - (a / w) ** 2) + 2)} v -19 `;
  return s + path(st, 'line', 6) + path(st, 'beam', 3.6);
}
const engine = (x: number, y: number): string => fill(`M ${n(x - 20)} ${n(y + 13)} l 6 -13 h 28 l 6 13 Z`, 'beam') + path(`M ${n(x)} ${n(y)} l 0 -27 M ${n(x - 21)} ${n(y - 13)} q 21 -15 42 0`, 'line', 4) + wheel(x - 15, y + 15, 6) + wheel(x + 15, y + 15, 6);
const ladder = (x: number, y0: number, y1: number, lean: number): string => { let d = `M ${n(x - 6)} ${n(y0)} L ${n(x - 6 + lean)} ${n(y1)} M ${n(x + 6)} ${n(y0)} L ${n(x + 6 + lean)} ${n(y1)} `; for (let k = 1; k < 9; k++) { const t = k / 9; d += `M ${n(x - 6 + lean * t)} ${n(y0 + (y1 - y0) * t)} h 12 `; } return path(d, 'line', 3.6) + path(d, 'beam', 1.8); };
/** the men outside, by the place they lie before */
export const armyArt = (g: Ground, o: Obsidio, i: number, look: Pugna['look']): string => bodyArt(g.p, { str: Math.min(100, o.out.men), nerve: o.out.heart, tired: 0, pos: 0, up: true, q: 1 }, i, o.side === 'in', look, false, -1);

/** What one side means to do, in its own colour. */
export function movesArt(g: Ground, o: Obsidio, moves: readonly Move[], c: 'us' | 'foe'): string {
  const { p, wy, h, half, camp } = g; let s = '';
  for (const m of moves) {
    const x = m.at < 0 ? p.W / 2 : p.cx(m.at), post = o.posts[m.at], top = wy - h;
    switch (m.act) {
      case 'ram': case 'tower': case 'mine': s += arrow(x, camp - 46, x, wy + 70, c, 7) + path(m.act === 'mine' ? `M ${n(x - 20)} ${n(camp - 60)} l 15 -22 m -14 1 q 12 -10 22 9` : `M ${n(x - 30)} ${n(camp - 60)} h 60`, c, 6); break;
      case 'storm': { const a = access(o, m.at); if (a < 0.85) for (const k of [-0.62, -0.3, 0.3, 0.62]) s += ladder(x + k * half * 0.9, wy + 30, top + 4, k * 12); for (const k of a < 0.85 ? [-0.46, 0.46] : [-0.16, 0, 0.16]) s += arrow(x + k * half, camp - 46, x + k * half * 0.7, a < 0.85 ? top - 8 : wy - 34, c, 10); break; }
      case 'shoot': for (const k of [-0.55, 0.55]) { const a = x + k * half; s += engine(a, camp - 72) + path(`M ${n(a)} ${n(camp - 104)} Q ${n(a - k * 30)} ${n(top - 20)} ${n(x + k * half * 0.5)} ${n(top + 4)}`, c, 3.4, 'fg-shot'); } break;
      case 'guard': { const y = wy + 70; s += path(`M ${n(x - half * 0.72)} ${n(y + 26)} Q ${n(x)} ${n(y - 40)} ${n(x + half * 0.72)} ${n(y + 26)}`, c, 8); break; }
      case 'ring': s += path(`M ${n(p.W / 2 - half * 2.6)} ${n(camp + 86)} q ${n(half * 2.6)} 34 ${n(half * 5.2)} 0`, c, 7, 'fg-dots'); break;
      case 'herald': s += path(`M ${n(x + 60)} ${n(camp - 40)} V ${n(wy + 40)}`, c, 4, 'fg-dots') + path(`M ${n(x + 60)} ${n(wy + 74)} v -40`, 'line', 3) + `<path d="M ${n(x + 60)} ${n(wy + 34)} h 26 l -7 9 l 7 9 h -26 Z" fill="var(--fg-white)" stroke="var(--fg-line)" stroke-width="1.5"/>`; break;
      case 'sally': s += arrow(x - 24, wy - 10, x - 30, wy + 92, c, 11) + arrow(x + 24, wy - 10, x + 30, wy + 92, c, 11); break;
      case 'fire': for (const k of [-0.4, 0, 0.4]) s += path(`M ${n(x + k * half)} ${n(top)} Q ${n(x + k * half)} ${n(top - 46)} ${n(x + k * 40)} ${n(wy + 26)}`, c, 3.4, 'fg-shot') + flame(x + k * 44, wy + 44, 0.7); break;
      case 'counter': s += path(`M ${n(x + 26)} ${n(wy)} V ${n(wy + 74)}`, c, 7, 'fg-dots') + area(tip(x + 26, wy + 96, 0, 1, 20), c); break;
      case 'mend': { const y = wy - 2; s += path(`M ${n(x - 46)} ${n(y)} v ${n(-h - 6)} M ${n(x + 46)} ${n(y)} v ${n(-h - 6)} M ${n(x - 56)} ${n(y - h * 0.45)} h 112 M ${n(x - 56)} ${n(y - h * 0.9)} h 112`, c, 5); break; }
      case 'man': for (const k of [-1, 1]) if (post) s += arrow(x + k * half * 1.5, top - 30, x + k * half * 0.46, top - 22, c, 8); break;
      default: break;
    }
  }
  return s;
}
/** Smoke over a town that has fallen or is starving. */
export const smokeArt = (g: Ground, o: Obsidio): string => (o.over && o.how === 'stormed' ? [0, 1, 2].map((i) => puffs(g.p.cx(i) + 20, g.wy - g.h - 78, g.half * 1.2, i + 2) + flame(g.p.cx(i) - 40, g.wy - g.h - 26, 1.5)).join('') : '');
