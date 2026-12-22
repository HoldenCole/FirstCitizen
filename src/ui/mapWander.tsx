// The wandering peoples on the world map (R475). Each road Rome has heard of (engine/migrantes.ts roadsNow) is drawn in
// the Wars view, and in Your life, whose slider sets the year (ui/map.tsx asOf): a dashed line through its dated legs, a
// small dot at each, an arrowhead and a mark at the latest, and the years written small beside the legs where there is
// room. Hovered, focused or clicked, the line beneath the map tells every leg so far, each with its year. The layout is
// pure, so the tests can check it; ui/map.tsx mapLayout calls it last, so its words stand clear of every name and mark
// already written and take nothing from them.
import type { GameState } from '../engine/types';
import { project } from '../data/mapPath';
import { legYear, roadsNow } from '../engine/migrantes';
import { smoothPath } from './mapGeom';
import type { Box } from './map';

/** A wandering's ink: slate blue, apart from the red of the wars, the gold and violet of the bonds, the brown of the
 *  roads and the pale blue of the rivers. */
export const WANDER_COLOUR = '#33415c';

type Anchor = 'start' | 'middle' | 'end';
/** A year written beside a leg: where, and how it is anchored. */
export interface WanderWord { x: number; y: number; a: Anchor; text: string }
export interface WanderMark {
  id: string;
  people: string;
  /** the road up to the foot of its arrowhead ('' for a road of one leg), and the whole road, which takes the hover */
  d: string;
  full: string;
  head?: string;
  /** the legs before the latest, a small dot each, of radius dr */
  dots: [number, number][];
  dr: number;
  /** the mark at the latest leg */
  x: number;
  y: number;
  r: number;
  /** the years beside the legs, where there was room; the latest with the people's name where that fits */
  words: WanderWord[];
  fs: number;
  /** the latest leg, for the tooltip: "Vercellae, 101 BC" */
  last: string;
}

/** Rough box of a line of text in map units, measured as ui/map.tsx measures its names. */
function textBox(x: number, y: number, text: string, size: number, anchor: Anchor, k = 0.55): Box {
  const w = text.length * size * k;
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return [x0, y - size * 0.75, x0 + w, y + size * 0.2];
}
const overlaps = (a: Box, b: Box): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const f1 = (v: number): string => v.toFixed(1);
const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/** Where the map draws each road Rome knows of in the state's year, and where its years go: beside each leg (the first
 *  leg of each year, the latest year with the people's name), right of it, left, above or below, or aslant, inside the
 *  frame and clear of every box in `taken`, to which each mark, dot and word is added. Pure but for `taken`. */
export function wanderLayout(s: GameState, o: { known: boolean; z: number; box: { x: number; y: number; w: number; h: number }; taken: Box[] }): WanderMark[] {
  const { known, z, box, taken } = o;
  const k = (known ? 1.5 : 1.2) * z;
  const fs = (known ? 13 : 9.5) * z;
  const dotR = 1.5 * k;
  const frame: Box = [box.x + 10 * z, box.y + 10 * z, box.x + box.w - 10 * z, box.y + box.h - 10 * z];
  const inFrame = (b: Box): boolean => b[0] > frame[0] && b[2] < frame[2] && b[1] > frame[1] && b[3] < frame[3];
  const place = (x: number, y: number, r: number, text: string): WanderWord | undefined => {
    const c = r + z + 0.6 * k; // clear of the mark's own box
    // right of it, left; above, below; then above or below, leaning right or left
    const tries: [number, number, Anchor][] = [[x + c, y + fs * 0.3, 'start'], [x - c, y + fs * 0.3, 'end'], [x, y - c - fs * 0.2, 'middle'], [x, y + c + fs * 0.75, 'middle'],
      [x + c * 0.4, y - c - fs * 0.2, 'start'], [x - c * 0.4, y - c - fs * 0.2, 'end'], [x + c * 0.4, y + c + fs * 0.75, 'start'], [x - c * 0.4, y + c + fs * 0.75, 'end']];
    for (const [tx, ty, a] of tries) {
      const b = textBox(tx, ty, text, fs, a);
      if (!inFrame(b) || taken.some((q) => overlaps(q, b))) continue;
      taken.push(b);
      return { x: tx, y: ty, a, text };
    }
    return undefined;
  };
  const marks: WanderMark[] = [];
  for (const { w, legs } of roadsNow(s)) {
    // the legs' points; a leg at the place of the one before it is the same point
    const pts: [number, number][] = [];
    const first: number[] = []; // the first leg at each point
    legs.forEach((l, i) => {
      const p = project(l.leg.lon, l.leg.lat);
      const q = pts[pts.length - 1];
      if (q && Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.5) return;
      pts.push(p);
      first.push(i);
    });
    const latest = legs[legs.length - 1].leg;
    const [x, y] = pts[pts.length - 1];
    const r = 3.2 * k;
    // the arrowhead, its tip just short of the mark, along the last stretch (the smoothed line's own direction there);
    // on a stretch too short for one, the line runs into the mark
    let d = '', head: string | undefined;
    if (pts.length > 1) {
      const [x0, y0] = pts[pts.length - 2];
      const len = Math.hypot(x - x0, y - y0);
      const ux = (x - x0) / len, uy = (y - y0) / len;
      const gap = r + 0.6 * z, room = len - gap;
      if (room > 2.5 * z) {
        const al = Math.min(5.5 * k, room * 0.6), hw = al * 0.6;
        const tx = x - ux * gap, ty = y - uy * gap, bx = tx - ux * al, by = ty - uy * al;
        head = `M${f1(tx)} ${f1(ty)}L${f1(bx - uy * hw)} ${f1(by + ux * hw)}L${f1(bx + uy * hw)} ${f1(by - ux * hw)}Z`;
        d = smoothPath([...pts.slice(0, -1), [bx, by]]);
      } else d = smoothPath(pts);
    }
    const dots = pts.slice(0, -1);
    taken.push([x - r - z, y - r - z, x + r + z, y + r + z]);
    for (const [dx, dy] of dots) taken.push([dx - dotR - z, dy - dotR - z, dx + dotR + z, dy + dotR + z]);
    // the latest leg's year, with the people's name where it fits; then the first leg of each earlier year, latest first
    const words: WanderWord[] = [];
    const top = place(x, y, r, `${w.label}, ${legYear(latest)}`) ?? place(x, y, r, legYear(latest));
    if (top) words.push(top);
    const seen = new Set<number>([latest.year]);
    const firstOfYear: number[] = [];
    first.forEach((li, pi) => { if (pi < pts.length - 1 && !seen.has(legs[li].leg.year)) { seen.add(legs[li].leg.year); firstOfYear.push(pi); } });
    for (const pi of firstOfYear.reverse()) {
      const word = place(pts[pi][0], pts[pi][1], dotR, legYear(legs[first[pi]].leg));
      if (word) words.push(word);
    }
    marks.push({ id: w.id, people: w.people, d, full: pts.length > 1 ? smoothPath(pts) : '', head, dots, dr: dotR, x, y, r, words, fs, last: `${latest.place}, ${legYear(latest)}` });
  }
  return marks;
}

