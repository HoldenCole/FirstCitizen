// The floor of the House as it divides (ui/curiaFloor.tsx): six rows of standing men, each man on one side, on the other, or
// between them. Pure geometry and strings.
import type { Oratio, OrBench } from '../engine/types';
import { MEN, roomPlate } from './curiaArt';
import { DEFS, line, n, series } from './titleScene';

export const MEN_DEFS = MEN;
export interface FloorSpot { x: number; y: number; side: -1 | 0 | 1 }
export interface FloorRoom {
  w: number; h: number; wall: number; /** where each group stands */ lanes: number[]; /** how high a row is */ tall: number; k: number;
  /** the ends of the floor, and its middle; where a leader stands who has made up his mind; how far the two of you keep from him */
  left: number; right: number; mid: number; won: number; lost: number; apart: number;
  /** the room for the names */ label: number;
  places: (b: OrBench, i: number) => FloorSpot[];
}
export function floorOf(o: Oratio, phone: boolean): FloorRoom {
  const w = phone ? 640 : 1600, wall = phone ? 62 : 74, tall = phone ? 118 : 87, h = wall + tall * 6 + (phone ? 18 : 24), label = phone ? 0 : 330, left = label + (phone ? 12 : 16), right = w - (phone ? 12 : 24), mid = (left + right) / 2;
  // one man drawn is so many men, the same in every group, so that a great group looks great
  const per = Math.max(1, Math.ceil(Math.max(...o.benches.map((b) => b.n)) / 16)), k = phone ? 0.5 : 0.62, pitch = phone ? 27 : 31, rows = phone ? 2 : 1, apart = phone ? 34 : 62;
  const places = (b: OrBench, i: number): FloorSpot[] => {
    const m = Math.max(2, Math.round(b.n / per)), yes = b.x * m, r = series(i * 53 + 11), jog = Array.from({ length: m }, () => [(r() - 0.5) * 5, r() * 4]), out: FloorSpot[] = [];
    let at = 0, off = 0, even = 0;
    const cell = (q: number): [number, number] => [Math.floor(q / rows) * pitch + (q % rows) * pitch * 0.5, (q % rows) * -13];
    for (let j = 0; j < m; j++) {
      const side = j + 1 <= yes - 0.5 ? 1 : j >= yes + 0.5 ? -1 : 0, [dx, dy] = cell(side > 0 ? at++ : side < 0 ? off++ : even++);
      const x = side > 0 ? left + 14 + dx : side < 0 ? right - 14 - dx : mid + (phone ? -apart - 80 : -apart - 132) - dx;
      out.push({ x: x + jog[j][0], y: dy - jog[j][1], side });
    }
    return out;
  };
  return { w, h, wall, lanes: Array.from({ length: 6 }, (_, i) => wall + tall * (i + 1)), tall, k, left, right, mid, won: mid - (phone ? 72 : 122), lost: mid + (phone ? 72 : 122), apart, label, places };
}
/** The house itself: the doors, and the two sides of the floor. */
export function floorBack(room: FloorRoom, year: number): string {
  const { w, h, wall } = room;
  return DEFS + `<g transform="translate(-400 ${wall - 176})">${roomPlate({ w: w + 800, h: h + 458, rows: 4, pitch: 40, floor: wall + 92, blocks: [], seats: [] }, year)}</g>`
    + room.lanes.map((y) => line(`M ${n(room.left)} ${n(y + 4)} H ${n(room.right)}`, 1, 0.35)).join('') + line(`M ${n(room.mid)} ${n(wall + 14)} V ${n(h - 8)}`, 2, 0.5, 'red');
}
/** a man on his feet, one of the drawings of the House */
export const standingMan = (i: number, year: number): string => { const beard = year > 117 && year < 312; return `sn-u${i % 2}${beard && i % 4 ? 4 + (i % 2) : [0, 2, 1, 3, 0, 2, 1][i % 7]}`; };
