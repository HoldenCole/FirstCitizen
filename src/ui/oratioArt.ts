// The room of the game of words (ui/oratio.tsx): the Senate house, a court in the Forum or in a hall, the crowd before the
// Rostra. Where each bench stands, and where each man of it sits; the men are few drawings used again and again. Pure strings.
import type { Oratio, OrBench } from '../engine/types';
import * as F from './stageFigures';
import { basilica, forum, paving } from './stageArt';
import { MEN, roomPlate } from './curiaArt';
import { Cast } from './stageKit';
import { DEFS, drawn, fill, hatch, line, n, poly, rect, series } from './titleScene';

export interface Man { x: number; y: number; k: number; look: string }
export interface Block { x: number; y: number; w: number; h: number; men: Man[]; each: number; one: boolean }
export interface Room { w: number; h: number; wall: number; blocks: Block[]; you: [number, number]; foe: [number, number]; k: number }

/** the most men drawn for one bench: past it each stands for two, or three, or more */
const MOST = 24;
/** The room for this day, on the wide sheet or on a phone's. */
export function roomOf(o: Oratio, year: number, phone: boolean): Room {
  // before a court the floor is wide, for the table with the proofs on it, and the two men stand at its ends
  const N = o.benches.length, law = o.k === 'court', w = phone ? 640 : 1600, across = phone ? 3 : N, wall = law ? (phone ? 58 : 92) : phone ? 100 : 124, tiers = Math.ceil(N / across);
  const tall = law ? (phone ? 214 : 258) : phone ? 236 : 316, wide = (w - (phone ? 16 : 60)) / across, floor = law ? (phone ? 230 : 226) : phone ? 176 : 146, h = wall + tiers * tall + floor, foot = law ? (phone ? 70 : 78) : phone ? 80 : 106;
  const crowd = o.k === 'contio' || (o.k === 'court' && year < -149 && o.benches[0].n > 1);
  const blocks = o.benches.map((b, i): Block => {
    const tier = Math.floor(i / across), here = Math.min(across, N - tier * across), at = (i % across) - (here - 1) / 2, cx = w / 2 + at * wide;
    const bend = phone ? 0 : -Math.abs(at) * Math.abs(at) * 7, base = wall + (tier + 1) * tall - foot + bend;
    if (b.n === 1 || b.alone || o.benches[0].alone) { const big = b.n > 1 ? 2.25 : 1.7; return { x: cx, y: base, w: wide - 12, h: tall - 40, each: 1, one: true, men: [{ x: cx, y: base - 6, k: (phone ? 0.72 : 1) * big, look: `j${b.n > 1 ? 0 : 1 + (i % 3)}` }] }; }
    const each = Math.max(1, Math.ceil(b.n / MOST)), count = Math.max(1, Math.round(b.n / each)), cols = Math.min(count, count > 14 ? 6 : count > 8 ? 5 : 4), rows = Math.ceil(count / cols);
    const pitch = Math.min((wide - 26) / cols, phone ? 40 : 52), k = (pitch / 42) * (phone ? 1.02 : 1), step = Math.min((tall - (law ? (phone ? 140 : 160) : phone ? 160 : 190)) / Math.max(1, rows - 1), pitch * 0.86), r = series(i * 31 + 7), men: Man[] = [];
    // left to right: the first to be won sit nearest to you
    for (let c = 0; c < cols; c++) for (let q = 0; q < rows && men.length < count; q++) men.push({ x: cx + (c - (cols - 1) / 2) * pitch + (crowd ? (r() - 0.5) * 9 + (q % 2) * pitch * 0.3 : (q % 2) * pitch * 0.16), y: base - (rows - 1 - q) * step + (crowd ? r() * 7 : 0), k: k * (1 - (rows - 1 - q) * 0.05), look: `${crowd ? 'c' : o.k === 'curia' ? 's' : 'j'}${Math.floor(r() * (crowd && (o.k === 'court' || i === 1) ? 3 : 12))}` }); // no women among voters or old soldiers
    return { x: cx, y: base, w: wide - 12, h: (rows - 1) * step + 96 * k, each, one: false, men };
  });
  const fy = h - (phone ? 26 : 30);
  if (law) return { w, h, wall, blocks, you: [phone ? 34 : 168, fy], foe: [w - (phone ? 34 : 168), fy], k: phone ? 1.05 : 1.5 };
  return { w, h, wall, blocks, you: [w / 2 - (phone ? 74 : 150), fy], foe: [w / 2 + (phone ? 74 : 150), fy], k: phone ? 1.05 : 1.32 };
}

