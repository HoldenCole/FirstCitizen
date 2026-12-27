// The city between its hills and its Forum (R845): the Tiber coming down on the left with its bridge, the houses that climb,
// the great buildings of the age in the years that they stood, and among them, each on its own ground, what his house has
// raised or is raising. And, on a sheet of its own so that nothing else is repainted, what moves: people, a cart, a barge,
// birds. Pure strings; nothing is left to chance.
import type { OpusKind, OpusSite } from '../data/opera';
import { cityGrowth } from './forumArt';
import { halfUp, standing } from './opusArt';
import { put, type Season } from './pageArt';
import * as F from './stageFigures';
import { cloud, drawn, fill, hatch, house, line, n, poly, rect, series, temple, tree } from './titleScene';

/** the plate: `dy` is how far the Forum has been set down to make room */
export const TOWN = { w: 1520, top: 30, h: 610, dy: 170, mid: 352 };
/** One of his: finished, or as far as it is. */
export interface CityWork { kind: OpusKind; site?: OpusSite; name: string; year: number; bare?: boolean; /** in hand: how much of each part is laid */ done?: number[] }

// where a work may stand, by the ground that he bought; the last list is for what has no ground written down
const SLOT: { x: number; w: number }[] = [{ x: 74, w: 132 }, { x: 322, w: 150 }, { x: 492, w: 140 }, { x: 692, w: 146 }, { x: 878, w: 140 }, { x: 1026, w: 128 }, { x: 1290, w: 146 }, { x: 1444, w: 132 }];
const WANTS: Record<OpusSite, number[]> = { river: [0], campus: [1, 2], forum: [3, 2], subura: [4, 5], aventine: [6, 7] };
/** Which work stands where: the newest first, each on its own ground if that is free. */
export function placed(works: CityWork[]): { w: CityWork; i: number; slot: number }[] {
  const free = new Set(SLOT.map((_, k) => k)), out: { w: CityWork; i: number; slot: number }[] = [];
  works.map((w, i) => ({ w, i })).reverse().slice(0, SLOT.length).forEach(({ w, i }) => { const slot = [...(w.site ? WANTS[w.site] : []), 3, 1, 4, 6, 2, 5, 7, 0].find((k) => free.has(k)); if (slot !== undefined) { free.delete(slot); out.push({ w, i, slot }); } });
  return out;
}

