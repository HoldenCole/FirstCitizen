// What Conquest is drawn with (R731, engine/conquest/): the country of a war, held by whoever holds its towns; the towns; the
// armies that march over it; and the men of each kind and people. The land, the rivers and the crests are the world map's own
// (data/mapPath.ts, ui/map.tsx), the men are the stage's (ui/stageFigures.ts).
import type { Kind, War } from '../data/conquest';
import { LAKES_PATH, LAND_PATH, project, RIVERS } from '../data/mapPath';
import { RANGES } from '../data/mapRelief';
import { near, sideOf, war, type Conquest, type Unit, type Who } from '../engine/conquest/state';
import type { FoeLook } from '../engine/stage';
import { landPaths, linesOf, smoothPath } from './mapGeom';
import { RELIEF_D } from './map';
import * as F from './stageFigures';
import { n } from './titleScene';
import { campArt, ownMan, ownSign } from './conquestOwn';

type Pt = [number, number];
export interface Sheet { /** the whole sheet, and the part that must be seen, in the map's own measure */ box: [number, number, number, number]; core: [number, number, number, number]; /** a hundredth of the breadth of the war */ u: number; at: Record<string, Pt> }
/** Towns that lie close together are drawn a little apart, as an old map would do it, so that an army can stand at each: never off the land. */
function apart(at: Record<string, Pt>, u: number): Record<string, Pt> {
  const keys = Object.keys(at), l = keys.map((k): Pt => [...at[k]]), home = keys.map((k) => at[k]), rings = linesOf(LAND_PATH).filter((r) => r.length > 12);
  const land = ([x, y]: Pt): boolean => { let on = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) on = !on; return on; };
  const dry = home.map(land), put = (i: number, p: Pt) => { const d = Math.hypot(p[0] - home[i][0], p[1] - home[i][1]); if (d < u * 3.4 && (!dry[i] || land(p))) l[i] = p; };
  for (let t = 0; t < 40; t++) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const dx = l[j][0] - l[i][0], dy = l[j][1] - l[i][1], r = Math.hypot(dx / (u * 9.4), dy / (u * 6.4)); if (r >= 1) continue;
    const m = Math.hypot(dx, dy) || 1, push = Math.min(u * 0.4, ((1 / Math.max(r, 0.2) - 1) * m) / 2); put(i, [l[i][0] - (dx / m) * push, l[i][1] - (dy / m) * push]); put(j, [l[j][0] + (dx / m) * push, l[j][1] + (dy / m) * push]);
  }
  return Object.fromEntries(keys.map((k, i) => [k, l[i]]));
}
const SHEETS = new Map<string, Sheet>();
export function sheetOf(w: War): Sheet {
  const have = SHEETS.get(w.id); if (have) return have;
  const [x0, y1] = project(w.frame[0], w.frame[1]), [x1, y0] = project(w.frame[2], w.frame[3]), W = x1 - x0, H0 = y1 - y0, H = H0 * 1.1, mx = Math.max(W * 0.8, (H * 3.8 - W) / 2) /* a high war on a broad screen: no edge of the sheet is seen */, my = H * 0.6;
  const u = Math.max(W, H * 1.7) / 100, at = apart(Object.fromEntries(Object.entries(w.places).map(([k, p]) => [k, project(...p.at)])), u);
  const s: Sheet = { box: [x0 - mx, y0 - H0 * 0.07 - my, W + 2 * mx, H + 2 * my], core: [mx, my, W, H], u, at };
  SHEETS.set(w.id, s); return s;
}
/** The country that belongs to each town: the ground nearer to it than to any other, its frontiers drawn along the rivers and the crests. */
const CELLS = new Map<string, Record<string, string>>();
export function cellsOf(w: War): Record<string, string> {
  const have = CELLS.get(w.id); if (have) return have;
  const s = sheetOf(w), [bx, by, bw, bh] = s.box, keys = Object.keys(w.places), pts: Pt[] = [...keys.map((k) => s.at[k]), ...w.bare.map((p) => project(...p))], out: Record<string, string> = {}, polys: Pt[][] = [];
  keys.forEach((_k, i) => {
    let poly: Pt[] = [[bx, by], [bx + bw, by], [bx + bw, by + bh], [bx, by + bh]]; const a = pts[i];
    pts.forEach((b, j) => {
      if (i === j) return;
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], side = (p: Pt) => (p[0] - mx) * dx + (p[1] - my) * dy, next: Pt[] = [];
      poly.forEach((p, q) => { const r = poly[(q + 1) % poly.length], u = side(p), v = side(r); if (u <= 0) next.push(p); if (u < 0 !== v < 0 && u !== v) { const t = u / (u - v); next.push([p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t]); } });
      poly = next;
    });
    polys.push(poly.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]));
  });
  const d = landPaths(polys, RIVERS.flatMap((r) => linesOf(r.d)), RANGES.map((g) => g.crest.map(([lo, la]) => project(lo, la))));
  keys.forEach((k, i) => { out[k] = d[i]; });
  CELLS.set(w.id, out); return out;
}
const bend = (a: Pt, b: Pt, k: number): string => { const mx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * k, my = (a[1] + b[1]) / 2 - (b[0] - a[0]) * k; return `M${n(a[0])} ${n(a[1])}Q${n(mx)} ${n(my)} ${n(b[0])} ${n(b[1])}`; };
const wayOf = (w: War, a: string, b: string): { sea: boolean; k: number } => { const i = w.lanes.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a)); if (i >= 0) return { sea: true, k: (w.lanes[i][0] === a ? 1 : -1) * (i % 2 ? 0.14 : -0.14) }; const j = w.roads.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a)); return { sea: false, k: (w.roads[j]?.[0] === a ? 1 : -1) * (j % 2 ? 0.06 : -0.06) }; };
/** the road, or the lane, between two places */
export const roadD = (w: War, a: string, b: string): string => { const s = sheetOf(w), x = wayOf(w, a, b); return bend(s.at[a], s.at[b], x.k); };
/** The country, without anybody in it. */
export function countryArt(w: War): string {
  const s = sheetOf(w), [x, y, W, H] = s.box, u = s.u, f = (v: number) => n(v * u);
  const over = (a: string, b: string) => !!w.crossings?.some(([p, q]) => (p === a && q === b) || (p === b && q === a)), roads = w.roads.filter(([a, b]) => !over(a, b)).map(([a, b]) => roadD(w, a, b)).join(''), lanes = w.lanes.map(([a, b]) => roadD(w, a, b)).join('');
  return `<defs><clipPath id="cq-land"><path d="${LAND_PATH}"/></clipPath></defs><rect x="${n(x)}" y="${n(y)}" width="${n(W)}" height="${n(H)}" fill="var(--cq-sea)"/>`
    + `<path d="${LAND_PATH}" fill="none" stroke="var(--cq-shoal)" stroke-width="${f(1.1)}" stroke-linejoin="round"/><path d="${LAND_PATH}" fill="var(--cq-land)"/><!--cells-->`
    + `<g clip-path="url(#cq-land)">${RIVERS.map((r) => `<path d="${r.d}" fill="none" stroke="var(--cq-river)" stroke-width="${f(w.crossings ? 0.7 : 0.26)}" stroke-linejoin="round"/>`).join('')}<path d="${LAKES_PATH}" fill="var(--cq-sea)" stroke="var(--cq-coast)" stroke-width="${f(0.1)}"/><path d="${RELIEF_D}" fill="none" stroke="var(--cq-ink)" stroke-width="${f(0.22)}" stroke-linejoin="round" stroke-linecap="round" opacity=".42"/></g>`
    + `<path d="${LAND_PATH}" fill="none" stroke="var(--cq-coast)" stroke-width="${f(0.2)}" stroke-linejoin="round"/>`
    + `<path d="${roads}" fill="none" stroke="var(--cq-paper)" stroke-width="${f(0.72)}" stroke-linecap="round" opacity=".85"/><path d="${roads}" fill="none" stroke="var(--cq-road)" stroke-width="${f(0.3)}" stroke-linecap="round"/>`
    + `<path d="${lanes}" fill="none" stroke="var(--cq-lane)" stroke-width="${f(0.24)}" stroke-linecap="round" stroke-dasharray="${f(0.1)} ${f(0.72)}"/>`;
}
/** Whose the country is now. */
export function heldArt(c: Conquest): string {
  const w = war(c), cells = cellsOf(w), u = sheetOf(w).u;
  return `<g clip-path="url(#cq-land)">${Object.keys(cells).map((k) => `<path class="cq-cell" d="${cells[k]}" fill="var(--cq-${c.towns[k].owner === 2 ? 'none' : c.towns[k].owner === c.me ? 'mine' : 'his'})" fill-opacity="${c.towns[k].owner === 2 ? 0.55 : 0.34}" stroke="var(--cq-ink)" stroke-opacity=".34" stroke-width="${n(u * 0.12)}"/>`).join('')}</g>`;
}
/** A town: roofs in the open, or a wall with its towers, or a seat with its temple on the hill. Forty units broad, standing on 0,0. */
export function townArt(rank: 'open' | 'walls' | 'seat', whose: string, garr: number, camp?: boolean): string {
  if (camp) return campArt(whose, garr);
  const p = (d: string, c: string, w = 1.6) => `<path d="${d}" fill="var(--cq-${c})" stroke="var(--cq-ink)" stroke-width="${w}" stroke-linejoin="round"/>`;
  const house = (x: number, y: number, k: number) => p(`M${x} ${y}v${-8 * k}h${13 * k}v${8 * k}Z`, 'wall') + p(`M${x - 1.6 * k} ${y - 8 * k}l${8 * k} ${-6 * k}l${8 * k} ${6 * k}Z`, 'roof');
  const flag = (x: number, y: number) => `<path d="M${x} ${y}v-17" stroke="var(--cq-ink)" stroke-width="1.8" fill="none"/>${p(`M${x} ${y - 17}l13 3.6l-13 4.4Z`, whose, 1.3)}`;
  if (rank === 'open') return house(-16, -7, 0.9) + house(1, -8, 1) + house(-8, 0, 1.05) + flag(9, -15);
  const temple = rank === 'seat' ? p('M-12 -14V-26H12V-14Z', 'wall') + `<path d="M-7 -14v-11M-2.4 -14v-11M2.4 -14v-11M7 -14v-11" stroke="var(--cq-ink)" stroke-width="1.5"/>` + p('M-14.5 -26L0 -35L14.5 -26Z', 'roof') + flag(0, -34) : house(-7, -12, 1) + flag(0, -24);
  const wall = (y: number) => p(`M-20 ${y}V${y - 11}h4v-3h4v3h4v-3h4v3h4v-3h4v3h4v-3h4v3h4v-3h4v3h0V${y}Z`, 'wall'), tower = (x: number) => p(`M${x - 4.6} 1V-17h2.2v-2.6h1.6v2.6h1.6v-2.6h1.6v2.6h2.2V1Z`, 'wall');
  // the men on the walls, as heads over the battlements
  const men = Array.from({ length: Math.min(6, garr) }, (_, i) => `<circle cx="${n(-13 + (26 / Math.max(1, Math.min(6, garr) - 1 || 1)) * i)}" cy="-16.6" r="2.3" fill="var(--cq-${whose})" stroke="var(--cq-ink)" stroke-width="1"/>`).join('');
  return temple + men + wall(0) + tower(-20) + tower(20) + p('M-4 0v-5.4a4 4 0 0 1 8 0V0Z', 'gate', 1.2);
}

