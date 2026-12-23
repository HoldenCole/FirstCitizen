// Where the vote is held (ui/comitia.tsx, R722): the platform with the men who stand, the bridges up to it, and before it the
// voters in their twelve parts. On the Campus under the sky; in the Senate house; in a hall of the palace. Pure strings.
import type { Assembly } from '../data/comitia';
import * as F from './stageFigures';
import { basilica } from './stageArt';
import { roomPlate } from './curiaArt';
import { Cast, hills, sky } from './stageKit';
import { cloud, DEFS, drawn, fill, hatch, house, line, n, poly, rect, series, temple, tree } from './titleScene';

export interface Spot { x: number; y: number; w: number; men: { x: number; y: number; k: number; look: number }[] }
export interface Field { w: number; h: number; cands: number[]; slot: number; tab: [number, number]; deck: number; pens: number; k: number; parts: Spot[]; row: number }
/** how many men are drawn for a part: past it each stands for two or more */
const DRAWN = 12;

export function fieldOf(sizes: number[], cands: number, phone: boolean): Field {
  const w = phone ? 640 : 1600, across = phone ? 4 : Math.min(12, sizes.length), rows = Math.ceil(sizes.length / across), row = phone ? 172 : 262;
  const deck = phone ? 236 : 292, pens = phone ? 306 : 400, top = pens + (phone ? 6 : 14), slot = Math.min(phone ? 124 : 190, (w - (phone ? 16 : 120)) / cands), wide = (w - (phone ? 12 : 40)) / across, k = phone ? 0.62 : 0.82;
  const parts = sizes.map((size, i): Spot => {
    const line1 = Math.floor(i / across), here = Math.min(across, sizes.length - line1 * across), x = w / 2 + ((i % across) - (here - 1) / 2) * wide, y = top + line1 * row + (phone ? 84 : 142);
    const count = size < 7 ? size : Math.min(DRAWN, Math.round(5 + size / 5)), cols = count > 8 ? 5 : count > 4 ? 4 : Math.max(1, count), pitch = Math.min((wide - 20) / cols, 27 * k + 4), r = series(i * 17 + 5), men: Spot['men'] = [];
    for (let j = 0; j < count; j++) { const q = Math.floor(j / cols), c = j % cols, m = Math.min(cols, count - q * cols); men.push({ x: (c - (m - 1) / 2) * pitch + (q % 2) * pitch * 0.35 + (r() - 0.5) * 4, y: -q * 17 * k + (r() - 0.5) * 4, k, look: [0, 1, 2, 4, 5][Math.floor(r() * 5)] }); }
    return { x, y, w: wide - 6, men };
  });
  return { w, h: top + rows * row - (phone ? 0 : -4), cands: Array.from({ length: cands }, (_x, i) => w / 2 + (i - (cands - 1) / 2) * slot), slot, tab: phone ? [12, 104] : [16, 128], deck, pens, k: phone ? 0.95 : 1.18, parts, row };
}

