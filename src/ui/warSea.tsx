// A battle at sea as a picture (R737): the two fleets from a height behind your own, bows to bows, on moving water, with the
// coast and its town over them. What a squadron has lost can be seen: oars that are stumps, empty decks, ships going down by the
// stern, fire. `seaMeeting` says where they row to in a turn; ui/seaGame.tsx has the buttons, ui/seaArt.ts the signals.
import { signsSea, told } from './foeSigns';
import { useMemo } from 'preact/hooks';
import type { FoeLook } from '../engine/stage';
import type { Navalia, Signal, Squad } from '../engine/navalia';
import { area, blowArt, path, planOf, series, type Plan } from './fieldArt';
import { allLanes, seaY, signalsArt, windArt } from './seaArt';
import { n } from './titleScene';
import { Flight, sparks } from './warField';
import { tree } from './warLand';
import type { OwnWords } from './fieldGame';
import { useOwn, type Show } from './warPlay';
import { burning, farTown, type WallKind } from './warWalls';

/** the coast a battle is fought off: its town, if it has one, and how that is built */
export interface Coast { name?: string; walls?: WallKind; winter?: boolean; year?: number; /** whose oars these are, for the horns */ us?: FoeLook }
const fill = (d: string, c: string, w = 1.4, o = ''): string => `<path d="${d}" fill="var(--fg-${c})" stroke="var(--fg-line)" stroke-width="${w}" stroke-linejoin="round"${o}/>`;
const HZ = 124;
/** The sky, the land over the water with the town on it, the near shore if the fleet lies under one, and the sea itself. */
export function seaLand(p: Plan, shallows: boolean, seed: number, coast: Coast = {}): string {
  const r = series(seed * 5 + 3), W = p.W, H = p.H, hz = HZ + (p.bw < 120 ? 66 : 0), left = shallows || seed % 2 === 0, x0 = left ? -40 : W * 0.4, x1 = left ? W * 0.62 : W + 40; let s = `<rect x="-800" width="${W + 1600}" height="${H}" fill="var(--fg-sky)"/>`, d = '';
  for (let k = 0; k < 7; k++) { const x = r() * W, y = 14 + r() * (hz - 60), q = 60 + r() * 90; s += `<path d="M${n(x - q)} ${n(y)}q${n(q * 0.3)} -16 ${n(q * 0.6)} -7q${n(q * 0.34)} -20 ${n(q * 0.7)} -2q${n(q * 0.4)} -8 ${n(q * 0.7)} 9z" fill="var(--fg-snow)" opacity=".7"/>`; }
  // far hills, and the low land the town stands on
  let hill = `M${n(x0 - 30)} ${hz}`; for (let x = x0; x < x1; x += 120) hill += `q${n(30 + r() * 20)} ${n(-(24 + r() * 44) * (1 - ((x - x0) / (x1 - x0)) ** 3 * (left ? 1 : 0)))} 120 0`; s += fill(`${hill}V${hz + 4}H${n(x0 - 30)}z`, 'ridge', 1.2);
  s += `<rect x="-800" y="${hz}" width="${W + 1600}" height="${H}" fill="var(--fg-water)"/>` + fill(`M${n(x0 - 40)} ${hz + 1}C${n(x0 + 300)} ${hz - 14} ${n(x1 - 340)} ${hz - 12} ${n(x1)} ${hz + 2}C${n(x1 - 260)} ${hz + 15} ${n(x0 + 420)} ${hz + 18} ${n(x0 - 40)} ${hz + 13}z`, 'ground', 1.3);
  s += path(`M${n(x0)} ${hz + 19}C${n(x0 + 420)} ${hz + 24} ${n(x1 - 260)} ${hz + 20} ${n(x1 + 20)} ${hz + 6}`, 'glint', 2.4);
  if (coast.name) { const at = left ? x0 + (x1 - x0) * 0.58 : x0 + (x1 - x0) * 0.4; s += `<g transform="translate(${n(at)} ${hz + 5})">${farTown(coast.walls ?? 'roman', coast.name, p.bw < 120 ? 0.44 : 0.52, coast.year)}</g>` + fill(`M${n(at + 116)} ${hz + 9}l96 9v6l-104 -7z`, 'stone', 1.2); for (let k = 0; k < 4; k++) s += area(`M${n(at + 140 + k * 22)} ${hz + 27 + (k % 2) * 4}q9 6 18 0z`, 'beam') + path(`M${n(at + 149 + k * 22)} ${hz + 26 + (k % 2) * 4}v-12`, 'line', 1.2); }
  // three depths of water, each a sheet of small waves that slides
  const wide = [[hz + 26, hz + 120, 5, 90], [hz + 120, hz + 330, 9, 80], [hz + 330, H + 30, 14, 60]] as const;
  wide.forEach(([a, b, q, many], i) => { let w = '', deep = ''; for (let k = 0; k < many * (p.bw < 120 ? 0.6 : 1); k++) { const x = -60 + r() * (W + 120), y = a + r() * (b - a), z = q * (0.8 + r() * 0.6); w += `M${n(x)} ${n(y)}q${n(z)} ${n(-z * 0.55)} ${n(z * 2)} 0t${n(z * 2)} 0`; if (k % 5 === 0) deep += `M${n(x - 90)} ${n(y + 7)}q${n(120)} ${n(-q * 0.8)} ${n(240)} 0t${n(200)} 0`; } s += `<g class="wv-wave" style="--i:${i}">${path(deep, 'swell', q * 0.9)}${path(w, 'glint', 1 + i * 0.35)}</g>`; });
  if (shallows) { // the land comes down the left side, with a beach, and rocks under the first lane
    const e = p.cx(0) - (p.cx(1) - p.cx(0)) * 0.62; d = `M-800 ${hz + 9}H${n(e * 0.5)}C${n(e * 0.9)} ${hz + 60} ${n(e + 40)} ${hz + 130} ${n(e - 12)} ${hz + 230}S${n(e + 34)} ${hz + 420} ${n(e - 30)} ${hz + 540}S${n(e - 10)} ${H} ${n(e - 40)} ${H + 10}H-800z`;
    s += `<g transform="translate(30 6)">${area(d, 'shoal')}</g><g transform="translate(11 2)">${area(d, 'glint')}</g>${fill(d, 'ground', 1.5)}<g transform="translate(-34 8)">${area(d, 'near', 0.75)}</g>`;
    for (let k = 0; k < 15; k++) { const y = hz + 40 + k * (H - hz) / 15, q = 0.5 + (y - hz) / 700; s += tree(e * (0.05 + r() * 0.62), y, q, coast.winter ? 'fir' : r() < 0.6 ? 'round' : 'cypress'); }
    for (let k = 0; k < 7; k++) { const a = p.cx(0) - p.bw * 0.5 + r() * p.bw * 0.7, b = (k % 2 ? p.my : p.fy) - 90 + r() * 200, q = 8 + r() * 9; s += area(`M${n(a - q * 1.9)} ${n(b + 5)}q${n(q * 1.9)} 12 ${n(q * 3.8)} 0z`, 'glint') + fill(`M${n(a - q)} ${n(b + 5)}l${n(q * 0.5)} ${n(-q)}l${n(q * 0.8)} ${n(q * 0.3)}l${n(q * 0.6)} ${n(q * 0.7)}z`, 'rock', 1.2); }
  }
  let gulls = ''; for (let k = 0; k < 7; k++) { const x = W * 0.2 + r() * W * 0.6, y = 40 + r() * 120; gulls += `M${n(x - 8)} ${n(y - 4)}q5 -4 8 3q4 -7 9 -2`; } return s + path(gulls, 'line', 1.5);
}

