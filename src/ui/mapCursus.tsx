// R507, the living map, on the Your-life view: the roads he travelled, drawn red in the manner of the Peutinger Table
// (the medieval copy of a late Roman road map, its roads red lines between twin-towered stations), each from where he
// set out to where he went, along the way a letter would have gone that month (engine/cursus.ts journeyRoads); and,
// while a guest-friend's house or a bust of one the house knows is hovered or clicked, a letter's way to him from where
// you are, dotted, with its days written at its middle. The layout is pure but for the boxes it takes (ui/map.tsx
// mapLayout calls it after every other mark, so a tower takes only the room they have left), so the tests can check it.
import { project } from '../data/mapPath';
import type { GameState } from '../engine/types';
import { journeyLine, journeyRoads, letterTime, routeWords, type End, type JourneyRoad, type Letter } from '../engine/cursus';
import type { Life, PlaceAt } from '../engine/iterVitae';
import type { Box } from './map';

/** The Peutinger Table's red. */
export const ROAD_RED = '#b3261e';
const INK = '#4a3626';
/** A twin-towered station, its foot at 0, 7.4 wide and 7 high at scale 1: the walls with the gate, then the red roofs. */
export const TOWERS_D = {
  walls: 'M-3.3 0V-5H-1.6V-2.9H1.6V-5H3.3V0H0.75V-1.1A0.75 0.75 0 0 0 -0.75 -1.1V0Z',
  roofs: 'M-3.7 -5L-2.45 -7L-1.2 -5Z M1.2 -5L2.45 -7L3.7 -5Z',
};
const f1 = (n: number): string => n.toFixed(1);
const hit = (a: Box, b: Box): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

type Pt = [number, number];
/** One road on the map: its stretches by road (solid) and by sea (dashed), the whole line for the hover, and whether a
 *  journey had gone that way by the year shown. */
export interface JourneyMark { key: string; road: JourneyRoad; land: string; sea: string; all: string; pts: Pt[]; seen: boolean }
export interface TowerMark { key: string; x: number; y: number; k: number }

/** The point a distance d along a line, from its first point (or from its last). */
function along(pts: Pt[], d: number, fromEnd: boolean): Pt | undefined {
  const p = fromEnd ? [...pts].reverse() : pts;
  let left = d;
  for (let i = 1; i < p.length; i++) {
    const len = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (len >= left && len > 0) { const t = left / len; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]; }
    left -= len;
  }
  return undefined;
}
const lineOf = (pts: Pt[]): string => pts.map((p, i) => `${i ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`).join('');
const lengthOf = (pts: Pt[]): number => pts.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
/** A letter's way in map units, its ends moved onto the marks drawn for its places where they stand near them. */
function drawn(l: Letter, a: Pt | undefined, b: Pt | undefined, near: number): { legs: { mode: string; pts: Pt[] }[]; pts: Pt[] } {
  const legs = l.legs.map((g) => ({ mode: g.mode, pts: g.pts.map((p) => project(p[0], p[1]) as Pt) }));
  const first = legs[0]?.pts[0], last = legs[legs.length - 1]?.pts.slice(-1)[0];
  if (a && first && Math.hypot(a[0] - first[0], a[1] - first[1]) <= near) legs[0].pts[0] = a;
  if (b && last && Math.hypot(b[0] - last[0], b[1] - last[1]) <= near) legs[legs.length - 1].pts[legs[legs.length - 1].pts.length - 1] = b;
  const pts: Pt[] = [];
  for (const g of legs) for (const p of g.pts) if (!pts.length || pts[pts.length - 1][0] !== p[0] || pts[pts.length - 1][1] !== p[1]) pts.push(p);
  return { legs, pts };
}

/** The roads of his journeys for the Your-life view, to the year shown (a road first travelled later is not drawn),
 *  each ending on the seal of its place where that seal stands by its town; and a twin-towered station near each end
 *  of a road, one for each place, on the road just short of the place's mark, where it covers no name or mark already
 *  written (`taken`, to which it is added). Pure but for `taken`. */
