// The Senate house of the Senate page (ui/curia.tsx): the benches in three blocks, one for each side of opinion and each as
// wide as it has men; the men in their togas, seen from the floor; and where they stand when the House divides. Pure
// functions: places and strings. The men are a few drawings used again and again, so six hundred of them are soon drawn.
import * as F from './stageFigures';
import { column } from './stageArt';
import { DEFS, drawn, fill, hatch, line, n, rect, series } from './titleScene';

/** the most that are drawn one by one: a fuller House is drawn with one man for every two, or three */
export const MOST = 640;
export const perMan = (total: number): number => Math.max(1, Math.ceil(total / MOST));

/** A man's width in his own drawing, which is a hundred high on his feet. */
const WIDE = 40;
const TOP = 58, WALL = 54, FLOOR = 144;
export interface Spot { x: number; y: number; k: number }
export interface Seat extends Spot { block: number; row: number }
export interface House {
  w: number; h: number; rows: number; pitch: number; floor: number;
  /** each block: its front corners, and the middle of it for its name */
  blocks: { x0: number; x1: number; mid: number }[];
  /** back row first, so that a man in front is painted over the man behind him */
  seats: Seat[];
}
const deep = (w: number): number => (w < 700 ? 330 : w < 1000 ? 280 : 262);
/** how far a row stands back and up, 0 in front and 1 at the wall */
const rowT = (r: number, rows: number): number => (rows > 1 ? r / (rows - 1) : 0);
const shrink = (t: number): number => 1 - 0.2 * t;

/** The benches for so many men in each block, on a sheet `w` wide. */
export function houseFor(counts: number[], w: number): House {
  const high = deep(w), gap = 30, side = 26, room = w - side * 2 - gap * (counts.filter((c) => c > 0).length - 1);
  let rows = 3, pitch = 0, best = Infinity;
  for (let r = 3; r <= 26; r++) {
    const cols = counts.reduce((a, c) => a + Math.ceil(c / r), 0), p = Math.min(46, room / Math.max(1, cols)), off = Math.abs(p * 0.84 * (r - 1) - (high - 40));
    if (off < best) { best = off; rows = r; pitch = p; }
  }
  const floor = TOP + WALL + high, h = floor + FLOOR - 24, cx = w / 2, used = counts.reduce((a, c) => a + Math.ceil(c / rows) * pitch, 0) + gap * (counts.filter((c) => c > 0).length - 1);
  let x = cx - used / 2;
  const blocks = counts.map((c) => { const x0 = x, x1 = x + Math.ceil(c / rows) * pitch; if (c > 0) x = x1 + gap; return { x0, x1, mid: (x0 + x1) / 2 }; });
  const seats: Seat[] = [];
  const at = { w, floor, rows, high };
  for (let r = rows - 1; r >= 0; r--) counts.forEach((c, b) => {
    // the rows at the back take the odd men
    const base = Math.floor(c / rows), more = r >= rows - (c - base * rows) ? 1 : 0, m = base + more;
    for (let i = 0; i < m; i++) { const u = (i + 0.5) / m, xf = blocks[b].x0 + (blocks[b].x1 - blocks[b].x0) * u; seats.push({ ...stepAt(at, xf, r), block: b, row: r }); }
  });
  for (const q of seats) q.k *= pitch / WIDE * 1.12;
  return { w, h, rows, pitch, floor, blocks, seats };
}
/** a place on row `r`, over the point `xf` of the front row */
function stepAt(o: { w: number; floor: number; rows: number; high?: number }, xf: number, r: number): Spot {
  const t = rowT(r, o.rows), cx = o.w / 2, x = cx + (xf - cx) * (1 - 0.09 * t), u = (xf - cx) / cx, high = (o.high ?? deep(o.w)) - 40;
  return { x, y: o.floor - high * t - 34 * (1 - u * u) * (0.35 + 0.65 * t), k: shrink(t) };
}

/** Where so many stand on the two sides of the floor, the near ones last. The two crowds are as deep as each other, so the
 *  wider is the larger; each fills from the middle of the floor outwards. */