/** The roads, drawn beneath the capitals and every name: a pale halo, the dashed line, the dots, the arrowhead and the
 *  mark, the years; a wide unseen stroke along the road and the mark take the hover, the click and the keyboard. */
export function WanderRoads({ marks, known, z, hover, setHover }: { marks: WanderMark[]; known: boolean; z: number; hover?: string; setHover: (k: string | undefined) => void }) {
  return (
    <>
      {marks.map((m) => {
        const key = '>' + m.id, hot = hover === key;
        const w = (known ? 2.4 : 1.8) * z + (hot ? 0.9 * z : 0);
        const label = `${cap(m.people)}, as far as Rome has heard: ${m.last}`;
        const show = () => setHover(key);
        return (
          <g key={m.id} class={`map-wander${hot ? ' hot' : ''}`} data-wander={m.id}>
            {m.d && <path d={m.d} fill="none" stroke="#f7f0de" stroke-width={w + 2.6 * z} stroke-linecap="round" stroke-linejoin="round" opacity=".8" />}
            {m.d && <path d={m.d} fill="none" stroke={WANDER_COLOUR} stroke-width={w} stroke-linejoin="round" stroke-dasharray={known ? `${f1(7 * z)} ${f1(4 * z)}` : '5 3'} />}
            {m.head && <path d={m.head} fill={WANDER_COLOUR} stroke="#f7f0de" stroke-width={0.8 * z} stroke-linejoin="round" />}
            {m.dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={m.dr} fill={WANDER_COLOUR} stroke="#f7f0de" stroke-width={0.9 * z} />)}
            <circle cx={m.x} cy={m.y} r={m.r + (hot ? 0.8 * z : 0)} fill={WANDER_COLOUR} stroke="#f7f0de" stroke-width={1.3 * z} />
            <circle cx={m.x} cy={m.y} r={m.r * 0.38} fill="#f7f0de" />
            {m.words.map((t, i) => <text key={i} x={t.x} y={t.y} text-anchor={t.a} class="map-wander-year" style={{ fontSize: `${f1(m.fs)}px` }}>{t.text}</text>)}
            <g class="map-wander-hit" pointer-events="all" tabIndex={0} role="button" aria-label={label} onMouseEnter={show} onFocus={show} onBlur={() => setHover(undefined)} onClick={show}>
              <title>{label}</title>
              {m.full && <path d={m.full} fill="none" stroke="transparent" stroke-width={(known ? 14 : 11) * z} pointer-events="stroke" />}
              <circle cx={m.x} cy={m.y} r={m.r + 3 * z} fill="transparent" />
            </g>
          </g>
        );
      })}
    </>
  );
}

/** A road hovered: the people, and every leg Rome knows of so far, each with its year and its sentence. */
export function WanderInfo({ s, id }: { s: GameState; id: string }) {
  const r = roadsNow(s).find((x) => x.w.id === id);
  if (!r) return null;
  return <><b>{cap(r.w.people)}</b> · on the move, as far as Rome has heard{r.legs.map((l, i) => <span key={i}>{i ? ' · ' : ': '}<b>{legYear(l.leg)}</b>, {l.leg.place}: {l.text}</span>)}</>;
}

/** The legend's entry: a dashed line, its arrowhead and its mark. */
export function WanderLegend() {
  return (
    <span>
      <svg class="pin-ico" viewBox="0 -5 31 10" width="27" height="9">
        <path d="M2 0H18.5" stroke={WANDER_COLOUR} stroke-width="1.8" stroke-dasharray="4 2.5" />
        <path d="M18.5 -3L24 0L18.5 3Z" fill={WANDER_COLOUR} />
        <circle cx="27.4" cy="0" r="2.8" fill={WANDER_COLOUR} stroke="#f7f0de" stroke-width=".8" />
      </svg>{' '}
      a wandering people's road, as far as Rome has heard (hover or tap for each year)
    </span>
  );
}
