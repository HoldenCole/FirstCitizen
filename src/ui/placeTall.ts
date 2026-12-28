// The same places as ui/placeArt.ts, composed again for a tall sheet: on a wide screen the picture of an event stands down
// the left side of its window (ui/eventWindow.tsx), 400 units across and up to 900 high. The people are near, two or
// three to a picture, their feet between y 760 and 880; the building stands behind them and the sky or the ceiling fills
// the top, which is all that a low window cuts away: nothing that matters is above y 400. Pure strings, no chance in them.
import * as F from './stageFigures';
import { column } from './stageArt';
import { fir, hills, shine, tower, wall } from './stageKit';
import { DEFS, cloud, drawn, fill, hatch, house, line, n, poly, rect, series, temple, tree, type Pt } from './titleScene';
import { put, row } from './pageArt';
import { bedAt, cart, flats, INDOORS, lying, recline, tentAt, type PlaceId, type PlaceView } from './placeArt';
import { asleep, basket, bearer, bench, bust, cypress, figure, fire, garland, helmet, jar, kid, leafy, sack, shieldAt, smoke, stoolAt, swordOn, table } from './placeMore';
import { flame, lamp, palm, tiers, windowAt } from './placeKit';
import { asHim, his, hisChin, hisDress, isHim } from './placeMe';
import { weather } from './setPieces';
import type { MeLook } from '../engine/stage';
import type { ThingKind, Troupe } from './castWords';
import { object, person, type Stagehand } from './troupe';

export const TW = 400, TH = 900;
/** between a place and the company that fills it when nobody in particular is told of */
const CUT = '\u0000';
type Draw = (v: PlaceView) => string;
type Man = Parameters<typeof F.citizen>[0];