/** a drawing made for the site, seen from far off: its lines as strong as the rest of the plate, and its fine hatching left out */
const far = (d: string, k: number): string => d.replace(/<path[^>]*fill="url\(#ts-(?:h1|h2|v|brick)\)"[^>]*\/>/g, '').replace(/stroke-width="([\d.]+)"/g, (_, w: string) => `stroke-width="${n(Math.min(5, Math.max(+w, +w * 0.75 / k)))}"`);
/** one of his, standing on `b` within `w` by `h`, with its flag */
export function onGround(o: { kind: OpusKind; bare?: boolean }, x: number, b: number, w: number, h: number): string {
  const a = standing(o.kind, o.bare), k = o.kind === 'shrine' ? 0.46 : Math.min(w / a.w, h / a.h), y = b - a.h * k - 22;
  return `<g transform="translate(${n(x)} ${b}) scale(${n(k * 1000)}e-3)">${far(a.d, k)}</g><g class="ct-flag">${line(`M ${n(x)} ${n(y)} v 24`, 2.2)}${drawn(`M ${n(x)} ${n(y)} l 17 5 l -17 6 Z`, 'red', 1.1)}</g>`;
}
/** the great amphitheatre, from AD 80 */
function colosseum(c: number, b: number): string {
  const w = 122, h = 74; let o = drawn(`M ${c - w / 2} ${b} V ${b - h + 10} Q ${c} ${b - h - 8} ${c + w / 2} ${b - h + 10} V ${b} Q ${c} ${b + 9} ${c - w / 2} ${b} Z`, 'marble', 1.4) + drawn(`M ${c - w / 2 + 6} ${b - h + 10} Q ${c} ${b - h - 5} ${c + w / 2 - 6} ${b - h + 10} Q ${c} ${b - h + 18} ${c - w / 2 + 6} ${b - h + 10} Z`, 'shade', 1), d = '';
  for (let r = 0; r < 3; r++) for (let i = 0; i < 11; i++) { const t = (i - 5) / 5.4, x = c + (t * w) / 2 - 3.4 * (1 - Math.abs(t) * 0.4), y = b - 5 - r * 19 + 6 * (1 - t * t) * (r ? 0.4 : 0.9), q = 3.4 * (1 - Math.abs(t) * 0.45); d += `M ${n(x)} ${n(y)} v -9 a ${n(q)} ${n(q)} 0 0 1 ${n(q * 2)} 0 v 9 Z `; }
  o += drawn(d, 'hole', 0.7) + line([1, 2, 3].map((r) => `M ${c - w / 2} ${b - r * 19 + 1} Q ${c} ${b - r * 19 + 9} ${c + w / 2} ${b - r * 19 + 1}`).join(' '), 1, 0.8);
  return o;
}
const pantheon = (c: number, b: number): string => drawn(`M ${c - 44} ${b - 34} A 44 34 0 0 1 ${c + 44} ${b - 34} Z`, 'roof', 1.4) + line(`M ${c - 34} ${b - 52} Q ${c} ${b - 60} ${c + 34} ${b - 52} M ${c - 20} ${b - 63} Q ${c} ${b - 68} ${c + 20} ${b - 63}`, 1, 0.6) + drawn(rect(c - 46, b - 38, 92, 38), 'wall', 1.3) + hatch(rect(c + 28, b - 38, 18, 38), 'h2') + `<g transform="translate(${c} ${b}) scale(.2)">${far(standing('temple', true).d, 0.2)}</g>`;
const trajan = (c: number, b: number): string => drawn(rect(c - 9, b - 14, 18, 14), 'marble', 1.2) + drawn(rect(c - 5, b - 92, 10, 78), 'marble', 1.2) + line([0, 1, 2, 3, 4, 5, 6].map((i) => `M ${c - 5} ${b - 20 - i * 11} l 10 -6`).join(' '), 1, 0.7) + drawn(rect(c - 7, b - 97, 14, 5), 'marble', 1) + put(F.citizen({ cloth: 'gold', arm: 'out' }), c, b - 97, 0.2);
const small = (k: OpusKind, c: number, b: number, w: number): string => { const a = standing(k), q = w / a.w; return `<g transform="translate(${c} ${b}) scale(${n(q * 1000)}e-3)">${far(a.d, q)}</g>`; };
/** what the age had built, and when */
const GREAT: { x: number; b: number; from: number; to?: number; art: (x: number, b: number) => string }[] = [
  { x: 598, b: 300, from: -509, art: (x, b) => drawn(`M ${x - 86} 340 L ${x - 70} ${b - 2} L ${x + 78} ${b - 2} L ${x + 96} 340 Z`, 'shade', 1.2) + hatch(`M ${x - 86} 340 L ${x - 70} ${b - 2} L ${x + 78} ${b - 2} L ${x + 96} 340 Z`, 'h1', 0.6) + temple(x - 46, b, 82, 66, 6, 26) },
  { x: 408, b: 322, from: -55, art: (x, b) => small('theatre', x, b, 92) },
  { x: 236, b: 318, from: -27, art: pantheon },
  { x: 786, b: 330, from: 113, art: trajan },
  { x: 1158, b: 340, from: 80, art: colosseum },
];
/** how many of them stand in a year */
export const greatIn = (year: number): number => GREAT.filter((x) => year >= x.from && (x.to === undefined || year <= x.to)).length;
/** from Marcius, 144 BC, water comes over arches; a second line under Claudius */
const aqueduct = (x0: number, x1: number, y: number, h: number): string => { let d = ''; for (let x = x0; x < x1; x += 15) d += `M ${x + 3} ${y + h} V ${y + 10} a 4.5 4.5 0 0 1 9 0 V ${y + h} Z `; return drawn(rect(x0, y, x1 - x0, h), 'wall', 1) + fill(d, 'far') + line(d, 0.8, 0.7) + line(`M ${x0} ${y + 4} H ${x1}`, 0.9, 0.7); };

