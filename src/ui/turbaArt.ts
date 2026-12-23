// The crowd before the Rostra (ui/turba.tsx): one press of people in five parts, all looking at the man on the platform.
// Pure geometry and strings.
import * as F from './stageFigures';
import { forum, paving } from './stageArt';
import { DEFS, drawn, fill, hatch, line, n, poly, rect, series } from './titleScene';

export interface Face { x: number; y: number; k: number; look: number; flip: boolean; /** how he keeps time with the others */ beat: number }
export interface Part { x: number; y: number; w: number; h: number; men: Face[] }
export interface Square { w: number; h: number; wall: number; parts: Part[]; you: [number, number]; foe: [number, number]; k: number }
const LOOKS = ['toga2', 'hill', 'edge', 'roof', 'toga', 'leaf'];
/** who stands in each part: the old soldiers are men, the men of means wear togas */
const WHO = [[0, 3, 1, 5, 3, 2], [1, 2, 1, 5, 2, 1], [1, 5, 2, 1, 5, 0], [2, 3, 5, 0, 3, 1], [4, 0, 4, 4, 0, 4]];
export const PEOPLE = `<defs>${LOOKS.map((c, i) => (['u', 'd'] as const).map((p) => `<g id="tb-${i}${p}">${i === 3 ? F.woman({ cloth: 'toga2', arm: p === 'u' ? 'up' : 'fold' }) : F.citizen({ cloth: c, border: i === 4 && p === 'd', arm: p === 'u' ? 'up' : 'fold' })}</g>`).join('')).join('')}</defs>`;
export function squareOf(phone: boolean): Square {
  const w = phone ? 640 : 1600, wall = phone ? 70 : 96, k = phone ? 0.86 : 1.16, across = phone ? [3, 2] : [5], tall = phone ? 176 : 286, h = wall + tall * across.length + (phone ? 132 : 200), parts: Part[] = [];
  let i = 0;
  across.forEach((c, row) => {
    for (let q = 0; q < c; q++, i++) {
      const wide = (w - (phone ? 10 : 70)) / c, x = w / 2 + (q - (c - 1) / 2) * wide, y = wall + tall * (row + 1) - (phone ? 26 : 62) + (phone ? 0 : Math.abs(q - 2) * 9), count = 12, rows = phone ? 2 : 3, cols = count / rows, r = series(i * 37 + 5), men: Face[] = [];
      const pitch = (wide - 6) / cols, step = phone ? 34 : 46;
      for (let b = 0; b < rows; b++) for (let j = 0; j < cols; j++) men.push({ x: x + (j - (cols - 1) / 2) * pitch + (b % 2 ? pitch * 0.32 : -pitch * 0.12) + (r() - 0.5) * 11, y: y - (rows - 1 - b) * step + r() * 9, k: k * (1 - (rows - 1 - b) * 0.05), look: WHO[i][Math.floor(r() * 6)], flip: x > w / 2 + 4, beat: Math.floor(r() * 900) });
      parts.push({ x, y, w: wide - 8, h: (rows - 1) * step + 100 * k, men });
    }
  });
  return { w, h, wall, parts, you: [w / 2, h - (phone ? 52 : 58)], foe: [w / 2 + (phone ? 226 : 470), h - (phone ? 16 : 20)], k: phone ? 1 : 1.4 };
}
/** the Forum behind them, and the platform with the beaks of the ships of Antium in front */
export function squareBack(q: Square): string {
  const { w, h, wall } = q, s = w < 1000 ? 0.8 : 1.25, at = 286;
  return DEFS + `<g transform="translate(${n(w / 2 - 800 * s)} ${n(wall - at * s)}) scale(${s})">${forum(at, series(8))}${paving(at)}</g>` + (wall + (620 - at) * s < h ? fill(rect(-400, wall + (620 - at) * s - 1, w + 800, h), 'stone') : '');
}
export function rostra(q: Square): string {
  const [x, y] = q.you, half = q.w < 1000 ? 120 : 230, body = rect(x - half, y - 3, half * 2, q.h - y + 8);
  let o = drawn(poly([x - half + 16, y - 16], [x + half - 16, y - 16], [x + half, y - 3], [x - half, y - 3]), 'marble', 1.6) + drawn(body, 'marble', 1.8) + hatch(body, 'h1', 0.6) + line(`M ${n(x - half)} ${n(y + 6)} h ${half * 2}`, 1.2, 0.8);
  for (let b = x - half + 26; b < x + half - 30; b += 62) o += drawn(poly([b, y + 14], [b + 30, y + 15], [b + 15, y + 34]), 'gold', 1.4) + line(`M ${n(b + 5)} ${n(y + 20)} h 19`, 1.2, 0.8);
  return o;
}