/** Everything that keeps still. */
export function placeOf(asm: Assembly, f: Field, year: number): string {
  const { w, h, deck } = f, c = new Cast('cm'), out = asm === 'tribes' || asm === 'centuries', far = deck - 50, s = w < 1000 ? 0.8 : 1;
  let o = '';
  if (out) {
    // it goes on past the sheet on both sides
    const r = series(12), hill = `M ${w / 2 - 330} ${far} C ${w / 2 - 290} ${far - 62} ${w / 2 - 190} ${far - 86} ${w / 2 - 100} ${far - 92} L ${w / 2 + 160} ${far - 96} C ${w / 2 + 230} ${far - 88} ${w / 2 + 290} ${far - 50} ${w / 2 + 330} ${far} Z`;
    o += (w < 1000 ? '' : fill(rect(-500, 0, 504, far + 4), 'low') + fill(rect(w - 4, 0, 504, far + 4), 'low')) + sky(far) + cloud(w * 0.12, 60, 240 * s, 20) + cloud(w * 0.78, 44, 200 * s, 16) + F.g(hills(far, 26, 8, 'far', 0.3), w < 1000 ? '' : 'translate(-60 0)') + drawn(hill, 'hill', 1.1) + hatch(hill, 'h1', 0.7) + temple(w / 2 - 44, far - 90, 84, 60, 6, 44) + tree(w / 2 - 82, far - 84, 0.8) + tree(w / 2 + 96, far - 88, 0.8);
    for (let x = -480; x < w + 480;) { const b = 24 + r() * 24; if (Math.abs(x - w / 2) > 340 * s) { const t = house(x, far + r() * 6, b, 24 + r() * 30, r); o += t.still + fill(t.lamp || 'M 0 0', 'hole'); } x += b * 1.35; }
    const floor = rect(-500, far, w + 1000, h - far + 200);
    o += fill(floor, 'hill') + hatch(floor, 'soft', 0.35);
  } else if (asm === 'senate') o += F.g(roomPlate({ w: w + 800, h: h + 500, rows: 4, pitch: 40, floor: deck - 40, blocks: [], seats: [] }, year), 'translate(-400 -20)');
  else { const k = w < 1000 ? 0.8 : 1.1; o += F.g(basilica(c, false), `translate(${n(w / 2 - 800 * k)} ${n(deck - 50 - 300 * k)}) scale(${k})`) + fill(rect(-500, deck - 50 + 300 * k, w + 1000, h), 'stone'); }
  // the platform across the end; the bridges the voters go up by, or steps under a roof
  const L = f.slot * f.cands.length + 60, x0 = w / 2 - L / 2, tall = w < 1000 ? 34 : 44, body = rect(x0, deck, L, tall);
  const ramp = (x: number): string => { const b = 13 * f.k, y = deck + tall, d = f.pens - y - 6; let t = ''; for (let q = 1; q < 6; q++) t += `M ${n(x - b)} ${n(y + (d * q) / 6)} H ${n(x + b)} `; return drawn(poly([x - b - 4, y + d], [x + b + 4, y + d], [x + b, y], [x - b, y]), 'roof', 1.2) + line(t, 1, 0.8); };
  o += drawn(body, out ? 'wall' : 'marble', 1.6) + (out ? hatch(body, 'brick', 0.5) : hatch(body, 'h1', 0.4)) + drawn(rect(x0 - 8, deck - 6, L + 16, 9), 'marble', 1.3);
  if (out) {
    for (let i = 0; i < f.cands.length - 1; i++) o += ramp((f.cands[i] + f.cands[i + 1]) / 2);
    // ropes from the bridges out over the field
    let rope = ''; for (let i = 0; i < f.cands.length; i++) { const x = f.cands[i]; for (let q = 0; q < 4; q++) { const t = q / 3, px = x + (x - w / 2) * t * 0.14, y = deck + tall + 10 + (f.pens - deck - tall) * t; rope += `M ${n(px)} ${n(y)} v ${n(12 + t * 6)} `; } rope += `M ${n(x)} ${n(deck + tall + 14)} L ${n(x + (x - w / 2) * 0.14)} ${n(f.pens + 14)} `; }
    o += line(rope, 1.4, 0.75);
  }
  return DEFS + c.defs() + o;
}
/** One man's tablet: a point for each unit, and the line he must reach. */
export function tabletOf(f: Field, x: number): string {
  const [y0, y1] = f.tab, b = f.slot * 0.2;
  // it stands on two poles behind him
  return drawn(rect(x - b - 1, y1, 6, f.deck - y1 - 5), 'roof', 1) + drawn(rect(x + b - 5, y1, 6, f.deck - y1 - 5), 'roof', 1) + drawn(rect(x - b - 5, y0 - 5, b * 2 + 10, y1 - y0 + 10), 'roof', 1.4) + drawn(rect(x - b, y0, b * 2, y1 - y0), 'marble', 1);
}