export function sidesFor(yes: number, no: number, h: House): [Spot[], Spot[]] {
  const most = Math.max(1, yes, no), hole = h.w < 700 ? 64 : 104, wide = h.w / 2 - hole - 24, high = h.floor + 84 - (TOP + WALL + 64);
  let rows = 2, p = 0;
  for (let r = 2; r <= 30; r++) { const q = Math.min(44, wide / Math.ceil(most / r), (high / (r - 1)) / 0.62); if (q > p) { p = q; rows = r; } }
  const make = (m: number, dir: number): Spot[] => {
    const out: Spot[] = [], cols = Math.max(1, Math.ceil(m / rows));
    for (let r = rows - 1; r >= 0; r--) {
      const base = Math.floor(m / rows), k = base + (r < m - base * rows ? 1 : 0), t = rows > 1 ? r / (rows - 1) : 0, s = 1 - 0.14 * t;
      for (let i = 0; i < k; i++) out.push({ x: h.w / 2 + dir * (hole + (i + 0.5 + (r % 2) * 0.3) * p * Math.min(1, cols / Math.max(1, k)) * s), y: h.floor + 84 - r * p * 0.62, k: (p / WIDE) * 1.02 * s });
    }
    return out;
  };
  return [make(yes, -1), make(no, 1)];
}

