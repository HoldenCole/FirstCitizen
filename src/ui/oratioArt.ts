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
  const N = o.benches.length, w = phone ? 640 : 1600, across = phone ? 3 : N, wall = phone ? 100 : 124, tiers = Math.ceil(N / across);
  const tall = phone ? 236 : 316, wide = (w - (phone ? 16 : 60)) / across, floor = phone ? 176 : 146, h = wall + tiers * tall + floor;
  const crowd = o.k === 'contio' || (o.k === 'court' && year < -149 && o.benches[0].n > 1);
  const blocks = o.benches.map((b, i): Block => {
    const tier = Math.floor(i / across), here = Math.min(across, N - tier * across), at = (i % across) - (here - 1) / 2, cx = w / 2 + at * wide;
    const bend = phone ? 0 : -Math.abs(at) * Math.abs(at) * 7, base = wall + (tier + 1) * tall - (phone ? 80 : 106) + bend;
    if (b.n === 1 || b.alone || o.benches[0].alone) { const big = b.n > 1 ? 2.25 : 1.7; return { x: cx, y: base, w: wide - 12, h: tall - 40, each: 1, one: true, men: [{ x: cx, y: base - 6, k: (phone ? 0.72 : 1) * big, look: `j${b.n > 1 ? 0 : 1 + (i % 3)}` }] }; }
    const each = Math.max(1, Math.ceil(b.n / MOST)), count = Math.max(1, Math.round(b.n / each)), cols = Math.min(count, count > 14 ? 6 : count > 8 ? 5 : 4), rows = Math.ceil(count / cols);
    const pitch = Math.min((wide - 26) / cols, phone ? 40 : 52), k = (pitch / 42) * (phone ? 1.02 : 1), step = Math.min((tall - (phone ? 160 : 190)) / Math.max(1, rows - 1), pitch * 0.86), r = series(i * 31 + 7), men: Man[] = [];
    // left to right: the first to be won sit nearest to you
    for (let c = 0; c < cols; c++) for (let q = 0; q < rows && men.length < count; q++) men.push({ x: cx + (c - (cols - 1) / 2) * pitch + (crowd ? (r() - 0.5) * 9 + (q % 2) * pitch * 0.3 : (q % 2) * pitch * 0.16), y: base - (rows - 1 - q) * step + (crowd ? r() * 7 : 0), k: k * (1 - (rows - 1 - q) * 0.05), look: `${crowd ? 'c' : o.k === 'curia' ? 's' : 'j'}${Math.floor(r() * (crowd && (o.k === 'court' || i === 1) ? 3 : 12))}` }); // no women among voters or old soldiers
    return { x: cx, y: base, w: wide - 12, h: (rows - 1) * step + 96 * k, each, one: false, men };
  });
  const fy = h - (phone ? 26 : 30);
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
  return DEFS + c.defs() + back + front;
}