/** How each of them holds himself: 1 with you, 0 not yet sure, −1 against you. The last to be won and the first to be lost waver. */
export function minds(b: OrBench, k: Block): number[] {
  if (k.one) return [clampTo((b.x - 0.5) * 3.2)];
  const m = k.men.length, yes = b.x * m;
  return k.men.map((_, i) => (i + 1 <= yes - 0.7 ? 1 : i >= yes + 0.7 ? -1 : 0));
}
const clampTo = (x: number) => Math.max(-1, Math.min(1, x));

const CROWD = ['toga2', 'hill', 'edge', 'roof', 'toga', 'leaf'];
/** The drawing a man has, by his mind and the year. */
export function drawing(look: string, m: number, year: number): string {
  const i = Number(look.slice(1)), beard = year > 117 && year < 312;
  if (look[0] === 'c') return `or-c${i % 6}${m > 0 ? 'u' : 'd'}`;
  return `sn-s${i % 2}${beard && i % 4 ? 4 + (i % 2) : [0, 2, 1, 3, 0, 2][i % 6]}`;
}
export const PEOPLE = MEN + `<defs>${CROWD.map((c, i) => (['u', 'd'] as const).map((p) => `<g id="or-c${i}${p}">${i === 3 ? F.woman({ cloth: 'toga2', arm: p === 'u' ? 'up' : 'fold' }) : F.citizen({ cloth: c, arm: p === 'u' ? 'up' : 'fold' })}</g>`).join('')).join('')}</defs>`;

/** the planks a bench of men sits on */
function seats(b: Block): string {
  if (b.one) { const m = b.men[0], k = m.k; return drawn(rect(m.x - 24 * k, m.y - 40 * k, 48 * k, 9 * k), 'roof', 1.6) + line(`M ${n(m.x - 20 * k)} ${n(m.y - 31 * k)} V ${n(m.y)} M ${n(m.x + 20 * k)} ${n(m.y - 31 * k)} V ${n(m.y)}`, 5); }
  const ys = [...new Set(b.men.map((m) => Math.round(m.y)))].sort((x, y) => x - y), k = b.men[0].k, half = Math.max(...b.men.map((m) => Math.abs(m.x - b.x))) + 24 * k;
  return ys.map((y, i) => { const step = rect(b.x - half - 6, y - 4, half * 2 + 12, (ys[i + 1] ?? y + 26) - y + 6); return drawn(step, i % 2 ? 'wall' : 'marble', 1.2) + hatch(step, 'h1', 0.6) + drawn(rect(b.x - half, y - 36 * k, half * 2, 9 * k), 'roof', 1.2); }).join('');
}
/** Everything that keeps still. */
export function backdrop(o: Oratio, room: Room, year: number): string {
  const { w, h, wall, blocks } = room, c = new Cast('or'), hall = o.k === 'court' && (o.benches[0].alone || year >= 230);
  let back: string;
  if (o.k === 'curia') back = `<g transform="translate(-400 ${wall - 176})">${roomPlate({ w: w + 800, h: h + 458, rows: 4, pitch: 40, floor: wall + 92, blocks: [], seats: [] }, year)}</g>`;
  else {
    const far = hall ? basilica(c, false) : forum(286, series(8)), at = hall ? 300 : 286;
    const s = w < 1000 ? 0.8 : 1.25, put = `translate(${n(w / 2 - 800 * s)} ${n(wall - at * s)}) scale(${s})`; // it goes on past the sheet on both sides
    back = `<g transform="${put}">${far}${paving(at)}</g>` + (wall + (620 - at) * s < h ? fill(rect(-400, wall + (620 - at) * s - 1, w + 800, h), 'stone') : '');
  }
  const crowd = blocks.some((b) => b.men[0].look[0] === 'c');
  let front = crowd ? '' : blocks.map(seats).join('');
  if (o.k === 'contio') { // the Rostra under his feet, with the beaks of the ships of Antium
    const [x] = room.you, y = room.you[1] - 4, L = room.foe[0] - x + 170, body = rect(x - 85, y, L, h - y + 4);
    front += drawn(body, 'marble', 1.8) + hatch(body, 'h1', 0.6) + line(`M ${n(x - 85)} ${n(y + 7)} h ${n(L)}`, 1.2, 0.8);
    for (let q = x - 50; q < x - 85 + L - 20; q += 74) front += drawn(poly([q, y + 12], [q + 26, y + 13], [q + 13, y + 27]), 'gold', 1.4);
  }
  if (o.k === 'court') { // the table between the two of them, where the proofs are laid
    const phone = w < 1000, x = w * (phone ? 0.11 : 0.15), y = h - (phone ? 104 : 116), b = w - x * 2, d = phone ? 62 : 74, top = poly([x + 26, y], [x + b - 26, y], [x + b, y + d], [x, y + d]);
    front += [x + 16, x + b - 34].map((q) => drawn(rect(q, y + d, 18, phone ? 24 : 26), 'roof', 1.6)).join('') + drawn(top, 'roof', 1.8) + hatch(top, 'h1', 0.45) + drawn(rect(x, y + d, b, 9), 'roof', 1.6) + line(`M ${n(w / 2)} ${n(y)} V ${n(y + d)}`, 1.4, 0.6);
  }
  return DEFS + c.defs() + back + front;
}