// ————— the men —————
const HEADS = ['dark', 'dark2', 'grey', 'bald', 'beard', 'beard2'] as const;
type HeadKind = (typeof HEADS)[number];
function face(k: HeadKind): string {
  const hair = k === 'grey' || k === 'beard2' ? 'stone' : 'hair', cut = 'M -7.4 -88 C -9.6 -99 -5 -102.6 0 -102.6 C 5.4 -102.6 9.6 -98.6 7.4 -88 C 6.6 -93 4 -95.4 0.6 -95 C -3.6 -95.6 -6.4 -93 -7.4 -88 Z';
  let o = fill(rect(-2.8, -84, 5.6, 7), 'skin') + drawn('M -6.8 -92 C -6.8 -98 -4 -101 0 -101 C 4 -101 6.8 -98 6.8 -92 C 6.8 -86 4 -80.6 0 -80.6 C -4 -80.6 -6.8 -86 -6.8 -92 Z', 'skin', 1.4);
  if (k.startsWith('beard')) o += drawn('M -6.6 -90 C -5 -86.6 5 -86.6 6.6 -90 C 6.8 -83 3.6 -77.6 0 -77.4 C -3.6 -77.6 -6.8 -83 -6.6 -90 Z', hair, 1);
  o += k === 'bald' ? drawn('M -7.2 -88 C -8.6 -93 -8 -96 -6.2 -97.4 L -5.6 -90 Z M 7.2 -88 C 8.6 -93 8 -96 6.2 -97.4 L 5.6 -90 Z', 'stone', 1) + line('M -3 -97.4 C -1 -98.4 1 -98.4 3 -97.4', 0.8, 0.6) : drawn(cut, hair, 1.2);
  if (k === 'dark2') o += line('M -5 -96 L -3 -99.6 M -1 -96 L 0 -100.4 M 3 -96 L 4 -99.4', 0.9, 0.9, 'hairline');
  return o + line('M -3.6 -91.4 h 1.8 M 1.8 -91.4 h 1.8', 1.4) + line('M 0 -90.4 L -0.8 -87.4 L 0.8 -87.2', 0.8, 0.8);
}
/** the broad stripe is the colour of the side he sits on (currentColor) */
const stripe = (d: string): string => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="5.4" stroke-linecap="butt"/>`;
const toga = (d: string, c: string): string => `<path d="${d}" fill="var(--sn-cloth, var(--ts-${c}))" stroke="var(--ts-ink)" stroke-width="1.7" stroke-linejoin="round"/>`;
/** a senator on his bench, seen from in front: his feet at 0,0 */
function sitting(c: string, k: HeadKind): string {
  return fill('M -9 -4 h 6 v 5 h -7 Z M 3 -4 h 6 l 1 5 h -7 Z', 'near') + toga('M -13 -34 L -12 -4 C -5 -1 5 -1 12 -4 L 13 -34 Z', c) + toga('M -5 -58 C -14 -57 -18.6 -50 -18.6 -40 C -19.6 -33 -18 -27 -14.6 -23 C -6 -18.6 7 -18.6 14.6 -23 C 18 -27 19.6 -33 18.6 -40 C 18.6 -50 14 -57 5 -58 Z', c)
    + stripe('M -4 -57.4 C -6.6 -52 -8.6 -47 -9.6 -41') + line('M 6 -57.6 C 1 -48 -8 -41 -18 -37 M 11 -55 C 6 -42 -4 -33 -17 -29 M 15.6 -48 C 11 -36 2 -27 -9 -22 M -5 -20 L -5.6 -4 M 3 -20 L 3.4 -3 M 8.6 -21 L 9 -4', 1.1, 0.75) + `<g transform="translate(0 22)">${face(k)}</g>`;
}
/** and on his feet */
function standing(c: string, k: HeadKind): string {
  return fill('M -9 -4 h 6 v 5 h -7 Z M 3 -4 h 6 l 1 5 h -7 Z', 'near') + toga('M -5 -80 C -14 -79 -18 -72 -18 -61 C -18.6 -42 -15 -20 -13 -6 C -5 -2 6 -2 13 -6 C 16.6 -22 18.6 -44 18 -61 C 17.6 -72 14 -79 5 -80 Z', c)
    + stripe('M -4 -79.4 C -6.6 -73 -8.6 -67 -9.4 -60') + line('M 6 -79.6 C 1 -68 -8 -59 -18 -55 M 11 -77 C 6 -61 -5 -49 -17.4 -43 M 16 -70 C 11 -52 -2 -37 -16 -31 M 17.6 -58 C 13 -40 2 -26 -9 -20 M 4 -22 L 5 -4 M 11 -34 L 10.4 -6', 1.1, 0.75) + face(k);
}
const CLOTH = ['toga', 'marble'];
/** which drawing a man is: the years are in the front rows, and beards come with Hadrian and go with Constantine */
export function drawingOf(i: number, row: number, rows: number, year: number): string {
  const r = (i * 7919 + 31) % 100, old = 72 - rowT(row, rows) * 52, beards = year > 117 && year < 312;
  const k = beards && r % 5 ? (r < old ? 5 : 4) : r < old ? (r % 2 ? 2 : 3) : r % 2;
  return `${i % 2}${k}`;
}
/** every drawing once, for <use> */
export const MEN = `<defs>${CLOTH.map((c, a) => HEADS.map((k, b) => `<g id="sn-s${a}${b}">${sitting(c, k)}</g><g id="sn-u${a}${b}">${standing(c, k)}</g>`).join('')).join('')}</defs>`;
/** one man by himself, for the key under the picture */
export const keyMan = (up = false): string => (up ? standing : sitting)('toga', 'dark');

// ————— the room —————
/** a stretch of row `r` from one point of the front row to another, as a curve */
function along(o: { w: number; floor: number; rows: number }, x0: number, x1: number, r: number, dy: number, back = false): string {
  const a = stepAt(o, x0, r), m = stepAt(o, (x0 + x1) / 2, r), b = stepAt(o, x1, r), qx = 2 * m.x - (a.x + b.x) / 2, qy = 2 * m.y - (a.y + b.y) / 2;
  return back ? `L ${n(b.x)} ${n(b.y + dy)} Q ${n(qx)} ${n(qy + dy)} ${n(a.x)} ${n(a.y + dy)}` : `M ${n(a.x)} ${n(a.y + dy)} Q ${n(qx)} ${n(qy + dy)} ${n(b.x)} ${n(b.y + dy)}`;
}
/** Everything that keeps still: the wall with its pilasters and the bronze doors, the steps with their benches, the floor. */
export function roomPlate(h: House, year: number): string {
  const { w, floor } = h, cx = w / 2, r = series(41), k = h.pitch / WIDE;
  let o = fill(rect(0, TOP, w, h.h - TOP), 'shade') + drawn(rect(0, TOP, w, floor - TOP), 'wall', 1.4) + drawn(rect(0, TOP, w, 13), 'marble', 1.4);
  let dent = ''; for (let x = 6; x < w; x += 15) dent += `M ${x} ${TOP + 13} v 5 `; o += line(dent, 3, 0.55);
  // panels of coloured stone between the pilasters, and the doors in the middle
  const step = w / Math.max(5, Math.round(w / 118) | 1), wallH = WALL + 96;
  for (let x = cx % step - step, i = 0; x < w + step; x += step, i++) {
    if (Math.abs(x + step / 2 - cx) > step * 0.6) { const p = rect(x + 22, TOP + 28, step - 44, wallH - 34); o += drawn(p, i % 2 ? 'stone' : 'far2', 1.1) + hatch(p, 'h1', 0.7) + line(rect(x + 28, TOP + 34, step - 56, wallH - 46), 0.8, 0.5); }
    o += column(x, TOP + 18 + wallH, 15, wallH);
  }
  const d = rect(cx - 34, TOP + 34, 68, 130); o += drawn(rect(cx - 41, TOP + 27, 82, 130), 'marble', 1.4) + drawn(d, 'roof', 1.5) + line(`M ${cx} ${TOP + 34} V ${TOP + 150}`, 1.5);
  let st = ''; for (let y = TOP + 44; y < TOP + 150; y += 16) for (const x of [-26, -10, 10, 26]) st += `M ${n(cx + x)} ${y} h .1 `; o += line(st, 4, 1, 'gold');
  // Victory over the doors, from Octavian's day
  if (year >= -28) o += F.g(drawn('M -4 0 C -8 -18 -8 -34 -2 -42 C 2 -46 6 -42 5 -34 C 10 -20 10 -8 9 0 Z M -4 -34 C -20 -40 -26 -56 -22 -66 C -14 -54 -6 -48 0 -40 Z M 4 -36 C 14 -46 16 -58 12 -68 C 6 -58 2 -50 1 -40 Z', 'gold', 1.6), `translate(${cx} ${TOP + 62}) scale(.6)`);
  // the floor: slabs going away
  let fl = ''; for (let i = -9; i <= 9; i++) fl += `M ${n(cx + i * w * 0.062)} ${floor - 30} L ${n(cx + i * w * 0.092)} ${h.h} `; for (const y of [18, 42, 74, 112]) fl += `M 0 ${floor + y} H ${w} `;
  o += drawn(rect(0, floor - 32, w, h.h - floor + 32), 'stone', 1.4) + line(fl, 0.9, 0.45);
  // the steps, the farthest first, and on each a bench
  for (const b of h.blocks) {
    if (b.x1 <= b.x0) continue;
    for (let i = h.rows - 1; i >= 0; i--) {
      const s = k * shrink(rowT(i, h.rows)), body = `${along(h, b.x0 - 5, b.x1 + 5, i, -6 * s)} ${along(h, b.x0 - 5, b.x1 + 5, Math.max(0, i - 1), i ? 4 : 13, true)} Z`;
      o += drawn(body, i % 2 ? 'wall' : 'marble', 1.1) + hatch(body, 'h1', 0.75) + line(along(h, b.x0, b.x1, i, -20 * s), 11 * s + 2.2) + line(along(h, b.x0, b.x1, i, -20 * s), 11 * s, 1, 'roof') + line(along(h, b.x0 + 3, b.x1 - 3, i, -22 * s), 1, 0.5);
    }
  }
  let grit = ''; for (let i = 0; i < 40; i++) grit += `M ${n(r() * w)} ${n(floor + 8 + r() * (h.h - floor - 12))} h ${n(4 + r() * 12)} `;
  return `${DEFS}${o}${line(grit, 0.8, 0.5)}`;
}
/** a consul in his ivory chair, facing the middle of the floor */
export const inChair = (own?: F.Own): string => line('M -13 -24 C -6 -14 8 -8 13 0 M 11 -24 C 4 -14 -8 -8 -13 0 M -15 -26 H 14', 5.4) + line('M -13 -24 C -6 -14 8 -8 13 0 M 11 -24 C 4 -14 -8 -8 -13 0 M -15 -26 H 14', 2.8, 1, 'marble') + F.seated({ border: true, arm: 'down', own });
/** the same chair with nobody in it */
export const emptyChair = (): string => line('M -13 -24 C -6 -14 8 -8 13 0 M 11 -24 C 4 -14 -8 -8 -13 0 M -15 -26 H 14', 5.4) + line('M -13 -24 C -6 -14 8 -8 13 0 M 11 -24 C 4 -14 -8 -8 -13 0 M -15 -26 H 14', 2.8, 1, 'marble');
/** the man who leads a side, on his feet before it */
export const leading = (own?: F.Own, border = true, arm: 'out' | 'fold' = 'fold'): string => F.citizen({ border, stripe: !border, arm, own });