// —— the men ——
/** One man of a kind, of a people, a hundred units tall with his feet on 0,0. He faces right; his shield is painted for his side. */
export function manArt(c: Conquest, side: Who, k: Kind, name?: string, /** the people of the place, where they are nobody's men (R837) */ as?: FoeLook): string {
  const o = sideOf(c, side), s = as && as !== o.look ? { ...o, look: as, folk: undefined } : o, w = war(c), l = s.look === 'romans' ? F.romansOf(w.age, w.year) : F.foesOf(s.look, w.age, w.year, s.folk), tone = side === c.me ? 'cq-mine' : 'cq-his';
  const own = { paint: tone, shieldNear: false }, base = l[0], alone = name ? undefined : ownMan(s.look, k, tone); if (alone) return alone;
  if (/slingers|Archers|archers|bow|javelins/.test(name ?? '') || k === 'light') return F.warrior({ helm: s.look === 'romans' || s.look === 'tribes' ? 'hair' : 'cap', shield: 'small', ...own, tunic: 'toga2', cloak: tone, arm: /archer|bow|Cretan/i.test(name ?? s.units.light ?? '') ? 'bow' : 'throw', ...(/archer|bow|Cretan/i.test(name ?? s.units.light ?? '') ? { shield: 'none' as const } : {}) });
  if (k === 'horse') return F.rider({ ...(s.look === 'tribes' ? l[1] : base), ...own, shield: 'round', arm: 'spear', cloak: tone }, side === c.me ? 'roof' : 'edge', s.look === 'mailed');
  if (k === 'beasts') return F.elephant().replace(/--ts-red\b/g, `--ts-${tone}`); // the cloth under the tower is the side's
  if (k === 'guard') return F.warrior({ ...base, ...own, plume: tone, cloak: tone, coat: 'mail', ...(s.look === 'romans' ? { helm: w.age === 'late' ? 'ridge' as const : 'crested' as const } : { helm: 'bronze' as const }) });
  return F.warrior({ ...l[1], ...own, ...(s.look === 'pikes' ? { arm: 'pike' as const } : {}) });
}
/** The leader, on his horse, with his side's sign beside him. */
export function chiefArt(c: Conquest, side: Who): string {
  const s = sideOf(c, side), w = war(c), base = (s.look === 'romans' ? F.romansOf(w.age, w.year) : F.foesOf(s.look, w.age, w.year, s.folk))[0], tone = side === c.me ? 'cq-mine' : 'cq-his';
  return `<g transform="translate(-34 -6)">${ownSign(s.look, tone) ?? F.banner(tone)}</g>${F.rider({ ...base, paint: tone, cloak: tone, plume: tone, shield: 'none', arm: 'stand', shieldNear: false }, 'toga', false)}`;
}
/** An army as it stands on the map: its leader, and as many men behind him as it has bands. It faces right. */
export function armyArt(c: Conquest, side: Who, units: readonly Unit[]): string {
  let o = '';
  const show = units.slice(0, 8);
  show.forEach((x, i) => { const row = i % 2, col = Math.floor(i / 2); o += `<g transform="translate(${-66 - col * 34 - row * 13} ${row ? 9 : -10}) scale(${x.k === 'beasts' ? 0.74 : x.k === 'horse' ? 0.72 : 0.88})" opacity="${n(0.45 + x.men * 0.0055)}">${manArt(c, side, x.k, x.name)}</g>`; });
  return `${o}<g transform="scale(.92)">${chiefArt(c, side)}</g>`;
}
/** A line that shows a march: his, as he means it, or yours, as it would be. */
export function marchArt(w: War, from: string, to: string, cls: string): string {
  const s = sheetOf(w), a = s.at[from], b = s.at[to], x = wayOf(w, from, to), mx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * x.k, my = (a[1] + b[1]) / 2 - (b[0] - a[0]) * x.k, q = (t: number): Pt => [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * mx + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * my + t * t * b[1]];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), t0 = Math.min(0.3, (s.u * 3.2) / len), t1 = Math.max(0.6, 1 - (s.u * 3) / len), pts = Array.from({ length: 9 }, (_, i) => q(t0 + ((t1 - t0) * i) / 8)), e = pts[8], p = pts[6], l = Math.hypot(e[0] - p[0], e[1] - p[1]) || 1, ux = (e[0] - p[0]) / l, uy = (e[1] - p[1]) / l, k = s.u * 1.5;
  return `<g class="${cls}"><path d="${smoothPath(pts)}" fill="none" stroke-width="${n(s.u * 0.62)}" stroke-linecap="round"/><path d="M${n(e[0] + ux * k)} ${n(e[1] + uy * k)}L${n(e[0] - uy * k * 0.72)} ${n(e[1] + ux * k * 0.72)}L${n(e[0] + uy * k * 0.72)} ${n(e[1] - ux * k * 0.72)}Z" stroke="none"/></g>`;
}
export const besieged = (c: Conquest, at: string): boolean => c.armies.some((a) => a.at === at && c.towns[at].owner !== a.side);
export { near };