interface Hull { L: number; w: number; h: number }
const HULL: Record<Squad['kind'], Hull> = { heavy: { L: 96, w: 18, h: 16 }, light: { L: 80, w: 11, h: 11 } };
/** the oars of one ship, out on both sides; broken ones are stumps */
function oars(q: Hull, whole: number, r: () => number, front: boolean, x: number, y: number): [string, string] {
  const many = q.w > 14 ? 10 : 8, dir = front ? -1 : 1; let a = '', b = '';
  for (let i = 0; i < many; i++) for (const s of [-1, 1]) { const y0 = y - q.L * 0.3 + (q.L * 0.66 * i) / many + q.h * 0.55, ok = r() * 100 < whole, len = ok ? q.w * 1.05 + 5 : 4 + r() * 4, x0 = x + s * q.w * (0.96 - Math.abs(i / many - 0.55) * 0.3); a += `M${n(x0)} ${n(y0)}l${n(s * len)} ${n(ok ? 5 + dir * 4 : 3)}`; if (ok) b += `M${n(x0 + s * len)} ${n(y0 + 5 + dir * 4)}l${n(s * 5)} 2`; }
  return [a, b];
}
/** One warship about its own middle: yours from astern, his from ahead with the eyes and the ram. */
function ship(b: Squad, side: 'our' | 'their', front: boolean, r: () => number, crow: boolean, flag = side): string {
  const big = b.kind === 'heavy', { L, w, h } = HULL[b.kind], T = -L / 2, B = L / 2; let s = '';
  const near = (y: number) => (front ? `C${n(w)} ${n(B - L * 0.26 + y)} ${n(w * 0.55)} ${n(B - L * 0.08 + y)} 0 ${n(B + 3 + y)}C${n(-w * 0.55)} ${n(B - L * 0.08 + y)} ${n(-w)} ${n(B - L * 0.26 + y)} ${n(-w)} ${n(y)}` : `C${n(w)} ${n(B - L * 0.16 + y)} ${n(w * 0.8)} ${n(B - 5 + y)} ${n(w * 0.42)} ${n(B + y)}H${n(-w * 0.42)}C${n(-w * 0.8)} ${n(B - 5 + y)} ${n(-w)} ${n(B - L * 0.16 + y)} ${n(-w)} ${n(y)}`);
  const far = front ? `C${n(-w)} ${n(T + L * 0.18)} ${n(-w * 0.75)} ${n(T + 4)} ${n(-w * 0.4)} ${n(T)}H${n(w * 0.4)}C${n(w * 0.75)} ${n(T + 4)} ${n(w)} ${n(T + L * 0.18)} ${n(w)} 0` : `C${n(-w)} ${n(T + L * 0.26)} ${n(-w * 0.5)} ${n(T + L * 0.1)} 0 ${n(T)}C${n(w * 0.5)} ${n(T + L * 0.1)} ${n(w)} ${n(T + L * 0.26)} ${n(w)} 0`;
  // what stands at the far end, then the side of the ship, the painted strake, and the deck
  s += front ? path(`M0 ${n(T + 4)}c-3 -12 4 -20 12 -19M0 ${n(T + 4)}c-1 -9 3 -14 9 -13`, 'line', 5) + path(`M0 ${n(T + 4)}c-3 -12 4 -20 12 -19M0 ${n(T + 4)}c-1 -9 3 -14 9 -13`, 'gold', 2.6) : path(`M0 ${n(T + 2)}c0 -8 -1 -13 -7 -15`, 'line', 5) + path(`M0 ${n(T + 2)}c0 -8 -1 -13 -7 -15`, 'beam', 2.6);
  s += fill(`M${n(-w)} 0V${h}H${n(w)}V0Z M${n(w)} ${h}${near(h)}Z`, 'beam', 0) + `<path d="M${n(w)} 0V${h}${near(h)}V0" fill="var(--fg-beam)" stroke="var(--fg-line)" stroke-width="1.7" stroke-linejoin="round"/><path d="M${n(w)} ${n(h * 0.32)}${near(h * 0.32)}" fill="none" stroke="var(--fg-${flag})" stroke-width="${n(h * 0.42)}"/><path d="M${n(w)} ${n(h * 0.62)}${near(h * 0.62)}" fill="none" stroke="var(--fg-line)" stroke-width="1"/>`;
  s += `<path d="M${n(w)} 0${near(0)}${far}Z" fill="var(--fg-walk)" stroke="var(--fg-line)" stroke-width="1.6" stroke-linejoin="round"/>` + path(`M0 ${n(T + 9)}V${n(B - 9)}M${n(-w * 0.5)} ${n(T + L * 0.24)}V${n(B - L * 0.2)}M${n(w * 0.5)} ${n(T + L * 0.24)}V${n(B - L * 0.2)}`, 'shade', 1);
  // the fighting tower of the big ones; a mast with the small sail that is kept aboard on the day of a battle
  const box = (y: number) => fill(`M-10 ${n(y)}v-17h20v17z`, 'hide', 1.4) + path(`M-10 ${n(y - 17)}v-5M-3.4 ${n(y - 17)}v-5M3.4 ${n(y - 17)}v-5M10 ${n(y - 17)}v-5`, 'line', 3.6) + path(`M-6 ${n(y - 23)}v-6M1 ${n(y - 23)}v-6M7 ${n(y - 23)}v-5`, flag, 4.4) + path(`M-6 ${n(y - 31)}h.1M1 ${n(y - 31)}h.1M7 ${n(y - 30)}h.1`, `${side}-head`, 4.6);
  const mast = (y: number) => { const k = big ? 1.12 : 0.86, a = 21 * k, t = y - 62 * k, z = y - 30 * k; return path(`M0 ${n(y)}V${n(t - 7)}`, 'line', 3.4) + `<path d="M${n(-a)} ${n(t)}Q0 ${n(t - 3)} ${n(a)} ${n(t)}Q${n(a + 5)} ${n((t + z) / 2)} ${n(a - 1)} ${n(z)}Q0 ${n(z + 9 * k)} ${n(-a + 1)} ${n(z)}Q${n(-a - 5)} ${n((t + z) / 2)} ${n(-a)} ${n(t)}z" fill="var(--fg-${flag}-flag)" stroke="var(--fg-line)" stroke-width="1.6"/>` + path(`M${n(-a * 0.42)} ${n(t)}Q${n(-a * 0.5)} ${n((t + z) / 2)} ${n(-a * 0.42)} ${n(z + 5)}M${n(a * 0.42)} ${n(t)}Q${n(a * 0.5)} ${n((t + z) / 2)} ${n(a * 0.42)} ${n(z + 5)}`, 'white', 3 * k) + path(`M${n(-a - 3)} ${n(t)}H${n(a + 3)}M${n(-a)} ${n(z)}L${n(-w * 0.7)} ${n(y + 6)}M${n(a)} ${n(z)}L${n(w * 0.7)} ${n(y + 6)}`, 'line', 1.5); };
  const crew = Math.round((big ? 14 : 7) * Math.min(1, b.men / 100)); let men = '', heads = '';
  for (let i = 0; i < crew; i++) { const x = (i % 2 ? 1 : -1) * w * (0.42 + r() * 0.2), y = B - 8 - (L * 0.72 * (crew - 1 - i)) / (big ? 14 : 7) + (r() - 0.5) * 3; men += `M${n(x)} ${n(y)}v-6`; heads += `M${n(x)} ${n(y - 10)}h.1`; }
  const people = path(men, 'line', 6.4) + path(men, flag, 4.4) + path(heads, 'line', 5.8) + path(heads, `${side}-head`, 4);
  if (front) s += mast(-L * 0.12) + people + (big ? box(B - L * 0.24) : '') + path(`M0 ${n(B + h - 1)}C1 ${n(B)} -2 ${n(B - 10)} 6 ${n(B - 15)}`, 'line', 5.4) + path(`M0 ${n(B + h - 1)}C1 ${n(B)} -2 ${n(B - 10)} 6 ${n(B - 15)}`, 'beam', 2.8) + `<g fill="var(--fg-white)" stroke="var(--fg-line)" stroke-width="1.1"><ellipse cx="${n(-w * 0.42)}" cy="${n(B - 5 + h * 0.4)}" rx="3.6" ry="2.7" transform="rotate(26 ${n(-w * 0.42)} ${n(B - 5 + h * 0.4)})"/><ellipse cx="${n(w * 0.42)}" cy="${n(B - 5 + h * 0.4)}" rx="3.6" ry="2.7" transform="rotate(-26 ${n(w * 0.42)} ${n(B - 5 + h * 0.4)})"/></g>` + path(`M${n(-w * 0.42)} ${n(B - 4.6 + h * 0.4)}h.1M${n(w * 0.42)} ${n(B - 4.6 + h * 0.4)}h.1`, 'line', 2.8) + fill(`M-5.4 ${n(B + h - 2)}L0 ${n(B + h + 15)}L5.4 ${n(B + h - 2)}z`, 'gold', 1.5) + path(`M-7 ${n(B + h + 7)}q-10 1 -17 9M7 ${n(B + h + 7)}q10 1 17 9M-4 ${n(B + h + 15)}q-7 2 -11 8M4 ${n(B + h + 15)}q7 2 11 8`, 'glint', 2.4);
  else s += (big ? box(T + L * 0.34) : '') + mast(-L * 0.02) + people + path(`M0 ${n(B - 2)}c-4 -14 5 -26 15 -25M0 ${n(B - 2)}c-1 -11 4 -18 11 -18M0 ${n(B - 2)}c1 -7 3 -11 8 -11`, 'line', 5) + path(`M0 ${n(B - 2)}c-4 -14 5 -26 15 -25M0 ${n(B - 2)}c-1 -11 4 -18 11 -18M0 ${n(B - 2)}c1 -7 3 -11 8 -11`, 'gold', 2.7) + path(`M${n(-w * 0.8)} ${n(B - 6)}l-5 22M${n(w * 0.8)} ${n(B - 6)}l5 22`, 'line', 2.6) + path(`M-9 ${n(B + h + 4)}q-6 14 -2 30M9 ${n(B + h + 4)}q6 14 2 30M0 ${n(B + h + 6)}q2 12 -1 22`, 'glint', 2.4);
  if (crow) s += front ? path(`M0 ${n(B - 18)}V${n(B + h + 6)}`, 'line', 8) + path(`M0 ${n(B - 18)}V${n(B + h + 5)}`, 'white', 5) : path(`M0 ${n(T + 26)}V${n(T - 24)}`, 'line', 8) + path(`M0 ${n(T + 25)}V${n(T - 22)}`, 'white', 5) + fill(`M-4 ${n(T - 23)}l4 -12l4 12z`, 'line', 1);
  return s;
}
/** A ship going down by the stern, the ram in the air, with what floats off it. */
function sinking(x: number, y: number, k: number, side: 'our' | 'their', v: number): string {
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k)}) rotate(${n(v * 30 - 15)})">${path('M-34 14q10 -9 24 -6M34 16q-9 -10 -22 -7M-24 25q24 9 50 0', 'glint', 2.4)}<g transform="skewX(${n(v * 16 - 8)})">${fill('M-15 14C-17 -8 -9 -30 1 -44C9 -30 15 -8 14 14C6 20 -8 20 -15 14z', 'beam', 1.7)}<path d="M-14.6 6C-16 -8 -9 -26 1 -40M13.8 6C14 -8 9 -26 1 -40" fill="none" stroke="var(--fg-${side})" stroke-width="4"/>${fill('M-9 14C-10 -4 -5 -18 0 -28C6 -18 9 -4 8 14z', 'walk', 1)}${fill('M-3.6 -40L2 -58L6 -40z', 'gold', 1.4)}</g>${area('M-22 12q22 -9 44 0q-6 13 -22 13t-22 -13z', 'water', 0.86)}${path('M-20 13q20 -8 40 0M-31 30l13 4M20 31l15 -5M-4 37l10 1', 'line', 2)}${path('M-20 13q20 -8 40 0', 'glint', 1.6)}<ellipse cx="-27" cy="21" rx="5" ry="2.6" fill="var(--fg-${side})" stroke="var(--fg-line)"/><ellipse cx="29" cy="24" rx="5" ry="2.6" fill="var(--fg-${side})" stroke="var(--fg-line)"/></g>`;
}
const flameAt = (x: number, y: number, k: number): string => `<g class="fg-fire" transform="translate(${n(x)} ${n(y)}) scale(${n(k)})"><path d="M-13 0c-9 -15 3 -21 1 -37c10 8 9 15 12 18c3 -7 1 -13 -1 -19c15 10 20 26 9 38z" fill="var(--fg-fire)" stroke="var(--fg-line)" stroke-width="1.2"/><path d="M-5 0c-4 -9 3 -12 3 -20c9 7 10 13 5 20z" fill="var(--fg-gold)"/></g>`;
/** One squadron about its own middle. */
export function squadron(p: Plan, b: Squad, i: number, foe: boolean, crow: boolean): string {
  const big = b.kind === 'heavy', of = big ? 3 : 4, tall = p.bw < 120, k = tall ? 0.56 : 1, pitch = (tall ? 32 : big ? 71 : 54) * (big || !tall ? 1 : 0.8), side = foe ? 'their' : 'our', other = foe ? 'our' : 'their', r = series((foe ? 71 : 23) + i * 7), taken = !b.up && !!b.taken;
  const here = b.up ? Math.max(1, Math.ceil(of * Math.min(1, b.hull / 100 + 0.08))) : taken ? of - 1 : 0; let lost = '', low = '', blade = '', up = '';
  for (let j = 0; j < of; j++) {
    const x = (j - (of - 1) / 2) * pitch, y = (j % 2 ? 11 : -7) * k; if (j >= here) { lost += `<g class="wv-drift" style="--i:${j + i}">${sinking(x, y + 6, k * (big ? 1.06 : 0.84), side, r())}</g>`; continue; }
    const [a, c] = oars(HULL[b.kind], taken ? 0 : b.oars, r, foe, 0, 0), list = b.hull < 40 && b.up ? (j % 2 ? 7 : -7) : 0; low += `<g transform="translate(${n(x)} ${n(y)}) scale(${k})">${path(a, 'line', 1.8)}${path(c, 'white', 2.8)}</g>`;
    up += `<g transform="translate(${n(x)} ${n(y)}) scale(${k}) rotate(${list})">${ship(taken ? { ...b, men: 45 } : b, side, foe, r, crow && big, taken ? other : side)}</g>`; blade += b.burning && b.up ? (j === 1 ? burning(x, y - 8 * k, 0.9 * k, i) : flameAt(x + 4, y - 4 * k, 0.9 * k)) : '';
  }
  return `${lost}<g class="wv-oars" style="--i:${i + (foe ? 3 : 0)}">${low}</g>${up}${blade}`;
}
/** the ships that wait behind, small */
export const waiting = (p: Plan, foe: boolean): string => { const b: Squad = { hull: 100, men: 100, oars: 100, kind: 'light', q: 1, up: true, pos: 0 }, k = foe ? 0.52 : 0.78; return [-1.5, -0.5, 0.5, 1.5].map((j, i) => { const r = series(i + 4), q = HULL.light, [a, c] = oars(q, 100, r, foe, 0, 0); return `<g transform="translate(${n(p.W / 2 + j * (foe ? 58 : 76))} ${foe ? p.sy - 4 : p.ry + 16}) scale(${k})">${path(a, 'line', 1.8)}${path(c, 'white', 2.8)}${ship(b, foe ? 'their' : 'our', foe, r, false)}</g>`; }).join(''); };