export function journeyLayout(s0: GameState, life: Life, ctx: { z: number; known: boolean; frame: Box; taken: Box[]; year: number; markAt: (key: string) => Pt | undefined }): { roads: JourneyMark[]; towers: TowerMark[] } {
  const { z, frame, taken, year } = ctx;
  const born = life.places.find((p) => p.spans.some((x) => x.kind === 'born'));
  const roads: JourneyMark[] = [];
  const ends: { key: string; pts: Pt[]; fromEnd: boolean }[] = [];
  for (const r of journeyRoads(s0, born)) {
    const seen = r.trips.some((t) => t.y <= year);
    if (!seen) continue;
    const { legs, pts } = drawn(r.letter, ctx.markAt(r.from.key) ?? at(r.from), ctx.markAt(r.to.key) ?? at(r.to), 14 * z);
    if (pts.length < 2) continue;
    const by = (sea: boolean) => legs.filter((g) => (g.mode === 'sea' || g.mode === 'monsoon') === sea).map((g) => lineOf(g.pts)).join('');
    roads.push({ key: r.key, road: r, land: by(false), sea: by(true), all: lineOf(pts), pts, seen });
    ends.push({ key: r.to.key, pts, fromEnd: true }, { key: r.from.key, pts, fromEnd: false });
  }
  const towers: TowerMark[] = [];
  const k = (ctx.known ? 1.6 : 1.3) * z;
  const inFrame = (b: Box) => b[0] >= frame[0] && b[2] <= frame[2] && b[1] >= frame[1] && b[3] <= frame[3];
  for (const e of ends) {
    if (towers.some((t) => t.key === e.key)) continue;
    for (const d of [10, 14, 19, 26].map((x) => x * z)) {
      const p = along(e.pts, d, e.fromEnd);
      if (!p) break;
      const foot = p[1] + 2.2 * k;
      const box: Box = [p[0] - 3.9 * k, foot - 7.3 * k, p[0] + 3.9 * k, foot + 0.3 * k];
      if (!inFrame(box) || taken.some((q) => hit(q, box))) continue;
      taken.push(box);
      towers.push({ key: e.key, x: p[0], y: foot, k });
      break;
    }
  }
  return { roads, towers };
}
const at = (p: PlaceAt): Pt => project(p.lon, p.lat) as Pt;

/** A letter's way on the map, from where you are (`from`, the pin at `a`) to one the house knows (`to`, his mark at
 *  `b`), leaving this month: the dotted line, and its days written at its middle where they cover no name or mark
 *  (else beside it, else a little way along it). Pure. */
export function letterLayout(from: End, to: End, month: number, year: number, ctx: { z: number; known: boolean; frame: Box; taken: Box[]; a: Pt; b: Pt }): { letter: Letter; d: string; label: { x: number; y: number; text: string } } | undefined {
  const letter = letterTime(from, to, month, { year });
  if (!letter) return undefined;
  const { pts } = drawn(letter, ctx.a, ctx.b, 18 * ctx.z);
  if (Math.hypot(pts[0][0] - ctx.a[0], pts[0][1] - ctx.a[1]) > 0.5) pts.unshift(ctx.a);
  if (Math.hypot(pts[pts.length - 1][0] - ctx.b[0], pts[pts.length - 1][1] - ctx.b[1]) > 0.5) pts.push(ctx.b);
  const total = lengthOf(pts);
  const text = `${letter.days} day${letter.days === 1 ? '' : 's'}`;
  const fs = (ctx.known ? 14 : 11) * ctx.z;
  const w = text.length * fs * 0.55;
  // on the line at its middle, else beside it, else a little way along it either side
  const tries: Pt[] = [0.5, 0.4, 0.6, 0.3, 0.7].flatMap((f) => {
    const mid = along(pts, total * f, false) ?? pts[0];
    const ahead = along(pts, Math.min(total, total * f + 4 * ctx.z), false) ?? pts[pts.length - 1];
    const dx = ahead[0] - mid[0], dy = ahead[1] - mid[1], len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len; // the line's normal
    return [0, 1, -1, 2, -2].map((s): Pt => [mid[0] + nx * s * fs * 0.9, mid[1] + ny * s * fs * 0.9 + fs * 0.35]);
  });
  const boxOf = ([x, y]: Pt): Box => [x - w / 2, y - fs * 0.8, x + w / 2, y + fs * 0.25];
  const inFrame = (b: Box) => b[0] >= ctx.frame[0] && b[2] <= ctx.frame[2] && b[1] >= ctx.frame[1] && b[3] <= ctx.frame[3];
  const spot = tries.find((p) => inFrame(boxOf(p)) && !ctx.taken.some((q) => hit(q, boxOf(p)))) ?? tries[0];
  return { letter, d: lineOf(pts), label: { x: spot[0], y: spot[1], text } };
}

/** The roads and their stations, beneath every mark and name: the pale edges first, then the red, the hovered road
 *  over the rest; each road takes the hover, the shorter over the longer where two run together, so that every road
 *  can be hovered somewhere. */