/** The sky over the season, and the far hills; behind the row of places. */
export function farHills(year: number, s: Season): string {
  const sun = { spring: [1180, 132, 34], summer: [1120, 96, 40], autumn: [1250, 144, 42], winter: [1300, 160, 32] }[s], r = series(9), winter = s === 'winter'; let lines = '';
  for (let y = 42; y < 200; y += 12) for (let x = r() * 60; x < TOWN.w;) { const l = 90 + r() * 260; lines += `M ${n(x)} ${y} h ${n(l)} `; x += l + 20 + r() * 90; }
  let ridge = 'M -10 210'; for (let x = 0; x <= TOWN.w + 20; x += 20) ridge += ` L ${x} ${n(178 + 16 * Math.sin(x / 150 + 1) + 9 * Math.sin(x / 61))}`;
  return fill(rect(0, 0, TOWN.w, TOWN.h), 'low') + `<circle cx="${sun[0]}" cy="${sun[1]}" r="${sun[2]}" fill="var(--ts-sun)"${winter ? ' opacity=".6"' : ''}/>` + line(lines, 1, 0.25) + (winter ? cloud(140, 96, 300, 20) + cloud(640, 78, 340, 22) + cloud(1120, 104, 280, 18) : s === 'summer' ? cloud(300, 84, 210, 13) : cloud(260, 88, 240, 16) + cloud(900, 74, 220, 15))
    + drawn(`${ridge} V 330 H -10 Z`, winter ? 'marble' : 'far', 1.1) + (year >= -144 ? aqueduct(year >= 52 ? 900 : 1130, 1530, 176, 34) : '');
}
/** The slopes between the hills and the Forum, with the river, the houses, the great buildings, and his own. */
export function midCity(year: number, works: CityWork[]): string {
  const g = cityGrowth(year), at = placed(works), W = TOWN.w, full = new Set(at.map((a) => a.slot)), great = GREAT.filter((x) => year >= x.from && (x.to === undefined || year <= x.to)), r = series(57); let o = '', back = '';
  const slope = `M -10 280 C 240 262 420 292 640 276 C 900 258 1160 292 1530 270 V 560 H -10 Z`;
  o += drawn(slope, 'hill', 1.1) + hatch(slope, 'h1', 0.35);
  // the Tiber comes round from the docks and goes out under the bridge
  const river = 'M -10 262 C 50 256 110 262 138 282 C 152 298 130 314 92 324 C 56 334 20 352 -10 380 V 446 C 50 398 130 388 176 350 C 222 312 206 268 150 250 C 100 238 40 238 -10 240 Z';
  o += drawn(river, 'water', 1.4) + line('M 18 254 h 60 M 100 258 h 44 M 154 288 h 36 M 140 330 h 34 M 44 378 h 60 M 6 408 h 40', 1.1, 0.6);
  // houses, thicker as the city grows, and never on his ground or before a great building
  const taken = (x: number, y: number): boolean => (y > 330 && [...full].some((k) => Math.abs(SLOT[k].x - x) < SLOT[k].w / 2 + 16)) || great.some((q) => Math.abs(q.x - x) < (q.x === 598 ? 96 : 58) && y > q.b - 16 && y < q.b + 12);
  for (const [y, many, w0, h0] of [[300, 30, 28, 26], [322, 32, 32, 30], [348, 34, 36, 34]] as const) { const k = Math.round(many * (0.35 + 0.65 * g)); for (let i = 0; i < k; i++) { const x = (y < 340 ? 290 : 250) + ((i + 0.5 + (r() - 0.5) * 0.5) / k) * (W - 290), tall = g > 0.6 && r() > 0.72, w = w0 * (0.85 + r() * 0.5), h = h0 * (tall ? 1.7 : 0.75 + r() * 0.5), yy = y + r() * 6; if (!taken(x + w / 2, y)) back += house(x, yy, w, h, r).still; else if (r() > 0.8 && y < 330) back += tree(x, yy, 0.6); } if (y === 322) { great.forEach((z) => { back += z.art(z.x, z.b); }); } }
  o += back;
  if (!full.has(0)) o += tree(38, 352, 0.7) + tree(108, 350, 0.6) + house(60, 352, 34, 24, r).still;
  // the bridge of boats and beams, and then of stone
  o += year < -142 ? line('M 88 330 L 192 362 M 82 342 L 184 376', 3) + line('M 104 346 v 14 M 132 355 v 14 M 160 364 v 14', 3) : drawn('M 84 322 L 196 356 L 190 372 L 78 336 Z', 'wall', 1.4) + fill('M 92 341 a 12 10 17 0 1 23 7 Z M 123 351 a 12 10 17 0 1 23 7 Z M 154 361 a 12 10 17 0 1 23 7 Z', 'hole');
  // his own, on ground that has been levelled
  at.sort((a, b) => a.slot - b.slot).forEach(({ w, i, slot }) => {
    const q = SLOT[slot], b = TOWN.mid; let art = onGround(w, q.x, b, q.w, 108);
    if (w.done) { const a = halfUp(w.kind, w.done, `cw${i}`), k = w.kind === 'shrine' ? 0.4 : Math.min(q.w / a.w, 108 / a.h); art = `<g transform="translate(${q.x} ${b}) scale(${n(k * 1000)}e-3)">${far(a.d, k)}</g>`; }
    o += `<g data-work="${i}" class="ct-work" tabindex="0" role="button" aria-label="${w.name}">${drawn(poly([q.x - q.w / 2 - 8, b + 12], [q.x - q.w / 2, b - 1], [q.x + q.w / 2, b - 1], [q.x + q.w / 2 + 8, b + 12]), 'stone', 1.2)}${art}`
      + `<path class="hall-hit" d="${rect(q.x - q.w / 2 - 6, b - 122, q.w + 12, 136)}"/><text x="${q.x}" y="${b + 30}" text-anchor="middle" class="ct-man" aria-hidden="true">${w.name}</text></g>`;
  });
  return o;
}

