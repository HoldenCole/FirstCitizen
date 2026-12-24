// Walls and towns by the people who built them (R737): beams in stone for the Gauls and the Dacians, squared blocks and tiled
// towers for the Greeks, plaster and storeys for Carthage, stepped battlements and a street of columns for Palmyra. Pure
// strings in the field's colours, about whatever foot and height they are given; the siege (ui/warSiege.tsx), the eve of an
// assault and the horizon of a battle all build with them.
import { area, path, series } from './fieldArt';
import { n } from './titleScene';
import { tree } from './warLand';

export type WallKind = 'roman' | 'greek' | 'punic' | 'gallic' | 'dacian' | 'east' | 'hill' | 'turf';
const ink = (d: string, c: string, w = 1.5): string => `<path d="${d}" fill="var(--fg-${c})" stroke="var(--fg-line)" stroke-width="${w}" stroke-linejoin="round"/>`;
const GREEK = /^(Syracus|Tarent|Massil|Athen|Corinth|Byzant|Pergam|Rhod|Ephes|Thessalon|Dyrrach|Sinop|Amasei|Nicomed|Alexandr|Delph|Chaeron|Antioch|Tyan|Cyzic|Chalced|Pharsal|Brundis|Ancyr)/, PUNIC = /^(Carthag|New Carthag|Gades|Lilybae|Utica|Carales|Cirta|Zama)/, EAST = /^(Palmyr|Emes|Bostr|Hatra|Ctesiph|Mazac)/, GAUL = /^(Taurin|Gergov|Alesia|Bibract|Avaric|Cenab|Lutet|Vesont|Genav|Duroc|Samarob|The Nerv|The Venet|Burdigal|Tolos|Vienna)/, ROME = /^(Rom|Placent|Capua|Arret|Cannae|Ravenn|Mediolan|Aquilei|Sirmi|Serdic|Narbo|Lugdun|Trever)/, HILL = /^(Sagunt|Ilerd|Cordub|Numant)/;
/** Who built the walls of a place: by its name where the name is known, else by the people who hold it. */
export function wallKind(q: { name?: string; look?: string }): WallKind {
  const t = q.name ?? ''; if (isMount(t)) return 'turf';
  if (GREEK.test(t)) return 'greek'; if (PUNIC.test(t)) return 'punic'; if (EAST.test(t)) return 'east'; if (HILL.test(t)) return 'hill'; if (GAUL.test(t)) return 'gallic'; if (ROME.test(t)) return 'roman';
  return q.look === 'tribes' ? 'gallic' : q.look === 'dacians' ? 'dacian' : q.look === 'punic' || q.look === 'riders' ? 'punic' : q.look === 'pikes' ? 'greek' : q.look === 'mailed' ? 'east' : q.look === 'hillmen' ? 'hill' : 'roman';
}
const STUFF: Record<WallKind, string> = { roman: 'stone', greek: 'walk', punic: 'white', gallic: 'rock', dacian: 'rock', east: 'house', hill: 'stone', turf: 'turf' };
export const stuffOf = (k: WallKind): string => STUFF[k];