// —— the turn ——
export interface SeaBefore { mine: Squad[]; foe: Squad[]; locked: boolean[]; orders: Signal[]; plan: Signal[]; reserve: boolean; foeReserve: boolean }
export const seaBefore = (g: Navalia, orders: readonly Signal[]): SeaBefore => ({ mine: g.mine.map((b) => ({ ...b })), foe: g.foe.map((b) => ({ ...b })), locked: [...g.locked], orders: orders.map((o) => ({ ...o })), plan: g.plan.map((o) => ({ ...o })), reserve: g.reserve, foeReserve: g.foeReserve });
export interface Lies { x: number; y: number; turn: number }
/** Where each squadron rows to. Ships that ram or board go all the way; they never pass through those they meet. */
export function seaMeeting(p: Plan, w: SeaBefore): { mine: Lies[]; foe: Lies[]; met: boolean[] } {
  const as = { ...w } as unknown as Navalia, tall = p.bw < 120, gap = tall ? 74 : 124, met = allLanes.map(() => false), mine = allLanes.map((i): Lies => ({ x: p.cx(i), y: seaY(p, as, i, false), turn: 0 })), foe = allLanes.map((i): Lies => ({ x: p.cx(i, true), y: seaY(p, as, i, true), turn: 0 }));
  const act = (l: Signal[], i: number) => l.find((o) => o.lane === i && o.act !== 'reserve')?.act ?? 'stand', comes = (a: string) => a === 'ram' || a === 'board';
  for (const i of allLanes) {
    const a = act(w.orders, i), b = act(w.plan, i), free = Math.max(0, mine[i].y - foe[i].y - gap); if (!w.mine[i].up || !w.foe[i].up) continue; if (w.locked[i]) { met[i] = true; continue; }
    if (a === 'back') { mine[i].y += tall ? 26 : 44; if (comes(b)) foe[i].y += free * 0.7; continue; } if (b === 'back') { foe[i].y -= tall ? 18 : 30; if (comes(a)) mine[i].y -= free * 0.7; continue; }
    const pass = (l: Lies, dir: 1 | -1) => { l.x += p.bw * 0.4 * dir; l.y += (l === mine[i] ? -1 : 1) * free * 0.86; l.turn = -dir * 9 * (l === mine[i] ? 1 : -1); met[i] = true; };
    if (a === 'shear' && !comes(b)) { pass(mine[i], 1); continue; } if (b === 'shear' && !comes(a)) { pass(foe[i], -1); continue; }
    if (comes(a) || comes(b)) { const k = comes(a) && comes(b) ? 0.5 : comes(a) ? 1 : 0; mine[i].y -= free * k; foe[i].y += free * (1 - k); met[i] = true; if (a === 'shear') mine[i].turn = -9; if (b === 'shear') foe[i].turn = -9; }
  }
  const round = (l: Signal[], us: Lies[], them: Lies[], ours: Squad[], theirs: Squad[], up: number) => { for (const o of l) if (o.act === 'round' && o.to !== undefined && ours[o.lane].up && theirs[o.to]?.up && !w.locked[o.lane]) { const s = o.to > o.lane ? -1 : 1; us[o.lane] = { x: them[o.to].x + s * p.bw * 0.72, y: them[o.to].y + up * (tall ? 34 : 58), turn: -s * up * 34 }; met[o.to] = true; } };
  round(w.orders, mine, foe, w.mine, w.foe, 1); round(w.plan, foe, mine, w.foe, w.mine, -1);
  return { mine, foe, met };
}