// ————— the hand —————
/** A figure drawn for a small plate, set large: its outline is drawn finer, so that near and far are one engraving. */
export function near(svg: string, k: number): string {
  const f = Math.max(1, k) ** 0.6;
  return svg.replace(/(<path d="([^"]+)" fill="none" stroke="var\(--ts-ink\)" stroke-width=")([\d.]+)("[^>]*\/><path d="\2" fill="none" stroke="var\(--ts-\w+\)" stroke-width=")([\d.]+)/g, (_, a, _d, w, b, c) => `${a}${n(+c + (+w - +c) / f)}§${b}${c}§`)
    .replace(/stroke-width="([\d.]+)(§?)"/g, (_, w, kept) => `stroke-width="${kept || +w > 3 ? w : Math.round((+w / f) * 100) / 100}"`);
}
const set = (d: string, x: number, y: number, k: number, flip = false): string => put(near(d, k), x, y, k, flip);
/** how large a man is whose feet are at this height of the sheet */
const at = (y: number): number => (y - 560) / 125;
/** brow, mouth and ear, which only show when a face is near */
const look = (dy = 0, beard = false): string => line(`M 3.4 ${-93.4 + dy} l 3.2 -.3 M -1.4 ${-91 + dy} c -1.6 -1 -2.2 2.6 -.2 3.4${beard ? '' : ` M 5 ${-85.2 + dy} l 1.9 .2`}`, 0.7, 0.8);
const man = (o: Man, x: number, y: number, flip = false, k = at(y)): string => set(F.citizen(o) + look(0, o?.beard), x, y, k, flip);
const dame = (o: Man, x: number, y: number, flip = false, k = at(y)): string => set(F.woman(o) + look(), x, y, k * 0.95, flip);
const sit = (o: Man, x: number, y: number, flip = false, k = at(y)): string => set(F.seated(o) + look(18, o?.beard), x, y, k, flip);
const hand = (x: number, y: number, tunic = 'edge', flip = false, k = at(y)): string => set(F.warrior({ helm: 'hair', shield: 'none', tunic, arm: 'none', stride: 0.6 }) + look(), x, y, k, flip);
const ages = (v: PlaceView): F.Look[] => F.romansOf(v.year < -107 ? 'manipular' : v.year < 200 ? 'cohort' : 'late', v.year);
const soldier = (v: PlaceView, x: number, y: number, flip = false, k = at(y)): string => set(F.warrior({ ...ages(v)[0], arm: 'stand', stride: 0.4 }), x, y, k, flip);
const lictor = (x: number, y: number, flip = false, k = at(y), axe = false): string => set(F.lictor(axe), x, y, k, flip);
const bearded = (v: PlaceView): boolean => v.year > 117 && v.year < 312;
/** the man of the house */
let armed = false; // he serves, or commands, and the picture is of a camp or a field (R851: the centurion sat in his tent in a toga)
const you = (v: PlaceView, x: number, y: number, arm: 'down' | 'fold' | 'out' | 'up' = 'fold', flip = false, k = at(y)): string => armed && isHim() ? his(set(F.warrior({ ...ages(v)[0], shield: 'none', arm: 'none', helm: 'bare', stride: 0.5, own: hisDress({}).own, beard: false }) + look(0, hisChin(false)), x, y, k, flip), x, y, k) : own({ border: v.border, arm, beard: bearded(v) }, x, y, flip, k);
const own = (o: Man, x: number, y: number, flip = false, k = at(y)): string => his(set(F.citizen(hisDress(o ?? {})) + look(0, hisChin(!!o?.beard)), x, y, k, flip), x, y, k);
const ownSit = (o: Man, x: number, y: number, flip = false, k = at(y)): string => his(set(F.seated(hisDress(o ?? {})) + look(18, hisChin(!!o?.beard)), x, y, k, flip), x + (flip ? -8 : 8) * k, y, k);
const child = (x: number, y: number, c = 'toga2', flip = false, arm: 'down' | 'out' | 'up' = 'down', long = false): string => { const k = at(y); return near(kid(0, 0, 1, c, false, arm, long), k).replace(/^<g transform="[^"]*">/, `<g transform="translate(${n(x)} ${n(y)}) scale(${n(flip ? -k : k)} ${n(k)})">`); };
/** a thing drawn by the wide plates' own makers, placed larger */
const big = (d: string, x: number, y: number, k: number, flip = false): string => set(d, x, y, k, flip);
const crowd = (seed: number, y: number, k: number, gap: number): string => { const r = series(seed); let o = ''; for (let x = -10 + r() * 20; x < 420; x += gap * (0.8 + r() * 0.4)) o += set(F.onlooker(1 + Math.floor(r() * 9)), x, y + r() * 8, k, r() < 0.5); return o; };

/** a hanging gathered to one side, from its rail to the floor */
function drape(x: number, top: number, w: number, bottom: number, c = 'red', flip = 1): string {
  const X = (t: number): string => n(x + w * t * flip), Y = (t: number): string => n(top + (bottom - top) * t), fold = (a: number, b: number): string => `M ${X(a)} ${Y(0.02)} C ${X(a * 0.96)} ${Y(0.4)} ${X(b * 0.8)} ${Y(0.6)} ${X(b)} ${Y(0.98)} `;
  return drawn(`M ${X(0)} ${Y(0)} H ${X(1)} C ${X(0.94)} ${Y(0.4)} ${X(0.42)} ${Y(0.58)} ${X(0.4)} ${Y(0.68)} L ${X(0.55)} ${Y(1)} H ${X(0)} Z`, c, 1.6) + line(fold(0.22, 0.14) + fold(0.45, 0.24) + fold(0.7, 0.34), 1.1, 0.7) + line(`M ${X(0)} ${Y(0.68)} H ${X(0.4)}`, 4, 1, 'gold');
}
/** a guest on his couch, its cloth hanging to the floor */
const diner = (x: number, y: number, k: number, c: string, flip = false, w = false): string => set(recline(0, 0, 1, c, false, w).replace(/^<g transform="[^"]*">/, '<g>') + drawn('M -34 -9 H 96 V 4 H -34 Z', 'wall', 1.5) + line('M -20 -8 V 3 M -4 -8 V 3 M 14 -8 V 3 M 32 -8 V 3 M 50 -8 V 3 M 68 -8 V 3 M 84 -8 V 3', 0.9, 0.6), x, y, k, flip);

// ————— rooms —————
const FLOOR = 700;
const slabs = (y: number, c = 'stone'): string => { let d = ''; for (let i = -9; i <= 9; i++) d += `M ${200 + i * 58} ${y} L ${200 + i * 128} ${TH} `; for (let yy = y + 14, g = 14; yy < TH; yy += g, g *= 1.35) d += `M 0 ${n(yy)} H ${TW} `; return fill(rect(-5, y, 410, TH - y + 5), c) + line(`M 0 ${y} H ${TW}`, 1.6) + line(d, 0.9, 0.4); };
/** a room seen square on: beams going up out of the picture, a wall with its painted foot, a floor of slabs */
function room(dado = 'roof', top = 250): string {
  let beam = ''; for (let i = -4; i <= 4; i++) { const x = 200 + i * 56; beam += `M ${x - 6} ${top - 14} L ${200 + i * 96 - 13} -5 H ${200 + i * 96 + 13} L ${x + 6} ${top - 14} Z `; }
  return fill(rect(-5, -5, 410, TH + 10), 'shade') + hatch(rect(0, 0, TW, top), 'h2', 0.7) + drawn(beam, 'roof', 1.3) + drawn(rect(-5, top, 410, FLOOR - top), 'wall', 1.6) + hatch(rect(-5, top, 410, 26), 'h2', 0.5) + drawn(rect(-5, top - 16, 410, 18), 'marble', 1.4)
    + fill(rect(-5, FLOOR - 130, 410, 130), dado, ' opacity=".5"') + line(`M 0 ${FLOOR - 130} H 400 M 0 ${FLOOR - 137} H 400`, 1.4) + line(`M 0 ${top + 62} H 400 M 0 ${top + 67} H 400`, 0.9, 0.5) + fill(Array.from({ length: 20 }, (_, i) => rect(i * 20 + 4, top + 4, 12, 10)).join(' '), 'roof', ' opacity=".45"') + line(Array.from({ length: 10 }, (_, i) => `M ${i * 40 + 20} ${top + 52} q -10 -4 -10 -12 q 10 -2 10 12 q 10 -4 10 -12 q -10 -2 -10 12 V ${top + 58}`).join(' '), 1.1, 0.55) + slabs(FLOOR);
}
/** a painted panel on the wall */
const panel = (x: number, y: number, w: number, h: number, c = 'roof', in_ = ''): string => drawn(rect(x, y, w, h), c, 1.4) + line(rect(x + 7, y + 7, w - 14, h - 14), 1, 0.8, 'glint') + in_;
const pillar = (x: number, y: number, w: number, h: number, c = 'marble'): string => near(column(x, y, w, h, c), 1.4);
const light = (x: number, y: number, h: number): string => lamp(x, y, h) + shine(x, y - h - 14, 34, 62);
/** the masks of the dead in their cupboards */
const masks = (xs: number[], y: number, open: boolean): string => xs.map((x) => set(drawn(rect(-27, 0, 54, 68), 'roof', 1.5) + (open ? drawn(rect(-20, 7, 40, 54), 'hole', 1.1) + drawn('M -12 26 C -12 13 12 13 12 26 C 13 42 7 55 0 55 C -7 55 -13 42 -12 26 Z', 'glint', 1.2) + line('M -7 31 h 5 M 2 31 h 5 M 0 33 v 7 M -3 46 h 6', 1.2) : line('M 0 0 V 68 M -6 32 v 6 M 6 32 v 6', 1.6)), x, y, 1.05)).join('');
/** the shrine of the house gods */
const shrine = (x: number, y: number, k = 1, lit = true): string => big(drawn(rect(-46, -92, 92, 92), 'marble', 1.5) + drawn(poly([-56, -92], [0, -124], [56, -92]), 'marble', 1.5) + drawn(rect(-34, -80, 68, 58), 'red', 1.3) + F.g(F.citizen({ arm: 'out' }), 'translate(0 -24) scale(.46)') + F.g(F.woman({ arm: 'up' }), 'translate(-22 -24) scale(.4)') + F.g(F.woman({ arm: 'up' }), 'translate(22 -24) scale(-.4 .4)') + drawn(rect(-52, -20, 104, 8), 'marble', 1.3) + garland(-40, -88, 80, 6) + (lit ? flame(-30, -20, 0.8) + flame(30, -20, 0.8) : ''), x, y, k);
/** cupboards of books */
function books(x: number, y: number, w: number, rows: number, seed: number): string {
  const r = series(seed), h = rows * 52 + 10; let o = drawn(poly([x - 6, y], [x + w / 2, y - 20], [x + w + 6, y]), 'roof', 1.5) + drawn(rect(x, y, w, h), 'roof', 1.7) + hatch(rect(x, y, w, h), 'v', 0.4);
  for (let k = 0; k < rows; k++) { const top = y + 8 + k * 52, per = Math.floor((w - 24) / 20); let rolls = '', eyes = '', tag = ''; o += drawn(rect(x + 8, top, w - 16, 44), 'hole', 1.2); for (let q = 0; q < per * 2 - 1; q++) { const up = q >= per, rx = x + 20 + (q % per) * 20 + (up ? 10 : 0), ry = top + 34 - (up ? 16 : 0); if (r() < 0.14) continue; rolls += `M ${n(rx - 9)} ${ry} a 9 9 0 1 0 18 0 a 9 9 0 1 0 -18 0 Z `; eyes += `M ${n(rx)} ${ry} h .1 `; if (r() < 0.3) tag += `M ${n(rx)} ${ry + 2} l 2 9 `; } o += drawn(rolls, r() < 0.5 ? 'toga' : 'toga2', 1.1) + line(eyes, 4, 1, 'red') + line(tag, 2.4, 1, 'red'); }
  return o;
}

// ————— the open air —————
const SUN: Record<PlaceView['season'], Pt> = { spring: [300, 450], summer: [292, 420], autumn: [306, 476], winter: [286, 500] };
/** The sun stands over the open country, and in autumn, when it is low, over the city instead: a red disc in every picture would mean nothing. */
const SUNNY: ReadonlySet<PlaceId> = new Set<PlaceId>(['road', 'harbour', 'ship', 'farm', 'field', 'campus', 'tomb', 'town']);
/** the ruled sky down to `to`, its sun or its moon, clouds and far hills; `side` puts the light left or right */
function sky(v: PlaceView, to = 590, side = 0, far = true): string {
  const r = series(41 + side * 7), [sx0, sy] = SUN[v.season], sx = side ? 400 - sx0 : sx0, east = v.land === 'east'; let o = fill(rect(-5, -5, 410, TH + 10), 'low');
  for (let y = 8, g = 15; y < to; y += g, g = Math.max(5.5, g * 0.975)) { let d = ''; for (let x = -30 - r() * 50; x < 420;) { const len = 60 + r() * 220; d += `M ${n(x)} ${n(y)} q ${n(len / 2)} ${n((r() - 0.5) * 3)} ${n(len)} 0 `; x += len + 8 + r() * 30; } o += line(d, 0.6 + (y / to) * 0.6, 0.2 + (y / to) * 0.26); }
  if (v.night) { let st = ''; for (let i = 0; i < 60; i++) st += `M ${n(r() * 400)} ${n(r() * (to - 60))} h .1 `; o += line(st, 2, 0.8, 'glint') + `<circle cx="${sx}" cy="${sy - 40}" r="30" fill="var(--ts-glint)"/><circle cx="${sx + 13}" cy="${sy - 48}" r="28" fill="var(--ts-low)"/>`; }
  else if (SUNNY.has(v.place) !== (v.season === 'autumn')) { let b = ''; for (let i = 0, y = sy - 42; y < sy + 42; y += 7, i++) { const h = Math.sqrt(Math.max(0, 42 * 42 - (y - sy) ** 2)); b += `M ${n(sx - h)} ${y} H ${n(sx + h)} `; } o += `<circle cx="${sx}" cy="${sy}" r="42" fill="var(--ts-sun)"/>` + line(b, 1.3, 0.5, 'glow'); }
  const few = v.season === 'summer' || east; o += cloud(-60, 330, 250, 20) + cloud(170, 210, 260, 22) + (few ? '' : cloud(-20, 120, 230, 20) + cloud(120, 392, 220, 14) + cloud(200, 60, 220, 18));
  return o + (far ? F.g(hills(120, 60, 17 + side * 8, east ? 'sand' : v.season === 'winter' ? 'marble' : 'far', 0.4), `translate(${-120 - side * 300} ${to - 116})`) : '');
}
/** ground with strokes that lengthen towards you */
function soil(y: number, v: PlaceView, c = 'hill', seed = 5): string {
  const r = series(seed), cc = v.land === 'east' ? 'sand' : v.season === 'winter' ? 'stone' : c; let d = '', t = '';
  for (let yy = y + 7, g = 8; yy < TH; yy += g, g *= 1.12) for (let x = -20 + r() * 50; x < TW;) { const len = 18 + r() * 50 + (yy - y) * 0.2; d += `M ${n(x)} ${n(yy)} q ${n(len / 2)} ${n((r() - 0.5) * 5)} ${n(len)} 0 `; x += len + 24 + r() * 70; }
  for (let i = 0; i < (v.season === 'winter' || v.land === 'east' ? 14 : 44); i++) { const x = r() * TW, yy = y + 12 + r() * (TH - y), k = 0.5 + ((yy - y) / (TH - y)) * 1.5; t += `M ${n(x)} ${n(yy)} q ${n(-3 * k)} ${n(-6 * k)} ${n(-5 * k)} ${n(-9 * k)} M ${n(x)} ${n(yy)} q 0 ${n(-7 * k)} ${n(1 * k)} ${n(-12 * k)} M ${n(x)} ${n(yy)} q ${n(3 * k)} ${n(-5 * k)} ${n(6 * k)} ${n(-8 * k)} `; }
  return fill(rect(-5, y, 410, TH - y + 5), cc) + line(`M 0 ${y} H 400`, 1.2, 0.8) + line(d, 0.9, 0.45) + line(t, 1.1, 0.65);
}
const trees = (v: PlaceView, spots: [number, number, number][]): string => spots.map(([x, y, k]) => (v.land === 'north' ? fir(x, y, k * 0.72, v.season === 'winter' && Math.round(x) % 3 === 0) : v.land === 'east' ? palm(x, y, k) : tree(x, y, k * 1.7))).join('');
/** a tiled roof with its eaves */
const tiled = (x: number, y: number, w: number, h: number): string => { const d = poly([x - 14, y], [x + 16, y - h], [x + w - 16, y - h], [x + w + 14, y]); return drawn(d, 'roof', 1.5) + hatch(d, 'tile'); };
/** two storeys of arches */
const arcade = (x: number, y: number, w: number, bays: number, h = 150): string => { let a = ''; for (const [t, hh] of [[y - h, h * 0.42], [y - h * 0.5, h * 0.5]]) for (let i = 0; i < bays; i++) { const q = w / bays, ax = x + i * q + q * 0.2, aw = q * 0.6; a += `M ${n(ax)} ${n(t + hh)} V ${n(t + 9 + aw / 2)} a ${n(aw / 2)} ${n(aw / 2)} 0 0 1 ${n(aw)} 0 V ${n(t + hh)} Z `; } return drawn(rect(x, y - h, w, h), 'wall', 1.6) + tiled(x, y - h, w, 28) + drawn(a, 'hole', 1.1) + line(`M ${x} ${y - h * 0.53} H ${x + w}`, 1.5); };
/** the Capitol with its great temple, over everything in the city */
const capitol = (x: number, y: number, k = 1): string => F.g(drawn('M -200 0 C -170 -60 -130 -88 -90 -94 L 90 -98 C 130 -88 170 -50 200 0 Z', 'hill', 1.4) + hatch('M -200 0 C -170 -60 -130 -88 -90 -94 L 90 -98 C 130 -88 170 -50 200 0 Z', 'h1', 0.8) + temple(-60, -92, 104, 76, 6, 46) + cypress([[-86, -92, 0.9], [106, -92, 0.9]]), `translate(${x} ${y}) scale(${k})`);
const seatOfPower = (x: number, y: number, k: number): string => big(line('M -10 0 L 10 -18 M 10 0 L -10 -18', 5) + line('M -10 0 L 10 -18 M 10 0 L -10 -18', 2.4, 1, 'marble'), x, y, k);
const block = (x: number, y: number, w: number, h: number, c = 'marble'): string => drawn(rect(x, y, w, h), c, 1.6) + hatch(rect(x, y, w, h), 'h1', 0.6) + drawn(rect(x - 6, y - 7, w + 12, 9), 'marble', 1.4);
const ship = (x: number, y: number, k: number, c: string): string => big(line('M 0 -6 V -96', 4) + drawn('M -44 -88 C -30 -84 30 -84 46 -88 C 54 -66 54 -46 46 -30 C 24 -36 -24 -36 -44 -30 C -36 -46 -36 -66 -44 -88 Z', c, 1.7) + line('M -46 -89 H 48 M -22 -86 C -16 -66 -16 -50 -22 -34 M 22 -86 C 28 -66 28 -50 22 -34 M 0 -96 L 78 -14 M 0 -96 L -72 -16', 1.2) + drawn('M -84 -30 C -74 -12 -62 -2 -40 0 H 52 C 74 -2 86 -12 96 -28 C 84 -20 70 -16 56 -16 H -48 C -64 -16 -74 -20 -84 -30 Z', 'roof', 1.8) + line('M -60 -10 H 74', 1.3, 0.8), x, y, k);
const water = (y: number, to: number, seed: number): string => { const r = series(seed); let w = ''; for (let yy = y + 8, g = 7; yy < to; yy += g, g *= 1.1) for (let x = -10 + r() * 40; x < TW;) { const l = 22 + r() * 40 + (yy - y) * 0.12; w += `M ${n(x)} ${n(yy)} q ${n(l / 4)} ${n(-3 - (yy - y) * 0.02)} ${n(l / 2)} 0 t ${n(l / 2)} 0 `; x += l + 26 + r() * 60; } return fill(rect(-5, y, 410, to - y), 'water') + line(`M 0 ${y} H 400`, 1.2, 0.8) + line(w, 1.1, 0.55); };
const torch = (x: number, y: number, k: number): string => line(`M ${x} ${y} l ${6 * k} ${-46 * k}`, 5 * k) + line(`M ${x} ${y} l ${6 * k} ${-46 * k}`, 2.8 * k, 1, 'roof') + flame(x + 7 * k, y - 44 * k, 1.1 * k) + shine(x + 7 * k, y - 56 * k, 15 * k, 40 * k);
const tablet = (x: number, y: number, k = 1): string => drawn(poly([x, y], [x + 20 * k, y - 5 * k], [x + 25 * k, y + 21 * k], [x + 5 * k, y + 26 * k]), 'gold', 1.4);

// ————— the house —————
const atrium: Draw = (v) => {
  let o = room('roof', 230) + drawn(rect(96, 196, 208, 32), v.night ? 'hole' : 'low', 1.5) + (v.night ? line('M 140 210 h .1 M 190 216 h .1 M 236 206 h .1 M 280 214 h .1', 3, 1, 'glint') : fill('M 100 230 H 300 L 350 770 H 50 Z', 'glint', ' opacity=".32"'));
  o += drawn(rect(132, 430, 136, FLOOR - 430), 'hole', 1.6) + (v.night ? '' : drawn(rect(146, 446, 108, FLOOR - 446), 'low', 1.2) + cypress([[176, FLOOR, 3.4], [226, FLOOR, 2.8]])) + drawn(rect(120, 416, 160, 15), 'marble', 1.5) + drape(132, 432, 50, FLOOR, 'red');
  o += pillar(52, FLOOR + 6, 38, 470) + pillar(348, FLOOR + 6, 38, 470) + shrine(306, 668, 0.62, true);
  o += drawn(poly([90, 742], [310, 742], [336, 792], [64, 792]), 'marble', 1.6) + drawn(poly([104, 750], [296, 750], [316, 784], [84, 784]), 'water', 1.4) + line('M 130 762 q 20 -4 40 0 t 40 0 M 190 774 q 24 -4 48 0 t 48 0', 1.2, 0.6);
  o += v.night ? light(26, 800, 190) + light(378, 806, 190) : '';
  return o + CUT + dame({ cloth: 'red', arm: 'fold', head: 'hair' }, 292, 858, true) + you(v, 118, 874, 'out');
};
const porch: Draw = (v) => {
  let o = sky(v, 600) + F.g(row(-20, 420, 0, 5, 44, 60), 'translate(0 640)');
  if (v.home === 0) { o += F.g(flats(0, 0, 150, 6, 'wall', v.night, series(3)), 'translate(66 716) scale(1.8)'); } else if (v.home === 3) {
    o += drawn(rect(-10, 470, 420, 250), 'wall', 1.6) + tiled(-10, 470, 420, 60) + temple(110, 716, 170, 330, 4, 30) + cypress([[60, 722, 5], [352, 722, 5]]);
  } else {
    const top = v.home === 2 ? 460 : 500; o += drawn(rect(-10, top, 420, 720 - top), 'wall', 1.7) + hatch(rect(320, top, 90, 720 - top), 'h2') + tiled(-10, top, 420, 54) + drawn(rect(158, 540, 84, 180), 'door', 1.7) + line('M 200 544 V 718 M 168 556 H 192 V 624 H 168 Z M 208 556 H 232 V 624 H 208 Z M 168 640 H 192 V 706 H 168 Z M 208 640 H 232 V 706 H 208 Z', 1.6, 1, 'gold');
    o += pillar(136, 722, 26, 720 - top - 40) + pillar(264, 722, 26, 720 - top - 40) + (v.home === 2 ? drawn(poly([100, top + 38], [200, top - 40], [300, top + 38]), 'marble', 1.7) + hatch(poly([136, top + 32], [200, top - 18], [264, top + 32]), 'h1') : drawn(rect(112, top + 30, 176, 14), 'marble', 1.5)) + garland(140, top + 52, 120, 12) + drawn(`${rect(34, 560, 34, 40)} ${rect(336, 560, 34, 40)}`, v.night ? 'lamp' : 'hole', 1.4);
  }
  o += slabs(718) + drawn(rect(120, 716, 160, 12), 'marble', 1.4);
  return o + CUT + man({ cloth: 'toga2', arm: 'fold' }, 70, 790) + dame({ cloth: 'edge' }, 340, 800, true) + man({ cloth: 'toga', arm: 'out', head: 'bald' }, 298, 868, true) + you(v, 128, 876, 'out');
};
const garden: Draw = (v) => {
  let o = sky(v, 520) + drawn(rect(-10, 470, 420, 200), 'wall', 1.6) + fill(rect(-10, 580, 420, 90), 'roof', ' opacity=".5"') + tiled(-10, 470, 420, 56) + drawn(`${rect(24, 520, 56, 150)} ${rect(172, 520, 56, 150)} ${rect(320, 520, 56, 150)}`, 'hole', 1.5);
  for (const x of [-4, 100, 200, 300, 404]) o += pillar(x, 672, 22, 192); o += drawn(rect(-10, 668, 420, 10), 'marble', 1.4) + soil(678, v, 'leaf');
  let hedge = ''; for (const x of [-20, 270]) hedge += `M ${x} 742 C ${x - 6} 700 ${x + 10} 696 ${x + 24} 698 H ${x + 126} C ${x + 146} 696 ${x + 156} 706 ${x + 150} 742 Z `; o += cypress([[30, 706, 5], [376, 706, 5.4]]) + drawn(hedge, 'leaf', 1.5) + hatch(hedge, 'v', 0.7);
  // the basin, and the bronze boy that spills into it
  o += drawn('M 96 760 a 104 26 0 0 1 208 0 V 780 a 104 26 0 0 1 -208 0 Z', 'marble', 1.7) + drawn('M 108 760 a 92 19 0 0 0 184 0 a 92 19 0 0 0 -184 0 Z', 'water', 1.4) + drawn(rect(182, 700, 36, 60), 'marble', 1.5) + figure(200, 720, 0.94, 'gold') + line('M 232 652 C 262 646 272 700 276 758 M 228 656 C 206 650 150 690 140 758', 2.4, 0.9, 'snow') + line('M 128 766 q 18 -4 36 0 t 36 0 M 206 772 q 18 -4 36 0 t 36 0', 1.1, 0.7);
  return o + CUT + dame({ cloth: 'red', arm: 'fold', head: 'hair' }, 312, 868, true) + you(v, 92, 878, 'fold') + (v.season === 'winter' ? '' : leafy(130, 280, 884, 7, 'leaf', 10));
};
const study: Draw = (v) => {
  let o = room() + books(-20, 390, 150, 5, 91) + books(270, 390, 150, 5, 17) + windowAt(162, 400, 78, 130, v);
  o += (v.night ? '' : fill('M 164 532 L 60 780 H 200 L 238 532 Z', 'glint', ' opacity=".25"')) + bust(366, 700, 1.6);
  o += CUT + ownSit({ border: v.border, arm: 'out', beard: bearded(v) }, 108, 882, false, 2.9) + table(150, 890, 250, 122) + big(drawn('M 0 -30 C -4 -22 -2 -6 2 2 L 40 -2 C 36 -10 36 -24 40 -32 Z', 'toga', 1.5) + line('M 6 -22 H 34 M 5 -15 H 33 M 7 -8 H 34', 1, 0.8) + drawn('M 38 -34 a 4 4 0 0 1 8 0 V -2 a 4 4 0 0 1 -8 0 Z', 'toga2', 1.2) + line('M 20 -4 V 5', 1.6, 1, 'red') + fill('M 20 4 a 4.4 4.4 0 1 0 .1 0 Z', 'red'), 176, 728, 1.7) + drawn('M 330 768 v -32 h 34 v 32 Z', 'edge', 1.4) + line('M 348 740 L 384 672', 3) + (v.night ? line('M 172 768 V 700', 4) + drawn('M 156 700 h 34 l -6 10 h -22 Z', 'gold', 1.3) + flame(172, 700, 1.2) + shine(172, 684, 26, 60) : '');
  return o;
};
const dinner: Draw = (v) => {
  let o = room('red', 300) + panel(24, 400, 100, 130, 'roof') + panel(276, 400, 100, 130, 'roof') + line('M -10 360 C 60 410 130 410 200 360 C 270 410 340 410 410 360', 9, 1, 'leaf') + line('M -10 360 C 60 410 130 410 200 360 C 270 410 340 410 410 360', 1.6, 0.8) + drawn(rect(158, 420, 84, 280), 'hole', 1.6) + drape(158, 422, 60, 700, 'red');
  o += light(30, 770, 220) + light(372, 770, 220) + hand(206, 742, 'toga2', true) + big(jar(0, 0, 1, 'gold'), 236, 738, 0.8);
  o += diner(292, 762, 1.3, v.turn ? 'red' : 'edge', true, true) + diner(92, 762, 1.3, 'toga2', false);
  o += drawn('M 110 800 a 92 20 0 1 0 184 0 a 92 20 0 1 0 -184 0 Z', 'marble', 1.8) + line('M 200 820 V 862 M 150 816 L 130 852 M 252 816 L 272 852', 7) + drawn('M 140 796 a 32 8 0 1 0 64 0 a 32 8 0 1 0 -64 0 Z', 'gold', 1.4) + drawn('M 156 792 a 10 9 0 1 1 18 -3 a 10 9 0 1 1 15 4 Z', 'red', 1.1) + big(jar(0, 0, 1, 'gold'), 236, 802, 0.8) + drawn('M 256 800 c -7 -7 -7 -20 -2 -26 h 18 c 5 6 5 19 -2 26 Z', 'glint', 1.3);
  return o + CUT + diner(92, 890, 1.95, 'toga', false);
};
const sickroom: Draw = (v) => {
  let o = room('water') + windowAt(64, 400, 92, 120, v) + drape(420, 252, 130, 700, 'edge', -1) + panel(196, 410, 96, 110, 'gold');
  o += light(368, 800, 210) + table(16, 780, 92, 70) + big(drawn('M -22 0 c -7 -7 -7 -19 0 -25 h 12 c 7 6 7 18 0 25 Z M 6 0 v -14 h 26 v 14 Z', 'marble', 1.3), 62, 710, 1.1);
  return o + CUT + dame({ cloth: 'edge' }, 300, 800, true, 2.1) + man({ cloth: 'toga2', arm: 'out', beard: true }, 104, 806, false, 2.1) + set(bedAt(0, 0, 1, lying()), 208, 884, 1.95);
};
const nursery: Draw = (v) => {
  let o = room('gold') + windowAt(58, 400, 88, 120, v) + shrine(286, 620, 1.05) + drape(-10, 252, 80, 700, 'red');
  o += v.night || v.season === 'winter' ? light(372, 800, 200) : '';
  o += you(v, 214, 786, 'fold') + dame({ cloth: 'red', arm: 'out', head: 'hair' }, 104, 878) + dame({ cloth: 'toga2', arm: 'out' }, 344, 868, true);
  // the cradle on its rockers, and the child in its bands
  return o + CUT + big(drawn('M -46 -34 C -20 -28 20 -28 46 -34 L 40 -8 H -40 Z', 'roof', 1.7) + line('M -44 -3 C -20 8 20 8 44 -3', 5) + line('M -44 -3 C -20 8 20 8 44 -3', 2.6, 1, 'roof') + drawn('M -36 -33 C -30 -46 20 -48 36 -34 C 14 -29 -14 -29 -36 -33 Z', 'toga', 1.4) + line('M -18 -44 L -12 -31 M -4 -46 L 2 -30 M 10 -45 L 15 -31', 1, 0.7) + drawn('M -30 -40 a 9 9 0 1 1 1 .2 Z', 'skin', 1.2) + line('M -26 -49 h 2 M -20 -49 h 2 M -24 -44 q 2 1.4 4 0', 0.8) + drawn('M -46 -34 V -58 C -46 -66 -30 -64 -26 -56 L -36 -34 Z', 'roof', 1.5) + line('M -40 -16 H 40', 1.2, 0.8, 'gold'), 234, 880, 2);
};
const morning: Draw = (v) => {
  let o = room('roof') + drawn(rect(250, 420, 130, 280), v.night ? 'hole' : 'low', 1.7) + (v.night ? '' : `<circle cx="330" cy="560" r="34" fill="var(--ts-sun)"/>` + drawn('M 250 700 V 620 H 276 V 598 H 302 V 626 H 330 V 612 H 352 V 634 H 380 V 700 Z', 'far', 1.2) + fill('M 252 700 L 120 900 H 330 L 380 700 Z', 'glint', ' opacity=".4"')) + drawn(rect(238, 404, 154, 17), 'marble', 1.5) + drawn('M 250 421 L 216 440 V 730 L 250 700 Z', 'roof', 1.7);
  o += masks([44, 112, 180], 420, v.home >= 2 || v.border) + pillar(6, 706, 34, 450);
  o += drawn(poly([-20, 790], [150, 790], [176, 818], [-20, 818]), 'marble', 1.6) + drawn(rect(-20, 818, 196, 12), 'marble', 1.4) + big(line('M -26 0 L -30 -72', 7) + line('M -26 0 L -30 -72', 3.8, 1, 'roof') + drawn(rect(-30, -34, 58, 8), 'red', 1.4) + line('M 24 -26 V 0', 6), 78, 812, 2);
  o += ownSit({ border: v.border, arm: 'out', beard: bearded(v) }, 82, 806, false, 2.2);
  const who: [string, 'out' | 'fold' | 'up', boolean][] = v.turn ? [['edge', 'up', false], ['toga', 'fold', true]] : [['toga2', 'fold', false], ['toga', 'out', true]];
  return o + CUT + child(384, 806, 'toga2', true) + man({ cloth: who[0][0], arm: who[0][1] }, 324, 822, true) + man({ cloth: who[1][0], arm: who[1][1], head: who[1][2] ? 'bald' : 'bare', beard: bearded(v) }, 246, 880, true) + basket(160, 886, 2, 'gold') + (v.night ? light(24, 896, 260) : '');
};
const loom: Draw = (v) => {
  let o = room('red') + (v.night ? light(384, 800, 220) : fill('M 120 250 H 300 L 380 860 H 60 Z', 'glint', ' opacity=".28"')) + shrine(322, 640, 1);
  o += big(line('M -84 0 L -70 -174 M 84 0 L 70 -174 M -82 -168 H 82', 6) + line('M -84 0 L -70 -174 M 84 0 L 70 -174 M -82 -168 H 82', 3.4, 1, 'roof') + drawn('M -62 -162 H 62 L 64 -90 H -66 Z', 'toga', 1.4) + fill('M -63 -148 H 62 V -140 H -63 Z M -64 -122 H 63 V -114 H -64 Z', 'red') + line(Array.from({ length: 16 }, (_, i) => `M ${n(-61 + i * 8.2)} -90 V -24`).join(' '), 1, 0.8) + drawn(Array.from({ length: 8 }, (_, i) => `M ${n(-61 + i * 16.4)} -24 l -5 12 h 11 Z`).join(' '), 'edge', 1.1) + line('M -74 -74 H 74', 3.4), 134, 800, 1.52);
  return o + CUT + dame({ cloth: 'toga2', head: 'hair', arm: 'up' }, 236, 826, true) + big(stoolAt(0, 0, 1), 330, 884, 2.2) + set(F.seated({ cloth: 'red', head: 'hair', arm: 'out' }) + look(18) + line('M 30 -60 V -24', 1.2) + drawn('M 27 -26 h 7 l -2 10 h -3 Z', 'edge', 1.1), 330, 884, 2.4, true) + child(118, 884, 'toga2', false, 'down', !!v.turn) + basket(196, 890, 1.9, 'toga');
};
const library: Draw = (v) => {
  let o = room('leaf') + books(-24, 380, 140, 5, 57) + books(284, 380, 140, 5, 23) + drawn(rect(136, 420, 128, 280), v.night ? 'hole' : 'low', 1.6) + (v.night ? line('M 160 470 h .1 M 220 452 h .1 M 236 510 h .1 M 186 530 h .1', 3, 1, 'glint') : drawn('M 136 700 V 620 C 170 600 210 624 264 608 V 700 Z', 'leaf', 1.2) + cypress([[164, 700, 4], [238, 700, 4.4]])) + drawn(rect(122, 404, 156, 17), 'marble', 1.5) + pillar(200, 704, 20, 282);
  o += bust(130, 772, 2, !v.turn) + bust(286, 772, 2, v.turn === 1);
  o += sit({ cloth: 'toga', arm: 'out', head: v.turn ? 'bare' : 'bald', border: true, beard: bearded(v) }, 96, 884, false, 2.55) + big(drawn('M 0 -30 C -4 -22 -2 -6 2 2 L 34 -2 C 30 -10 30 -24 34 -32 Z', 'toga', 1.5) + line('M 6 -22 H 28 M 5 -15 H 28 M 7 -8 H 29', 1, 0.8) + drawn('M 32 -34 a 4 4 0 0 1 8 0 V -2 a 4 4 0 0 1 -8 0 Z', 'toga2', 1.2), 146, 760, 1.6);
  return o + CUT + big(drawn('M -18 0 V -32 C -18 -39 18 -39 18 -32 V 0 Z', 'roof', 1.5) + drawn('M -10 -34 v -12 h 6 v 12 M 0 -34 v -17 h 6 v 17 M 9 -34 v -10 h 5 v 10', 'toga', 1.2) + line('M -18 -22 C -6 -17 6 -17 18 -22', 1.4, 0.8, 'gold'), 222, 890, 1.7) + you(v, 316, 876, 'fold', true) + (v.night ? light(378, 800, 240) : '');
};
const desk: Draw = (v) => {
  const r = series(38); let tab = '', eye = ''; for (const y of [470, 540]) for (let j = 0; j < 3; j++) for (let x = 216 + j * 9; x < 380 - j * 9; x += 18) { if (r() < 0.12 + j * 0.2) continue; tab += `M ${n(x - 8)} ${y - 9 - j * 15} a 8 8 0 1 0 16 0 a 8 8 0 1 0 -16 0 Z `; eye += `M ${n(x)} ${y - 9 - j * 15} h .1 `; }
  let o = room('edge') + windowAt(50, 400, 96, 116, v) + drawn(`${rect(200, 470, 190, 11)} ${rect(200, 540, 190, 11)}`, 'roof', 1.4) + drawn(tab, 'toga', 1.2) + line(eye, 4);
  // the chest, studded
  let stud = ''; for (const y of [-44, -28, -12]) for (const x of [-60, -20, 22, 60]) stud += `M ${x} ${y} h .1 `; o += big(drawn('M -75 0 V -60 H 75 V 0 Z', 'roof', 1.8) + drawn('M -83 -60 L -69 -80 H 69 L 83 -60 Z', 'roof', 1.7) + line('M -39 -80 V 0 M 39 -80 V 0', 7) + line('M -39 -78 V -2 M 39 -78 V -2', 4.6, 1, 'stone') + drawn(rect(-12, -66, 24, 26), 'gold', 1.4) + line('M 0 -56 v 7', 2.4) + line(stud, 5) + line(stud, 2.6, 1, 'stone'), 296, 770, 1.3);
  let coin = ''; for (const [x, c] of [[196, 6], [218, 9], [240, 4]] as Pt[]) for (let i = 0; i < c; i++) coin += `M ${x - 10} ${778 - i * 5} h 20 v -5 h -20 Z `;
  o += man({ cloth: v.turn ? 'toga2' : 'edge', arm: 'out', head: v.turn ? 'bare' : 'bald', beard: true }, 330, 862, true) + tablet(244, 700, 1.4) + ownSit({ border: v.border, arm: 'out', beard: bearded(v) }, 82, 886, false, 2.5);
  return o + CUT + table(120, 894, 240, 116) + drawn(coin, 'marble', 1) + drawn(poly([140, 778], [186, 778], [180, 768], [148, 768]), 'toga', 1.3) + big(sack(0, 0, 1), 284, 780, 1.1) + (v.night ? line('M 336 778 V 724', 4) + drawn('M 322 724 h 30 l -6 10 h -18 Z', 'gold', 1.3) + flame(336, 724, 1.1) + shine(336, 708, 24, 56) : big(sack(0, 0, 1, 'edge'), 330, 780, 0.9));
};
const kitchen: Draw = (v) => {
  let o = room('edge') + windowAt(40, 400, 84, 90, v) + line('M -10 356 H 410', 9) + line('M -10 356 H 410', 5, 1, 'roof');
  o += big(line('M -90 0 V 12 M -44 0 V 10 M 4 0 V 12 M 44 0 V 8 M 84 0 V 8', 1.8) + drawn('M -94 12 C -100 26 -100 44 -94 58 L -96 70 L -90 62 L -84 70 L -86 58 C -80 44 -80 26 -86 12 Z', 'edge', 1.3) + drawn('M -44 10 C -56 22 -56 42 -44 52 C -32 42 -32 22 -44 10 Z M -44 50 l -4 12 h 8 Z', 'roof', 1.3) + drawn('M 0 10 h 8 l 2 12 C 24 32 20 60 4 62 C -12 60 -16 32 -2 22 Z', 'red', 1.4) + [44, 84].map((x) => drawn([0, 1, 2, 3, 4].map((i) => `M ${x + (i % 2 ? 5 : -5)} ${14 + i * 9} a 6 6 0 1 0 .1 0 Z`).join(' '), x === 44 ? 'gold' : 'toga2', 1.1)).join(''), 220, 358, 1.7);
  // the raised hearth
  o += drawn(rect(176, 600, 240, 150), 'wall', 1.8) + hatch(rect(176, 600, 240, 150), 'brick', 0.8) + drawn(rect(166, 588, 260, 15), 'stone', 1.6) + drawn('M 210 750 V 690 a 40 34 0 0 1 80 0 V 750 Z M 320 750 V 690 a 40 34 0 0 1 80 0 V 750 Z', 'hole', 1.6);
  for (const [x, k] of [[236, 1.5], [340, 1.8]] as Pt[]) o += big(drawn('M -24 0 C -20 -8 -12 -4 -8 -10 C -2 -4 6 -12 10 -5 C 16 -9 22 -5 24 0 Z', 'sun', 1.1) + line('M -20 0 L -16 -18 M 20 0 L 16 -18 M -18 -18 H 18', 2.8) + drawn('M -16 -20 C -22 -34 -16 -44 -12 -46 H 12 C 16 -44 22 -34 16 -20 Z', 'near', 1.4) + drawn('M -14 -49 H 14 V -44 H -14 Z', 'edge', 1.2), x, 588, k) + smoke(x, 588 - 50 * k, 1.4);
  o += dame({ cloth: 'toga2', head: 'hair', arm: 'out' }, 296, 838) + child(372, 862, 'edge', true, 'out') + man({ cloth: 'toga2', arm: 'out', head: 'bald' }, 74, 846);
  // the table: a fish, greens, bread
  return o + CUT + table(60, 898, 260, 92, 'edge') + big(drawn('M -46 0 C -26 -14 14 -14 30 -3 L 46 -12 L 42 0 L 46 10 L 30 2 C 14 9 -26 10 -46 0 Z', 'stone', 1.3) + line('M -35 -2 h 2 M -20 -8 q 6 7 0 14 M -6 -8 q 5 7 0 14 M 8 -7 q 4 6 0 12', 1.2), 144, 796, 1.3) + drawn('M 214 804 a 22 15 0 0 1 44 0 Z M 264 804 a 20 14 0 0 1 40 0 Z', 'gold', 1.3) + (v.night ? light(26, 880, 240) : '');
};
const chamber: Draw = (v) => {
  let o = room('red') + panel(24, 400, 108, 130, v.turn ? 'gold' : 'roof', dame({ cloth: 'toga', arm: v.turn ? 'up' : 'out' }, 78, 514, false, 0.9)) + panel(152, 400, 96, 130, v.turn ? 'gold' : 'roof', dame({ cloth: 'toga2', arm: v.turn ? 'out' : 'up' }, 200, 514, true, 0.9)) + windowAt(286, 404, 70, 96, v) + (v.night ? '' : fill('M 288 502 L 150 840 H 330 L 354 502 Z', 'glint', ' opacity=".28"'));
  o += light(26, 800, 230);
  o += big(line('M -132 0 V 14 M 132 0 V 14', 8) + drawn('M -140 0 V -100 C -140 -114 -114 -112 -112 -98 V -42 H 118 C 120 -62 140 -62 140 -46 V 0 Z', 'roof', 1.9) + line('M -132 -12 H 132', 2, 1, 'gold') + drawn('M -110 -40 C -114 -62 -88 -70 -62 -64 C -42 -60 -44 -44 -50 -38 Z', 'marble', 1.5) + drawn('M -62 -38 C -48 -54 2 -50 42 -50 C 92 -52 118 -50 120 -42 L 124 -16 C 98 -8 78 -20 48 -12 C 8 -4 -22 -20 -52 -10 Z', 'toga2', 1.7) + line('M -18 -48 C -14 -34 -20 -22 -16 -11 M 36 -50 C 44 -36 36 -22 40 -14 M 80 -51 C 88 -36 80 -24 84 -15', 1.1, 0.7), 190, 826, 1.42);
  return o + CUT + ownSit({ cloth: 'toga', arm: 'down', beard: bearded(v) }, 176, 874, false, 2.45) + dame({ cloth: v.turn ? 'toga2' : 'red', head: 'hair', arm: 'out' }, 324, 880, true);
};
const summer: Draw = (v) => {
  let o = sky(v, 580, 1) + cypress([[36, 640, 5], [90, 642, 4], [368, 640, 5.4]]) + drawn(rect(-10, 600, 420, 90), 'wall', 1.6) + hatch(rect(-10, 600, 420, 90), 'h1', 0.6) + drawn(rect(-10, 590, 420, 12), 'marble', 1.4) + slabs(688) + pillar(40, 706, 30, 380) + pillar(360, 706, 30, 380);
  o += line('M -10 322 H 410 M -10 304 H 410', 10) + line('M -10 322 H 410 M -10 304 H 410', 6, 1, 'roof') + line('M 20 280 V 336 M 90 280 V 336 M 160 280 V 336 M 230 280 V 336 M 300 280 V 336 M 370 280 V 336', 8) + line('M 20 280 V 336 M 90 280 V 336 M 160 280 V 336 M 230 280 V 336 M 300 280 V 336 M 370 280 V 336', 4.4, 1, 'roof') + (v.season === 'winter' ? line('M 40 420 C 60 340 140 330 200 336 S 330 330 360 430', 4.4, 1, 'near') : leafy(-10, 410, 322, 17, v.season === 'autumn' ? 'roof' : 'leaf', 40) + leafy(-10, 410, 340, 9, v.season === 'autumn' ? 'roof' : 'leaf', 34));
  for (const x of [128, 272]) o += line(`M ${x} 336 V 452`, 1.8) + drawn(`M ${x - 18} 452 h 36 l -8 14 h -20 Z`, 'gold', 1.4) + flame(x, 452, 1.2) + shine(x, 436, 20, 50);
  o += hand(206, 752, 'edge') + diner(92, 776, 1.35, v.turn ? 'edge' : 'toga2', false) + diner(308, 776, 1.35, v.turn ? 'red' : 'roof', true, !!v.turn);
  o += drawn('M 100 806 a 100 20 0 1 0 200 0 a 100 20 0 1 0 -200 0 Z', 'marble', 1.7) + drawn('M 100 806 V 826 a 100 20 0 0 0 200 0 V 806 a 100 20 0 0 1 -200 0 Z', 'marble', 1.5) + drawn('M 116 806 a 84 14 0 1 0 168 0 a 84 14 0 1 0 -168 0 Z', 'water', 1.2) + drawn('M 150 802 c 2 -10 36 -10 38 0 l -6 7 h -26 Z M 212 806 c 2 -10 40 -10 42 0 l -6 7 h -30 Z', 'gold', 1.3);
  return o + CUT + diner(310, 892, 1.9, v.turn ? 'toga2' : 'red', true, !v.turn);
};
const doorstep: Draw = (v) => {
  let o = drawn(rect(-10, -10, 420, 720), 'wall', 1.6) + hatch(rect(-10, -10, 420, 720), 'brick', 0.35) + fill(rect(-10, 610, 420, 100), 'roof', ' opacity=".6"') + line('M 0 610 H 400 M 0 602 H 400', 1.5) + slabs(716) + drawn(rect(-10, 700, 420, 18), 'marble', 1.5);
  o += drawn(`${rect(10, 300, 40, 60)} ${rect(350, 300, 40, 60)}`, v.night ? 'lamp' : 'hole', 1.5) + line('M 10 330 h 40 M 30 300 v 60 M 350 330 h 40 M 370 300 v 60', 2.2);
  o += drawn(rect(116, 400, 168, 300), 'hole', 1.8) + (v.night ? fill(rect(200, 402, 82, 296), 'lamp', ' opacity=".45"') : '') + drawn(rect(116, 400, 84, 300), 'roof', 1.8) + line('M 128 416 H 188 V 536 H 128 Z M 128 556 H 188 V 686 H 128 Z', 2.2) + line('M 158 420 V 534 M 158 560 V 684', 1.1, 0.7); let stud = ''; for (const y of [426, 526, 566, 676]) for (const x of [136, 150, 166, 180]) stud += `M ${x} ${y} h .1 `; o += line(stud, 5.4, 1, 'gold') + drawn('M 184 540 a 10 10 0 1 0 .1 0 Z', 'gold', 1.5) + drawn('M 284 400 L 322 420 V 722 L 284 700 Z', 'roof', 1.7);
  o += pillar(92, 706, 34, 330) + pillar(330, 706, 34, 330) + drawn(rect(52, 362, 318, 18), 'marble', 1.6) + drawn(poly([44, 362], [211, 290], [378, 362]), 'marble', 1.7) + hatch(poly([90, 356], [211, 304], [332, 356]), 'h1');
  // the porter with his staff; the dog on his chain; the caller
  o += CUT + line('M 280 746 V 560', 5) + line('M 280 746 V 560', 2.8, 1, 'roof') + hand(254, 752, 'red', true, 1.95);
  o += big(drawn('M -24 -16 C -18 -26 2 -24 12 -26 L 18 -36 L 22 -34 L 24 -38 L 28 -32 L 38 -28 L 36 -23 L 26 -22 C 22 -14 20 -12 18 -10 L 18 0 H 13 L 12 -9 L -12 -9 L -14 0 H -19 L -19 -9 C -24 -10 -26 -12 -24 -16 Z', 'near', 1.3) + line('M -24 -16 C -32 -20 -34 -26 -32 -32', 3, 1, 'near') + line('M 28 -30 h 1', 1.6, 1, 'glint') + line('M 14 -24 L 22 -18', 2.4, 1, 'red'), 346, 850, 1.9, true) + line('M 318 806 C 316 780 330 760 344 700', 2.2);
  return o + (v.turn ? child(56, 868, 'toga2') + man({ cloth: 'edge', arm: 'out', head: 'covered', beard: true }, 132, 880) : man({ cloth: v.night ? 'edge' : 'toga2', arm: 'out', head: v.night ? 'covered' : 'bare' }, 118, 880)) + (v.night ? line('M 60 470 h -32 v 16', 4) + drawn('M 12 486 h 32 l -7 14 h -18 Z', 'gold', 1.4) + flame(28, 486, 1.4) + shine(28, 468, 24, 64) : '');
};

// ————— the city —————
const street: Draw = (v) => {
  const r = series(29); let o = sky(v, 600) + capitol(196, 640, 0.62) + F.g(row(80, 330, 0, 41, 34, 60), 'translate(0 668)');
  o += F.g(flats(0, 0, 110, 9, 'toga2', v.night, r), 'translate(-70 742) scale(1.75)') + F.g(flats(0, 0, 96, 8, 'wall', v.night, r), 'translate(276 742) scale(1.75)') + line('M 118 440 C 170 470 230 470 280 446', 1.8) + drawn('M 146 454 l 30 9 v 34 l -30 -8 Z', 'toga', 1.3) + drawn('M 190 465 h 26 v 28 h -26 Z', 'red', 1.3) + drawn('M 228 464 l 24 -5 v 32 l -24 4 Z', 'toga2', 1.3) + slabs(736);
  o += man({ cloth: 'roof', arm: 'carry' }, 214, 748, true) + dame({ cloth: 'edge' }, 170, 756);
  o += drawn(rect(-20, 748, 116, 84), 'marble', 1.6) + drawn('M -6 748 a 18 8 0 1 1 36 0 Z M 44 748 a 18 8 0 1 1 36 0 Z', 'hole', 1.4) + drawn(poly([-20, 640], [92, 640], [120, 680], [-20, 680]), 'red', 1.6) + line('M 108 680 V 832', 3.4) + (v.night ? light(150, 800, 160) : '');
  return o + CUT + dame({ cloth: v.turn ? 'red' : 'toga2', arm: 'out' }, 326, 846, true) + child(272, 858, 'edge', true) + you(v, 160, 880, 'fold');
};
const forum: Draw = (v) => {
  let o = sky(v, 570) + capitol(210, 620, 1.15) + arcade(-60, 706, 170, 4, 150) + temple(246, 708, 190, 220, 5, 60) + slabs(704);
  o += drawn(rect(136, 560, 22, 146), 'marble', 1.5) + hatch(rect(148, 560, 10, 146), 'v') + drawn(rect(128, 548, 38, 13), 'marble', 1.4) + figure(147, 548, 0.62, 'gold');
  return o + CUT + man({ cloth: 'toga2', arm: 'fold' }, 210, 746) + man({ cloth: 'toga', arm: 'out' }, 252, 750, true) + dame({ cloth: 'edge' }, 54, 764) + man({ cloth: 'toga', arm: 'fold', head: 'bald' }, 356, 826, true) + man({ border: true, arm: 'out' }, 292, 872, true) + you(v, 112, 880, 'up');
};
const jurors = (v: PlaceView, y: number, x: number, count: number, step: number, flip: boolean, k: number): string => { let o = drawn(rect(flip ? x - step * count : x - 20, y - 26 * k, step * count + 20, 8 * k), 'roof', 1.4); for (let i = 0; i < count; i++) o += sit({ border: i % 3 === 0, head: i % 4 === 1 ? 'bald' : 'bare', arm: i === 2 ? 'out' : 'down', beard: bearded(v) && i % 2 === 0 }, x + (flip ? -i : i) * step, y, flip, k); return o; };
const court: Draw = (v) => {
  let o = sky(v, 560) + capitol(120, 620, 0.9) + temple(-40, 690, 150, 230, 4, 40) + arcade(230, 690, 200, 4, 180) + slabs(690);
  o += block(106, 700, 188, 62) + seatOfPower(200, 694, 1.8) + sit({ border: true, arm: 'out', beard: bearded(v) }, 192, 696, false, 1.5) + lictor(130, 694, false, 1.25) + lictor(272, 694, true, 1.25);
  o += jurors(v, 800, 262, 4, 46, false, 1.45) + jurors(v, 800, 138, 4, 46, true, 1.45);
  return o + CUT + own({ arm: 'up', beard: bearded(v) }, 104, 882) + man({ cloth: 'edge', arm: 'fold' }, 306, 880, true) + (v.turn ? child(238, 884, 'edge', true) : '');
};
const curia: Draw = (v) => {
  let o = room('gold', 220) + drawn(rect(132, 460, 136, 240), 'gold', 1.8) + drawn(`${rect(144, 474, 52, 226)} ${rect(204, 474, 52, 226)}`, 'roof', 1.5) + drawn(poly([110, 460], [200, 408], [290, 460]), 'marble', 1.6); let st = ''; for (let y = 494; y < 690; y += 28) for (const x of [160, 180, 220, 240]) st += `M ${x} ${y} h .1 `; o += line(st, 5, 1, 'gold') + pillar(92, 704, 28, 330) + pillar(308, 704, 28, 330) + windowAt(24, 330, 40, 80, v) + windowAt(336, 330, 40, 80, v);
  // the benches rise on either hand
  for (const s of [-1, 1]) for (let j = 2; j >= 0; j--) { const x = (t: number): number => 200 + s * (74 + j * 40 + t * 150), y = (t: number): number => 734 - j * 34 + t * 120; o += drawn(poly([x(0), y(0)], [x(1), y(1)], [x(1), y(1) + 60], [x(0), y(0) + 34]), j % 2 ? 'marble' : 'wall', 1.4); for (let i = 0; i < 4; i++) { const t = i / 4 + 0.04; o += sit({ border: (i + j) % 3 !== 1, arm: i === 2 && j === 1 ? 'out' : 'down', head: (i + j) % 4 === 1 ? 'bald' : 'bare', beard: bearded(v) && i % 3 !== 0 }, x(t), y(t) + 22, s > 0, 1 + t * 0.75); } }
  return o + CUT + own({ border: true, arm: 'up', beard: bearded(v) }, 180, 884) + man({ border: true, arm: 'fold', head: 'bald', beard: bearded(v) }, 262, 846, true);
};
const campus: Draw = (v) => {
  let o = sky(v, 570, 1) + capitol(280, 630, 0.8) + soil(630, v, 'hill', 5) + water(640, 662, 5) + drawn(rect(104, 660, 220, 34), 'wall', 1.6) + hatch(rect(104, 660, 220, 34), 'brick', 0.6) + drawn(rect(96, 652, 236, 10), 'marble', 1.4) + sit({ border: true, arm: 'out' }, 206, 656, false, 1.05) + lictor(166, 654, false, 1) + lictor(250, 654, true, 1) + F.g(F.banner(), 'translate(310 656) scale(1.05)');
  let rope = ''; for (let i = 0; i <= 3; i++) { const a = 110 + i * 70, b = -50 + i * 170; rope += `M ${a} 696 L ${b} 900 `; for (const t of [0.15, 0.45, 0.85]) rope += `M ${n(a + (b - a) * t)} ${n(696 + 204 * t)} v ${n(-18 - t * 40)} `; } o += line(rope, 2.6, 0.9);
  for (const [x, y, c, a, f] of [[148, 716, 'toga', 'fold', false], [214, 712, 'toga2', 'out', false], [284, 716, 'toga', 'fold', true], [210, 748, 'toga', 'fold', false], [130, 758, 'edge', 'fold', false], [308, 760, 'toga2', 'fold', true], [212, 800, 'toga2', 'fold', false], [336, 826, 'toga', 'fold', true]] as [number, number, string, 'fold', boolean][]) o += man({ cloth: c, arm: a }, x, y, f);
  return o + CUT + man({ cloth: 'toga', arm: 'out', head: 'bald' }, 244, 878, true) + you(v, 92, 882, 'up');
};
/** the altars are cold from 391; the sheet knows only the ten years it is in */
const cold = (v: PlaceView): boolean => v.year >= 390;
const ALTAR = (x: number, y: number, k: number, lit = true): string => (lit ? smoke(x, y - 60 * k, k * 1.3) : '') + big(drawn('M -46 0 V -42 H -52 V -52 H 52 V -42 H 46 V 0 Z', 'marble', 1.7) + hatch(rect(16, -42, 30, 42), 'h2') + (lit ? garland(-44, -36, 88, 9) : '') + (lit ? drawn('M -20 -52 C -30 -68 -14 -74 -14 -88 C -6 -82 -6 -74 -2 -70 C 2 -80 -2 -88 4 -98 C 8 -84 20 -76 16 -64 C 20 -66 22 -72 22 -76 C 28 -66 24 -56 18 -52 Z', 'sun', 1.2) : ''), x, y, k);
const templeAt: Draw = (v) => {
  let o = sky(v, 580) + F.g(row(-20, 420, 0, 81, 40, 46), 'translate(0 640)') + cypress([[22, 700, 6], [380, 700, 6.4]]) + temple(64, 712, 244, 330, 6, 60) + slabs(708);
  if (cold(v)) return o + ALTAR(192, 830, 1.5, false) + CUT + you(v, 306, 880, 'fold', true);
  o += ALTAR(192, 830, 1.5) + man({ border: true, arm: 'out', head: 'veil' }, 96, 866) + (v.turn ? man({ cloth: 'toga2', arm: 'pipe' }, 36, 810) : big(F.ox(), 346, 808, 1.8, true));
  return o + CUT + you(v, 306, 880, 'fold', true);
};
const steps: Draw = (v) => {
  let o = sky(v, 580, 1) + F.g(row(-20, 420, 0, 33, 44, 52), 'translate(0 640)') + slabs(730) + fill(rect(40, 260, 320, 390), 'hole') + drawn(rect(146, 430, 108, 220), 'door', 1.7) + line('M 200 430 V 650 M 156 446 H 190 V 530 H 156 Z M 210 446 H 244 V 530 H 210 Z M 156 550 H 190 V 638 H 156 Z M 210 550 H 244 V 638 H 210 Z', 1.8, 1, 'gold');
  o += drawn(rect(10, 226, 380, 36), 'marble', 1.7) + drawn(poly([-8, 226], [200, 96], [408, 226]), 'marble', 1.8) + drawn(poly([44, 216], [200, 122], [356, 216]), 'shade', 1.2) + hatch(poly([44, 216], [200, 122], [356, 216]), 'h2', 0.8);
  for (const x of [50, 118, 282, 350]) o += drawn(poly([x - 21, 276], [x + 21, 276], [x + 24, 642], [x - 24, 642]), 'marble', 1.7) + line([-13, -5, 4, 12].map((d) => `M ${x + d} 278 V 640`).join(' '), 1, 0.7) + hatch(poly([x + 5, 276], [x + 21, 276], [x + 24, 642], [x + 6, 642]), 'v') + drawn(rect(x - 28, 262, 56, 14), 'marble', 1.5) + drawn(rect(x - 30, 640, 60, 12), 'marble', 1.5);
  for (let i = 0; i < 7; i++) o += drawn(rect(16 - i * 9, 650 + i * 14, 368 + i * 18, 15), i % 2 ? 'wall' : 'marble', 1.3);
  if (cold(v)) return o + CUT + man({ cloth: 'toga2', arm: 'fold' }, 262, 672, true, 1.2) + dame({ cloth: 'toga' }, 110, 876) + you(v, 318, 880, 'fold', true);
  o += man({ cloth: 'toga2', arm: 'fold' }, 262, 672, true, 1.2) + ALTAR(196, 852, 1.35) + man({ border: true, arm: 'out', head: 'covered', beard: bearded(v) }, 104, 876) + child(38, 868, 'toga', false, 'out');
  return o + CUT + (v.turn ? dame({ cloth: 'red' }, 256, 846, true) : '') + you(v, 318, 880, 'fold', true);
};
const church: Draw = (v) => {
  let o = fill(rect(-5, -5, 410, 910), 'shade') + hatch(rect(0, 0, 400, 900), 'h2', 0.6) + drawn('M 90 690 V 420 C 90 250 310 250 310 420 V 690 Z', 'gold', 1.9) + line('M 104 690 V 424 C 104 270 296 270 296 424 V 690', 1.3, 0.8);
  o += line('M 200 340 V 480 M 154 366 L 246 452 M 246 366 L 154 452', 8) + line('M 200 340 V 480 M 154 366 L 246 452 M 246 366 L 154 452', 4, 1, 'red') + line('M 200 340 C 238 338 238 376 200 376', 5);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const t = i / 2; o += drawn(poly([200 + s * (130 + t * 50), 300 - t * 160], [200 + s * 230, 300 - t * 160 - 60], [200 + s * 230, 330 - t * 160], [200 + s * (130 + t * 50), 340 - t * 160]), 'wall', 1.4) + pillar(200 + s * (128 + t * 60), 700 + t * 50, 26 + t * 16, 380 + t * 190); }
  o += slabs(694) + block(136, 690, 128, 44) + drawn('M 130 684 H 270 V 716 C 250 708 236 720 214 712 C 190 720 170 708 150 716 C 142 718 136 710 130 716 Z', 'toga', 1.5) + drawn('M 190 684 v -9 c -9 -5 -9 -16 -8 -21 h 36 c 1 5 1 16 -8 21 v 9 Z', 'gold', 1.3) + light(86, 770, 170) + light(314, 770, 170);
  return o + CUT + man({ cloth: 'toga', arm: 'up', beard: true }, 200, 772) + man({ cloth: 'toga2', arm: 'fold' }, 262, 806, true) + dame({ cloth: 'edge' }, 330, 836, true) + dame({ cloth: 'toga2' }, 56, 828) + you({ ...v, border: false }, 128, 880, 'fold');
};
const baths: Draw = (v) => {
  let o = fill(rect(-5, -5, 410, 910), 'shade') + hatch(rect(0, 0, 400, 900), 'h1', 0.6) + drawn('M 20 690 V 400 a 180 180 0 0 1 360 0 V 690 Z', 'marble', 1.8) + drawn('M 60 480 V 400 a 140 140 0 0 1 280 0 V 480 Z', v.night ? 'hole' : 'low', 1.6) + line('M 144 480 V 272 M 256 480 V 272 M 60 400 H 340', 3.4) + drawn('M 156 690 V 584 a 44 40 0 0 1 88 0 V 690 Z', 'hole', 1.6) + pillar(24, 700, 40, 420, 'roof') + pillar(376, 700, 40, 420, 'roof') + figure(96, 640, 1, 'marble') + figure(304, 640, 1, 'marble') + slabs(692);
  // nobody goes in undressed here: they sit on the rim in their wraps, their feet in the water
  o += drawn('M 90 730 H 310 L 420 840 H -20 Z', 'marble', 1.8) + man({ cloth: 'marble', arm: 'fold' }, 180, 734, false, 1.35) + man({ cloth: 'toga2', arm: 'out', head: 'bald' }, 224, 734, true, 1.35) + sit({ cloth: 'marble', arm: 'out' }, 72, 786, false, 1.75) + sit({ cloth: 'toga2', arm: 'down', beard: true }, 330, 786, true, 1.75) + drawn('M 104 758 H 296 L 372 826 H 28 Z', 'water', 1.5) + line('M 130 776 q 20 -5 40 0 t 40 0 M 200 792 q 26 -5 52 0 t 52 0 M 80 806 q 26 -5 52 0 t 52 0', 1.2, 0.6);
  o += line('M 176 770 C 150 730 200 700 170 640 C 160 610 190 590 180 560 M 236 772 C 220 736 262 706 238 650 C 230 620 256 600 246 570', 8, 0.36, 'smoke');
  return o + CUT + own({ cloth: 'marble', arm: 'down' }, 310, 882, true) + hand(74, 884, 'edge') + drawn('M 88 742 h 50 v 12 h -50 Z M 88 730 h 50 v 12 h -50 Z', 'toga', 1.4);
};
const team = (x: number, y: number, k: number, coat: string, c: string): string => set(F.horse(coat), x + 104 * k, y - 10, k) + set(F.horse(coat), x + 86 * k, y, k) + set(line('M 6 -26 L 60 -40', 4) + drawn('M -26 -22 C -30 -44 -14 -50 14 -48 L 18 -22 Z', c, 1.7) + F.g(F.warrior({ helm: 'cap', shield: 'none', tunic: c, arm: 'none', stride: 0.3 }), 'translate(-4 -22) scale(.86)') + `<circle cx="-4" cy="-17" r="17" fill="none" stroke="var(--ts-ink)" stroke-width="5.4"/><circle cx="-4" cy="-17" r="17" fill="none" stroke="var(--ts-roof)" stroke-width="2.6"/>` + line('M -4 -34 V 0 M -21 -17 H 13', 1.8), x, y, k) + line(`M ${x + 14 * k} ${y - 74 * k} L ${x + 118 * k} ${y - 70 * k} M ${x + 14 * k} ${y - 70 * k} L ${x + 104 * k} ${y - 62 * k}`, 1.4);
const circus: Draw = (v) => {
  let o = sky(v, 420) + drawn(rect(-10, 390, 420, 290), 'wall', 1.6) + tiers(-10, 410, 424, 10, 24, 7) + drawn(rect(-10, 668, 420, 20), 'marble', 1.5) + fill(rect(-5, 688, 410, 220), 'sand') + line('M 0 688 H 400 M 20 846 q 60 -6 120 0 M 230 880 q 70 -6 140 0', 1.4, 0.6);
  o += drawn(rect(60, 716, 360, 24), 'marble', 1.6) + hatch(rect(60, 716, 360, 24), 'h1') + [0, 24, 48].map((d) => drawn(`M ${64 + d} 716 L ${76 + d} 620 L ${88 + d} 716 Z`, 'gold', 1.5)).join('') + (v.year > -10 ? drawn(poly([256, 716], [264, 520], [272, 500], [280, 520], [288, 716]), 'marble', 1.6) + hatch(poly([272, 500], [280, 520], [288, 716], [272, 716]), 'v') : drawn(rect(256, 620, 22, 96), 'marble', 1.5) + figure(267, 620, 0.7, 'gold')) + line('M 330 716 V 650 M 390 716 V 650', 5) + drawn(rect(318, 640, 90, 11), 'marble', 1.3) + drawn(Array.from({ length: 5 }, (_, i) => `M ${324 + i * 17} 640 q 3 -16 13 -13 q -3 4 -1 13 Z`).join(' '), 'gold', 1.1);
  return o + CUT + team(214, 772, 1.02, 'edge', 'leaf') + team(70, 876, 1.75, 'roof', 'red') + line('M 30 872 c -20 -14 -40 -4 -50 6 M 20 850 c -20 -12 -40 -4 -46 6 M 176 768 c -14 -10 -28 -4 -34 4', 4, 0.6, 'smoke');
};
const arena: Draw = (v) => {
  const wood = v.year < 80; let o = sky(v, 340, 1, false) + drawn('M -10 300 Q 200 350 410 300 V 700 Q 200 730 -10 700 Z', wood ? 'toga2' : 'wall', 1.6) + tiers(-10, 410, 344, 13, 25, 17, 22) + line('M 40 314 V 210 M 120 326 V 222 M 200 330 V 226 M 280 326 V 222 M 360 314 V 210', 4) + line('M -10 214 Q 200 250 410 214', 1.6, 0.8);
  o += drawn('M -10 668 Q 200 700 410 668 V 716 Q 200 748 -10 716 Z', wood ? 'roof' : 'marble', 1.7) + hatch('M -10 668 Q 200 700 410 668 V 716 Q 200 748 -10 716 Z', wood ? 'v' : 'h1', 0.7) + fill('M -10 716 Q 200 748 410 716 V 905 H -10 Z', 'sand') + line('M -10 716 Q 200 748 410 716', 1.7) + line('M 40 790 q 50 -5 100 0 M 250 830 q 60 -5 120 0 M 120 884 q 60 -5 120 0', 1.3, 0.5);
  o += drawn(rect(130, 590, 140, 118), 'marble', 1.7) + drawn(poly([116, 590], [142, 548], [258, 548], [284, 590]), 'red', 1.6) + sit({ border: true, arm: 'out' }, 194, 704, false, 1.1) + man({ cloth: 'toga2' }, 156, 704, false, 0.95) + man({ border: true }, 246, 704, true, 0.95) + drawn(rect(130, 676, 140, 34), 'marble', 1.5) + garland(136, 682, 62, 8) + garland(202, 682, 62, 8);
  return o + CUT + hand(340, 776, 'toga2', true) + set(F.warrior({ helm: 'crested', shield: 'scutum', paint: 'red', tunic: 'toga2', arm: 'sword', plume: 'red' }), 116, 878, 2.35) + set(F.warrior({ helm: 'bronze', shield: 'small', shieldNear: true, paint: 'gold', tunic: 'edge', arm: 'falx', plume: 'near' }), 290, 872, 2.3, true);
};
const theatre: Draw = (v) => {
  const stone = v.year >= -55, m = stone ? 'marble' : 'roof'; let o = sky(v, 300, 0, false) + drawn(rect(-10, 260, 420, 420), stone ? 'wall' : 'toga2', 1.7) + drawn(rect(-10, 244, 420, 18), m, 1.6) + line('M 0 466 H 400 M 0 476 H 400', 1.8) + drawn('M 146 680 V 556 a 54 46 0 0 1 108 0 V 680 Z', 'hole', 1.6) + drape(146, 520, 56, 680, 'red') + drape(254, 520, 56, 680, 'red', -1);
  for (const x of [28, 122, 278, 372]) o += pillar(x, 466, 22, 190, m) + pillar(x, 680, 28, 200, m); for (const x of [75, 200, 325]) o += drawn(`M ${x - 28} 462 V 356 a 28 26 0 0 1 56 0 V 462 Z`, 'shade', 1.4) + man({ cloth: 'marble', arm: 'fold' }, x, 460, false, 1.05);
  for (const x of [75, 325]) o += drawn(`M ${x - 22} 680 V 580 a 22 20 0 0 1 44 0 V 680 Z`, 'hole', 1.5);
  o += drawn(rect(-10, 680, 420, 100), 'roof', 1.7) + hatch(rect(-10, 712, 420, 68), 'v', 0.7) + line('M 0 712 H 400 M 0 720 H 400', 1.4);
  const actor = (x: number, c: string, arm: 'up' | 'out', flip: boolean): string => set(F.woman({ cloth: c, arm, head: 'long' }) + drawn('M -4 -84 C -8 -98 -4 -110 4 -110 C 11 -108 12 -96 10 -86 C 8 -80 0 -78 -4 -84 Z', 'glint', 1.4) + line('M 1 -98 h 3 M 6 -98 h 3', 1.8) + fill('M 1 -90 q 4 -4 8 0 q -1 5 -4 5 q -3 0 -4 -5 Z', 'hole'), x, 706, 1.75, flip);
  o += actor(120, 'red', 'up', false) + actor(262, 'leaf', 'out', true) + man({ cloth: 'toga2', arm: 'pipe' }, 344, 702, true, 1.4);
  return o + CUT + crowd(19, 862, 1.5, 84) + crowd(31, 930, 2.1, 118);
};
const pupils = (y: number, x: number, k: number): string => ['toga', 'edge', 'toga2'].map((c, i) => set(drawn('M -6 -42 C -10 -32 -9 -22 -9 -14 H 13 L 13 -10 H 17 L 16 -20 C 10 -26 8 -28 7 -30 C 8 -36 7 -40 5 -42 Z', c, 1.4) + F.limb([[12, -12], [13, -1]], 4, 'skin') + line('M -3 -36 C -2 -28 4 -24 10 -20', 0.9, 0.7) + F.limb([[2, -38], [8, -28], [15, -27]], 3.6, 'skin') + drawn(poly([12, -30], [24, -34], [27, -23], [15, -19]), 'gold', 1.2) + F.g(F.head('bare', false, 'red') + look(), 'translate(0 32) scale(.96)'), x + i * 27 * k, y, k, true)).join('');
const teacher = (x: number, y: number, k: number): string => big(line('M -26 0 L -34 -80', 7) + line('M -26 0 L -34 -80', 4.2, 1, 'roof') + drawn(rect(-34, -34, 62, 9), 'red', 1.4) + line('M 24 -26 V 0', 6), x, y, k) + sit({ cloth: 'toga2', arm: 'out', beard: true, head: 'bald' }, x, y, false, k) + big(line('M 28 -60 L 78 -76', 3) + line('M 28 -60 L 78 -76', 1.4, 1, 'roof'), x, y, k);
const school: Draw = (v) => {
  let o = sky(v, 580, 1) + F.g(row(-20, 420, 0, 71, 44, 60), 'translate(0 660)') + drawn(rect(-10, 430, 420, 280), 'wall', 1.6) + fill(rect(-10, 610, 420, 100), 'roof', ' opacity=".5"') + slabs(706) + drawn(poly([-20, 400], [30, 340], [380, 340], [420, 400], [420, 424], [-20, 424]), 'toga2', 1.7) + line('M 60 344 L 30 422 M 130 342 L 110 422 M 200 342 V 422 M 270 342 L 290 422 M 340 344 L 370 422', 1.2, 0.7) + line('M 16 424 V 800 M 386 424 V 800', 8) + line('M 16 424 V 800 M 386 424 V 800', 4.4, 1, 'roof');
  o += `<text x="200" y="506" text-anchor="middle" font-family="var(--head)" font-size="30" fill="var(--ts-red)" textLength="290" lengthAdjust="spacing">ABCDEFG</text><text x="200" y="548" text-anchor="middle" font-family="var(--head)" font-size="30" fill="var(--ts-red)" textLength="260" lengthAdjust="spacing">HIKLMN</text>`;
  return o + CUT + man({ cloth: 'edge', arm: 'fold', beard: true }, 344, 790, true) + bench(196, 866, 180, 46) + pupils(866, 236, 1.9) + teacher(92, 884, 2.35);
};
const portico: Draw = (v) => {
  let o = sky(v, 580) + F.g(row(-20, 420, 0, 66, 44, 62), 'translate(0 650)') + (v.land === 'north' ? '' : temple(230, 664, 140, 150, 6, 40)) + slabs(660) + drawn(rect(-10, 330, 420, 30), 'marble', 1.6) + drawn(rect(-10, 280, 420, 52), 'roof', 1.5) + hatch(rect(-10, 280, 420, 52), 'tile') + man({ cloth: 'toga2', arm: 'fold' }, 300, 690, true) + dame({ cloth: 'edge' }, 336, 694, true);
  o += drawn('M 26 372 C 90 400 150 392 214 376 L 208 640 C 150 652 90 636 30 646 Z', 'toga2', 1.6) + line('M 66 388 C 74 470 62 560 70 638 M 114 392 C 124 470 110 560 118 640 M 164 388 C 174 470 158 560 166 644', 1.2, 0.6);
  for (const x of [20, 220, 384]) o += drawn(poly([x - 18, 374], [x + 18, 374], [x + 21, 740], [x - 21, 740]), 'marble', 1.7) + line([-10, -2, 6].map((d) => `M ${x + d} 376 V 738`).join(' '), 1, 0.7) + hatch(poly([x + 4, 374], [x + 18, 374], [x + 21, 740], [x + 5, 740]), 'v') + drawn(rect(x - 26, 360, 52, 15), 'marble', 1.5) + drawn(rect(x - 28, 738, 56, 12), 'marble', 1.5);
  return o + CUT + man({ cloth: v.turn ? 'toga' : 'edge', arm: 'fold', beard: true }, 304, 800, true) + bench(196, 868, 180, 46) + pupils(868, 236, 1.9) + teacher(90, 886, 2.35);
};
const tavern: Draw = (v) => {
  let o = room('red') + drawn(rect(262, 410, 124, 290), v.night ? 'hole' : 'low', 1.6) + (v.night ? '' : F.g(flats(0, 0, 90, 6, 'wall', false, series(9)), 'translate(276 700) scale(1.1)')) + drawn(rect(248, 396, 152, 16), 'roof', 1.5) + drawn('M 262 412 h 54 c -10 90 -32 150 -48 200 h -6 Z', 'edge', 1.4);
  o += line('M -10 330 H 410', 9) + line('M -10 330 H 410', 5, 1, 'roof') + drawn(rect(-10, 450, 230, 11), 'roof', 1.4) + drawn(rect(-10, 530, 230, 11), 'roof', 1.4); for (const [y, c] of [[450, 'roof'], [530, 'gold']] as [number, string][]) for (let i = 0; i < 5; i++) o += i % 3 === 2 ? jar(22 + i * 44, y, 1, c) : drawn(`M ${10 + i * 44} ${y} c -7 -10 -6 -21 0 -25 h 24 c 6 4 7 15 0 25 Z`, c, 1.3);
  o += line('M 232 334 V 372', 2) + drawn('M 222 372 h 20 l 4 20 C 268 408 262 448 232 452 C 202 448 196 408 218 392 Z', 'red', 1.5);
  o += dame({ cloth: 'edge', head: 'hair', arm: 'out' }, 96, 772, false, 1.75) + drawn(poly([-20, 700], [190, 700], [216, 724], [-20, 724]), 'marble', 1.7) + drawn(rect(-20, 724, 236, 90), 'wall', 1.7) + drawn(`${rect(0, 740, 88, 58)} ${rect(106, 740, 88, 58)}`, 'red', 1.3) + drawn('M 10 712 a 30 8 0 1 0 60 0 a 30 8 0 1 0 -60 0 Z M 110 712 a 30 8 0 1 0 60 0 a 30 8 0 1 0 -60 0 Z', 'hole', 1.4);
  o += man({ cloth: v.turn ? 'toga2' : 'edge', arm: 'fold' }, 258, 790, true) + big(stoolAt(0, 0, 1), 72, 886, 2.1) + sit({ cloth: v.turn ? 'edge' : 'roof', arm: 'out', beard: true }, 72, 886, false, 2.3) + big(stoolAt(0, 0, 1), 340, 886, 2.1) + sit({ cloth: 'toga2', arm: 'out', head: 'bald' }, 342, 886, true, 2.3);
  return o + CUT + table(122, 894, 170, 82, 'edge') + jar(206, 814, 1.2) + drawn('M 148 812 c -6 -9 -6 -20 0 -24 h 18 c 6 4 6 15 0 24 Z M 246 812 c -6 -9 -6 -20 0 -24 h 18 c 6 4 6 15 0 24 Z', 'roof', 1.4) + drawn('M 176 812 v -10 h 10 v 10 Z M 226 812 v -10 h 10 v 10 Z', 'marble', 1.2) + (v.night ? light(236, 800, 210) : '');
};
const wedding: Draw = (v) => {
  let o = sky(v, 600) + F.g(row(-20, 420, 0, 83, 50, 80), 'translate(0 680)') + drawn(rect(224, 440, 200, 280), 'wall', 1.7) + tiled(224, 440, 200, 50) + drawn(rect(286, 520, 84, 200), 'lamp', 1.7) + pillar(272, 724, 24, 220) + pillar(386, 724, 24, 220) + garland(262, 500, 130, 14) + garland(-10, 520, 120) + garland(110, 520, 116) + slabs(716);
  o += you(v, 330, 776, 'out', true, 2) + man({ cloth: 'toga2', arm: 'pipe' }, 60, 770) + dame({ cloth: 'red', arm: 'fold' }, 116, 780) + torch(228, 700, 1.4) + torch(34, 700, 1.4);
  const bride = F.woman({ cloth: 'toga', arm: 'fold' }).replace(/(M 6 -95 [^"]*" fill="var\(--ts-)toga2/, '$1sun') + drawn('M 5 -97 C 4 -104 -3 -106 -7 -102 C -13 -96 -13 -78 -18 -46 L -4 -44 C -5 -66 -2 -84 2 -93 Z', 'sun', 1.5) + line('M -8 -98 C -11 -84 -12 -66 -13 -50 M -4 -96 C -6 -82 -7 -64 -8 -48', 1, 0.7) + line('M -4 -102 C 0 -104 4 -102 6 -98', 3.2, 1, 'leaf') + look();
  return o + CUT + set(bride, 170, 872, 2.4) + child(84, 880, 'toga', false, 'up') + torch(126, 742, 1.2) + child(262, 878, 'toga', false, 'up') + torch(302, 742, 1.2);
};
const rostra: Draw = (v) => {
  let o = sky(v, 570) + capitol(250, 620, 1) + F.g(row(-20, 420, 0, 72, 44, 60), 'translate(0 670)') + temple(-40, 684, 130, 210, 5, 40) + slabs(680);
  let p = drawn(poly([70, 660], [360, 660], [384, 682], [48, 682]), 'marble', 1.7) + drawn(rect(48, 682, 336, 104), 'stone', 1.8) + hatch(rect(48, 682, 336, 104), 'brick', 0.6);
  for (let i = 0; i < 4; i++) p += big(drawn('M 0 -14 C 14 -18 22 -12 40 -16 L 30 -7 L 42 -4 L 28 0 L 38 6 C 22 8 12 6 0 12 Z', 'gold', 1.5) + line('M 4 -8 H 26 M 4 4 H 24', 1, 0.8), 70 + i * 78, 726, 1.35);
  p += man({ border: true, arm: 'fold', head: 'bald' }, 104, 672, false, 1.55) + sit({ border: true }, 318, 676, true, 1.6) + lictor(364, 672, true, 1.55) + man({ border: true, arm: v.turn ? 'out' : 'up', beard: bearded(v) }, 206, 676, false, 1.72);
  return o + F.g(p, 'translate(0 30)') + CUT + crowd(v.turn ? 23 : 5, 838, 1.45, 78) + crowd(v.turn ? 7 : 13, 916, 2.1, 112);
};
const basilica: Draw = (v) => {
  let o = fill(rect(-5, -5, 410, 910), 'shade') + hatch(rect(0, 0, 400, 900), 'h1', 0.6) + drawn(rect(98, 260, 204, 430), 'wall', 1.6) + drawn('M 98 260 L 200 190 L 302 260 Z', 'roof', 1.5) + drawn('M 150 640 V 480 a 50 46 0 0 1 100 0 V 640 Z', 'hole', 1.6) + figure(200, 600, 1.05) + drawn('M 116 380 V 330 a 20 18 0 0 1 40 0 V 380 Z M 244 380 V 330 a 20 18 0 0 1 40 0 V 380 Z', 'low', 1.4);
  for (const s of [-1, 1]) for (let i = 2; i >= 0; i--) { const t = (2 - i) / 2, x = 200 + s * (112 + t * 78), y = 694 + t * 46, h = 300 + t * 160; o += drawn(poly([x, y - h], [200 + s * 230, y - h - 70], [200 + s * 230, y - h - 40], [x, y - h + 18]), 'marble', 1.3) + pillar(x, y, 26 + t * 16, h); }
  o += slabs(690) + block(100, 702, 200, 48) + seatOfPower(200, 696, 1.8) + sit({ border: true, arm: 'out', beard: bearded(v) }, 192, 698, false, 1.5) + lictor(126, 696, false, 1.25) + lictor(276, 696, true, 1.25) + jurors(v, 806, 268, 4, 46, false, 1.45) + jurors(v, 806, 134, 4, 46, true, 1.45);
  return o + CUT + own({ arm: 'up', cloth: 'toga', beard: bearded(v) }, 98, 882) + (v.turn ? dame({ cloth: 'edge' }, 312, 878, true) : man({ cloth: 'edge', arm: 'fold' }, 312, 880, true)) + man({ cloth: 'toga2', arm: 'out' }, 246, 836, true);
};
const comitium: Draw = (v) => {
  const s = (x: number, y: number, i: number, flip = false): string => man({ border: true, arm: (['fold', 'out', 'down', 'up'] as const)[(i + (v.turn ?? 0)) % 4], head: i % 4 === 1 ? 'bald' : 'bare', beard: bearded(v) && i % 3 !== 0 }, x, y, flip);
  let o = sky(v, 580, 1) + F.g(row(-20, 420, 0, 91, 44, 56), 'translate(0 670)') + drawn(rect(66, 400, 268, 290), 'wall', 1.8) + line(Array.from({ length: 13 }, (_, i) => `M 66 ${420 + i * 21} H 334`).join(' '), 0.9, 0.45) + hatch(rect(272, 400, 62, 290), 'h2', 0.8) + drawn(poly([48, 400], [200, 296], [352, 400]), 'marble', 1.8) + drawn(poly([92, 390], [200, 316], [308, 390]), 'shade', 1.3) + drawn('M 92 500 V 456 a 18 17 0 0 1 36 0 V 500 Z M 272 500 V 456 a 18 17 0 0 1 36 0 V 500 Z M 180 460 V 436 a 20 17 0 0 1 40 0 V 460 Z', 'hole', 1.5) + drawn(rect(144, 494, 112, 196), 'gold', 1.8) + drawn(`${rect(154, 504, 42, 186)} ${rect(204, 504, 42, 186)}`, 'roof', 1.5); let st = ''; for (let y = 524; y < 684; y += 26) for (const x of [166, 184, 216, 234]) st += `M ${x} ${y} h .1 `; o += line(st, 4.6, 1, 'gold') + slabs(716);
  for (let i = 0; i < 4; i++) o += drawn(rect(104 - i * 22, 686 + i * 14, 192 + i * 44, 15), i % 2 ? 'wall' : 'marble', 1.3);
  return o + CUT + s(180, 722, 0) + s(222, 720, 1, true) + lictor(66, 756) + lictor(338, 756, true) + s(40, 816, 3) + s(350, 830, 2, true) + s(286, 876, 4, true) + you(v, 118, 882, 'out');
};
const cloakroom: Draw = (v) => {
  let o = fill(rect(-5, -5, 410, 910), 'shade') + hatch(rect(0, 0, 400, 900), 'h1', 0.6) + drawn('M -10 700 V 400 C 60 170 340 170 410 400 V 700 Z', 'marble', 1.8) + line('M 60 396 Q 110 260 170 212 M 340 396 Q 290 260 230 212 M 200 396 V 208', 1.5, 0.6) + drawn('M 158 392 a 42 42 0 1 1 84 0 Z', v.night ? 'hole' : 'low', 1.6);
  const r = series(v.turn ? 47 : 21); o += drawn(rect(-10, 398, 420, 10), 'marble', 1.4); for (let i = 0; i < 5; i++) { const x = 6 + i * 80; o += drawn(rect(x, 410, 66, 74), 'hole', 1.5); if (i === 2) { o += sitMask(x + 33, 474); continue; } const c = ['toga', 'red', 'toga2', 'gold', 'roof'][Math.floor(r() * 5)]; o += i % 2 ? drawn(`M ${x + 18} 410 q 15 9 30 0 l 6 64 q -21 10 -42 0 Z`, c, 1.4) + line(`M ${x + 28} 418 l -4 54 M ${x + 39} 418 l 3 56`, 1.1, 0.7) : drawn(`M ${x + 8} 484 v -20 q 25 -11 50 0 v 20 Z`, c, 1.4) + drawn(`M ${x + 14} 462 v -15 q 19 -9 38 0 v 15 q -19 -10 -38 0 Z`, 'toga2', 1.2); } o += drawn(rect(-10, 484, 420, 14), 'marble', 1.5);
  o += drawn('M 118 700 V 590 a 82 66 0 0 1 164 0 V 700 Z', 'hole', 1.7) + drawn('M 122 700 V 664 H 278 V 700 Z', 'water', 1.4) + line('M 140 676 q 18 -4 36 0 t 36 0 t 36 0 M 160 690 q 18 -4 36 0 t 36 0', 1.1, 0.6) + line('M 164 664 C 146 634 186 616 168 570 M 224 664 C 210 632 250 616 230 560', 7, 0.4, 'smoke') + slabs(698) + drawn(rect(-10, 730, 120, 14), 'marble', 1.6) + drawn(rect(-10, 744, 116, 34), 'marble', 1.5) + drawn(rect(290, 730, 120, 14), 'marble', 1.6) + drawn(rect(294, 744, 116, 34), 'marble', 1.5);
  return o + CUT + sit({ cloth: 'marble', arm: 'down', head: 'bald' }, 52, 782, false, 1.75) + sit({ cloth: 'toga2', arm: 'out', beard: bearded(v) }, 348, 782, true, 1.75) + own({ cloth: 'marble', arm: v.turn ? 'up' : 'fold' }, 118, 882) + hand(300, 878, 'edge', true) + drawn('M 196 742 h 74 v 14 h -74 Z M 196 728 h 74 v 14 h -74 Z', 'toga', 1.4);
};
const sitMask = (x: number, y: number): string => jar(x - 14, y, 1.1) + jar(x + 14, y, 1);
const runner = (x: number, y: number, c: string): string => set(F.warrior({ helm: 'hair', shield: 'none', tunic: 'toga2', arm: 'none', stride: 1.35, boots: 'skin' }) + drawn('M -8 -79 C -12 -68 -11 -56 -11 -46 L -14 -30 L -8 -34 L -3 -27 L 2 -33 L 8 -27 L 13 -32 L 9 -48 C 10 -56 9 -62 5 -68 Z', c, 1.4) + line('M -6 -70 l -2 6 M 0 -64 l -2 6 M -7 -54 l -2 6 M 2 -52 l -1 6 M -3 -44 l -2 6 M 6 -42 l 0 6', 1.2, 0.8) + F.limb([[4, -73], [15, -78], [21, -90]], 4.8, 'skin') + line('M 21 -92 C 32 -110 38 -90 50 -104 M 21 -92 C 30 -100 40 -84 48 -92', 2.6, 1, 'near') + line('M -5 -96 C 0 -99 5 -98 7 -96', 2.6, 1, 'leaf') + look(), x, y, at(y));
const runners: Draw = (v) => {
  const r = series(18); let o = sky(v, 580) + drawn('M -10 690 C 40 560 120 500 220 492 L 420 488 V 690 Z', 'hill', 1.5) + hatch('M -10 690 C 40 560 120 500 220 492 L 420 488 V 690 Z', 'h1', 0.8) + F.g(row(110, 420, 0, 24, 40, 40), 'translate(0 560)') + drawn('M 224 692 C 228 610 330 604 338 692 Z', 'hole', 1.7) + cypress([[206, 696, 3.4], [364, 696, 3.6]]) + F.g(house(0, 0, 100, 130, r).still, 'translate(10 700) scale(1.3)') + slabs(696);
  return o + CUT + dame({ cloth: 'red', arm: 'out' }, 60, 770) + man({ cloth: 'toga2', arm: 'fold' }, 20, 776) + dame({ cloth: 'toga2', arm: 'out' }, 350, 776, true) + you(v, 384, 826, 'fold', true) + runner(236, 806, 'edge') + runner(150, 878, 'near') + (v.turn ? runner(300, 868, 'edge') : '');
};

// ————— out of the city —————
const palace: Draw = (v) => {
  let o = fill(rect(-5, -5, 410, 910), 'shade') + hatch(rect(0, 0, 400, 900), 'h2', 0.6) + drawn('M 70 690 V 400 C 70 180 330 180 330 400 V 690 Z', 'gold', 1.9) + line('M 88 690 V 404 C 88 204 312 204 312 404 V 690 M 200 236 V 300 M 128 278 L 156 330 M 272 278 L 244 330', 1.4, 0.8) + pillar(40, 706, 42, 460) + pillar(360, 706, 42, 460, 'roof') + (v.land === 'east' || v.land === 'greek' ? drape(62, 250, 90, 690, 'red') + drape(338, 250, 90, 690, 'red', -1) : '') + slabs(692, 'marble');
  o += drawn(`${rect(104, 706, 192, 20)} ${rect(80, 726, 240, 20)} ${rect(56, 746, 288, 20)}`, 'wall', 1.6) + drawn('M 146 706 V 500 C 152 452 248 452 254 500 V 706 Z', 'gold', 1.8) + drawn('M 160 700 V 510 C 164 474 236 474 240 510 V 700 Z', 'red', 1.3) + sit({ cloth: 'red', arm: 'out', head: v.land === 'italy' && v.year < 270 ? 'laurel' : 'diadem', beard: bearded(v) || v.land === 'east' }, 190, 712, false, 2);
  return o + CUT + soldier(v, 48, 800) + soldier(v, 356, 800, true) + man({ border: v.land === 'italy', arm: 'fold' }, 300, 790, true) + man({ cloth: 'toga2' }, 288, 872, true) + you(v, 120, 884, 'out');
};
const folkOf = (v: PlaceView): Man => (v.land === 'north' ? { cloth: 'leaf', head: 'long', beard: true } : v.land === 'east' ? { cloth: 'toga2', head: 'covered', beard: true } : { cloth: 'toga2', head: 'bare', beard: v.land === 'greek' });
const hall: Draw = (v) => {
  let o = sky(v, 590, 1) + trees(v, [[24, 650, 1.8], [380, 650, 1.7]]) + drawn(rect(-10, 420, 420, 280), v.land === 'greek' ? 'hole' : 'wall', 1.6) + tiled(-10, 420, 420, 60); for (const x of [16, 100, 300, 384]) o += pillar(x, 704, 26, 270); o += slabs(700, v.land === 'east' ? 'sand' : 'stone');
  o += drawn(poly([50, 500], [100, 440], [300, 440], [350, 500], [338, 536], [62, 536]), 'red', 1.8) + line('M 130 444 L 104 532 M 200 444 V 532 M 270 444 L 296 532', 1.2, 0.7) + line('M 66 536 V 740 M 334 536 V 740', 8) + line('M 66 536 V 740 M 334 536 V 740', 4.4, 1, 'gold') + block(84, 722, 232, 50) + seatOfPower(202, 716, 2) + ownSit({ border: v.border, arm: 'out', beard: bearded(v) }, 192, 718, false, 1.85) + lictor(112, 716, false, 1.45, true) + F.g(F.eagle(), 'translate(302 716) scale(1.35)') + lictor(276, 716, true, 1.4, true);
  return o + CUT + soldier(v, 26, 826) + soldier(v, 380, 826, true) + dame({ cloth: 'edge' }, 338, 868, true) + man({ ...folkOf(v), cloth: 'edge', arm: 'fold' }, 78, 872) + man({ ...folkOf(v), arm: 'out' }, 136, 886) + man({ ...folkOf(v), arm: 'up' }, 268, 884, true);
};
const farm: Draw = (v) => {
  let o = sky(v, 580) + F.g(hills(120, 50, 41, v.season === 'winter' ? 'marble' : 'hill', 0.4), 'translate(-300 480)') + soil(620, v, 'far', 13) + drawn(rect(214, 560, 150, 90), 'wall', 1.6) + tiled(214, 560, 150, 40) + tower(346, 652, 60, 150) + drawn(`${rect(234, 590, 22, 24)} ${rect(290, 590, 22, 60)}`, 'hole', 1.3) + cypress([[196, 656, 3.6], [174, 658, 3]]) + soil(690, v, v.season === 'autumn' ? 'wall' : 'hill', 7);
  const r = series(12); if (v.season === 'summer') { let corn = ''; for (let i = 0; i < 240; i++) { const x = r() * 400, y = 700 + r() * 90; corn += `M ${n(x)} ${n(y)} q 2 -16 ${n(r() * 7 - 2)} -34 `; } o += fill(poly([-5, 676], [405, 676], [405, 792], [-5, 792]), 'gold', ' opacity=".55"') + line(corn, 2, 0.9, 'gold') + line(corn, 0.8, 0.6); }
  else { let stakes = '', leaves = ''; for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const x = -20 + i * (50 + j * 8), y = 712 + j * 34, k = 1.3 + j * 0.3; stakes += `M ${x} ${y} v ${n(-26 * k)} h ${50 + j * 8} M ${x + 14} ${n(y - 26 * k)} q -7 11 5 ${n(20 * k)} `; if (v.season !== 'winter') for (let q = 0; q < 3; q++) leaves += `M ${n(x - 8 + q * 13)} ${n(y - 16 * k - q * 4)} q 9 -13 19 0 q -9 11 -19 0 `; } o += line(stakes, 2) + (leaves ? drawn(leaves, v.season === 'autumn' ? 'roof' : 'leaf', 0.9) : ''); }
  o += big(F.ox(), 296, 820, 1.75, true) + (v.turn ? dame({ cloth: 'edge', arm: 'out' }, 60, 806) : big(bearer(0, 0, 1, 'edge'), 56, 808, 2));
  return o + CUT + man({ cloth: 'edge', arm: 'out', beard: true }, 270, 880, true) + tablet(180, 716, 1.4) + you(v, 126, 884, 'fold');
};
const road: Draw = (v) => {
  let o = sky(v, 580) + F.g(hills(136, 40, 23, v.land === 'east' ? 'sand' : v.season === 'winter' ? 'marble' : 'hill', 0.4), 'translate(-600 470)') + soil(606, v, 'far', 15) + drawn('M 226 606 C 206 650 150 740 -40 905 H 400 C 330 780 270 660 246 606 Z', 'stone', 1.7) + line('M 210 640 H 262 M 182 680 H 282 M 144 726 H 304 M 98 780 H 332 M 40 846 H 366 M 236 606 C 232 660 210 760 160 900 M 240 606 C 254 660 270 760 290 900', 1, 0.5);
  o += trees(v, [[168, 650, 1], [130, 680, 1.5], [70, 730, 2.4], [288, 648, 1], [330, 690, 1.7], [376, 750, 2.6]]) + drawn('M 338 820 V 724 a 20 20 0 0 1 40 0 V 820 Z', 'marble', 1.7) + hatch(rect(360, 726, 18, 94), 'h2') + line('M 346 746 h 20 M 346 760 h 20 M 346 774 h 12', 2.2, 0.8);
  return o + CUT + big(cart(0, 0, 1), 216, 716, 0.8) + (v.turn ? big(F.horse('roof'), 300, 868, 1.7, true) + hand(236, 872, 'edge', true) : big(F.horse('roof'), 62, 800, 1.25) + hand(306, 866, 'edge', true)) + you(v, 200, 884, 'fold');
};
const highway: Draw = (v) => {
  let o = sky(v, 580, 1) + F.g(hills(136, 40, 51, v.land === 'east' ? 'sand' : v.season === 'winter' ? 'marble' : 'hill', 0.4), 'translate(-500 470)') + soil(610, v, 'far', 23); if (v.land === 'italy' && v.year >= -144) { let a = ''; for (let i = 0; i < 9; i++) a += `M ${-6 + i * 48} 624 V 584 a 16 16 0 0 1 32 0 V 624 Z `; o += drawn(rect(-10, 548, 420, 76), 'far2', 1.2) + drawn(a, 'far', 1) + line('M 0 558 H 400', 1, 0.7); }
  o += drawn('M 400 620 C 330 640 120 720 -20 800 V 905 H 330 C 330 800 380 690 410 640 Z', 'stone', 1.7) + line('M 330 650 L 372 690 M 250 682 L 340 760 M 160 722 L 320 860 M 70 768 L 220 900', 1, 0.5) + trees(v, [[24, 720, 2.4], [90, 684, 1.6], [388, 800, 2.8]]) + drawn(rect(120, 600, 80, 86), 'wall', 1.6) + hatch(rect(166, 600, 34, 86), 'h2') + drawn(poly([110, 600], [160, 562], [210, 600]), 'marble', 1.6) + drawn(rect(146, 634, 28, 52), 'hole', 1.4);
  return o + CUT + big(cart(0, 0, 1), 236, 776, 1.25) + hand(118, 806, 'roof') + (v.turn ? man({ cloth: 'edge', arm: 'out', head: 'covered', beard: true }, 292, 876, true) : hand(300, 874, 'edge', true)) + you(v, 104, 884, 'out');
};
const harbour: Draw = (v) => {
  let o = sky(v, 560, 1) + water(560, 800, 71) + drawn(rect(-10, 548, 170, 30), 'stone', 1.5) + drawn(rect(46, 456, 60, 94), 'wall', 1.6) + drawn(rect(56, 396, 40, 60), 'marble', 1.5) + hatch(`${rect(84, 456, 22, 94)} ${rect(80, 396, 16, 60)}`, 'h2') + fill('M 76 394 c -14 -14 -3 -22 0 -36 c 9 14 17 23 0 36 Z', 'sun') + ship(330, 592, 0.8, 'toga2') + ship(244, 744, 1.9, 'red');
  o += drawn('M -10 780 H 410 V 905 H -10 Z', 'stone', 1.7) + line('M 0 800 H 400 M 0 840 H 400 M 60 780 L 40 900 M 170 780 L 160 900 M 280 780 L 290 900 M 370 780 L 390 900', 1, 0.5) + drawn('M 340 800 v -30 c 0 -14 32 -14 32 0 v 30 Z', 'stone', 1.6) + line('M 340 780 h 32', 2) + big(jar(0, 0, 1), 44, 870, 1.8) + big(jar(0, 0, 1), 76, 876, 1.8);
  return o + CUT + big(bearer(0, 0, 1, 'edge'), 306, 868, 2.2, true) + you(v, 160, 886, 'fold') + sack(222, 886, 1.7);
};
const ship_: Draw = (v) => {
  let o = sky(v, 540, 0, false) + water(540, 905, 83) + ship(66, 578, 0.62, 'toga2') + line('M 214 800 V 120 M 214 150 L -20 760 M 214 150 L 420 720', 3) + line('M 214 800 V 60', 17) + line('M 214 800 V 60', 11, 1, 'roof');
  const sail = 'M 30 250 C 130 270 310 270 400 246 C 440 330 436 450 398 540 C 300 508 150 508 34 544 C 66 450 66 340 30 250 Z'; o += drawn(sail, 'toga', 2) + hatch('M 290 266 C 340 264 380 256 400 246 C 440 330 436 450 398 540 C 360 526 320 520 290 518 Z', 'h1') + line('M 110 264 C 136 350 134 440 106 522 M 200 268 C 220 350 218 440 196 512 M 300 266 C 320 350 318 440 298 518 M 44 340 H 424 M 56 430 H 426', 1.3, 0.7) + line('M 20 246 H 410', 8) + line('M 20 246 H 410', 4.4, 1, 'roof');
  o += hand(330, 800, 'edge', true) + man({ cloth: 'toga2', arm: 'fold' }, 268, 816, true) + you(v, 128, 826, 'out', false, 2.4);
  o += drawn('M -20 760 C 40 800 300 806 420 750 V 905 H -20 Z', 'roof', 2.2) + line('M -10 806 C 80 836 320 836 410 794 M -10 846 C 90 872 320 872 410 836', 1.8, 0.8) + line('M -20 768 C 40 808 300 814 420 758', 5, 1, 'gold');
  let sh = ''; for (let x = 20; x < 400; x += 62) sh += `M ${x} ${n(812 + Math.sin(x / 130) * 6)} a 15 15 0 1 0 .1 0 Z `; return o + CUT + drawn(sh, 'red', 1.6) + line('M -10 892 q 40 -14 80 0 t 80 0 t 80 0 t 80 0 t 80 0', 3.4, 0.9, 'glint');
};
const north = (x: number, y: number, i: number, flip = false): string => set(F.warrior({ helm: i % 2 ? 'long' : 'knot', beard: true, shield: 'none', tunic: ['leaf', 'edge', 'roof'][i % 3], trousers: 'toga2', cloak: ['roof', 'near', 'leaf'][i % 3], arm: i === 2 ? 'stand' : 'none', stride: 0.6 }) + look(0, true), x, y, at(y), flip);
const hut = (x: number, y: number, w: number, h: number): string => { const t = poly([x - 16, y - h * 0.42], [x + w * 0.2, y - h], [x + w * 0.86, y - h], [x + w + 16, y - h * 0.42]); return drawn(rect(x, y - h * 0.44, w, h * 0.44), 'edge', 1.6) + hatch(rect(x, y - h * 0.44, w, h * 0.44), 'v', 0.7) + drawn(t, 'gold', 1.7) + hatch(t, 'tile', 0.9) + drawn(rect(x + w * 0.42, y - h * 0.38, w * 0.16, h * 0.38), 'hole', 1.3) + line(`M ${x + w * 0.5} ${y - h} c -12 -22 16 -32 0 -58`, 7, 0.45, 'smoke'); };
const stakes = (y: number, h: number, gap: [number, number]): string => { let d = ''; for (let x = -10; x < 410; x += 16) if (x < gap[0] || x > gap[1]) d += `M ${x} ${y} V ${y - h} l 6 -11 l 6 11 V ${y} Z `; return drawn(d, 'roof', 1.1); };
const town: Draw = (v) => {
  let o = sky(v, 580, v.land === 'greek' ? 1 : 0);
  if (v.land === 'north') {
    o += trees(v, [[20, 640, 2.6], [70, 646, 2], [350, 644, 2.6], [392, 650, 2.2]]) + soil(630, v, 'hill', 21) + hut(-30, 692, 190, 130) + hut(238, 688, 190, 136) + stakes(716, 52, [140, 246]) + drawn(`${rect(134, 560, 24, 160)} ${rect(248, 560, 24, 160)}`, 'roof', 1.7) + drawn(rect(116, 542, 174, 22), 'roof', 1.7) + soil(716, v, 'hill', 9);
    return o + CUT + dame({ cloth: 'red', head: 'long' }, 352, 790, true) + north(306, 860, 3, true) + soldier(v, 48, 800) + north(238, 880, 2, true) + you(v, 112, 884, 'out');
  }
  if (v.land === 'greek') {
    o += drawn('M 20 680 C 44 560 70 500 112 492 L 320 480 C 360 494 384 560 410 680 Z', 'hill', 1.6) + hatch('M 20 680 C 44 560 70 500 112 492 L 320 480 C 360 494 384 560 410 680 Z', 'h1', 0.9) + temple(130, 494, 140, 120, 6, 50) + F.g(row(-20, 420, 0, 53, 40, 44), 'translate(0 676)') + drawn(rect(-10, 590, 170, 130), 'hole', 1.5) + tiled(-10, 590, 170, 38); for (const x of [6, 54, 102, 150]) o += pillar(x, 722, 20, 126);
    o += slabs(718) + cypress([[208, 736, 4.2], [384, 742, 5]]) + figure(306, 760, 1.3, 'gold');
    return o + CUT + man({ cloth: 'edge', arm: 'fold', beard: true }, 356, 836, true) + dame({ cloth: 'red' }, 40, 796) + man({ cloth: 'toga2', arm: 'out', beard: true, head: 'bald' }, 288, 880, true) + you(v, 118, 884, 'fold');
  }
  if (v.land === 'east') {
    const b = (x: number, y: number, w: number, h: number, c: string): string => drawn(rect(x, y - h, w, h), c, 1.6) + hatch(rect(x + w * 0.7, y - h, w * 0.3, h), 'h2') + drawn(rect(x - 4, y - h - 10, w + 8, 11), c, 1.3) + drawn(`${rect(x + w * 0.16, y - h + 24, 14, 20)} ${rect(x + w * 0.5, y - h + 24, 14, 20)}`, 'hole', 1.2);
    o += b(-20, 690, 110, 170, 'sand') + b(324, 690, 110, 190, 'wall') + drawn(poly([84, 700], [104, 440], [176, 440], [184, 700]), 'wall', 1.8) + drawn(poly([232, 700], [240, 440], [312, 440], [334, 700]), 'wall', 1.8) + hatch(poly([144, 440], [176, 440], [184, 700], [144, 700]), 'h2') + hatch(poly([280, 440], [312, 440], [334, 700], [280, 700]), 'h2') + drawn(rect(180, 520, 58, 22), 'wall', 1.6) + drawn(rect(186, 542, 46, 158), 'hole', 1.5) + line('M 102 460 H 178 M 238 460 H 316', 2) + fill(rect(-5, 696, 410, 210), 'sand') + line('M 0 696 H 400 M 30 780 q 60 -6 120 0 M 240 830 q 60 -6 120 0', 1.4, 0.6) + palm(54, 760, 3) + palm(372, 750, 2.8);
    return o + CUT + big(F.camel(), 306, 808, 1.5, true) + dame({ cloth: 'edge' }, 180, 770) + man({ cloth: 'toga2', head: 'covered', beard: true, arm: 'out' }, 286, 880, true) + you(v, 116, 884, 'fold');
  }
  o += F.g(hills(120, 60, 21, 'hill', 0.6), 'translate(-420 480)') + temple(150, 566, 100, 92, 5, 40) + F.g(row(40, 360, 0, 58, 38, 34), 'translate(0 624)') + wall(-20, 708, 150, 96) + wall(270, 708, 150, 96) + tower(94, 712, 72, 170) + tower(234, 712, 72, 170) + drawn(rect(160, 560, 80, 150), 'wall', 1.6) + drawn('M 168 712 V 630 a 32 32 0 0 1 64 0 V 712 Z', 'hole', 1.8) + soil(708, v, 'hill', 27) + drawn('M 170 712 H 232 L 360 905 H 60 Z', 'stone', 1.5) + line('M 152 744 H 254 M 128 784 H 282 M 98 834 H 314', 1, 0.5) + trees(v, [[24, 740, 2.6], [384, 744, 2.8]]);
  return o + CUT + big(cart(0, 0, 1), 318, 800, 1.05) + dame({ cloth: 'edge', arm: 'out' }, 64, 822) + man({ cloth: 'toga2', arm: 'out' }, 284, 880, true) + you(v, 140, 884, 'fold');
};
const camp: Draw = (v) => {
  let o = sky(v, 580) + trees(v, [[14, 636, 2], [386, 640, 2.2]]) + soil(620, v, 'hill', 33) + stakes(664, 60, [172, 238]) + drawn(`${rect(110, 520, 64, 146)} ${rect(238, 520, 64, 146)}`, 'edge', 1.7) + hatch(`${rect(110, 520, 64, 146)} ${rect(238, 520, 64, 146)}`, 'v', 0.8) + drawn(rect(100, 506, 212, 20), 'roof', 1.6) + soldier(v, 142, 508, false, 0.62) + soldier(v, 270, 508, true, 0.62) + soil(662, v, 'hill', 8);
  o += big(tentAt(0, 0, 1), 330, 744, 1.8) + big(tentAt(0, 0, 1), 214, 722, 1.2) + big(drawn('M -96 0 V -46 L -70 -84 H 76 L 104 -46 V 0 Z', 'red', 1.7) + line('M -96 -46 H 104 M -40 -84 L -52 0 M 6 -84 L 6 0 M 50 -84 L 60 0', 1.2, 0.7) + drawn('M -16 0 L 6 -46 L 28 0 Z', 'hole', 1.3), 66, 760, 1.35) + F.g(F.eagle(), 'translate(182 786) scale(1.5)') + F.g(F.standard(), 'translate(218 780) scale(1.35)');
  o += fire(320, 846, 1.3, v.night) + smoke(320, 790, 1.6) + soldier(v, 380, 822, true);
  return o + CUT + set(F.warrior({ ...ages(v)[0], shield: 'none', arm: 'none', helm: 'hair', stride: 0.5 }) + look(), 252, 862, at(862)) + (v.border ? you(v, 120, 884, 'out') : set(F.warrior({ ...ages(v)[2], helm: 'crested', shield: 'none', arm: 'none', cloak: 'red', stride: 0.6 }), 120, 884, at(884)));
};
const tent: Draw = (v) => {
  let o = fill(rect(-5, -5, 410, 910), 'shade') + hatch(rect(0, 0, 400, 900), 'h2', 0.7) + drawn('M -20 720 V 330 L 200 90 L 420 330 V 720 Z', 'toga2', 1.9) + line('M 200 90 L 100 720 M 200 90 L 300 720 M 200 90 L 20 380 M 200 90 L 380 380 M -10 400 C 90 420 130 410 160 420 M 240 420 C 280 410 330 420 410 400', 1.2, 0.6);
  o += drawn('M 128 720 L 168 440 H 236 L 274 720 Z', v.night ? 'hole' : 'low', 1.8) + (v.night ? line('M 190 480 h .1 M 214 466 h .1 M 226 506 h .1', 3, 1, 'glint') : '') + tentAt(178, 652, 0.7) + tentAt(228, 654, 0.7) + fill('M 134 684 L 138 652 H 266 L 270 684 V 720 H 130 Z', 'hill') + soldier(v, 206, 704, false, 1.05) + drawn('M 128 720 L 168 440 L 186 440 C 180 540 166 630 146 720 Z M 274 720 L 236 440 L 220 440 C 226 540 240 630 256 720 Z', 'red', 1.6) + soil(716, { ...v, season: 'spring' }, 'hill', 3) + line('M 84 740 V 300 M 316 740 V 300', 12) + line('M 84 740 V 300 M 316 740 V 300', 7, 1, 'roof');
  // his cuirass and helmet on their stand
  o += big(line('M 0 0 V -106 M -20 2 L 0 -12 L 20 2', 5) + drawn('M -22 -102 C -28 -76 -26 -54 -20 -36 H 20 C 26 -54 28 -76 22 -102 C 10 -94 -10 -94 -22 -102 Z', 'marble', 1.6) + line('M -18 -76 C -8 -68 8 -68 18 -76 M -16 -56 H 16 M 0 -92 V -58', 1.1) + drawn('M -16 -108 C -16 -126 16 -126 16 -108 L 20 -104 H -20 Z', 'stone', 1.4) + drawn('M -20 -122 C -16 -142 16 -144 22 -124 C 8 -132 -6 -132 -20 -122 Z', 'red', 1.3), 356, 812, 1.7);
  o += set(F.warrior({ ...ages(v)[2], helm: 'hair', shield: 'none', arm: 'none', cloak: 'red', stride: 0.5 }) + look(), 284, 864, at(864), true) + you(v, 96, 870, 'out');
  return o + CUT + drawn(poly([110, 800], [300, 800], [336, 834], [76, 834]), 'roof', 1.8) + line('M 96 834 V 896 M 316 834 V 896', 10) + drawn(poly([146, 804], [268, 804], [286, 828], [130, 828]), 'toga', 1.5) + line('M 152 820 C 186 806 210 824 244 812 C 262 806 270 816 280 814 M 188 808 l 8 14 M 236 808 l -5 16', 1.8, 0.9, 'red') + (v.night ? light(30, 880, 220) : '');
};
const prison: Draw = (v) => {
  const vault = 'M 20 720 V 400 C 60 210 340 210 380 400 V 720 Z'; let o = fill(rect(-5, -5, 410, 910), 'shade') + hatch(rect(0, 0, 400, 900), 'brick', 0.9) + hatch(rect(0, 0, 400, 900), 'h2', 0.6) + drawn(vault, 'wall', 1.9) + hatch(vault, 'brick', 0.9) + hatch('M 20 720 V 400 C 40 300 90 260 140 250 V 720 Z', 'h1', 0.9);
  o += drawn(rect(150, 380, 100, 72), v.night ? 'hole' : 'low', 1.7) + line('M 172 380 V 452 M 196 380 V 452 M 220 380 V 452 M 150 416 H 250', 5) + (v.night ? '' : fill('M 152 452 L 30 800 H 240 L 248 452 Z', 'glint', ' opacity=".22"')) + drawn('M 286 720 V 570 a 44 42 0 0 1 88 0 V 720 Z', 'door', 1.8) + line('M 304 720 V 540 M 330 720 V 530 M 356 720 V 540 M 288 620 H 372', 4, 0.9, 'edge') + slabs(718);
  let straw = ''; const r = series(5); for (let i = 0; i < 80; i++) straw += `M ${n(20 + r() * 220)} ${n(836 + r() * 50)} l ${n(28 - r() * 56)} ${n(6 - r() * 13)} `; o += soldier(v, 344, 812, true) + line(straw, 2.2, 0.9, 'gold') + line(straw, 0.8, 0.6);
  o += drawn(rect(40, 806, 116, 26), 'stone', 1.6) + sit({ cloth: 'edge', head: 'hair', beard: true }, 100, 872, false, 2.45) + line('M 142 780 C 176 826 210 790 224 700', 4.6) + line('M 142 780 C 176 826 210 790 224 700', 2, 1, 'stone') + drawn('M 224 684 a 11 11 0 1 0 .1 0 Z', 'edge', 1.6) + drawn('M 196 886 c -10 -13 -10 -36 0 -46 h 22 c 10 10 10 33 0 46 Z', 'roof', 1.4);
  return o + CUT + own({ cloth: 'toga2', arm: 'fold' }, 272, 882, true) + (v.night ? light(384, 890, 220) : '');
};
const tomb: Draw = (v) => {
  let o = sky(v, 580) + wall(-20, 650, 160, 70) + tower(110, 654, 62, 130) + soil(640, v, 'hill', 9) + drawn(poly([176, 648], [240, 648], [420, 905], [20, 905]), 'stone', 1.5) + line('M 158 690 H 268 M 128 740 H 300 M 88 800 H 342', 1, 0.45);
  const t = (x: number, y: number, k: number, kind: number): string => big(kind === 0 ? drawn(rect(-50, -70, 100, 70), 'wall', 1.5) + hatch(rect(8, -70, 42, 70), 'h2') + drawn(poly([-58, -70], [0, -104], [58, -70]), 'marble', 1.5) + drawn(rect(-20, -50, 40, 50), 'hole', 1.3) : kind === 1 ? drawn('M -52 0 V -34 H 52 V 0 Z M -42 -34 V -88 C -42 -100 42 -100 42 -88 V -34 Z', 'wall', 1.5) + hatch('M 6 -34 V -97 C 26 -97 42 -96 42 -88 V -34 Z', 'h2') + line('M -42 -80 H 42', 1.2) : drawn('M -24 0 V -84 H 24 V 0 Z', 'marble', 1.5) + drawn('M -30 -84 L 0 -104 L 30 -84 Z', 'marble', 1.4) + line('M -14 -66 H 14 M -14 -56 H 14 M -14 -46 H 8 M -14 -36 H 12', 1.6, 0.8), x, y, k);
  o += cypress([[140, 690, 2.6], [270, 690, 2.6]]) + t(300, 706, 1, 1) + t(120, 716, 0.9, 2) + cypress([[196, 676, 1.8], [350, 730, 4.6], [54, 736, 4.6]]) + t(20, 776, 1.6, 0) + t(370, 780, 1.7, 2) + cypress([[326, 790, 5.4]]);
  return o + CUT + dame({ cloth: 'edge' }, 252, 870, true) + big(garland(0, 0, 40, 10), 206, 740, 1.2) + you(v, 134, 884, 'fold') + (v.turn ? child(302, 880, 'edge', true) : '');
};
const docks: Draw = (v) => {
  let o = sky(v, 560) + water(560, 760, 29) + ship(346, 594, 0.6, 'toga2') + drawn(rect(-20, 520, 160, 220), 'wall', 1.7) + hatch(rect(-20, 520, 160, 220), 'brick', 0.7) + tiled(-20, 520, 160, 44) + drawn('M 0 740 V 640 a 26 26 0 0 1 52 0 V 740 Z M 74 740 V 640 a 26 26 0 0 1 52 0 V 740 Z', 'hole', 1.6);
  o += line('M 306 720 V 340 M 220 410 H 400', 9) + line('M 306 720 V 340 M 220 410 H 400', 5, 1, 'roof') + drawn('M 224 414 C 250 440 270 420 292 436 C 314 420 336 442 366 422 C 384 436 392 424 398 414 Z', 'toga', 1.5) + line('M 306 350 L 180 660 M 306 350 L 420 640', 1.8) + drawn('M 166 640 C 172 690 196 716 230 722 H 420 V 772 H 236 C 190 764 162 710 166 640 Z', 'roof', 2) + line('M 196 726 H 410 M 214 746 H 410', 1.6, 0.8) + line('M 186 706 C 206 720 216 722 236 722 H 410', 4.4, 1, 'gold') + drawn('M 168 646 C 146 620 144 584 168 570 C 186 566 194 584 182 592 C 170 598 170 620 184 640 Z', 'gold', 1.6);
  o += drawn('M -10 750 H 410 V 905 H -10 Z', 'stone', 1.7) + line('M 0 776 H 400 M 0 826 H 400 M 60 750 L 30 900 M 170 750 L 156 900 M 280 750 L 292 900 M 370 750 L 392 900', 1, 0.5) + drawn(poly([262, 712], [300, 712], [210, 800], [160, 800]), 'edge', 1.6) + line('M 246 728 h 38 M 226 746 h 40 M 206 766 h 42 M 184 786 h 42', 1.5);
  return o + CUT + big(bearer(0, 0, 1, 'toga2'), 218, 776, 1.75, true) + big(bearer(0, 0, 1, 'edge'), 60, 846, 2.2, true) + man({ cloth: 'toga2', arm: 'out', beard: v.land !== 'italy' }, 318, 876, true) + tablet(232, 712, 1.4) + you(v, 148, 886, 'fold') + sack(214, 890, 1.7) + sack(252, 892, 1.5, 'edge');
};
const yard: Draw = (v) => {
  let o = sky(v, 570, 1) + F.g(hills(128, 50, 29, v.season === 'winter' ? 'marble' : 'hill', 0.4), 'translate(-300 470)') + trees(v, [[60, 620, 2], [350, 620, 2.2]]) + drawn(rect(-10, 560, 420, 150), 'wall', 1.7) + tiled(-10, 560, 420, 40) + drawn('M 150 710 V 640 a 40 38 0 0 1 80 0 V 710 Z', v.night ? 'hole' : 'low', 1.7) + fill('M 152 710 V 676 Q 190 660 228 676 V 710 Z', 'hill') + drawn(`${rect(30, 600, 28, 28)} ${rect(90, 600, 28, 28)}`, 'hole', 1.4) + soil(706, v, 'hill', 19);
  o += drawn(rect(252, 570, 158, 156), 'hole', 1.8) + line('M 266 730 V 574 M 396 730 V 574', 11) + line('M 266 730 V 574 M 396 730 V 574', 7, 1, 'roof') + line('M 256 616 L 410 640', 15) + line('M 256 616 L 410 640', 10, 1, 'edge') + drawn('M 296 726 V 664 h 62 V 726 Z', 'gold', 1.6) + line('M 296 680 h 62 M 296 696 h 62 M 296 711 h 62', 2);
  for (const [x, y, k] of [[40, 762, 1.5], [110, 766, 1.5], [180, 762, 1.5]]) o += big(drawn('M -22 2 C -26 -8 -18 -13 -15 -14 H 15 C 18 -13 26 -8 22 2 Z', 'roof', 1.5) + drawn('M -17 -14 a 17 5 0 1 0 34 0 a 17 5 0 1 0 -34 0 Z', 'hole', 1.4) + hatch('M 6 -10 C 24 -8 24 -2 22 2 H 8 Z', 'h2'), x, y, k);
  const hen = (x: number, y: number, k: number, c: string, flip = false): string => big(drawn('M -14 -16 C -20 -20 -18 -28 -14 -26 C -8 -20 2 -20 6 -24 C 6 -30 12 -32 14 -27 L 19 -25 L 14 -23 C 14 -14 8 -8 0 -8 C -8 -8 -13 -11 -14 -16 Z', c, 1.2) + line('M -2 -8 V 0 M 3 -8 V 0 M -5 0 h 4 M 1 0 h 5', 1.3) + drawn('M 9 -30 q 2 -4 4 -1 q 2 -3 3 1 Z', 'red', 0.8), x, y, k, flip);
  return o + CUT + (v.turn ? big(F.ox(), 320, 800, 1.6, true) : big(bearer(0, 0, 1, 'toga2'), 334, 806, 2, true)) + dame({ cloth: 'edge', head: 'hair', arm: 'out' }, 44, 830) + basket(104, 838, 1.9, v.season === 'autumn' ? 'red' : 'leaf') + man({ cloth: 'edge', arm: 'out', beard: true }, 284, 880, true) + tablet(196, 716, 1.4) + you(v, 144, 886, 'fold') + hen(208, 888, 1.6, 'toga') + hen(364, 878, 1.5, 'roof', true);
};
const watchfires: Draw = (v) => {
  let o = sky({ ...v, night: true }, 590, 1) + trees(v, [[10, 640, 2.4], [60, 636, 1.8], [390, 640, 2.4]]) + soil(624, v, 'hill', 27) + stakes(672, 54, [400, 400]) + soldier(v, 300, 640, true, 1.05) + soil(668, v, 'hill', 12);
  for (const [x, y, k] of [[60, 712, 1.1], [180, 706, 1], [300, 716, 1.15], [30, 776, 1.7], [360, 784, 1.7]] as [number, number, number][]) o += big(tentAt(0, 0, 1), x, y, k); o += fire(124, 716, 0.5) + fire(246, 712, 0.45) + fire(200, 868, 1.9) + smoke(200, 786, 1.8);
  const m = (x: number, y: number, i: number, flip = false): string => set(F.seated({ cloth: ['red', 'edge', 'toga2'][i % 3], arm: i === 1 ? 'out' : 'down', beard: i === 1, head: i === 2 ? 'bald' : 'bare' }) + look(18, i === 1), x, y, 2, flip);
  return o + CUT + (v.turn ? soldier(v, 340, 850, true) : set(F.warrior({ ...ages(v)[1], shield: 'none', arm: 'none', helm: 'hair', cloak: 'near', stride: 0.4 }) + look(), 330, 864, 2.2, true)) + m(84, 880, 1) + drawn('M 60 838 h 40 v 14 h -40 Z', 'roof', 1.5) + (v.turn ? m(290, 884, 0, true) : '');
};
const field: Draw = (v) => {
  let o = sky(v, 580) + F.g(hills(128, 50, 61, v.land === 'east' ? 'sand' : v.season === 'winter' ? 'marble' : 'hill', 0.4), 'translate(-700 470)') + trees(v, [[20, 616, 1.2], [370, 618, 1.4]]) + soil(612, v, 'far', 31); let far = '', sp = ''; const r = series(8); for (let j = 0; j < 3; j++) for (let x = 30; x < 380; x += 9) { const y = 640 + j * 9 + r() * 3; far += `M ${n(x)} ${n(y)} v -9 a 3 3 0 1 1 5 0 v 9 Z `; if (r() < 0.5) sp += `M ${n(x + 2)} ${n(y - 8)} v -15 `; } o += drawn(far, 'near', 0.6) + line(sp, 1, 0.9) + soil(700, v, 'hill', 32);
  const men = ages(v); for (let j = 0; j < 2; j++) for (let i = 0; i < 7; i++) o += set(F.warrior({ ...men[i % 2], arm: 'stand', stride: 0.4 }), 14 + i * 62 + j * 24, 768 + j * 34, at(768 + j * 34)); o += F.g(F.eagle(), 'translate(244 800) scale(1.85)') + F.g(F.standard(), 'translate(96 798) scale(1.8)');
  return o + CUT + big(F.horse('edge'), 300, 878, 1.9, true) + set(F.warrior({ ...men[2], helm: 'crested', shield: 'none', arm: 'none', cloak: 'red', stride: 0.6 }), 118, 886, at(886));
};
const siege: Draw = (v) => {
  let o = sky(v, 560, 1) + soil(600, v, 'far', 35) + wall(-20, 690, 440, 150) + tower(20, 694, 84, 250) + tower(286, 694, 84, 250) + drawn(rect(150, 480, 100, 214), 'wall', 1.7) + hatch(rect(150, 480, 100, 214), 'brick', 0.6) + drawn('M 168 694 V 610 a 32 32 0 0 1 64 0 V 694 Z', 'door', 1.8) + line('M 184 694 V 588 M 200 694 V 580 M 216 694 V 588 M 170 630 H 230', 2.4, 0.9, 'edge') + (v.turn ? line('M 330 440 c -20 -40 24 -70 0 -120 c -14 -30 16 -50 6 -90', 12, 0.5, 'smoke') + fill('M 316 446 c -12 -22 6 -34 8 -56 c 20 22 30 40 14 56 Z', 'sun') : '') + soil(690, v, 'hill', 36);
  o += drawn('M -20 780 L 170 700 L 232 700 L 180 790 Z', 'hill', 1.5) + hatch('M -20 780 L 170 700 L 232 700 L 180 790 Z', 'h1', 0.8) + big(line('M -50 0 L 40 0 M -40 0 L -10 -44 L 24 0 M -10 -44 L 44 -92', 7) + line('M -50 0 L 40 0 M -40 0 L -10 -44 L 24 0 M -10 -44 L 44 -92', 4, 1, 'roof') + drawn('M -34 -8 a 9 9 0 1 0 .1 0 Z M 22 -8 a 9 9 0 1 0 .1 0 Z', 'roof', 1.5) + drawn('M 44 -98 a 8 8 0 1 0 .1 0 Z', 'stone', 1.4), 316, 800, 1.35);
  const men = ages(v); return o + CUT + soldier(v, 42, 822) + soldier(v, 92, 830) + hand(236, 812, 'edge') + soldier(v, 330, 872, true) + (v.border ? you(v, 176, 886, 'out') : set(F.warrior({ ...men[2], helm: 'crested', shield: 'none', arm: 'none', cloak: 'red', stride: 0.6 }), 176, 886, at(886)));
};
const river: Draw = (v) => {
  let o = sky(v, 560) + F.g(hills(120, 40, 71, v.land === 'east' ? 'sand' : v.season === 'winter' ? 'marble' : 'far', 0.4), 'translate(-300 450)') + trees(v, [[20, 612, 1.5], [70, 608, 1.9], [130, 612, 1.4], [200, 608, 1.8], [330, 612, 1.6], [384, 610, 2]]) + water(610, 730, 44);
  o += big(drawn('M -64 -14 C -58 -2 -48 2 -36 2 H 40 C 54 0 64 -8 70 -18 C 54 -12 -46 -10 -64 -14 Z', 'roof', 1.7) + line('M -20 -10 L -36 14 M 6 -10 L -8 14 M 30 -10 L 18 14', 2.4) + F.g(F.seated({ cloth: 'edge', arm: 'out' }), 'translate(-14 -2) scale(.44)') + F.g(F.seated({ cloth: 'leaf', arm: 'out' }), 'translate(20 -2) scale(.44)'), 180, 672, 1.4) + soil(726, v, 'hill', 45);
  o += drawn(rect(300, 520, 74, 220), 'wall', 1.7) + hatch(rect(344, 520, 30, 220), 'h2') + tiled(300, 480, 74, 40) + drawn(rect(306, 480, 62, 42), 'hole', 1.5) + drawn(rect(286, 520, 102, 12), 'roof', 1.5) + line('M 288 520 V 498 M 386 520 V 498 M 286 498 H 306 M 368 498 H 388', 3) + drawn(rect(326, 680, 26, 60), 'door', 1.5) + stakes(756, 44, [120, 280]);
  const them = v.land === 'east' ? { helm: 'bashlyk' as const, tunic: 'toga2', trousers: 'red' } : { helm: 'long' as const, tunic: 'edge', trousers: 'toga2' }; o += soldier(v, 352, 834, true) + (v.turn ? big(F.horse('roof'), 60, 834, 1.6) : set(F.warrior({ ...them, beard: true, shield: 'none', arm: 'stand', cloak: 'near', stride: 0.4 }), 52, 830, at(830)));
  return o + CUT + set(F.warrior({ ...them, beard: true, shield: 'none', arm: 'none', cloak: 'leaf', stride: 0.5 }) + look(0, true), 122, 880, at(880)) + (v.border ? you(v, 270, 886, 'out', true) : set(F.warrior({ ...ages(v)[2], helm: 'crested', shield: 'none', arm: 'none', cloak: 'red', stride: 0.5 }), 270, 886, at(886), true));
};

/** a quiet bank: at home the Tiber with its bridge, elsewhere a river of the country; the frontier is `river` */
const bank: Draw = (v) => {
  const city = v.land === 'italy' || v.land === 'greek'; let o = sky(v, 580) + F.g(hills(120, 40, 61, v.land === 'east' ? 'sand' : 'far', 0.4), 'translate(-300 470)');
  o += city ? F.g(row(-20, 420, 0, 58, 34, 52), 'translate(0 632)') : trees(v, [[24, 634, 1.7], [84, 630, 1.4], [300, 632, 1.5], [372, 636, 1.9]]);
  o += water(628, 790, 37); if (city) o += drawn('M -10 700 V 626 C 120 606 280 606 410 626 V 700 Z', 'wall', 1.7) + drawn([0, 1, 2].map((i) => `M ${10 + i * 134} 702 V 684 a 50 44 0 0 1 100 0 V 702 Z`).join(' '), 'water', 1.5) + line('M -10 634 C 120 614 280 614 410 634', 2.6) + man({ cloth: 'toga2' }, 90, 618, false, 0.42) + man({ cloth: 'edge' }, 300, 616, true, 0.42);
  o += big(drawn('M -70 -12 C -56 0 48 0 66 -14 L 60 4 C 40 10 -44 10 -60 4 Z', 'roof', 1.6) + line('M 24 -6 L 46 20', 2.6) + F.g(F.citizen({ cloth: 'edge', arm: 'out' }), 'translate(-6 -2) scale(.6)'), 292, 744, 1.25) + soil(776, v, 'hill', 47);
  let reed = ''; for (const x0 of [6, 30, 352, 378]) for (let i = 0; i < 6; i++) reed += `M ${x0 + i * 5} 806 q ${i - 2} -40 ${(i - 2) * 6} -${60 + (i % 3) * 16} `; o += line(reed, 4) + line(reed, 2, 1, 'leaf');
  return o + CUT + (v.turn ? dame({ cloth: 'edge', arm: 'out' }, 300, 866, true) + basket(238, 880, 1.8, 'toga') : man({ cloth: 'edge', arm: 'out' }, 300, 866, true) + line('M 246 758 L 150 700 V 742', 2.4)) + you(v, 118, 884, 'fold');
};
/** over the tops of the houses: tiles, and a lane between two walls */
const roofs: Draw = (v) => {
  let o = sky(v, 580) + capitol(210, 624, 0.8) + F.g(row(-20, 420, 0, 17, 40, 62), 'translate(0 668)');
  const top = (x: number, y: number, w: number, h: number, c: string): string => { const d = poly([x - 14, y], [x + 24, y - h], [x + w - 24, y - h], [x + w + 14, y]); return drawn(rect(x, y, w, TH - y + 8), c, 1.7) + hatch(rect(x, y, w, 18), 'h2') + drawn(d, 'roof', 1.7) + hatch(d, 'tile') + line(`M ${x + 24} ${y - h} H ${x + w - 24}`, 5); };
  o += top(-130, 730, 250, 58, 'toga2') + top(272, 726, 250, 56, 'toga2') + smoke(350, 668, 0.8) + drawn(rect(342, 646, 18, 26), 'wall', 1.4) + fill(rect(130, 742, 146, 170), 'hole') + top(-220, 892, 372, 132, 'wall') + top(254, 894, 368, 132, 'edge');
  for (const [x, y] of [[300, 669], [324, 669]]) o += big(drawn('M 0 0 c -8 -6 -12 -2 -14 -8 c 6 0 10 -4 14 -4 c 4 -6 8 -4 8 0 l 4 2 l -4 1 c 0 6 -4 9 -8 9 Z', 'stone', 1), x, y, 1.4);
  return o + CUT + (v.turn ? hand(324, 862, 'edge', true) : child(322, 858, 'edge', true, 'out')) + you(v, 80, 866, 'fold');
};
/** the open Field: grass, a turning post, horses being ridden, and no voting pens */
const mars: Draw = (v) => {
  let o = sky(v, 580, 1) + F.g(hills(120, 40, 67, 'far', 0.4), 'translate(-300 470)') + F.g(row(230, 420, 0, 23, 30, 44), 'translate(0 632)') + water(626, 642, 5) + soil(640, v, 'hill', 33) + trees(v, [[30, 664, 2], [84, 654, 1.5], [374, 660, 1.8]]);
  o += line('M -10 742 C 120 700 280 700 410 738 M -10 850 C 120 800 280 800 410 846', 2, 0.5) + drawn(rect(338, 560, 14, 168), 'marble', 1.7) + drawn('M 332 560 L 345 530 L 358 560 Z', 'gold', 1.4) + big(F.horse('roof'), 120, 700, 0.8) + big(F.horse('edge'), 232, 712, 0.84) + man({ cloth: 'toga', arm: 'fold' }, 300, 726, true) + child(376, 744, 'toga2', true);
  return o + CUT + (v.turn ? child(312, 852, 'edge', true) + child(256, 866, 'toga2', false, 'up') : big(F.horse('gold'), 296, 846, 1.7, true)) + you(v, 118, 884, 'fold');
};

/** the leather tent of eight men (ui/placeMore.ts), from the flap */
const mess: Draw = (v) => {
  let o = fill(rect(-5, -5, 410, 910), 'shade') + hatch(rect(0, 0, 400, 900), 'h2', 0.7) + drawn('M -60 740 L 150 250 H 250 L 460 740 Z', 'edge', 1.9) + line('M 150 250 L 60 740 M 250 250 L 340 740 M 10 580 H 130 M 270 580 H 390 M 76 430 H 150 M 250 430 H 326', 1.2, 0.65) + hatch('M -60 740 L 150 250 L 60 740 Z', 'h1', 0.9);
  o += drawn('M 124 724 L 178 420 H 226 L 282 724 Z', v.night ? 'hole' : 'low', 1.8) + (v.night ? line('M 192 470 h .1 M 212 452 h .1 M 222 500 h .1', 3, 1, 'glint') : '') + tentAt(176, 664, 0.8) + tentAt(238, 666, 0.8) + fill('M 128 700 L 136 664 H 268 L 278 700 V 726 H 124 Z', 'hill') + drawn('M 124 724 L 178 420 L 194 420 C 186 540 172 640 146 724 Z M 282 724 L 226 420 L 212 420 C 218 540 236 640 260 724 Z', 'edge', 1.6);
  o += soil(720, { ...v, season: 'spring' }, 'hill', 3) + line('M 200 250 V 424 M 66 744 V 420 M 334 744 V 420 M 60 440 H 340', 11) + line('M 200 250 V 424 M 66 744 V 420 M 334 744 V 420 M 60 440 H 340', 6, 1, 'roof');
  o += big(swordOn(0, 0, 1), 100, 440, 1.7) + big(swordOn(0, 0, 1), 300, 440, 1.7) + big(shieldAt(0, 0, 1, v.year), 34, 764, 1.9) + big(shieldAt(0, 0, 1, v.year), 372, 760, 1.9) + big(helmet(0, 0, 1), 100, 752, 1.6);
  o += big(asleep(0, 0, 1, 'near'), 130, 790, 1.15) + hand(318, 806, 'red', true);
  return o + CUT + sit({ cloth: 'toga2', head: 'hair', arm: 'out' }, 262, 846, true) + sit({ cloth: 'red', head: 'hair', arm: 'out' }, 116, 868) + big(drawn('M -30 0 H 32 L 26 -14 H -24 Z', 'roof', 1.5) + line('M -10 -8 h .1 M 4 -7 h .1 M 16 -9 h .1', 4.4, 1, 'marble'), 196, 880, 1.5) + big(sack(0, 0, 1), 340, 884, 1.5) + (v.night ? light(28, 884, 190) : '');
};
/** a room of a barrack block, from the door */
const barrack: Draw = (v) => {
  let beam = ''; for (let i = -4; i <= 4; i++) { const x = 200 + i * 56; beam += `M ${x - 6} 316 L ${200 + i * 96 - 13} -5 H ${200 + i * 96 + 13} L ${x + 6} 316 Z `; }
  let o = fill(rect(-5, -5, 410, 910), 'shade') + hatch(rect(0, 0, 400, 330), 'h2', 0.7) + drawn(beam, 'roof', 1.3) + drawn(rect(-5, 330, 410, 390), 'wall', 1.6) + hatch(rect(-5, 330, 410, 40), 'h1', 0.7) + drawn(rect(-5, 314, 410, 18), 'roof', 1.4) + fill(rect(-5, 610, 410, 110), 'roof', ' opacity=".55"') + line('M 0 610 H 400', 1.4) + slabs(718, 'edge');
  // the hearth and the shelf over it, a small window, the kit on its pegs
  o += drawn(rect(128, 520, 144, 204), 'stone', 1.8) + hatch(rect(128, 520, 144, 204), 'brick', 0.8) + drawn('M 146 724 V 620 a 54 44 0 0 1 108 0 V 724 Z', 'hole', 1.7) + fire(200, 722, 1.25) + drawn(rect(112, 506, 176, 14), 'roof', 1.6) + big(jar(0, 0, 1), 142, 506, 0.95) + big(helmet(0, 0, 1), 246, 500, 1.25) + drawn('M 180 506 c -7 -6 -7 -16 -1 -20 h 22 c 6 4 6 14 -1 20 Z', 'toga2', 1.3);
  o += windowAt(166, 380, 68, 56, v) + line('M 14 424 H 130 M 270 424 H 388', 5) + line('M 14 424 H 130 M 270 424 H 388', 2.4, 1, 'roof') + big(swordOn(0, 0, 1), 46, 424, 1.5) + big(swordOn(0, 0, 1), 98, 424, 1.5) + big(shieldAt(0, 0, 1, v.year), 336, 560, 1.55);
  // the beds, one over the other
  const bed = (x: number, y: number, up: boolean): string => drawn(rect(x - 4, y, 128, 13), 'roof', 1.6) + (up ? drawn(rect(x + 2, y - 14, 116, 14), 'gold', 1.4) + drawn(`M ${x + 60} ${y - 14} C ${x + 70} ${y - 40} ${x + 104} ${y - 38} ${x + 114} ${y - 14} Z`, 'near', 1.4) : F.g(asleep(0, 0, 1, 'toga2'), `translate(${x + 60} ${y}) scale(.62 1.1)`));
  o += line('M 6 780 V 560 M 124 780 V 560 M 276 780 V 580 M 394 780 V 580', 10) + line('M 6 780 V 560 M 124 780 V 560 M 276 780 V 580 M 394 780 V 580', 5.6, 1, 'roof') + bed(4, 736, false) + bed(4, 620, true) + bed(274, 744, true) + bed(274, 638, false);
  o += hand(334, 830, 'red', true) + sit({ cloth: 'toga2', head: 'hair', arm: 'out' }, 288, 868, true) + sit({ cloth: 'red', head: 'hair', arm: 'out' }, 96, 872);
  return o + CUT + big(table(0, 0, 60, 30), 150, 888, 1.6) + line('M 176 834 h .1 M 196 836 h .1 M 212 833 h .1', 6, 1, 'marble') + (v.night ? light(28, 884, 210) : '');
};
const TALL: Record<PlaceId, Draw> = {
  atrium, porch, garden, study, dinner, sickroom, nursery, morning, loom, library, desk, kitchen, chamber, summer, doorstep, street, forum, court, curia, campus, temple: templeAt, steps, church, baths, circus, arena, theatre, school, portico, tavern, wedding, rostra, basilica, comitium, cloakroom, runners,
  palace, hall, farm, road, highway, harbour, ship: ship_, town, camp, tent, prison, tomb, docks, yard, watchfires, field, siege, river, mess, barrack, bank, roofs, mars,
};
/** Rooms whose company is part of them: diners, jurors, pupils, a squad about its fire. Whoever is told of comes in among them. */
const KEEPS: ReadonlySet<PlaceId> = new Set<PlaceId>(['study', 'dinner', 'summer', 'nursery', 'library', 'desk', 'kitchen', 'sickroom', 'chamber', 'loom', 'tavern', 'school', 'portico', 'wedding', 'circus', 'arena', 'theatre', 'curia', 'court', 'basilica', 'comitium', 'cloakroom', 'watchfires', 'field', 'siege', 'mess', 'barrack']);
/** he sits there himself already, in his chair or on the judge's seat, and his callers come to him: he is not drawn a second time */
const SEATED: ReadonlySet<PlaceId> = new Set<PlaceId>(['morning', 'hall']);
/** where a man of the player's own kind stands in for him: a boy, a man of the ranks */
const TALK: ReadonlySet<PlaceId> = new Set<PlaceId>(['curia', 'court', 'basilica', 'comitium', 'rostra', 'circus', 'arena', 'theatre', 'church', 'baths', 'cloakroom', 'dinner', 'summer', 'ship', 'field', 'siege']);
/** no sacks in the Senate, no oxen in a bedroom: beasts and loads stand where they could */
const fits = (v: PlaceView, k: ThingKind): boolean => (/^(letter|scroll|sword)$/.test(k) || (!TALK.has(v.place) && !((INDOORS.has(v.place) || v.place === 'hall' || v.place === 'school') && /^(horse|mule|ox|cart|fire)$/.test(k))));
/** where men are under arms: a consul there is a general, and nobody goes about in a toga (R850) */
export const ARMED: ReadonlySet<PlaceId> = new Set<PlaceId>(['camp', 'tent', 'watchfires', 'field', 'siege', 'river']);
export type Self = 'man' | 'boy' | 'soldier';
/** who fills the picture: the people and things of the telling (ui/castWords.ts), or an empty place behind a large face */
export interface Company { troupe?: Troupe; self?: Self; empty?: boolean; /** the sheet cut across the heads and hands, for the low picture of a phone */ low?: boolean; /** the player's own looks */ me?: MeLook }
const oneself = (v: PlaceView, k: Self, x: number, y: number): string => (k === 'boy' ? his(near(kid(0, 0, 1, 'toga', false, 'down'), at(y)).replace(/^<g transform="[^"]*">/, `<g transform="translate(${x} ${y}) scale(${n(at(y))})">`), x, y, at(y) * 0.7) : k === 'soldier' ? his(set(F.warrior({ ...ages(v)[0], shield: 'none', arm: 'none', helm: isHim() ? 'bare' : 'hair', stride: 0.5, ...(isHim() ? { own: hisDress({}).own, beard: false } : {}) }) + look(0, hisChin(false)), x, y, at(y)), x, y, at(y)) : you(v, x, y, 'fold'));
/** the low picture of a phone is cut below a man's shoulders: a child in it is lifted, or nothing is seen of him but his hair */
const lifted = (low: boolean | undefined, d: string): string => (low ? `<g transform="translate(0 -52)">${d}</g>` : d);
function company(v: PlaceView, c: Company): string {
  const t = c.troupe!, h: Stagehand = { set, at, look, bearded: bearded(v) || !!t.beard, soldiers: ages(v), christian: v.year > 312 }, floor = !c.low ? 892 : /^(goose|hen|baby|basket|jar|sack|chest|dog|cart)$/.test(t.thing ?? '') ? (t.thing === 'cart' ? 776 : 796) : 818, keeps = KEEPS.has(v.place);
  const folk = t.who.filter((k) => k !== 'crowd').map((k) => (k === 'senator' && ARMED.has(v.place) ? 'officer' : k)), spots: [number, number, boolean][] = keeps ? [[214, 806, true], [128, 792, false]] : folk.length > 1 ? [[272, 880, true], [350, 812, true]] : [[284, 876, true]];
  const behind = t.who.includes('crowd') && !keeps ? [30, 92, 158, 226, 296, 362].map((x, i) => set(F.citizen({ cloth: ['toga2', 'edge', 'toga'][i % 3], arm: i % 2 ? 'fold' : 'down', head: i === 3 ? 'bald' : 'bare' }), x, 770 + (i % 2) * 10, 1.65, x > 200)).join('') : '';
  const thing = t.thing && fits(v, t.thing) ? object(h, t.thing, [keeps ? 330 : 196, floor, false]) : '', far = /^(horse|mule|ox)$/.test(t.thing ?? '');
  return behind + (far ? thing : '') + folk.map((k, i) => lifted(c.low && k === 'boy', person(h, k, spots[i], i))).reverse().join('') + (keeps || (SEATED.has(v.place) && (c.self ?? 'man') === 'man') ? '' : lifted(c.low && c.self === 'boy', oneself(v, c.self ?? 'man', 104, 886))) + (far ? '' : thing);
}
/** where the low strip of a phone begins, in the places where somebody stands higher than the rest: at 612 he lost his head */
const LOW_FROM: Partial<Record<PlaceId, number>> = { rostra: 510, theatre: 504, palace: 536, hall: 550, campus: 550, doorstep: 550, wedding: 560, basilica: 560, court: 562, comitium: 580, forum: 580, baths: 584, church: 584, dinner: 586, summer: 586, garden: 590, nursery: 590, street: 594, tavern: 596, loom: 600, sickroom: 586, mars: 586, portico: 600, school: 604, highway: 604, watchfires: 630 };
const made = new Map<string, string>();
/** The tall plate of a place, kept once drawn. The second drawing of a place (`turn`) is the same sheet from its other side. */
export function tallPlate(v: PlaceView, c: Company = {}): string {
  const w = { ...v, year: Math.floor(v.year / 10) * 10 }, key = JSON.stringify([w, c]); let got = made.get(key); if (got) return got;
  if (made.size > 24) made.clear();
  made.set(key, got = asHim(c.me, () => compose(v, w, c))); return got;
}
function compose(v: PlaceView, w: PlaceView, c: Company): string {
  armed = c.self === 'soldier' && ARMED.has(v.place); try { return composed(v, w, c); } finally { armed = false; }
}
function composed(v: PlaceView, w: PlaceView, c: Company): string {
  const [place, ...folk] = TALL[v.place](w).split(CUT), told = !!c.troupe && (c.troupe.who.length > 0 || !!c.troupe.thing), keeps = KEEPS.has(v.place), own = folk.join('');
  const d = c.empty ? place + (keeps ? own : '') : !told ? place + own : keeps ? place + company(w, { ...c, troupe: { who: c.troupe!.who } }) + own + company(w, { ...c, troupe: { who: [], thing: c.troupe!.thing } }) : place + company(w, c);
  return `<svg viewBox="${c.low ? `0 ${LOW_FROM[v.place] ?? 612} ${TW} 212` : `0 0 ${TW} ${TH}`}" preserveAspectRatio="xMidY${c.low ? 'Min' : 'Max'} slice" aria-hidden="true" focusable="false">${DEFS}${v.turn && v.place !== 'school' ? `<g transform="translate(${TW} 0) scale(-1 1)">${d}</g>` : d}${INDOORS.has(v.place) ? '' : weather(v.air)}</svg>`;
}
/** by night a place under the open sky takes the colours of the night */
export const darkens = (v: PlaceView): boolean => v.night && !INDOORS.has(v.place);