/** What moves, on a sheet of its own over the plate: each goes the whole way across, and comes again. */
export function movers(year: number, s: Season): string {
  const go = (art: string, y: number, k: number, secs: number, start: number, left = false): string => `<g class="ct-go${left ? ' ct-back' : ''}" style="animation-duration:${secs}s;animation-delay:-${start}s"><g transform="translate(0 ${y}) scale(${left ? -k : k} ${k})"><g class="ct-step">${art}</g></g></g>`;
  const cloak = s === 'winter' ? 'edge' : 'toga2', birds = 'M 0 0 q 7 -7 13 0 q 7 -7 13 0 M 30 -12 q 6 -6 11 0 q 6 -6 11 0 M 40 12 q 6 -6 11 0 q 6 -6 11 0';
  const cart = F.ox() + drawn('M -128 -46 H -62 V -22 H -128 Z', 'roof', 2) + drawn('M -122 -46 h 24 v -18 h -24 Z M -94 -46 h 24 v -14 h -24 Z', 'marble', 1.4) + drawn('M -108 -14 a 14 14 0 1 0 28 0 a 14 14 0 1 0 -28 0 Z', 'edge', 2) + line('M -62 -34 L -40 -40', 3);
  return `<svg class="ct-move" viewBox="0 ${TOWN.top} ${TOWN.w} ${TOWN.h - TOWN.top}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">`
    + `<g class="ct-go ct-air" style="animation-duration:70s;animation-delay:-22s"><g transform="translate(0 92)">${line(birds, 1.6, 0.7)}</g></g>`
    + go(F.citizen({ cloth: 'toga', border: true, arm: 'fold' }), 536, 0.5, 92, 30) + go(F.woman({ cloth: s === 'winter' ? 'edge' : 'red' }), 545, 0.54, 118, 84, true) + go(F.citizen({ cloth: 'roof', arm: 'carry' }), 556, 0.58, 74, 12) + (year < 300 ? go(cart, 571, 0.46, 130, 60) : go(F.citizen({ cloth: 'edge', arm: 'carry' }), 571, 0.62, 100, 60)) + go(F.citizen({ cloth: cloak, arm: 'out', head: 'felt' }), 566, 0.62, 104, 71, true)
    + `<g class="ct-barge">${drawn('M -26 -8 C -16 -4 16 -4 26 -9 L 22 2 H -20 Z', 'roof', 1.3)}${drawn('M -12 -8 h 9 v -8 h -9 Z M 0 -8 h 9 v -7 h -9 Z', 'toga2', 1)}${line('M 18 -8 V -28', 1.6)}</g></svg>`;
}