/** Where the ships lie on the sheet: lower than men do, for the coast stands above them. */
/** `low`: how many times wider than high a phone's picture is, where the orders take the room: the lines lie nearer, and the squadrons as far apart as the width allows, or their names run into one another. */
export const seaPlan = (tall: boolean, low = 0): Plan => { const q = planOf(5, tall); if (tall && low) { const w = Math.min(1180, Math.max(720, 568 * low)); return { ...q, core: [q.W / 2 - w / 2, 168, w, 568], cx: (i, foe) => q.W / 2 + (i - 2) * w * 0.198 * (foe ? 0.97 : 1), fy: 394, my: 566, sy: 222, ry: 700 }; } return tall ? { ...q, fy: 368, my: 614, sy: 238, ry: 790 } : { ...q, fy: 288, my: 536, sy: 164, ry: 692 }; };
export interface SeaView { p: Plan; n: Navalia; given: Signal[]; show: Show<SeaBefore>; beat: number; coast?: Coast; own?: Pick<OwnWords, 'under' | 'over'>; open?: boolean }
/** The whole sheet. */
export function SeaPicture({ p, n: g, given, show, beat, coast, own, open = told() }: SeaView) {
  const its = useOwn(own, p, given, [], show.now);
  const land = useMemo(() => seaLand(p, g.shallows, g.of + (coast?.name?.length ?? 0), coast), [p, g.shallows, coast?.name]), w = show.now ? show.was : undefined, meet = useMemo(() => (w ? seaMeeting(p, w) : undefined), [w, p]);
  const old = w && (show.now === 'close' || show.now === 'fight') ? w : undefined, apart = !w || show.now === 'part', mine = old?.mine ?? g.mine, foe = old?.foe ?? g.foe, b = beat ? g.last : undefined, tall = p.bw < 120, hits = show.now === 'fight' || show.now === 'bleed';
  const go = (i: number, his: boolean) => { const l = !apart && meet ? (his ? meet.foe : meet.mine)[i] : { x: p.cx(i, his), y: seaY(p, g, i, his), turn: 0 }, k = his ? 0.9 : 1; return { transform: `translate(${n(l.x)}px, ${n(l.y)}px) rotate(${n(l.turn)}deg) scale(${k})` }; };
  const key = (x: Squad) => `${x.up}.${x.taken}.${x.kind}.${Math.ceil(x.hull / 8)}.${Math.round(x.men / 14)}.${Math.round(x.oars / 12)}.${x.burning}`, art = (x: Squad, i: number, his: boolean) => cached(`${p.bw}.${i}.${his}.${key(x)}.${his ? g.foeCrow : g.crow}`, () => squadron(p, x, i, his, !!(his ? g.foeCrow : g.crow)));
  const locked = (i: number) => (old ? old.locked[i] : g.locked[i]), fires = w && !apart ? [...w.orders.filter((o) => o.act === 'fire').map((o) => ({ i: o.lane, us: true })), ...w.plan.filter((o) => o.act === 'fire').map((o) => ({ i: o.lane, us: false }))] : [];
  return <svg class={`fg-svg ${show.now ? 'wm-on wv-on' : ''}`} viewBox={`0 0 ${p.W} ${p.H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <g dangerouslySetInnerHTML={{ __html: land }} /><g dangerouslySetInnerHTML={{ __html: windArt(p, g.wind) }} />
    {its.under && <g dangerouslySetInnerHTML={{ __html: its.under }} />}
    <g class="wv-swell" dangerouslySetInnerHTML={{ __html: (old ? w!.foeReserve : g.foeReserve) ? waiting(p, true) : '' }} />
    {allLanes.map((i) => <g class="fg-body wm-body" key={`f${i}`} style={go(i, true)}><g class="wv-swell" style={{ '--i': i }} dangerouslySetInnerHTML={{ __html: art(foe[i], i, true) }} /></g>)}
    {allLanes.map((i) => <g class="fg-body wm-body" key={`m${i}`} style={go(i, false)}><g class="wv-swell" style={{ '--i': i + 2 }} dangerouslySetInnerHTML={{ __html: art(mine[i], i, false) }} /></g>)}
    <g class="wv-swell" dangerouslySetInnerHTML={{ __html: (old ? w!.reserve : g.reserve) ? waiting(p, false) : '' }} />
    {allLanes.map((i) => (locked(i) && (apart || !w || hits) ? <g key={`g${i}`} transform={`translate(${p.cx(i)} ${(p.fy + p.my) / 2})`} dangerouslySetInnerHTML={{ __html: planks(p) }} /> : null))}
    {fires.map(({ i, us }) => { const A = { x: p.cx(i, true), y: meet!.foe[i].y }, B = { x: p.cx(i), y: meet!.mine[i].y }, f = us ? B : A, t = us ? A : B; return [0, 1, 2].map((k) => <g class="wm-shot" key={`p${i}${us}${k}`} style={{ '--ax': `${n(f.x + (k - 1) * p.bw * 0.3)}px`, '--ay': `${n(f.y - 20)}px`, '--mx': `${n((f.x + t.x) / 2 + (k - 1) * p.bw * 0.3)}px`, '--my': `${n((f.y + t.y) / 2 - 70)}px`, '--bx': `${n(t.x + (k - 1) * p.bw * 0.3)}px`, '--by': `${n(t.y)}px`, animationDelay: `${500 + k * 150}ms` }} dangerouslySetInnerHTML={{ __html: flameAt(0, 10, 0.55) }} />); })}
    {meet && !apart && allLanes.map((i) => (meet.met[i] ? <g key={`x${i}`}><Flight from={{ x: meet.mine[i].x, y: meet.mine[i].y - 20 }} to={{ x: meet.foe[i].x, y: meet.foe[i].y - 10 }} w={p.bw} up seed={i + 5} late={320 + i * 60} thick={1} /><Flight from={{ x: meet.foe[i].x, y: meet.foe[i].y - 10 }} to={{ x: meet.mine[i].x, y: meet.mine[i].y - 20 }} w={p.bw} up={false} seed={i + 8} late={420 + i * 50} thick={1} />{hits && <g transform={`translate(${n((meet.mine[i].x + meet.foe[i].x) / 2)} ${n((meet.mine[i].y + meet.foe[i].y) / 2 + 8)})`}><g class="wv-splash" dangerouslySetInnerHTML={{ __html: splash(p.bw * 0.5, i, tall ? 0.6 : 1) }} /><g class="wm-spark" dangerouslySetInnerHTML={{ __html: sparks(p.bw * 0.8, i + 31) }} /></g>}</g> : null))}
    <g dangerouslySetInnerHTML={{ __html: g.over || show.now ? '' : (open ? signalsArt(p, g, g.plan, 'foe') : signsSea(p, g, (i) => seaY(p, g, i, true))) + signalsArt(p, g, given, 'us') }} />
    {its.over && <g dangerouslySetInnerHTML={{ __html: its.over }} />}
    {b && apart && <g class="fg-blows" key={beat} dangerouslySetInnerHTML={{ __html: b.mine.map((k, i) => blowArt(p.cx(i), seaY(p, g, i, false) + 12, k, false)).join('') + b.foe.map((k, i) => blowArt(p.cx(i, true), seaY(p, g, i, true) + 12, k, true)).join('') }} />}
  </svg>;
}
const KEPT = new Map<string, string>();
const cached = (k: string, make: () => string): string => { let v = KEPT.get(k); if (v === undefined) { if (KEPT.size > 160) KEPT.clear(); v = make(); KEPT.set(k, v); } return v; };
/** gangways and hooks between two that are fast to each other, and men on them */
const planks = (p: Plan): string => [-0.32, 0, 0.32].map((k, i) => { const x = p.bw * k, d = `M${n(x - 8)} -26L${n(x + 9)} 26`; return path(d, 'line', 11) + path(d, 'walk', 7.4) + path(`M${n(x - 3)} ${n(-10 + i * 5)}v-8`, 'line', 7) + path(`M${n(x - 3)} ${n(-10 + i * 5)}v-8`, i % 2 ? 'their' : 'our', 4.8) + path(`M${n(x + 4)} ${n(9 + i * 3)}v-8`, 'line', 7) + path(`M${n(x + 4)} ${n(9 + i * 3)}v-8`, i % 2 ? 'our' : 'their', 4.8); }).join('');
/** water thrown up where a ram goes in, and splinters */
function splash(w: number, seed: number, k: number): string {
  const r = series(seed + 61); let a = '', b = ''; for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * w * 2, h = (20 + r() * 26) * k; a += `M${n(x)} 8q${n((r() - 0.5) * 16)} ${n(-h)} ${n((r() - 0.5) * 26)} ${n(-h - 6)}`; b += `M${n(x)} ${n(-h * 0.7)}l${n((r() - 0.5) * 20)} ${n(-4 - r() * 9)}`; }
  return path(a, 'glint', 5 * k) + path(b, 'line', 2.6 * k);
}
