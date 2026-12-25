// The map of Conquest, kept readable (R737): where the names stand and where the armies stand, so that none of them covers
// another; the season on the ground; smoke over a town that is shut in; a frontier that moves. Pure, in plain inputs, so that
// ui/conquestMap.tsx only has to lay out what it is given.
import type { Conquest } from '../engine/conquest/state';
import { seasonAt } from '../engine/conquest/state';
import { series, n } from './titleScene';

export interface Box { x: number; y: number; w: number; h: number }
export interface MapTown { k: string; /** the foot of the town, in pixels */ x: number; y: number; /** how broad its name is, and the side it would rather have */ nw: number; tag?: 'l' | 'r' | 't' | 'b'; /** half the breadth of the town itself */ half: number; /** it is shut in, and smoke stands over it */ smoke?: boolean; /** the sign of what it gives, which stands beside it */ sign?: Box }
export interface MapArmy { id: number; at: string; w: number; h: number; /** how broad its leader and his name are without the men */ thin?: number }
export interface Layout { names: Record<string, Box>; armies: Record<number, Box & { /** it stands off, and a line ties it to its town */ off: boolean; /** there is room for the leader alone */ thin?: boolean }> }
const over = (a: Box, b: Box, pad = 0): number => { const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + pad, h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + pad; return w > 0 && h > 0 ? w * h : 0; };
export const townBox = (t: MapTown): Box => ({ x: t.x - t.half, y: t.y - t.half * 1.36, w: t.half * 2, h: t.half * 1.36 + 3 });
type Stand = Layout['armies'][number];
const LINE = 19;
/** Names and armies, each in the best place that is left. Each in turn looks again while the others stand, and then in twos. */
export function layMap(towns: readonly MapTown[], armies: readonly MapArmy[], bounds?: Box): Layout {
  const by = new Map(towns.map((t) => [t.k, t])), names: Record<string, Box> = {}, men: Layout['armies'] = {}, blocks = towns.map(townBox);
  const out = (b: Box): number => (bounds ? Math.max(0, bounds.x - b.x) + Math.max(0, b.x + b.w - bounds.x - bounds.w) + Math.max(0, bounds.y - b.y) + Math.max(0, b.y + b.h - bounds.y - bounds.h) : 0) * 200;
  const nameSpots = (t: MapTown): [Box, number][] => {
    const h = LINE, H = t.half * 1.36, at = (x: number, y: number): Box => ({ x, y, w: t.nw, h }), want = t.tag ?? 'b', cost = (s: string) => (s === want ? 0 : 26);
    return [[at(t.x + t.half + 3, t.y - H * 0.62), cost('r')], [at(t.x - t.half - 3 - t.nw, t.y - H * 0.62), cost('l')], [at(t.x - t.nw / 2, t.y + 5), cost('b')], [at(t.x - t.nw / 2, t.y - H - h + 1), cost('t')],
      [at(t.x + t.half * 0.4, t.y + 5), 34], [at(t.x - t.half * 0.4 - t.nw, t.y + 5), 34], [at(t.x + t.half * 0.4, t.y - H - h + 1), 38], [at(t.x - t.half * 0.4 - t.nw, t.y - H - h + 1), 38], [at(t.x + t.half + 3, t.y - H * 1.1), 40], [at(t.x - t.half - 3 - t.nw, t.y - H * 1.1), 40], [at(t.x + t.half + 3, t.y - 6), 40], [at(t.x - t.half - 3 - t.nw, t.y - 6), 40],
      // where those are taken: anywhere round the town, the nearer the better
      ...[-H - h - 9, -H - h - 3, 6, 14].flatMap((y) => [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((q): [Box, number] => [at(t.x - t.nw / 2 + q * (t.nw / 2 + t.half), t.y + y), 44 + Math.abs(q) * 12 + (y > 6 || y < -H - h - 4 ? 12 : 0)])),
      ...[-H - h * 0.7, -H, -H * 0.8, -H * 0.4, -H * 0.2, 1].flatMap((y) => [3, 11].flatMap((q): [Box, number][] => [[at(t.x + t.half + q, t.y + y), 42 + q], [at(t.x - t.half - q - t.nw, t.y + y), 42 + q]]))];
  };
  /** an army belongs to the town it is nearest to: standing nearer to another would tell a lie */
  const lies = (x: number, y: number, own: MapTown): number => { const d = Math.hypot(x - own.x, y - own.y + own.half * 0.6); let s = 0; for (const t of towns) if (t !== own) { const e = Math.hypot(x - t.x, y - t.y + t.half * 0.6); if (e < d) s += 150 + (d - e) * 5; } return s; };
  const armySpots = (a: MapArmy): [Stand, number][] => {
    const t = by.get(a.at)!, l: [Stand, number][] = [], H = t.half * 1.36;
    for (const thin of a.thin ? [false, true] : [false]) {
      const w = thin ? a.thin! : a.w, more = thin ? 45 : 0, put = (cx: number, top: number, cost: number, off: boolean) => l.push([{ x: cx - w / 2, y: top, w, h: a.h, off, ...(thin ? { thin } : {}) }, cost + more + lies(cx, top + a.h / 2, t)]);
      put(t.x + 8, t.y + 4, 0, false); put(t.x - 14, t.y + 4, 8, false); put(t.x + 26, t.y + 4, 14, false); put(t.x + t.half + w / 2 + 2, t.y - a.h * 0.55, 30, false); put(t.x - t.half - w / 2 - 2, t.y - a.h * 0.55, 30, false);
      for (let ring = 0; ring < 6; ring++) for (let q = 0; q < 16; q++) { const g = (q / 16) * 6.2832 + ring * 0.2, r = 1 + ring * 0.3, cx = t.x + Math.cos(g) * (t.half + w / 2 + 6) * r, cy = t.y - H / 2 + Math.sin(g) * (H / 2 + a.h / 2 + 6) * r; put(cx, cy - a.h / 2, 60 + ring * 150 + Math.abs(Math.sin(g)) * 6, ring > 0); }
    }
    return l;
  };
  // What a place costs by itself is counted once: how far it is from the best one, off the map, on a town, in the smoke.
  type Piece = { name: boolean; id: string | number; own: string; spots: [Box, number][]; at: number };
  const alone = (b: Box, cost: number, own: string, name: boolean): number => {
    let s = cost + out(b); towns.forEach((t, i) => { if (t.sign) s += over(b, t.sign, 1) * (name ? 40 : 3); if (!name || t.k !== own) s += over(b, blocks[i], 1) * (name ? 9 : 3); if (t.smoke) s += over(b, { x: t.x - 12, y: t.y - t.half * 2.3, w: 34, h: t.half }) * 2; }); return s;
  };
  const piece = (name: boolean, id: string | number, own: string, l: [Box, number][]): Piece => { const spots = l.map(([b, cost]): [Box, number] => [b, alone(b, cost, own, name)]).sort((a, b) => a[1] - b[1]); return { name, id, own, spots, at: 0 }; };
  const all: Piece[] = [...armies.filter((a) => by.has(a.at)).map((a) => piece(false, a.id, a.at, armySpots(a))), ...towns.map((t) => piece(true, t.k, t.k, nameSpots(t)))];
  // What two cost each other: words that run together cannot be read at all, so that costs more than any place out of the way, and side by side they want a space between.
  // Two names that touch at all cost as much as the farthest place does: a small slip used to be cheaper than a step aside (R750).
  // ...and so do a name and the line under an army that says whose it is (R787).
  const tagOf = (b: Box): Box => ({ x: b.x, y: b.y + b.h - 16, w: b.w, h: 15 });
  const pair = (p: Piece, a: Box, q: Piece, b: Box): number => (p.name || q.name ? over({ x: a.x - 4, y: a.y, w: a.w + 8, h: a.h }, b, 1) * 8 + (over(p.name ? a : tagOf(a), q.name ? b : tagOf(b)) > 0 ? 300 : 0) : over(a, b, 2) * 5);
  const rest = (p: Piece, b: Box, but?: Piece): number => { let s = 0; for (const q of all) if (q !== p && q !== but) s += pair(p, b, q, q.spots[q.at][0]); return s; };
  const settle = (p: Piece): boolean => { let low = Infinity, top = p.at; for (let i = 0; i < p.spots.length; i++) { const [b, c] = p.spots[i]; if (c >= low) break; const s = c + rest(p, b); if (s < low - 0.001) { low = s; top = i; } } const moved = top !== p.at; p.at = top; return moved; };
  const middle = (p: Piece): [number, number] => { const [b] = p.spots[p.at]; return [b.x + b.w / 2, b.y + b.h / 2]; }, trouble = (p: Piece): number => rest(p, p.spots[p.at][0]) + p.spots[p.at][1];
  for (let round = 0; round < 4; round++) {
    for (let sweep = 0; sweep < 5; sweep++) if (!all.map(settle).some(Boolean)) break;
    // whatever is still covered moves together with what stands in its way: one at a time they would only wait for each other
    const stuck = all.filter((p) => trouble(p) > (p.name ? 80 : 170)); let better = false;
    for (const p of stuck) {
      const [x, y] = middle(p), near = all.filter((q) => q !== p).map((q) => { const [a, b] = middle(q); return { q, d: Math.hypot(a - x, (b - y) * 1.6) }; }).filter((z) => z.d < 210).sort((a, b) => a.d - b.d).slice(0, 8);
      for (const { q } of near) {
        const P = p.spots.map(([b, c]) => c + rest(p, b, q)), Q = q.spots.map(([b, c]) => c + rest(q, b, p)); let low = P[p.at] + Q[q.at] + pair(p, p.spots[p.at][0], q, q.spots[q.at][0]) - 0.001, top: [number, number] | undefined;
        for (let i = 0; i < P.length; i++) if (P[i] < low) for (let k = 0; k < Q.length; k++) if (P[i] + Q[k] < low) { const s = P[i] + Q[k] + pair(p, p.spots[i][0], q, q.spots[k][0]); if (s < low) { low = s; top = [i, k]; } }
        if (top) { [p.at, q.at] = top; better = true; }
      }
    }
    if (better) continue;
    // and if that is not enough, it takes the place it wants, and those who stood there look for another
    const sum = (): number => all.reduce((t, p) => t + p.spots[p.at][1] + rest(p, p.spots[p.at][0]) / 2, 0); let now = sum();
    for (const p of stuck) for (let i = 0; i < Math.min(26, p.spots.length); i++) {
      const was = all.map((q) => q.at); p.at = i; const b = p.spots[i][0], moved = all.filter((q) => q !== p && pair(p, b, q, q.spots[q.at][0]) > 0); if (moved.length > 4) { p.at = was[all.indexOf(p)]; continue; }
      for (let k = 0; k < 2; k++) for (const q of moved) settle(q);
      const s = sum(); if (s < now - 0.01) { now = s; better = true; } else all.forEach((q, k) => { q.at = was[k]; });
    }
    if (!better) break;
  }
  // the last to move may have left room for the others
  for (let sweep = 0; sweep < 6; sweep++) if (!all.map(settle).some(Boolean)) break;
  for (const p of all) if (p.name) names[p.id] = p.spots[p.at][0]; else men[p.id as number] = p.spots[p.at][0] as Stand;
  return { names, armies: men };
}
/** how much of what must be read lies over something else: nothing, if the map is a good one */
export function crowded(l: Layout, towns: readonly MapTown[]): number { const all: Box[] = [...Object.values(l.names), ...Object.values(l.armies)]; let s = 0; all.forEach((a, i) => { for (const b of all.slice(i + 1)) s += over(a, b); }); const own = Object.keys(l.names); all.forEach((a, i) => towns.forEach((t) => { if (own[i] !== t.k) s += over(a, townBox(t)); })); return s; }

/** The season on the land: snow and bare strokes, young corn, ripe fields, stubble. `cells` are the countries of the towns (conquestArt.ts cellsOf). */
export function seasonArt(c: Conquest, at: Record<string, [number, number]>, u: number, box: readonly [number, number, number, number]): string {
  const s = ['Spring', 'Summer', 'Autumn', 'Winter'].indexOf(seasonAt(c)), r = series(41 + s), f = (v: number) => n(v * u); let field = '', dots = '';
  if (s === 3) { // drifts, and the tracks of the wind
    for (let i = 0; i < 260; i++) { const x = box[0] + r() * box[2], y = box[1] + r() * box[3] * 0.62, w = u * (1 + r() * 3); field += `M${n(x)} ${n(y)}q${n(w / 2)} ${n(-w * 0.16)} ${n(w)} 0`; dots += `M${n(x + w * 2)} ${n(y + u)}h.01`; }
    return `<g clip-path="url(#cq-land)" class="cq-season"><rect x="${n(box[0])}" y="${n(box[1])}" width="${n(box[2])}" height="${n(box[3])}" fill="var(--cq-snow)" opacity=".42"/><path d="${field}" fill="none" stroke="var(--cq-snow)" stroke-width="${f(0.34)}" stroke-linecap="round"/><path d="${dots}" stroke="var(--cq-snow)" stroke-width="${f(0.6)}" stroke-linecap="round"/></g>`;
  }
  // the fields round every town, in strips
  for (const [x, y] of Object.values(at)) for (let i = 0; i < 5; i++) { const a = r() * 6.283, d = u * (4.4 + r() * 3.2), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.7, w = u * (1.2 + r() * 0.9), h = u * (0.55 + r() * 0.35); for (let k = 0; k < 5; k++) field += `M${n(px - w / 2 + (k / 4) * w)} ${n(py - h / 2)}l${n(-u * 0.24)} ${n(h)}`; }
  return `<g clip-path="url(#cq-land)" class="cq-season"><path d="${field}" fill="none" stroke="var(--cq-${s === 0 ? 'spring' : s === 1 ? 'summer' : 'autumn'})" stroke-width="${f(s === 1 ? 0.3 : 0.22)}" stroke-linecap="round" opacity=".8"/></g>`;
}
/** Smoke over a town that is shut in, on the scale of the town (forty units broad, its foot on 0,0). */
export const siegeSmoke = (seed: number): string => { const r = series(seed + 3), puff = (x: number, y: number, q: number) => `M${n(x - q)} ${n(y)}a${n(q)} ${n(q * 0.8)} 0 1 1 ${n(q * 1.1)} ${n(-q * 0.7)}a${n(q * 0.8)} ${n(q * 0.8)} 0 1 1 ${n(q)} ${n(q * 0.9)}q${n(-q)} ${n(q * 0.7)} ${n(-q * 2.1)} ${n(-q * 0.2)}z`; return [0, 1, 2, 3].map((i) => `<path class="ww-smoke" style="--i:${i + seed}" d="${puff(-5 + i * 5 + r() * 3, -24 - i * 10, 4.4 + i * 2.2)}" fill="var(--cq-ink)" opacity="${n(0.46 - i * 0.08)}"/>`).join('') + '<path d="M-9 -15c-3 -5 1 -7 1 -12c4 3 4 5 5 6c1 -3 0 -5 0 -7c6 4 8 9 4 13z" fill="#d9641f" stroke="var(--cq-ink)" stroke-width="1"/>'; };

/** Ground that has just changed hands: the old colour runs out of it, and a stroke of the new one goes round its border (ui/war.css .cq-shift). */
export const shiftArt = (cells: Record<string, string>, list: readonly { k: string; from: string; to: string }[], u: number): string => (list.length ? `<g clip-path="url(#cq-land)">${list.map(({ k, from, to }) => `<path class="cq-old-hold" d="${cells[k]}" fill="var(--cq-${from})" fill-opacity=".5"/><path class="cq-stroke" d="${cells[k]}" pathLength="1" fill="none" stroke="var(--cq-${to})" stroke-width="${n(u * 0.8)}" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}</g>` : '');