export function JourneyRoads({ roads, towers, z, hover, setHover }: { roads: JourneyMark[]; towers: TowerMark[]; z: number; hover?: string; setHover: (k: string | undefined) => void }) {
  const hot = (r: JourneyMark): boolean => hover === ';' + r.key;
  const lines = [...roads].sort((a, b) => Number(hot(a)) - Number(hot(b)));
  const hits = [...roads].sort((a, b) => lengthOf(b.pts) - lengthOf(a.pts));
  return (
    <>
      {roads.map((r) => <path key={'e' + r.key} d={r.all} fill="none" stroke="#f7f0de" stroke-width={(hot(r) ? 4.6 : 3.4) * z} stroke-linecap="round" stroke-linejoin="round" opacity=".75" pointer-events="none" />)}
      {lines.map((r) => (
        <g key={r.key} class={`map-journey${hot(r) ? ' hot' : ''}`} pointer-events="none">
          {r.land && <path d={r.land} fill="none" stroke={ROAD_RED} stroke-width={(hot(r) ? 2.3 : 1.6) * z} stroke-linecap="round" stroke-linejoin="round" />}
          {r.sea && <path d={r.sea} fill="none" stroke={ROAD_RED} stroke-width={(hot(r) ? 2 : 1.4) * z} stroke-dasharray={`${f1(4 * z)} ${f1(3 * z)}`} opacity=".8" />}
        </g>
      ))}
      {hits.map((r) => <path key={'h' + r.key} d={r.all} fill="none" stroke="transparent" stroke-width={9 * z} pointer-events="stroke" data-journey={r.key} onMouseEnter={() => setHover(';' + r.key)}><title>{journeyLine(r.road)}</title></path>)}
      {towers.map((t) => (
        <g key={'t' + t.key} class="map-station" transform={`translate(${f1(t.x)} ${f1(t.y)}) scale(${t.k.toFixed(2)})`} pointer-events="none">
          <path d={TOWERS_D.walls} fill="#efe2c0" stroke="#5b3a1e" stroke-width={(0.9 * z / t.k).toFixed(2)} />
          <path d={TOWERS_D.roofs} fill={ROAD_RED} stroke="#5b3a1e" stroke-width={(0.6 * z / t.k).toFixed(2)} />
        </g>
      ))}
    </>
  );
}
/** A letter's way, dotted, beneath the marks and their words (so none is struck through). */
export function LetterRoute({ way, z }: { way: { d: string }; z: number }) {
  return (
    <g class="map-letter" pointer-events="none">
      <path d={way.d} fill="none" stroke="#f7f0de" stroke-width={3.6 * z} stroke-linecap="round" stroke-linejoin="round" opacity=".8" />
      <path d={way.d} fill="none" stroke={INK} stroke-width={2.1 * z} stroke-linecap="round" stroke-linejoin="round" stroke-dasharray={`0.1 ${f1(4.2 * z)}`} />
    </g>
  );
}
/** Its days, over the marks. */
export function LetterDays({ way, halo }: { way: { label: { x: number; y: number; text: string } }; halo: Record<string, string | number> }) {
  return <text x={f1(way.label.x)} y={f1(way.label.y)} text-anchor="middle" class="map-letter-days" {...halo}>{way.label.text}</text>;
}

/** A letter's way in the line beneath the map, after the hovered man's own line. */
export const letterWords = (l: Letter): string => `a letter reaches him in about ${l.days} day${l.days === 1 ? '' : 's'}${l.waits ? `, ${l.waits} of them waiting ${l.waitFor === 'monsoon' ? 'for the monsoon' : 'for the sea to open'}` : ''}, ${routeWords(l)}`;

/** The legend's two lines, when there is a road or a letter to show. */
export function CursusLegend({ roads, letter }: { roads: boolean; letter: boolean }) {
  return (
    <>
      {roads && <span><svg class="pin-ico" viewBox="-13 -8 26 10" width="26" height="10"><path d="M-12 0H12" stroke={ROAD_RED} stroke-width="1.6" /><path d={TOWERS_D.walls} fill="#efe2c0" stroke="#5b3a1e" stroke-width="0.8" transform="translate(0 1.5)" /><path d={TOWERS_D.roofs} fill={ROAD_RED} transform="translate(0 1.5)" /></svg> the roads of your journeys, from where you set out (dashed: by sea), as a letter went; hover one for the days</span>}
      {letter && <span><svg class="pin-ico" viewBox="0 -4 26 8" width="24" height="8"><path d="M2 0H24" stroke={INK} stroke-width="2.1" stroke-linecap="round" stroke-dasharray="0.1 4.2" /></svg> a letter's way from where you are this month, with its days (hover or click a guest-friend's house or a bust)</span>}
    </>
  );
}