/** A thing laid before a court (engine/causa.ts), on a sheet of 60 by 70: the witness himself, the writing, the people who weep. */
export function proofArt(k: string, of: string): string {
  const at = (x: number, z: number, body: string) => `<g transform="translate(${x} 67) scale(${z})">${body}</g>`;
  const leaf = (x: number, w: number) => drawn(rect(x, 14, w, 42), 'roof', 1.6) + drawn(rect(x + 3, 18, w - 6, 34), 'marble', 1) + line([24, 29, 34, 39, 44].map((y) => `M ${x + 6} ${y} h ${w - 13}`).join(' '), 1.1, 0.8);
  if (k === 'letters') return drawn('M 10 20 C 8 14 14 12 16 16 L 48 16 C 54 16 54 24 48 24 L 48 52 C 54 52 54 60 48 60 L 14 60 C 8 60 8 52 14 52 Z', 'marble', 1.6) + line('M 18 26 H 43 M 18 32 H 44 M 18 38 H 40 M 18 44 H 43', 1.2, 0.8) + drawn('M 38 47 a 6 6 0 1 0 .1 0 Z', 'red', 1.4);
  if (k === 'purse') return drawn('M 22 24 C 6 38 8 62 30 62 C 52 62 54 38 38 24 Z', 'roof', 1.8) + line('M 21 24 H 39', 4, 1, 'red') + drawn('M 22 22 C 18 14 26 14 30 18 C 34 14 42 14 38 22 Z', 'roof', 1.6) + drawn('M 46 58 a 5 5 0 1 0 .1 0 Z M 12 60 a 5 5 0 1 0 .1 0 Z', 'gold', 1.2);
  if (k === 'mask') return drawn('M 30 8 C 46 8 48 24 46 38 C 45 52 38 60 30 61 C 22 60 15 52 14 38 C 12 24 14 8 30 8 Z', 'stone', 1.8) + line('M 20 30 h 7 M 33 30 h 7 M 30 30 L 28 42 L 32 42 M 24 50 H 36 M 18 24 C 21 21 25 21 27 23 M 33 23 C 36 21 40 21 42 24', 1.8) + line('M 15 18 C 22 8 38 8 45 18', 4, 1, 'leaf');
  if (k === 'calls') return `<g transform="translate(18 67) scale(.6)">${F.citizen({ cloth: 'toga', arm: 'fold' })}</g><g transform="translate(43 67) scale(-.6 .6)">${F.citizen({ cloth: 'toga2', arm: 'out' })}</g>`;
  if (k === 'scars') return at(27, 0.63, F.warrior({ helm: 'bare', shield: 'none', tunic: 'red', arm: 'none', stride: 0.5 }));
  if (k === 'advocate') return at(26, 0.63, F.citizen({ border: true, arm: 'out' }));
  if (k === 'sprung') return at(27, 0.63, F.citizen({ cloth: 'leaf', arm: 'out', beard: true }));
  if (of === 'paper') return leaf(5, 24) + leaf(31, 24) + line('M 29.5 20 v 6 M 29.5 42 v 6', 2.4, 1, 'red');
  if (of === 'tears') return at(22, 0.62, F.woman({ cloth: 'edge', arm: 'fold' })) + at(44, 0.38, F.citizen({ cloth: 'toga2', arm: 'down' }));
  return at(26, 0.63, F.citizen({ cloth: k === 'friend' ? 'toga' : 'toga2', arm: 'up' }));
}
/** a proof he still holds back: a closed tablet, tied and sealed */
export const shutArt = (): string => drawn(rect(12, 10, 36, 50), 'roof', 1.8) + hatch(rect(12, 10, 36, 50), 'h1', 0.7) + line('M 12 35 H 48 M 30 10 V 60', 2, 1, 'red') + drawn('M 30 29 a 6 6 0 1 0 .1 0 Z', 'red', 1.3);
/** the juror's own tablet, with what he would write on it now: A to let him go, C to condemn him */
export const ballot = (c: 'A' | 'C' | ''): string => drawn(rect(-8, -11, 16, 20), 'roof', 1.4) + drawn(rect(-5.6, -8.6, 11.2, 15.2), 'marble', 0.8) + (c === 'A' ? line('M -3.6 4.6 L 0 -6.4 L 3.6 4.6 M -2.2 1 H 2.2', 1.9) : c === 'C' ? line('M 3.6 -4 C 1.6 -7 -3.8 -6.6 -3.8 -1 C -3.8 4.6 1.6 5.2 3.6 2.2', 2.1, 1, 'red') : '');