/** A length of wall seen from outside. `top(t)` is its height at t (-1 to 1) as a share of the whole, 1 where it stands. */
export function stretch(k: WallKind, x: number, w: number, foot: number, h: number, seed: number, top: (t: number) => number = () => 1): string {
  const r = series(seed), at = (t: number): [number, number] => [x + t * w, foot - h * top(t)], N = Math.max(8, Math.round(w / 7)), stuff = STUFF[k]; let d = `M${n(x - w)} ${n(foot)}`;
  for (let i = 0; i <= N; i++) { const t = -1 + (2 * i) / N, [a, b] = at(t), j = top(t) < 0.94 ? (r() - 0.5) * 11 : 0; d += `L${n(a - (i ? w / N : 0))} ${n(b + j)}L${n(a + (i < N ? w / N : 0))} ${n(b + j)}`; }
  d += `L${n(x + w)} ${n(foot)}Z`;
  const inside = (a: number, y: number, pad = 6) => Math.abs((a - x) / w) < 0.985 && y > at((a - x) / w)[1] + pad, whole = (a: number) => Math.abs((a - x) / w) <= 1 && top((a - x) / w) > 0.94;
  let courses = '', beams = '', merlons = '', holes = '';
  const rows = k === 'greek' ? 5 : k === 'east' ? 6 : k === 'gallic' ? 7 : k === 'hill' ? 6 : 6, wide = k === 'greek' ? 34 : k === 'gallic' ? 15 : k === 'dacian' ? 26 : k === 'hill' ? 18 : 24, step = h / rows;
  if (k === 'punic') { courses += lineAt(0.18) + lineAt(0.24); for (let a = x - w + 22; a < x + w - 8; a += 40) if (inside(a, foot - h * 0.62)) holes += `M${n(a)} ${n(foot - h * 0.62)}h6v9h-6z`; for (let i = 0; i < w / 9; i++) { const a = x + (r() * 2 - 1) * w, y = foot - r() * h * 0.7; if (inside(a, y)) courses += `M${n(a)} ${n(y)}h${n(4 + r() * 10)}`; } }
  else if (k !== 'turf') for (let j = 0; j < rows; j++) for (let a = x - w + (j % 2 ? wide / 2 : 0); a < x + w; a += wide) {
    const y = foot - (j + 1) * step; if (!inside(a, y)) continue;
    if (k === 'gallic' || k === 'dacian') { if (j % 2) { beams += `M${n(a + 3)} ${n(y + step * 0.2)}h8v${n(step * 0.62)}h-8z`; courses += `M${n(a + 12)} ${n(y)}v${n(step)}`; } else courses += `M${n(a + r() * 4)} ${n(y)}v${n(step)}M${n(a)} ${n(y)}h${n(wide)}${k === 'gallic' ? `M${n(a + wide / 2)} ${n(y + 1)}v${n(step * 0.9)}` : ''}`; }
    else courses += `M${n(a + (k === 'hill' ? (r() - 0.5) * 6 : 0))} ${n(y)}v${n(step)}M${n(a)} ${n(y + (k === 'hill' ? (r() - 0.5) * 3 : 0))}h${n(wide * (k === 'hill' ? 0.7 : 1))}`;
  }
  else for (let i = 0; i < w / 4; i++) { const a = x + (r() * 2 - 1) * w, y = foot - r() * h * 0.9; if (inside(a, y)) courses += `M${n(a)} ${n(y)}l-2 -5M${n(a + 3)} ${n(y)}l1 -6M${n(a + 6)} ${n(y)}l3 -5`; }
  function lineAt(q: number): string { let s = ''; for (let a = x - w; a < x + w; a += 14) if (whole(a) && whole(a + 14)) s += `M${n(a)} ${n(foot - h * (1 - q))}h14`; return s; }
  // what the men stand behind
  const gap = k === 'greek' ? 30 : k === 'punic' ? 21 : k === 'east' ? 24 : 22;
  if (k === 'gallic' || k === 'dacian' || k === 'turf') { for (let a = x - w + 3; a < x + w; a += 6.4) if (whole(a)) merlons += `M${n(a - 2.8)} ${n(foot - h + 1)}v${n(-10 - r() * 3)}l2.8 -4.5l2.8 4.5v${n(12)}z`; }
  else for (let a = x - w + gap * 0.3; a < x + w - gap * 0.4; a += gap) if (whole(a) && whole(a + gap * 0.5)) { const y = foot - h + 1, q = gap * (k === 'greek' ? 0.66 : 0.52); merlons += k === 'punic' ? `M${n(a)} ${n(y)}v-7a${n(q / 2)} ${n(q / 2)} 0 0 1 ${n(q)} 0v7z` : k === 'east' ? `M${n(a - 2)} ${n(y)}v-5h3.4v-4.5h3.4v-4.5h${n(q - 6.8)}v4.5h3.4v4.5h3.4v5z` : `M${n(a)} ${n(y)}v-12h${n(q)}v12z`; }
  return ink(merlons, k === 'gallic' || k === 'dacian' || k === 'turf' ? 'beam' : stuff, 1.3) + ink(d, stuff, 1.9) + path(courses, k === 'punic' ? 'fold' : 'shade', 1.1) + (beams ? ink(beams, 'beam', 1.1) : '') + (holes ? area(holes, 'line') : '');
}
/** A tower, its foot on `foot`, its shoulder at the height of the wall `h`. */
export function tower(k: WallKind, x: number, foot: number, h: number, wide = 27): string {
  const stuff = STUFF[k], w = wide, up = h + (k === 'punic' ? 74 : k === 'greek' ? 54 : k === 'turf' ? 30 : 42), y = foot - up; let o = '';
  const shade = area(`M${n(x + w * 0.4)} ${n(y + 4)}H${n(x + w)}V${n(foot)}H${n(x + w * 0.4)}Z`, 'shade', 0.42), slit = (a: number, b: number, q = 5, l = 13) => `M${n(a)} ${n(b)}h${q}v${l}h${-q}z`, arch = (a: number, b: number) => `M${n(a)} ${n(b)}v-8a4.5 4.5 0 0 1 9 0v8z`;
  if (k === 'gallic' || k === 'turf' || k === 'dacian') { // a stage of logs over the wall, with a roof of straw or shingles
    const base = k === 'dacian' ? ink(`M${n(x - w)} ${n(foot)}V${n(foot - h - 4)}H${n(x + w)}V${n(foot)}Z`, 'rock', 1.9) + path(Array.from({ length: 5 }, (_, i) => `M${n(x - w)} ${n(foot - (i + 1) * h / 5.4)}h${n(w * 2)}M${n(x - w + 10 + (i % 2) * 14)} ${n(foot - i * h / 5.4)}v${n(-h / 5.4)}`).join(''), 'shade', 1.2) : '', b = k === 'dacian' ? foot - h - 4 : foot;
    o += base + path(`M${n(x - w + 4)} ${n(b)}V${n(y + 16)}M${n(x + w - 4)} ${n(b)}V${n(y + 16)}M${n(x)} ${n(b)}V${n(y + 16)}`, 'line', 9) + path(`M${n(x - w + 4)} ${n(b)}V${n(y + 16)}M${n(x + w - 4)} ${n(b)}V${n(y + 16)}M${n(x)} ${n(b)}V${n(y + 16)}`, 'beam', 6) + ink(`M${n(x - w - 4)} ${n(y + 40)}h${n(w * 2 + 8)}v-16h${n(-w * 2 - 8)}z`, 'beam', 1.6) + path(Array.from({ length: 9 }, (_, i) => `M${n(x - w + i * w / 4.2)} ${n(y + 24)}v16`).join(''), 'line', 1);
    return o + ink(`M${n(x - w - 8)} ${n(y + 14)}L${n(x)} ${n(y - 16)}L${n(x + w + 8)} ${n(y + 14)}Z`, k === 'dacian' ? 'hide' : 'straw', 1.7) + path(Array.from({ length: 8 }, (_, i) => `M${n(x - w + 2 + i * w / 3.7)} ${n(y + 12)}L${n(x + (i - 3.5) * 1.6)} ${n(y - 8)}`).join(''), 'line', 0.8);
  }
  let head = '', holes = '';
  if (k === 'greek') { head = ink(`M${n(x - w - 6)} ${n(y + 4)}L${n(x)} ${n(y - 22)}L${n(x + w + 6)} ${n(y + 4)}Z`, 'roof', 1.8) + path(Array.from({ length: 7 }, (_, i) => `M${n(x - w + i * w / 3)} ${n(y + 3)}L${n(x + (i - 3) * 1.4)} ${n(y - 17)}`).join(''), 'line', 0.8); holes = slit(x - 18, y + 16, 9, 12) + slit(x - 4, y + 16, 9, 12) + slit(x - 11, y + 52, 6, 14); }
  else if (k === 'punic') { let m = ''; for (let i = 0; i < 4; i++) m += `M${n(x - w + i * w / 2 + 1)} ${n(y + 1)}v-6a6 6 0 0 1 12 0v6z`; head = ink(m, stuff, 1.3); for (let i = 0; i < 4; i++) holes += slit(x - 14, y + 14 + i * 28, 6, 10) + slit(x + 2, y + 14 + i * 28, 6, 10); }
  else if (k === 'east') { let m = ''; for (let i = 0; i < 4; i++) m += `M${n(x - w + i * w / 2)} ${n(y + 1)}v-5h3.4v-4.5h6.6v4.5h3.4v5z`; head = ink(m, stuff, 1.3) + path(`M${n(x - w)} ${n(y + 9)}h${n(w * 2)}M${n(x - w)} ${n(y + 13)}h${n(w * 2)}`, 'line', 1); holes = slit(x - 14, y + 24, 8, 13) + slit(x + 1, y + 24, 8, 13) + slit(x - 6, y + 58, 6, 14); }
  else { let m = ''; for (let i = 0; i < 4; i++) m += `M${n(x - w + i * w / 2 + 1)} ${n(y + 1)}v-11h${n(w * 0.3)}v11z`; head = ink(m, stuff, 1.3) + path(`M${n(x - w)} ${n(y + 8)}h${n(w * 2)}`, 'line', 1.1); holes = arch(x - 15, y + 34) + arch(x + 1, y + 34) + slit(x - 8, y + 56, 5, 14); }
  let joints = ''; if (k !== 'punic') for (let i = 1; i < 9; i++) joints += `M${n(x - w)} ${n(foot - i * up / 9)}h${n(w * 2)}M${n(x - w + 12 + (i % 2) * 14)} ${n(foot - i * up / 9)}v${n(up / 9)}M${n(x + 4 + (i % 2) * 11)} ${n(foot - i * up / 9)}v${n(up / 9)}`;
  return head + ink(`M${n(x - w)} ${n(foot)}V${n(y)}H${n(x + w)}V${n(foot)}Z`, stuff, 2) + path(joints, 'shade', 1) + shade + area(holes, 'line');
}
/** the gate of the town, shut or broken in (`hurt` 0 to 1) */
export function gate(k: WallKind, x: number, foot: number, h: number, hurt = 0): string {
  const g = Math.min(h * 0.72, 68), rough = k === 'gallic' || k === 'dacian' || k === 'turf', d = rough ? `M${n(x - 32)} ${n(foot)}v${n(-g)}h64v${n(g)}z` : k === 'greek' ? `M${n(x - 30)} ${n(foot)}L${n(x - 25)} ${n(foot - g)}H${n(x + 25)}L${n(x + 30)} ${n(foot)}Z` : `M${n(x - 32)} ${n(foot)}v${n(-g * 0.62)}a32 ${n(g * 0.4)} 0 0 1 64 0v${n(g * 0.62)}z`;
  const nails = Array.from({ length: 12 }, (_, i) => `M${n(x - 22 + (i % 4) * 14.6)} ${n(foot - 12 - Math.floor(i / 4) * g * 0.27)}h.1`).join('');
  return `<g transform="translate(${n(x)} ${n(foot)}) scale(1.2 1.1) translate(${n(-x)} ${n(-foot)})">${ink(d, rough ? 'beam' : STUFF[k], 1.4)}</g>` + ink(d, 'beam', 2) + path(`M${n(x)} ${n(foot)}v${n(-g)}M${n(x - 16)} ${n(foot)}v${n(-g * 0.9)}M${n(x + 16)} ${n(foot)}v${n(-g * 0.9)}M${n(x - 30)} ${n(foot - g * 0.3)}h60M${n(x - 28)} ${n(foot - g * 0.66)}h56`, 'line', 1.4) + path(nails, 'line', 3)
    + (hurt > 0.12 ? area(`M${n(x - 15)} ${n(foot)}l${n(-10 * hurt)} -20l9 ${n(-22 * hurt - 6)}l10 12l9 ${n(-16 * hurt - 6)}l${n(9 * hurt)} 22l5 14z`, 'line') : '');
}
const house = (k: WallKind, x: number, y: number, w: number, r: () => number): string => {
  if (k === 'gallic' || k === 'dacian') { const h = 9 + r() * 3; return ink(`M${n(x)} ${n(y)}v${n(-h)}h${n(w)}v${n(h)}z`, 'hide', 1.2) + ink(`M${n(x - 6)} ${n(y - h + 2)}Q${n(x + w * 0.3)} ${n(y - h - 12)} ${n(x + w * 0.5)} ${n(y - h - w * 0.42 - 8)}Q${n(x + w * 0.7)} ${n(y - h - 12)} ${n(x + w + 6)} ${n(y - h + 2)}Z`, 'straw', 1.3) + path(`M${n(x + w * 0.5)} ${n(y - h - w * 0.4 - 4)}L${n(x + 2)} ${n(y - h)}M${n(x + w * 0.5)} ${n(y - h - w * 0.4 - 4)}L${n(x + w * 0.34)} ${n(y - h)}M${n(x + w * 0.5)} ${n(y - h - w * 0.4 - 4)}L${n(x + w * 0.7)} ${n(y - h)}`, 'shade', 1); }
  if (k === 'punic' || k === 'east') { const h = (k === 'punic' ? 26 : 16) + r() * 22; let win = ''; for (let j = 0; j * 13 < h - 10; j++) for (let i = 0; i < 2; i++) win += `M${n(x + w * (0.22 + i * 0.4))} ${n(y - h + 6 + j * 13)}h5v6h-5z`; return ink(`M${n(x)} ${n(y)}v${n(-h)}h${n(w)}v${n(h)}z`, r() < 0.5 ? 'white' : 'house', 1.2) + area(`M${n(x + w * 0.68)} ${n(y)}v${n(-h)}H${n(x + w)}V${n(y)}Z`, 'shade', 0.35) + area(win, 'line') + path(`M${n(x - 2)} ${n(y - h)}h${n(w + 4)}`, 'line', 2); }
  const h = 14 + r() * 14, q = 10 + r() * 4; return ink(`M${n(x)} ${n(y)}v${n(-h)}h${n(w)}v${n(h)}z`, 'house', 1.2) + ink(`M${n(x - 4)} ${n(y - h + 1)}L${n(x + 5)} ${n(y - h - q)}H${n(x + w - 5)}L${n(x + w + 4)} ${n(y - h + 1)}Z`, 'roof', 1.3) + path(Array.from({ length: 5 }, (_, i) => `M${n(x + 4 + i * w / 5)} ${n(y - h)}l${n((2 - i) * 0.8 + 1)} ${n(-q + 1)}`).join(''), 'line', 0.7) + area(`M${n(x + w * 0.3)} ${n(y - h + 6)}h5v6h-5z`, 'line');
};
/** a temple from its front, its floor on y; `cols` pillars */
export function temple(x: number, y: number, w: number, cols = 6, c = 'white', roof = 'white'): string {
  const h = w * 0.34, half = w / 2; let col = ''; for (let i = 0; i < cols; i++) col += `M${n(x - half + 7 + (i * (w - 14)) / (cols - 1))} ${n(y)}v${n(-h)}`;
  return ink(`M${n(x - half - 7)} ${n(y + 9)}v-9h${n(w + 14)}v9z`, 'stone') + area(`M${n(x - half + 5)} ${n(y)}v${n(-h)}h${n(w - 10)}v${n(h)}z`, 'line', 0.55) + path(col, 'line', w * 0.066 + 2) + path(col, c, w * 0.066) + ink(`M${n(x - half - 4)} ${n(y - h)}v-7h${n(w + 8)}v7z`, c, 1.4) + ink(`M${n(x - half - 7)} ${n(y - h - 7)}L${n(x)} ${n(y - h - 7 - w * 0.19)}L${n(x + half + 7)} ${n(y - h - 7)}Z`, roof, 1.6);
}
/** The town behind its wall: `y` is where the wall's top hides it, `x0` to `x1` its width. */
export function town(k: WallKind, x0: number, x1: number, y: number, seed: number, name = '', /** houses alone, and no height with a temple on it */ bare = false, year = 0): string {
  if (isMount(name)) { const w = (x1 - x0) * 0.66; return mount((x0 + x1) / 2, y + 26, w, y > 0 ? Math.min(w * 0.4, y * 0.62) : w * 0.4); }
  const r = series(seed), W = x1 - x0, mid = (x0 + x1) / 2; let o = '';
  // the height in the middle of it, and what stands there
  if (k !== 'turf' && !bare) o += area(`M${n(x0 - 40)} ${n(y + 8)}C${n(x0 + W * 0.2)} ${n(y - 26)} ${n(x0 + W * 0.34)} ${n(y - 74)} ${n(mid + W * 0.08)} ${n(y - 78)}S${n(x1 - W * 0.12)} ${n(y - 28)} ${n(x1 + 40)} ${n(y + 8)}Z`, k === 'east' ? 'house' : 'rise') + path(`M${n(x0 - 40)} ${n(y + 8)}C${n(x0 + W * 0.2)} ${n(y - 26)} ${n(x0 + W * 0.34)} ${n(y - 74)} ${n(mid + W * 0.08)} ${n(y - 78)}S${n(x1 - W * 0.12)} ${n(y - 28)} ${n(x1 + 40)} ${n(y + 8)}`, 'line', 1.2);
    const top = (x: number) => y - 78 * Math.max(0, Math.cos(((x - mid - W * 0.04) / W) * 2.9)), tx = mid + W * 0.1;
  if (!bare) {
    if (k === 'greek' || k === 'roman' || k === 'hill') { if (k === 'greek') { const s = x0 + W * 0.26, b = top(s) + 14; o += ink(`M${n(s - 54)} ${n(b)}a54 42 0 0 1 108 0z`, 'walk', 1.5) + path([44, 34, 24].map((q) => `M${n(s - q)} ${n(b)}a${q} ${n(q * 0.78)} 0 0 1 ${q * 2} 0`).join(''), 'line', 1.1); } o += temple(tx, y - 70, k === 'hill' ? 78 : 132, k === 'hill' ? 4 : 6, 'white', k === 'greek' ? 'white' : 'roof') + (/^Rom/.test(name) ? temple(tx - W * 0.2, y - 52, 84, 4, 'white', 'roof') + temple(tx + W * 0.21, y - 46, 76, 4, 'white', 'roof') + (year >= -144 ? aqueduct(x0 - 330, x0 + W * 0.13, y - 4) : '') : ''); }
    if (k === 'punic') o += ink(`M${n(tx - 46)} ${n(y - 62)}v-52h92v52z`, 'white', 1.7) + ink(`M${n(tx - 52)} ${n(y - 112)}h104v-9h-104z`, 'roof', 1.4) + ink(`M${n(tx - 12)} ${n(y - 62)}v-30h24v30z`, 'line') + ink(`M${n(tx - 30)} ${n(y - 62)}v-46h8v46zM${n(tx + 22)} ${n(y - 62)}v-46h8v46z`, 'gold', 1.2) + path(`M${n(tx - 6)} ${n(y - 100)}a7 7 0 0 0 12 0`, 'gold', 3);
    if (k === 'east') { o += ink(`M${n(tx - 78)} ${n(y - 58)}v-44h156v44z`, 'walk', 1.6); let c = '', m = ''; for (let i = 0; i < 9; i++) c += `M${n(tx - 70 + i * 17.4)} ${n(y - 58)}v-42`; for (let i = 0; i < 11; i++) m += `M${n(tx - 78 + i * 14.4)} ${n(y - 108)}l6.4 -11l6.4 11z`; o += path(c, 'line', 8) + path(c, 'white', 5.6) + ink(`M${n(tx - 84)} ${n(y - 100)}h168v-8h-168z`, 'white', 1.4) + ink(m, 'walk', 1.2);
      let s = ''; for (let i = 0; i < 22; i++) s += `M${n(x0 + 20 + i * W * 0.017)} ${n(y - 6)}v-46`; o += path(s, 'line', 5) + path(s, 'walk', 3) + ink(`M${n(x0 + 12)} ${n(y - 50)}h${n(W * 0.376)}v-6h${n(-W * 0.376)}z`, 'walk', 1.2); }
    if (k === 'dacian') { let c = ''; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; c += `M${n(tx + Math.cos(a) * 50)} ${n(y - 74 + Math.sin(a) * 13)}v-24`; } o += path(c, 'line', 6.6) + path(c, 'rock', 4.2); }
    if (k === 'gallic') { const q = y - 74; o += ink(`M${n(tx - 40)} ${n(q)}v-20h80v20z`, 'hide', 1.4) + ink(`M${n(tx - 52)} ${n(q - 18)}L${n(tx - 22)} ${n(q - 56)}H${n(tx + 22)}L${n(tx + 52)} ${n(q - 18)}Z`, 'straw', 1.6) + path(`M${n(tx - 26)} ${n(q - 52)}L${n(tx - 44)} ${n(q - 19)}M${n(tx - 10)} ${n(q - 55)}L${n(tx - 16)} ${n(q - 19)}M${n(tx + 10)} ${n(q - 55)}L${n(tx + 16)} ${n(q - 19)}M${n(tx + 26)} ${n(q - 52)}L${n(tx + 44)} ${n(q - 19)}`, 'shade', 1.2); }
  }
  // the houses, row before row, down to the wall
  const wide = k === 'gallic' || k === 'dacian' ? 34 : 30;
  if (k !== 'turf') for (let row = 0; row < 4; row++) for (let x = x0 + (row % 2) * 17 + r() * 10; x < x1 - wide; x += wide * (k === 'gallic' || k === 'dacian' ? 1.7 : 1.2) + r() * 16) { const b = top(x + wide / 2) + 12 + row * 15; if (b < y + 14 && (bare || Math.abs(x + wide / 2 - tx) > 84 || row > 1)) o += house(k, x, Math.min(b, y + 12), wide * (0.8 + r() * 0.4), r); if (k !== 'gallic' && row === 2 && r() < 0.16) o += tree(x + wide * 1.1, Math.min(b, y + 10), 0.36, k === 'punic' || k === 'east' ? 'palm' : 'cypress'); }
  if (k === 'turf') { let t = ''; for (let row = 0; row < 3; row++) for (let x = x0 + 40 + (row % 2) * 26; x < x1 - 60; x += 54) t += `M${n(x)} ${n(y - 26 + row * 18)}l9 -26h28l9 26z`; o += ink(t, 'white', 1.3) + path(t.replace(/l9 -26h28l9 26z/g, 'm9 -26l8 26'), 'line', 1); }
  return o;
}
/** water on arches: the Marcia was the first to come so, in 144 BC */
const aqueduct = (x0: number, x1: number, y: number): string => { let d = `M${n(x0)} ${n(y)}V${n(y - 44)}H${n(x1)}V${n(y)}`; for (let x = x1 - 5; x > x0 + 30; x -= 26) d += `H${n(x)}V${n(y - 22)}a9 9 0 0 0 -18 0V${n(y)}`; return ink(`${d}Z`, 'stone', 1.3) + path(`M${n(x0)} ${n(y - 37)}H${n(x1)}`, 'line', 1); };
/** A town far off, on the horizon of a battle: its foot at 0,0. */
export const isMount = (name = ''): boolean => /^Vesuvius/.test(name);
/** Vesuvius, before anybody knew what it was (R752): one broad mountain with a flat top, burnt rock under it, cliffs, and woods and wild vines on its skirts. Its foot at x, y. It was drawn as a town with a wall. */
export function mount(x: number, y: number, w: number, h: number): string {
  const r = series(79), P = (a: number, b: number) => `${n(x + a * w)} ${n(y - b * h)}`;
  let o = ink(`M${P(-1, 0)}C${P(-0.62, 0.1)} ${P(-0.4, 0.42)} ${P(-0.2, 0.9)}L${P(-0.13, 1)}L${P(-0.05, 0.95)}L${P(0.06, 0.99)}L${P(0.16, 0.92)}C${P(0.36, 0.48)} ${P(0.6, 0.12)} ${P(1, 0)}Z`, 'rise', 1.6);
  o += area(`M${P(0.06, 0.99)}L${P(0.16, 0.92)}C${P(0.36, 0.48)} ${P(0.6, 0.12)} ${P(1, 0)}H${n(x + w * 0.18)}Q${P(0.2, 0.5)} ${P(0.06, 0.99)}Z`, 'fold', 0.75) + ink(`M${P(-0.2, 0.9)}L${P(-0.13, 1)}L${P(-0.05, 0.95)}L${P(0.06, 0.99)}L${P(0.16, 0.92)}L${P(0.2, 0.82)}L${P(0.11, 0.74)}L${P(0.05, 0.8)}L${P(-0.03, 0.68)}L${P(-0.09, 0.79)}L${P(-0.16, 0.7)}L${P(-0.24, 0.8)}Z`, 'rock', 1.2);
  let d = ''; for (const a of [-0.17, -0.1, -0.02, 0.05, 0.13]) d += `M${P(a, 0.72)}Q${P(a * 1.5, 0.5)} ${P(a * 2.3, 0.3)}`; o += path(d, 'shade', 1.2);
  for (let i = 0; i < 46; i++) { const a = r() * 1.7 - 0.85, top = 0.52 * (1 - Math.abs(a)) ** 1.7; o += tree(x + a * w, y - (0.02 + top * r()) * h, 0.2 + r() * 0.12, 'round'); }
  return o;
}
export const farTown = (k: WallKind, name: string, scale = 0.42, year = 0): string => { if (isMount(name)) return mount(0, 6, 360 * (scale / 0.42), 150 * (scale / 0.42)); const w = 210, h = 46; let o = town(k, -w, w, -h + 6, name.length * 7 + 3, name, false, year); o += stretch(k, 0, w + 14, 2, h, 5) + gate(k, 0, 2, h); for (const x of [-w - 10, -w * 0.4, w * 0.4, w + 10]) o += tower(k, x, 4, h, 17); return `<g transform="scale(${scale})">${o}</g>`; };
/** fire over roofs, and smoke that leans with the wind (ui/war.css .ww-smoke) */
export function burning(x: number, y: number, k: number, i = 0): string {
  const puff = (a: number, b: number, q: number) => `M${n(a - q)} ${n(b)}a${n(q)} ${n(q * 0.8)} 0 1 1 ${n(q * 1.1)} ${n(-q * 0.7)}a${n(q * 0.8)} ${n(q * 0.8)} 0 1 1 ${n(q)} ${n(q * 0.9)}q${n(-q)} ${n(q * 0.7)} ${n(-q * 2.1)} ${n(-q * 0.2)}z`;
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k)})">${[0, 1, 2, 3].map((j) => `<g class="ww-smoke" style="--i:${i + j}">${area(puff(8 + j * 15, -52 - j * 40, 17 + j * 8), 'smoke', 0.6 - j * 0.1)}</g>`).join('')}<g class="fg-fire"><path d="M-19 0c-12 -19 4 -27 1 -48c13 10 11 20 16 24c4 -9 1 -17 -1 -25c19 13 26 34 12 49z" fill="var(--fg-fire)" stroke="var(--fg-line)" stroke-width="1.3"/><path d="M-8 0c-5 -12 4 -16 4 -27c12 9 14 18 7 27z" fill="var(--fg-gold)"/></g></g>`;
}
