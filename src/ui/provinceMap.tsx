// The province maps: a province (or your estates) at real detail, opened from the world map.
import { nPoints } from '../engine/puncta';
import { coins } from './coins';
import { termEnd } from '../engine/romanYear';
import { createContext, type ComponentChildren } from 'preact';
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { GameState } from '../engine/types';
import { imperialNames, taxFarmers } from '../engine/factionNames';
import { project } from '../data/mapPath';
import { DETAIL_LAKES, DETAIL_LAND, RANGES, RIVERS } from '../data/mapDetail';
import { ROADS } from '../data/mapRegions';
import { ESTATES_TOWNS, ESTATES_VIEW, ESTATE_PLACES, PROVINCE_DETAIL, ROME_HILLS, type Place } from '../data/provinceDetail';
import { PROPERTY_TYPES, propertyWords, PROVINCES, enemiesFor, isRomanIn, provinceNameIn } from '../data/world';
import { HOLDERS, LOST_LINE } from '../data/occidens';
import { westHolder, westKing, westTroubles } from '../engine/galliae';
import { governorOf, provState, prosperityWord } from '../engine/provstate';
import { MAX_LEVEL, improveBlocked, improveCost, improveProperty } from '../engine/commerce';
import { propertyNet, propertyTotals } from '../engine/turn';
import { ACTIONS, actionShown, repairCost, repairProperty, type ActionDef } from '../engine/actions';
import { TACTICS, battleOdds, frontierWarOdds, underEmperors } from '../engine/military';
import type { Tactic } from '../engine/military';
import type { Legion } from '../engine/types';
import { provinceKind } from '../engine/imperial';
import { estateValue, shortName, signed, yearLabel } from '../engine/util';
import { Meter, Modal, Picker, oddsClass, pct } from './common';
import { round, settleNames, type MapName, type Placed, type Rect, type Row } from './mapLabels';
import { landPaths, linesOf } from './mapGeom';
import { touch, zoomWord } from './pointing';
import { askSale, estateList, runAction, uiBlocked } from './panels';
import { Sign, propertySign } from './signs';
import { ProvincePanel, warStory } from './province';
import { store, type MapView } from './store';
import { POWER_DEFS, atSeat, bordersIn, seatIn, type PowerDef, type Stance } from '../data/powers';
import { knownToRome } from '../data/firstContact';
import { atWarWithRome, attitudeWord, foreignView, powersNow } from '../engine/foreignState';
import { hostTown } from '../engine/hospites';
import { exteriOf, regardWordOf } from '../engine/exteri';
import { amicusChoices, roleShort, standingLine } from '../engine/amiciExteri';
import { knownAbroad, rulerLine } from './map';
import { openCourtCard, tradersGoods } from './world';
import { footingNow } from '../engine/paxSenatus';
import { warBegan } from '../engine/histwars'; // a war broken off by its peace begins again (R494)
import { dayCome, retell } from '../data/histwars';

type LL = [number, number];

// ———————————————————— hover cards ————————————————————
/** What a hover card says: a title, a few lines (a string is a sentence, a pair is a label and a value). */
export interface TipBody { title: string; kind?: string; lines: (string | [string, string, string?])[]; foot?: string; tone?: 'war' | 'mine' }
interface Hover { show: (b: TipBody, e: MouseEvent) => void; move: (e: MouseEvent) => void; hide: () => void }
const HoverCtx = createContext<Hover>({ show: () => undefined, move: () => undefined, hide: () => undefined });
/** Mouse handlers that show `body` in the hover card (empty if there is nothing to say). */
function hoverOf(h: Hover) {
  return (body: TipBody | undefined, hot?: (on: boolean) => void) =>
    body ? { onMouseEnter: (e: MouseEvent) => { hot?.(true); h.show(body, e); }, onMouseMove: h.move, onMouseLeave: () => { hot?.(false); h.hide(); } } : {};
}
const useHover = () => hoverOf(useContext(HoverCtx));
/** For a component that draws its own TipLayer: handlers that reach the layer once it is mounted. */
function useBridge(): [ReturnType<typeof hoverOf>, { current: Hover | null }] {
  const bridge = useRef<Hover | null>(null);
  const hv = useMemo(() => hoverOf({ show: (b, e) => bridge.current?.show(b, e), move: (e) => bridge.current?.move(e), hide: () => bridge.current?.hide() }), []);
  return [hv, bridge];
}

/** The map's column, with the hover card floating over it. The card follows the mouse without re-rendering the map. */
function TipLayer({ children, bridge }: { children: ComponentChildren; bridge?: { current: Hover | null } }) {
  const [tip, setTip] = useState<TipBody | undefined>();
  const col = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null);
  const place = (e: MouseEvent) => {
    const c = col.current, el = card.current;
    if (!c || !el) return;
    const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const w = el.offsetWidth || 280, h = el.offsetHeight || 120;
    el.style.left = `${x + 18 + w > r.width ? x - w - 14 : x + 18}px`;
    el.style.top = `${Math.max(4, y + 16 + h > r.height ? y - h - 12 : y + 16)}px`;
  };
  const api = useMemo<Hover>(() => ({
    show: (b, e) => { setTip(b); requestAnimationFrame(() => place(e)); place(e); },
    move: place,
    hide: () => setTip(undefined),
  }), []);
  if (bridge) bridge.current = api;
  return (
    <div class="pm-mapcol" ref={col}>
      <HoverCtx.Provider value={api}>{children}</HoverCtx.Provider>
      <div ref={card} class={`pm-tip${tip ? ' on' : ''}${tip?.tone ? ` ${tip.tone}` : ''}`}>{tip && <TipContent tip={tip} />}</div>
    </div>
  );
}

function TipContent({ tip }: { tip: TipBody }) {
  return (
    <>
      <div class="pm-tip-h"><b>{tip.title}</b>{tip.kind && <span> · {tip.kind}</span>}</div>
      {tip.lines.map((l, i) => typeof l === 'string' ? <p key={i}>{l}</p> : <div key={i} class="pm-tip-row"><span>{l[0]}</span><b class={l[2]}>{l[1]}</b></div>)}
      {tip.foot && <div class="pm-tip-foot">{tip.foot}</div>}
    </>
  );
}

/** Roman miles between two points, as the crow flies (a Roman mile is about 1.48 km). */
function romanMiles(a: LL, b: LL): number {
  const rad = Math.PI / 180, dLa = (b[1] - a[1]) * rad, dLo = (b[0] - a[0]) * rad;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLo / 2) ** 2;
  return (2 * 6371 * Math.asin(Math.sqrt(h))) / 1.48;
}
/** "62 Roman miles from Thessalonica, about 3 days' march" (an army marches some 20 miles a day). */
const distanceLine = (from: Place, to: Place): string => {
  const m = romanMiles(from.at, to.at), days = Math.max(1, Math.round(m / 20));
  return `${Math.round(m / 5) * 5} Roman miles from ${from.name} as the crow flies: about ${days} day${days > 1 ? 's\'' : '\'s'} march.`;
};
const KIND_WORD: Record<string, string> = { cap: 'seat of the governor', city: 'city', town: 'town', ruin: 'ruins' };
type Box = [number, number, number, number]; // x, y, w, h in world-map units
const ASPECT = 1000 / 720;

/** A box around these points, padded and stretched to the map's shape. */
/** the drawn land stops at 27 degrees north: no map looks past it */
const LAND_ENDS = 538;
function fitBox(pts: LL[], pad = 0.1): Box {
  const xy = pts.map((p) => project(...p));
  let x0 = Math.min(...xy.map((p) => p[0])), x1 = Math.max(...xy.map((p) => p[0]));
  let y0 = Math.min(...xy.map((p) => p[1])), y1 = Math.max(...xy.map((p) => p[1]));
  const px = (x1 - x0) * pad, py = (y1 - y0) * pad;
  x0 -= px; x1 += px; y0 -= py; y1 += py;
  let w = x1 - x0, h = y1 - y0;
  if (w / h > ASPECT) { const nh = w / ASPECT; y0 -= (nh - h) / 2; h = nh; } else { const nw = h * ASPECT; x0 -= (nw - w) / 2; w = nw; }
  return [x0, Math.min(y0, LAND_ENDS - h), w, h];
}
/** A province's border, drawn as a frontier: along the rivers it stands by, and with small turns of its own elsewhere. */
const polyD = (pts: LL[]): string => {
  const drawn = BORDERS.get(pts);
  if (drawn) return drawn;
  KEEPS_TO ??= RIVERS.flatMap((r) => linesOf(r.d));
  const d = landPaths([pts.map((p) => project(...p))], KEEPS_TO, [])[0];
  BORDERS.set(pts, d);
  return d;
};
const BORDERS = new WeakMap<LL[], string>();
let KEEPS_TO: [number, number][][] | undefined;
const lineD = (pts: LL[]): string => pts.map((p, i) => { const [x, y] = project(...p); return `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`; }).join('');
const inside = (b: Box, at: LL, m: number): boolean => { const [x, y] = project(...at); return x > b[0] + m && x < b[0] + b[2] - m && y > b[1] + m / 3 && y < b[1] + b[3] - m / 3; };
const cap1 = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const live = (p: { from?: number; to?: number }, year: number): boolean => (p.from === undefined || year >= p.from) && (p.to === undefined || year < p.to);

/** A place as this game remembers it (Round 495): the line of a day of a dated great war told as the day went here (Zama
 *  where you beat Hannibal, Carrhae's eagles kept), and the place as it was before the day while the day is still to come
 *  (Cannae's granary in 218 BC). Pure. */
export function asTold(s: GameState, p: Place): Place {
  if (!p.day) return p;
  const b = p.day.before;
  if (!dayCome(s, p.day.war, p.day.chapter)) return { ...p, kind: b?.kind ?? p.kind, note: b?.note, desc: b?.desc };
  return { ...p, desc: p.desc === undefined ? undefined : retell(s, p.desc, p.day) };
}

function inPoly(x: number, y: number, p: number[]): boolean {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
/** Hill marks on a jittered grid inside the mountain ranges in view, and where to name each range. */
function hills(b: Box, k: number): [number, number, number, number][] {
  const [bx, by, bw, bh] = b;
  const step = 18 * k, marks: [number, number, number, number][] = [];
  RANGES.forEach((r, ri) => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < r.p.length; i += 2) { x0 = Math.min(x0, r.p[i]); x1 = Math.max(x1, r.p[i]); y0 = Math.min(y0, r.p[i + 1]); y1 = Math.max(y1, r.p[i + 1]); }
    x0 = Math.max(x0, bx - step); x1 = Math.min(x1, bx + bw + step); y0 = Math.max(y0, by - step); y1 = Math.min(y1, by + bh + step);
    if (x0 > x1 || y0 > y1) return;
    for (let gy = Math.floor(y0 / step) * step, row = 0; gy < y1; gy += step * 0.9, row++) {
      for (let gx = Math.floor(x0 / step) * step + (row % 2) * step * 0.5; gx < x1; gx += step) {
        const h = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453;
        const jx = gx + (h - Math.floor(h)) * step * 0.35, jy = gy + (((h * 7) % 1) + 1) % 1 * step * 0.3;
        if (!inPoly(jx, jy, r.p)) continue;
        marks.push([jx, jy, 0.8 + (((h * 13) % 1) + 1) % 1 * 0.5, ri]);
      }
    }
  });
  return marks;
}
/** Where to name each mountain range: the middle of its marks inside the view. */
function rangeNames(marks: [number, number, number, number][], v: Box, k: number): { n: string; x: number; y: number }[] {
  const acc = new Map<number, [number, number, number]>();
  for (const [x, y, , ri] of marks) {
    if (x < v[0] + 40 * k || x > v[0] + v[2] - 40 * k || y < v[1] + 30 * k || y > v[1] + v[3] - 20 * k) continue;
    const a = acc.get(ri) ?? [0, 0, 0];
    acc.set(ri, [a[0] + 1, a[1] + x, a[2] + y]);
  }
  return [...acc.entries()].filter(([ri, a]) => RANGES[ri].n && a[0] > 4).map(([ri, a]) => ({ n: RANGES[ri].n!, x: a[1] / a[0], y: a[2] / a[0] }));
}

const near = (a: LL, b2: LL, d: number): boolean => { const [ax, ay] = project(...a), [bx, by] = project(...b2); return Math.hypot(ax - bx, ay - by) < d; };
/** Roughly where a place's mark, name and note sit. */
function placeRect(p: Place, k: number): Rect {
  const [x, y] = project(...p.at);
  const w = Math.max(p.name.length * (p.kind === 'cap' || p.kind === 'city' ? 10 : 7.5), (p.note?.length ?? 0) * 6.2) * k + 12 * k;
  return p.left ? [x - w, y - 12 * k, x + 8 * k, y + (p.note ? 24 : 10) * k] : [x - 8 * k, y - 12 * k, x + w, y + (p.note ? 24 : 10) * k];
}
/** The lettering of a place: its name, and the few words under it. */
const placeRows = (p: Place, k: number): Row[] => [{ t: p.name, fs: (p.kind === 'cap' ? 16 : p.kind === 'city' ? 14 : 12.5) * k, em: p.kind === 'cap' || p.kind === 'city' ? 0.58 : 0.5 }, ...(p.note ? [{ t: p.note, fs: 12 * k, em: 0.46 }] : [])];
const placeName = (p: Place, k: number, id: string): MapName => { const [x, y] = project(...p.at), rows = placeRows(p, k); return { id, rows, at: round(x, y, k, rows, p.left), must: p.kind === 'cap' }; };
const markRect = (at: LL, k: number, r = 7): Rect => { const [x, y] = project(...at); return [x - r * k, y - r * k, x + r * k, y + r * k]; };
/** A name about the middle of a country or a water, free to move a little way over it. */
const broadName = (id: string, t: string, at: LL, fs: number, em = 0.82): MapName => {
  const [x, y] = project(...at), w = t.length * fs * em;
  return { id, rows: [{ t, fs, em }], at: [[0, 0], [0, 1.4], [0, -1.4], [0.35, 0], [-0.35, 0], [0.35, 1.6], [-0.35, 1.6], [0.35, -1.6], [-0.35, -1.6], [0, 2.8], [0, -2.8], [0.7, 0], [-0.7, 0], [0.7, 2], [-0.7, 2]].map(([dx, dy]) => [x + dx * w, y + dy * fs, 'middle']) };
};
/** Part of the frame's drawing (1000 by 720) as ground of the map under it. */
const onFrame = (v: Box, [x0, y0, x1, y1]: Rect): Rect => [v[0] + (x0 / 1000) * v[2], v[1] + (y0 / 720) * v[3], v[0] + (x1 / 1000) * v[2], v[1] + (y1 / 720) * v[3]];
const cartoucheWidth = (title: string, sub: string): number => Math.max(250, title.length * 19.5 + 30, sub.length * 6.4 + 34);
/** Where the title, the compass and the scale stand on the frame, for a map of a given size. */
function frameLayout(z: { view: Box; px: number; f: number }, title: string, sub: string) {
  const c = Math.min(z.f, 2, 640 / cartoucheWidth(title, sub)), q = Math.min(z.f, 2), size = Math.max(1, c);
  const tw = cartoucheWidth(title, sub) * size;
  const perMile = (23.500337316158866 / 75) * (1000 / z.view[2]); // 75 Roman miles to a degree of latitude
  const miles = [5, 10, 20, 25, 50, 100, 200].find((m) => m * perMile >= 70 * q) ?? 200, bar = miles * perMile;
  const barX = 1000 - 56 - 44 * q - bar;
  return { size, tw, top: 696 - 58 * size, q, compass: [1000 - 38 - 22 * q, 720 - 58 - 22 * q] as const, miles, bar, barX, scale: barX > 24 + tw + 24 };
}
/** The same as ground that no name may take, with the three buttons at the corner. */
function frameParts(z: { view: Box; px: number; f: number }, title: string, sub: string): Rect[] {
  const L = frameLayout(z, title, sub), [cx, cy] = L.compass, one = 1000 / z.px;
  return ([[20, L.top - 4, 28 + L.tw, 700], [cx - 24 * L.q, cy - 40 * L.q, cx + 24 * L.q, cy + 24 * L.q], ...(L.scale ? [[L.barX - 6, 694 - 20 * L.q, L.barX + L.bar + 6, 706]] : []), [1000 - (z.px < 520 ? 76 : 56) * one, 8, 992, (z.px < 520 ? 204 : 126) * one]] as Rect[]).map((q) => onFrame(z.view, q));
}
const within = (v: Box, k: number): Rect => [v[0] + 12 * k, v[1] + 12 * k, v[0] + v[2] - 12 * k, v[1] + v[3] - 12 * k];
const overlap = (a: Rect, b: Rect): number => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const SPOTS: [number, number][] = [[-72, -2], [0, 46], [0, -40], [78, -32], [-72, 40], [74, 40], [0, 84], [-72, -44]];
/** The offset (in k units) from `at` where a legion counter covers the fewest names; the rect it takes is added to `taken`. */
function spot(at: LL, k: number, taken: Rect[]): [number, number] {
  const [x, y] = project(...at);
  let best: [number, number] = SPOTS[0], bestScore = Infinity;
  for (const [dx, dy] of SPOTS) {
    const cx = x + dx * k, cy = y + dy * k;
    const box: Rect = [cx - 66 * k, cy - 15 * k, cx + 66 * k, cy + 32 * k];
    const score = taken.reduce((a, r) => a + overlap(box, r), 0);
    if (score < bestScore - 1e-9) { best = [dx, dy]; bestScore = score; }
  }
  const [dx, dy] = best;
  taken.push([x + (dx - 66) * k, y + (dy - 15) * k, x + (dx + 66) * k, y + (dy + 32) * k]);
  return best;
}
const shortFoe = (n: string): string => n.replace(/^the /, '').replace(/ of .*/, '').toUpperCase();
const numeral = (n: string): string => n.replace(/^Legio /, '');

const unproject = (x: number, y: number): LL => [x / (0.788010753606722 * 23.500337316158866) - 11, 50 - y / 23.500337316158866];
const halo = (k: number) => ({ 'paint-order': 'stroke', stroke: 'rgba(246,238,219,.9)', 'stroke-width': 3.5 * k, 'stroke-linejoin': 'round' }) as const;

// ———————————————————— zoom and pan ————————————————————
interface Zoom { view: Box; /** the size of a point of lettering, in units of the map */ k: number; /** how many pixels wide the map stands */ px: number; /** how much larger the lettering is drawn, to be read on a small map */ f: number; hk: number; zoomed: boolean; atMax: boolean; svgProps: Record<string, unknown>; zoomBy: (f: number) => void; reset: () => void }
/** Wheel to zoom about the mouse and drag to pan, inside the starting box; up to three times closer. */
/** A map drawn under 920 pixels wide has its lettering and marks made larger by as much, up to three times. */
const letteringFor = (px: number): number => Math.max(1, Math.min(3, 920 / px));
function useZoom(base: Box): Zoom {
  const [view, setView] = useState<Box>(base);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; v: Box; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const off = useRef<() => void>(() => undefined);
  useEffect(() => () => off.current(), []);
  // the frame changes (a war begins or ends while the map is open): start again from the whole map
  const baseKey = base.join(',');
  const firstBase = useRef(baseKey);
  useEffect(() => { if (firstBase.current !== baseKey) { firstBase.current = baseKey; setView(base); } }, [baseKey]);
  const fit = (v: Box): Box => {
    const w = Math.min(base[2], Math.max(base[2] / 3, v[2])), h = w / ASPECT;
    return [Math.min(base[0] + base[2] - w, Math.max(base[0], v[0])), Math.min(base[1] + base[3] - h, Math.max(base[1], v[1])), w, h];
  };
  /** Zoom by `f` (below 1 is closer) about a point given as fractions of the map's width and height. */
  const zoomAt = (f: number, fx = 0.5, fy = 0.5) => setView((v) => {
    const px = v[0] + fx * v[2], py = v[1] + fy * v[3], w = v[2] * f;
    return fit([px - fx * w, py - fy * (w / ASPECT), w, w / ASPECT]);
  });
  const frac = (e: MouseEvent): [number, number] => { const r = svg.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  const onWheel = (e: WheelEvent) => { e.preventDefault(); const [fx, fy] = frac(e); zoomAt(e.deltaY > 0 ? 1.2 : 1 / 1.2, fx, fy); };
  const onMouseDown = (e: MouseEvent) => {
    if (e.button !== 0) return;
    dragged.current = false;
    drag.current = { x: e.clientX, y: e.clientY, v: view, moved: false };
    let raf = 0, last: MouseEvent | undefined;
    const move = (ev: MouseEvent) => {
      const d = drag.current;
      if (!d) return;
      if (!d.moved && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < 4) return;
      d.moved = true;
      last = ev;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = svg.current?.getBoundingClientRect();
        if (!r || !last || !drag.current) return;
        const dd = drag.current;
        setView(fit([dd.v[0] - ((last.clientX - dd.x) / r.width) * dd.v[2], dd.v[1] - ((last.clientY - dd.y) / r.height) * dd.v[3], dd.v[2], dd.v[3]]));
      });
    };
    const up = () => {
      dragged.current = !!drag.current?.moved;
      drag.current = null;
      off.current();
      // released outside the map, no click comes to clear it: do it after this event
      setTimeout(() => { dragged.current = false; }, 0);
    };
    off.current = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); off.current = () => undefined; };
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  };
  // a drag must not count as a click on whatever it ended over
  const onClickCapture = (e: MouseEvent) => { if (dragged.current) { e.stopPropagation(); e.preventDefault(); dragged.current = false; } };
  const zoomed = view[2] < base[2] - 1e-6;
  const lvl = Math.round(Math.log2(base[2] / view[2]) * 2) / 2;
  const [px, setPx] = useState(1000);
  useLayoutEffect(() => {
    const el = svg.current;
    if (!el) return;
    const read = () => { const w = el.getBoundingClientRect().width; if (w > 0) setPx(Math.round(w)); };
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const eye = new ResizeObserver(read);
    eye.observe(el);
    return () => eye.disconnect();
  }, []);
  const f = letteringFor(px);
  return {
    view, k: (view[2] / 1000) * f, px, f, hk: base[2] / 1000 / 2 ** lvl, zoomed, atMax: view[2] <= base[2] / 3 + 1e-6,
    svgProps: { ref: svg, viewBox: view.join(' '), onWheel, onMouseDown, onClickCapture, class: `pm-map${zoomed ? ' zoomed' : ''}` },
    zoomBy: (f) => zoomAt(f), reset: () => setView(base),
  };
}
function ZoomButtons({ z }: { z: Zoom }) {
  return (
    <div class="pm-zoom">
      <button class="btn small" title="Closer (or turn the mouse wheel)" disabled={z.atMax} onClick={() => z.zoomBy(1 / 1.5)}>+</button>
      <button class="btn small" title="Further" disabled={!z.zoomed} onClick={() => z.zoomBy(1.5)}>−</button>
      <button class="btn small" title="The whole map" disabled={!z.zoomed} onClick={z.reset}>⤢</button>
    </div>
  );
}

// ———————————————————— the ground ————————————————————
/** The parts every map shares: sea, coast, land, hills, rivers, lakes, roads, the paper. */
function Ground({ z, base, focus, year, taken, mtnEvery = 1 }: { z: Zoom; base: Box; focus?: LL[]; year: number; /** the marks and names of the map above, which the names of the hills and rivers keep off */ taken: Rect[]; mtnEvery?: number }) {
  const { view: v, k, hk } = z;
  const marks = useMemo(() => hills(base, hk), [base.join(','), hk]);
  const hv = useHover();
  // the sea and the paper cover the whole box, so a pan never shows their edge
  const [bx, by, bw, bh] = [base[0] - base[2] * 0.05, base[1] - base[3] * 0.05, base[2] * 1.1, base[3] * 1.1];
  const m = 20 * k, inView = (x: number, y: number) => x > v[0] - m && x < v[0] + v[2] + m && y > v[1] - m && y < v[1] + v[3] + m;
  const seen = new Set<string>();
  const waters = RIVERS.filter((r) => r.n && r.at && r.at[0] > v[0] && r.at[0] < v[0] + v[2] - 60 * k && r.at[1] > v[1] + 14 * k && r.at[1] < v[1] + v[3]).filter((r) => (seen.has(r.n!) ? false : (seen.add(r.n!), true)));
  const ranges = rangeNames(marks, v, k);
  const named = settleNames([
    ...waters.map((r): MapName => { const [x, y] = r.at!; return { id: r.n!, rows: [{ t: r.n!, fs: 12.5 * k }], at: [[x + 5 * k, y - 4 * k, 'start'], [x - 5 * k, y - 4 * k, 'end'], [x + 7 * k, y + 13 * k, 'start'], [x - 7 * k, y + 13 * k, 'end'], [x + 8 * k, y - 20 * k, 'start'], [x + 9 * k, y + 30 * k, 'start']] }; }),
    ...ranges.map((n): MapName => broadName(n.n, n.n.toUpperCase(), unproject(n.x, n.y), 13 * k, 0.86)),
  ], [...taken], within(v, k));
  return (
    <>
      <defs>
        <clipPath id="pm-land"><path d={DETAIL_LAND} /></clipPath>
        <filter id="pm-paper" x={bx} y={by} width={bw} height={bh} filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency={0.85 / hk} numOctaves={2} seed={7} /><feColorMatrix values="0 0 0 0 .42  0 0 0 0 .33  0 0 0 0 .2  0 0 0 .16 0" /></filter>
        <marker id="pm-big" viewBox="0 0 10 10" refX="5" refY="5" markerUnits="userSpaceOnUse" markerWidth={30 * k} markerHeight={30 * k} orient="auto"><path d="M0 0L10 5L0 10z" fill="rgba(140,28,19,.55)" /></marker>
        <marker id="pm-grey" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#7a6a55" /></marker>
      </defs>
      <rect x={bx} y={by} width={bw} height={bh} fill="#c3d0cb" />
      {/* the engraver's lines along the shore, each fainter than the one before */}
      {[[24, 0.22], [15, 0.36], [7, 0.55]].map(([w, o]) => <g key={w}><path d={DETAIL_LAND} fill="none" stroke="#c3d0cb" stroke-width={(w + 1.6) * k} stroke-linejoin="round" /><path d={DETAIL_LAND} fill="none" stroke="#7f948f" stroke-opacity={o} stroke-width={(w + 1.6) * k} stroke-linejoin="round" /><path d={DETAIL_LAND} fill="none" stroke="#c3d0cb" stroke-width={w * k} stroke-linejoin="round" /></g>)}
      <path d={DETAIL_LAND} fill="#e6dcc0" stroke="#8f7a58" stroke-width={0.9 * k} stroke-linejoin="round" />
      <g clip-path="url(#pm-land)">
        {focus && <path d={polyD(focus)} fill="#f7efdc" />}
        <g stroke="#7a6142" stroke-width={0.9 * k} fill="none" opacity=".6" stroke-linecap="round" pointer-events="none">
          {marks.filter((mk, i) => i % mtnEvery === 0 && inView(mk[0], mk[1])).map(([x, y, s]) => { const q = s * k; return <path key={`${x},${y}`} d={`M${x - 7 * q} ${y + 3 * q}Q${x} ${y - 9 * q} ${x + 7 * q} ${y + 3 * q}M${x + q} ${y - 2 * q}l${2.5 * q} ${4 * q}M${x + 3.5 * q} ${y - 0.5 * q}l${2 * q} ${3 * q}`} />; })}
        </g>
        {focus && <><path d={polyD(focus)} fill="none" stroke="rgba(140,28,19,.22)" stroke-width={9 * k} /><path d={polyD(focus)} fill="none" stroke="#7a2418" stroke-width={1.6 * k} stroke-dasharray={`${7 * k} ${3 * k} ${2 * k} ${3 * k}`} /></>}
      </g>
      <path d={DETAIL_LAKES} fill="#c9d5d0" stroke="#8f9f9a" stroke-width={0.5 * k} />
      {RIVERS.map((r, i) => <path key={i} d={r.d} fill="none" stroke="#6f93a6" stroke-width={(r.w === 2 ? 1.6 : 1.1) * k} stroke-linecap="round" stroke-linejoin="round" opacity=".9" pointer-events="none" />)}
      {RIVERS.filter((r) => r.n).map((r, i) => <path key={i} d={r.d} class="pm-hit river" fill="none" stroke="transparent" stroke-width={9 * k} stroke-linecap="round" {...hv({ title: r.n!, kind: 'river', lines: [] })} />)}
      <rect x={bx} y={by} width={bw} height={bh} filter="url(#pm-paper)" clip-path="url(#pm-land)" pointer-events="none" />
      {ROADS.filter((r) => year >= r.from).map((r) => (
        <g key={r.name} class="pm-road" {...hv({ title: r.name, kind: 'road', lines: [`Paved in ${yearLabel(r.from)}. Armies, couriers and trade move along it fastest.`] })}>
          <path d={lineD(r.pts)} fill="none" stroke="transparent" stroke-width={10 * k} stroke-linecap="round" />
          <path d={lineD(r.pts)} class="pm-road-case" fill="none" stroke="#6b4a2a" stroke-width={4 * k} stroke-linecap="round" opacity=".75" />
          <path d={lineD(r.pts)} fill="none" stroke="#f0d9a8" stroke-width={2 * k} stroke-linecap="round" />
        </g>
      ))}
      {ranges.map((n) => { const at = named.get(n.n); return at && <text key={n.n} {...hv({ title: n.n, kind: 'mountains', lines: ['Hard country: armies go slowly here, and raiders hide in it.'] })} x={at.x} y={at.y} text-anchor="middle" class="pm-lbl pm-hit" font-size={13 * k} font-style="italic" letter-spacing={3 * k} fill="#6d5638" {...halo(k)}>{n.n.toUpperCase()}</text>; })}
      {waters.map((r) => { const at = named.get(r.n!); return at && <text key={r.n} x={at.x} y={at.y} text-anchor={at.anchor} font-size={12.5 * k} font-style="italic" fill="#4f7587" {...halo(k)} pointer-events="none">{r.n}</text>; })}
    </>
  );
}

/** The frame, cartouche, compass and scale: drawn over the map in screen units, so they stay put while it moves. */
function FrameOverlay({ title, sub, z, children }: { title: string; sub: string; z: Zoom; children?: ComponentChildren }) {
  const W = 1000, H = 720;
  const L = frameLayout(z, title, sub), tw = cartoucheWidth(title, sub), q = L.q;
  return (
    <svg class="pm-frame" viewBox={`0 0 ${W} ${H}`}>
      <rect x=".75" y=".75" width={W - 1.5} height={H - 1.5} fill="none" stroke="#6b4a2a" stroke-width="1.5" />
      <rect x="5" y="5" width={W - 10} height={H - 10} fill="none" stroke="#6b4a2a" stroke-width=".6" />
      {children}
      <g transform={`translate(24,${L.top}) scale(${L.size})`}>
        <rect width={tw} height="58" fill="#f7efdc" stroke="#6b4a2a" stroke-width="1.2" />
        <rect x="4" y="4" width={tw - 8} height="50" fill="none" stroke="#6b4a2a" stroke-width=".5" />
        <text x="14" y="30" class="pm-lbl" font-size="22" font-weight="700" letter-spacing="2" fill="#2b1d14">{title}</text>
        <text x="14" y="47" font-size="13.5" font-style="italic" fill="#5b4636">{sub}</text>
      </g>
      <g transform={`translate(${L.compass[0]},${L.compass[1]}) scale(${q})`}>
        <circle r="22" fill="#f7efdc" stroke="#6b4a2a" /><path d="M0 -19L5 0L0 19L-5 0Z" fill="#6b4a2a" /><path d="M0 -19L5 0H-5Z" fill="#8c1c13" /><text y="-26" text-anchor="middle" class="pm-lbl" font-size="12" fill="#2b1d14">N</text>
      </g>
      {L.scale && <g transform={`translate(${L.barX},${H - 18 - 6 * q})`}>
        <rect width={L.bar} height={6 * q} fill="#f7efdc" stroke="#2b1d14" /><rect width={L.bar / 2} height={6 * q} fill="#2b1d14" />
        <text x={L.bar / 2} y={-4 * q} text-anchor="middle" font-size={12 * q} fill="#2b1d14" {...halo(q)}>{L.miles} Roman miles</text>
      </g>}
    </svg>
  );
}

// ———————————————————— marks ————————————————————
function PlaceMark({ p, name, k, sel, onSel, tip, hot, onHot }: { p: Place; /** where its name goes; none while there is no room for it */ name?: Placed; k: number; sel: boolean; onSel?: () => void; tip?: TipBody; hot?: boolean; onHot?: (on: boolean) => void }) {
  const [x, y] = project(...p.at);
  const rows = placeRows(p, k);
  const hv = useHover();
  return (
    <g class={`pm-place${hot ? ' hot' : ''}${onSel ? '' : ' still'}`} onClick={(e) => { if (!onSel) return; e.stopPropagation(); onSel(); }} {...hv(tip, onHot)}>
      <circle class="pm-ring" cx={x} cy={y} r={13 * k} fill="rgba(217,180,90,.25)" stroke="#d9b45a" stroke-width={1.5 * k} />
      {sel && <SelRing x={x} y={y} k={k} />}
      <circle cx={x} cy={y} r={12 * k} fill="transparent" />
      {p.kind === 'cap' && <rect x={x - 6 * k} y={y - 6 * k} width={12 * k} height={12 * k} transform={`rotate(45 ${x} ${y})`} fill="#8c1c13" stroke="#2b1d14" stroke-width={1.2 * k} />}
      {p.kind === 'city' && <><circle cx={x} cy={y} r={5.5 * k} fill="#f7efdc" stroke="#2b1d14" stroke-width={1.6 * k} /><circle cx={x} cy={y} r={2 * k} fill="#2b1d14" /></>}
      {p.kind === 'town' && <circle cx={x} cy={y} r={3 * k} fill="#2b1d14" />}
      {p.kind === 'ruin' && <path d={`M${x - 5 * k} ${y + 4 * k}v${-7 * k}M${x} ${y + 4 * k}v${-4 * k}M${x + 5 * k} ${y + 4 * k}v${-8 * k}M${x - 7 * k} ${y + 4 * k}h${14 * k}`} stroke="#5b4636" stroke-width={1.4 * k} />}
      {name && <text x={name.x} y={name.y} text-anchor={name.anchor} class={p.kind === 'cap' || p.kind === 'city' ? 'pm-lbl' : ''} font-size={rows[0].fs} font-weight={p.kind === 'cap' ? 700 : 400} fill="#2b1d14" {...halo(k)}>{p.name}</text>}
      {name && p.note && <text x={name.x} y={name.y + rows[1].fs * 1.15} text-anchor={name.anchor} font-size={rows[1].fs} font-style="italic" fill="#5b4636" {...halo(k)}>{p.note}</text>}
    </g>
  );
}
const SelRing = ({ x, y, k, r = 15 }: { x: number; y: number; k: number; r?: number }) => (
  <g pointer-events="none"><circle cx={x} cy={y} r={r * k} fill="none" stroke="#d9b45a" stroke-width={3 * k} /><circle cx={x} cy={y} r={(r + 5) * k} fill="none" stroke="#d9b45a" stroke-width={k} stroke-dasharray={`${3 * k} ${3 * k}`} /></g>
);

function Counter({ at, k, text, sub, mine, foe, dx = 0, dy = 0, tip, sel, onSel }: { at: LL; k: number; text: string; sub?: string; mine?: boolean; foe?: boolean; dx?: number; dy?: number; tip?: TipBody; sel?: boolean; onSel?: () => void }) {
  const [x0, y0] = project(...at);
  const x = x0 + dx * k, y = y0 + dy * k;
  const w = Math.max(46, text.length * 8 + 14) * k;
  const hv = useHover();
  return (
    <g class={tip || onSel ? 'pm-counter' : undefined} pointer-events={tip || onSel ? undefined : 'none'} onClick={(e) => { if (!onSel) return; e.stopPropagation(); onSel(); }} {...hv(tip)}>
      {sel && <rect x={x - w / 2 - 5 * k} y={y - 18 * k} width={w + 10 * k} height={34 * k} fill="none" stroke="#d9b45a" stroke-width={2.5 * k} />}
      <rect x={x - w / 2} y={y - 13 * k} width={w} height={24 * k} fill={foe ? '#3a2e25' : '#8c1c13'} stroke={mine ? '#d9b45a' : '#1b1512'} stroke-width={(mine ? 2.5 : 1.2) * k} />
      <text x={x} y={y + 4 * k} text-anchor="middle" class="pm-lbl" font-size={12 * k} font-weight="700" fill="#f7efdc" letter-spacing={k}>{text}</text>
      {sub && <text x={x} y={y + 26 * k} text-anchor="middle" font-size={12 * k} font-style="italic" fill={foe ? '#8c1c13' : '#2b1d14'} {...halo(k)}>{sub}</text>}
    </g>
  );
}
function House({ at, k, tip, sel, onSel }: { at: LL; k: number; tip?: TipBody; sel?: boolean; onSel?: () => void }) {
  const [x, y] = project(...at);
  const hv = useHover();
  return (
    <g class="pm-counter" onClick={(e) => { e.stopPropagation(); onSel?.(); }} {...hv(tip)}>
      {sel && <SelRing x={x - 13 * k} y={y - 15 * k} k={k} r={12} />}
      <g transform={`translate(${x - 22 * k},${y - 24 * k}) scale(${k})`}><path d="M0 8L9 0L18 8V18H0Z" fill="#d9b45a" stroke="#2b1d14" stroke-width="1.3" /><rect x="7" y="11" width="4" height="7" fill="#2b1d14" /></g>
    </g>
  );
}
function Ship({ at, k, rot }: { at: LL; k: number; rot: number }) {
  const [x, y] = project(...at);
  return <g transform={`translate(${x},${y}) rotate(${rot}) scale(${k})`} opacity=".8" pointer-events="none"><path d="M-11 2H11L7 7H-7Z" fill="#6b4a2a" /><path d="M0 2V-13M0 -12L9 -1H0Z" stroke="#6b4a2a" stroke-width="1.2" fill="#f7efdc" /></g>;
}
/** A small mark of your own: a battle (crossed swords), a work (a temple front) or a siege (a tower). */
function Marker({ x, y, k, kind, tone, tip, sel, onSel }: { x: number; y: number; k: number; kind: 'battle' | 'work' | 'siege'; tone: 'won' | 'lost' | 'mine' | 'other'; tip: TipBody; sel?: boolean; onSel?: () => void }) {
  const hv = useHover();
  const fill = tone === 'won' || tone === 'mine' ? '#d9b45a' : tone === 'lost' ? '#8a7b68' : '#e3d3ae';
  return (
    <g class="pm-counter" onClick={(e) => { e.stopPropagation(); onSel?.(); }} {...hv(tip)}>
      {sel && <SelRing x={x} y={y} k={k} r={11} />}
      <g transform={`translate(${x},${y}) scale(${k})`}>
        <circle r="8" fill={fill} stroke="#2b1d14" stroke-width="1.2" />
        {kind === 'battle' && <path d="M-4.5 -4.5L4.5 4.5M4.5 -4.5L-4.5 4.5M-4.5 1.5l3 3M4.5 1.5l-3 3" stroke="#2b1d14" stroke-width="1.6" stroke-linecap="round" />}
        {kind === 'work' && <path d="M-5 -1L0 -5L5 -1ZM-4 0v4M-1.3 0v4M1.3 0v4M4 0v4M-5.5 4.5h11" stroke="#2b1d14" stroke-width="1" fill="#2b1d14" />}
        {kind === 'siege' && <path d="M-4 5V-3h2v-2h2v2h2v-2h2v2h2V5Z" fill="#2b1d14" />}
      </g>
    </g>
  );
}
const Legend = ({ items }: { items: [string, string][] }) => (
  <div class="pm-legend">{items.map(([svg, t]) => <span key={t}><svg width="22" height="16" viewBox="-11 -8 22 16" dangerouslySetInnerHTML={{ __html: svg }} /> {t}</span>)}</div>
);
const LG: Record<string, [string, string]> = {
  cap: ['<rect x="-5" y="-5" width="10" height="10" transform="rotate(45)" fill="#8c1c13" stroke="#2b1d14"/>', 'seat of the governor'],
  city: ['<circle r="5" fill="#f7efdc" stroke="#2b1d14" stroke-width="1.5"/><circle r="1.8" fill="#2b1d14"/>', 'city'],
  town: ['<circle r="3" fill="#2b1d14"/>', 'town'],
  ruin: ['<g stroke="#5b4636" stroke-width="1.4"><path d="M-5 4v-7M0 4v-4M5 4v-8M-7 4h14"/></g>', 'ruins'],
  house: ['<path d="M-8 0L0 -7L8 0V7H-8Z" fill="#d9b45a" stroke="#2b1d14"/>', 'your house'],
  leg: ['<rect x="-10" y="-6" width="20" height="12" fill="#8c1c13" stroke="#d9b45a" stroke-width="1.5"/>', 'your legions'],
  foe: ['<rect x="-10" y="-6" width="20" height="12" fill="#3a2e25"/>', 'enemy host'],
  road: ['<path d="M-10 0H10" stroke="#6b4a2a" stroke-width="4"/><path d="M-10 0H10" stroke="#f0d9a8" stroke-width="2"/>', 'road'],
  border: ['<path d="M-10 0H10" stroke="#7a2418" stroke-width="1.6" stroke-dasharray="5 2 1 2"/>', 'province border'],
  hill: ['<path d="M-7 4Q0 -6 7 4M1 -1l2.5 4M3.5 1l2 3" stroke="#7a6142" fill="none"/>', 'hills'],
  sea: ['<path d="M-10 0H10" stroke="#6b4a2a" stroke-dasharray="3 3"/>', 'sea route'],
  estate: ['<circle r="6.5" fill="#d9b45a" stroke="#2b1d14"/>', 'your estate'],
  raid: ['<path d="M-10 0H6" stroke="#7a6a55" stroke-width="2" stroke-dasharray="4 3"/><path d="M5 -4L10 0L5 4z" fill="#7a6a55"/>', 'raiders\' road'],
  battle: ['<circle r="6.5" fill="#d9b45a" stroke="#2b1d14"/><path d="M-3.5 -3.5L3.5 3.5M3.5 -3.5L-3.5 3.5" stroke="#2b1d14" stroke-width="1.4"/>', 'your battles'],
  work: ['<circle r="6.5" fill="#d9b45a" stroke="#2b1d14"/><path d="M-4 -1L0 -4L4 -1Z" fill="#2b1d14"/><path d="M-3 0v3M0 0v3M3 0v3" stroke="#2b1d14"/>', 'works of your house'],
};

// ———————————————————— orders: the real actions that belong to what is selected ————————————————————
function Orders({ s, ids }: { s: GameState; ids: string[] }) {
  const [picking, setPicking] = useState<ActionDef | null>(null);
  const list = ids.map((id) => ACTIONS.find((a) => a.id === id)).filter((a): a is ActionDef => !!a && actionShown(s, a));
  if (!list.length) return null;
  return (
    <div class="pm-orders">
      <div class="pm-orders-h small">Orders <span class="muted">· you have {nPoints(s.player.actionsLeft)}</span></div>
      {list.map((a) => {
        const why = uiBlocked(s, a);
        const cost = a.cost?.(s) ?? 0;
        const odds = a.odds?.(s);
        return (
          <div key={a.id} class={`pm-order${why ? ' locked' : ''}`}>
            <div class="pm-order-h">
              <button class="btn small primary" disabled={!!why} data-tip={a.desc} onClick={() => (a.arg ? setPicking(a) : runAction(s, a))}>{a.name}{a.arg ? '…' : ''}</button>
              {cost > 0 && <span class="tag gold">{coins(cost)}</span>}
              {odds !== undefined && <span class={`tag ${oddsClass(odds)}`}>{pct(odds)}</span>}
            </div>
            {why && <div class="small bad">✗ {why}</div>}
          </div>
        );
      })}
      {picking?.arg && <Picker spec={picking.arg} s={s} onClose={() => setPicking(null)} onPick={(v) => { const a = picking; setPicking(null); runAction(s, a, v); }} />}
    </div>
  );
}
/** The selected thing in the side panel: what its hover card says, then what you can order there. */
function SelCard({ s, body, orders, onClose }: { s: GameState; body: TipBody; orders?: string[]; onClose: () => void }) {
  return (
    <div class={`card pm-sel${body.tone ? ` ${body.tone}` : ''}`}>
      <button class="pm-sel-x" onClick={onClose} aria-label="Clear the selection"><Sign name="cross" size={14} /></button>
      <TipContent tip={{ ...body, foot: undefined }} />
      {orders && <Orders s={s} ids={orders} />}
    </div>
  );
}

// what each kind of thing on the map lets you order (the engine decides which are open)
const TENT_ORDERS = ['tent_serve', 'tent_learn'];
const SEAT_ORDERS = ['govern', 'hold_assizes', 'provincial_works', 'extort', 'seek_prorogation', 'take_auspices', 'vow_temple'];
const TOWN_ORDERS = ['hold_assizes', 'provincial_works'];
const ARMY_ORDERS = ['give_battle', 'campaign_march', 'campaign_forage', 'campaign_siege', 'campaign_storm', 'winter_quarters', 'drill', 'levy_auxiliaries', 'take_auspices'];
const FOE_ORDERS = ['give_battle', 'campaign_march', 'campaign_siege', 'campaign_storm', 'campaign_forage'];

type Sel = { kind: 'place' | 'battle' | 'work'; i: number; id?: string } | { kind: 'army' | 'winter' | 'front' | 'foe' | 'raid' | 'house' | 'ranks' | 'siege' } | { kind: 'court'; id: string };
const sameSel = (a: Sel | undefined, b: Sel): boolean => !!a && a.kind === b.kind && ('i' in a ? a.i : -1) === ('i' in b ? b.i : -1) && (a.kind !== 'court' || (b.kind === 'court' && a.id === b.id));

// ———————————————————— the courts beyond the border (R450; consultant defect I10) ————————————————————
/** The court beyond the border that each people's name on the province maps (data/provinceDetail.ts) stands for, the
 *  first of them that stands in the year (data/powers.ts): the Parthians beyond the Euphrates, the Persians after them;
 *  the Nabataean Arabs beyond Syria and Egypt; the Gauls of Gallia Comata; the Alpine peoples; the Iberian peoples of
 *  the north and west; the Germans of the Marcomanni and Quadi; the Sarmatian Iazyges and Roxolani. A name that stands
 *  for no court of the game (the Dardani, the Scordisci, the Isaurians, the Blemmyes, the free Dacians) is left as it
 *  was: a people outside Rome's rule. */
const LABEL_COURT: Record<string, string[]> = {
  THRACES: ['thracians'], 'GALLIA COMATA': ['gauls'], ARVERNI: ['gauls'], RAETI: ['celts'], ALPES: ['celts'],
  CANTABRI: ['iberians'], ASTURES: ['iberians'], VACCAEI: ['iberians'], LUSITANI: ['iberians'], MAURI: ['mauri'], NUMIDAE: ['numidia'],
  BITHYNIA: ['bithynia'], GALATAE: ['galatians'], SYRIA: ['seleucids'], PARTHI: ['parthia'], PERSAE: ['persia'], ARABES: ['nabataeans'], ARABIA: ['nabataeans'],
  MARCOMANNI: ['germans'], QUADI: ['germans'], IAZYGES: ['sarmatians'], ROXOLANI: ['sarmatians'], DACI: ['dacians'], GOTHI: ['goths'], CALEDONII: ['caledonians'],
};
/** The court a people's name on a province map stands for this year, if one does. Pure. */
export const courtOfLabel = (s: GameState, name: string): string | undefined => (LABEL_COURT[name] ?? []).find((id) => powersNow(s).some((d) => d.id === id));
/** The courts that border the province this year (data/powers.ts bordersIn): Rome's neighbours there. Pure. */
export const borderCourts = (s: GameState, prov: string): PowerDef[] => powersNow(s).filter((d) => bordersIn(d, s.year).includes(prov));
/** Rome's footing with a court, in a word or two, for a hover row. */
const FOOTING_SHORT: Record<Stance, string> = { ally: 'an ally', client: 'a client kingdom', friend: 'a friend and ally', neutral: 'no treaty', wary: 'an uneasy peace', hostile: 'hostile', war: 'at war' };
/** "+12", "−8": a signed whole number with the minus sign. */
const sgnNum = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
/** What a court beyond the border is to Rome and to your house, as hover rows: its ruler this year, Rome's footing with
 *  it, its mood towards Rome, its regard for you, your guest-friend there and the others your house knows. Pure. */
export function courtLines(s: GameState, id: string): TipBody['lines'] {
  const d = POWER_DEFS[id];
  const f = foreignView(s, id);
  if (!d || !f) return [];
  // R463: a people Rome has not dealt with yet (data/firstContact.ts knownToRome) is only what traders say of it
  if (!knownToRome(s, id)) return [
    ['Known in Rome', 'only by hearsay'],
    [d.kind === 'tribes' ? 'Their chief place' : 'Their chief town', `${seatIn(d, s.year).name}, as traders tell it`],
    ['Their goods', tradersGoods(d).slice(0, 3).join('; ')],
    'No ruler\'s name has reached Rome, nor any word of their mind to Rome, their strength or their wars.',
  ];
  const war = atWarWithRome(s, id);
  // the footing as this game left it: a peace the House made, or a war won or lost, ends the dated war (R448)
  const st = footingNow(s, d);
  const att = Math.round(f.attitude);
  const you = f.you === undefined ? undefined : Math.round(f.you);
  const known = knownAbroad(s).filter((x) => x.power === id);
  const lines: TipBody['lines'] = [
    ['Ruled by', rulerLine(s, id) ?? (d.kind === 'tribes' || d.kind === 'league' ? 'their chiefs: no one man this year' : `no ${d.title} this year`)],
    ['With Rome', war ? 'at war' : FOOTING_SHORT[st], war || st === 'hostile' || st === 'war' ? 'bad' : st === 'ally' || st === 'client' || st === 'friend' ? 'good' : undefined],
    ['Their mood towards Rome', war || st === 'war' ? 'enemies of Rome while the war lasts' : `${attitudeWord(att)} (${sgnNum(att)})`, war || st === 'war' || att <= -30 ? 'bad' : att >= 35 ? 'good' : undefined],
    ['Their regard for you', you === undefined ? 'they do not know your name' : `${regardWordOf(you)} (${sgnNum(you)})`, you !== undefined && you <= -20 ? 'bad' : you !== undefined && you >= 40 ? 'good' : undefined],
    ['Your guest-friend there', f.friend ? `${f.friend}, ${atSeat(hostTown(id, f.friend, s.year))}` : 'none'],
  ];
  if (known.length) lines.push(['Known to your house', known.map((x) => `${x.name} (${roleShort(s, x)})`).join(', ')]);
  return lines;
}
/** A people's name on a province map, hovered: the court it stands for this year (courtLines), the raids its young
 *  men make on the province in this age, or the sea. Pure. */
export function peopleTip(s: GameState, prov: string, n: string, sea: boolean): TipBody {
  const def = PROVINCES[prov];
  const foes = def ? enemiesFor(def, s.year) : [];
  const foe = foes.find((f) => f.toLowerCase().includes(n.toLowerCase().slice(0, 5)));
  const title = cap1(n.toLowerCase());
  if (sea) return { title, kind: 'sea', lines: ['Open water: ships, grain and pirates.'] };
  if (n === 'ITALIA') return { title, kind: 'across the strait', lines: ['Italy: Rome\'s own land, a day\'s sail away.'] };
  const id = courtOfLabel(s, n);
  const d = id ? POWER_DEFS[id] : undefined;
  if (!id || !d) return { title, kind: 'beyond the border', lines: [foe ? `${cap1(foe)} raid the province in this age.` : 'A people outside Rome\'s rule here.'] };
  if (!knownToRome(s, id)) return { title, kind: `beyond the border · ${d.people}, known by hearsay`, lines: [...courtLines(s, id), ...(foe ? [`${cap1(foe)} raid the province in this age.`] : [])], foot: 'Click for what traders say of them.' };
  return { title, kind: `beyond the border · ${d.name}`, tone: atWarWithRome(s, id) ? 'war' : undefined, lines: [...courtLines(s, id), ...(foe ? [`${cap1(foe)} raid the province in this age.`] : [])], foot: 'Click for the people your house knows there, and the letters it can send them.' };
}

/** A court beyond the border, selected (R450): what its hover says, everyone your house knows there with the letters it
 *  can send them (engine/amiciExteri.ts amicusChoices, as the World tab offers them), and its card on the World tab. */
function CourtCard({ s, id, onClose }: { s: GameState; id: string; onClose: () => void }) {
  const d = POWER_DEFS[id];
  if (!d) return null;
  const people = exteriOf(s, id).filter((x) => x.at !== 'house');
  return (
    <div class={`card pm-sel${atWarWithRome(s, id) ? ' war' : ''}`}>
      <button class="pm-sel-x" onClick={onClose} aria-label="Clear the selection"><Sign name="cross" size={14} /></button>
      <TipContent tip={knownToRome(s, id) ? { title: d.name, kind: `beyond the border · ${d.people}`, lines: courtLines(s, id) } : { title: cap1(d.people), kind: 'beyond the border · known in Rome only by hearsay', lines: courtLines(s, id) }} />
      {people.length > 0 ? people.map((x) => {
        const acts = amicusChoices(s, x).filter((c) => actionShown(s, c.a));
        return (
          <div key={x.name} class="pm-court-person small">
            <div><b>{x.name}</b>, {roleShort(s, x)}, {atSeat(hostTown(x.power, x.name, s.year))}. <span class="muted">{standingLine(s, x)}</span></div>
            {acts.map((c) => {
              const why = c.disabled ?? uiBlocked(s, c.a);
              return (
                <div key={c.a.id} class="world-act">
                  <button class="btn small" disabled={!!why} data-tip={c.a.desc} onClick={() => runAction(s, c.a, c.value)}>{c.button}</button>
                  <span class="small muted"> {why ?? c.detail}</span>
                </div>
              );
            })}
          </div>
        );
      }) : <p class="small muted">Your house knows no one among {d.people} yet.</p>}
      <button class="btn small" onClick={() => openCourtCard(id)}>Read of {d.people} on the World tab</button>
    </div>
  );
}

// ———————————————————— a province ————————————————————
function ProvinceMap({ s, id }: { s: GameState; id: string }) {
  const def = PROVINCES[id];
  const d = PROVINCE_DETAIL[id];
  const year = s.year;
  const [sel, setSel] = useState<Sel | undefined>();
  const [hot, setHot] = useState<number | undefined>();
  const [hv, bridge] = useBridge();
  const atWar = s.world.wars.some((w) => w.province === id);
  const base = useMemo(() => {
    if (!d) return [0, 0, 1000, 720] as Box;
    const pts: LL[] = [...d.border, ...d.places.map((p) => p.at)];
    if (d.threat) {
      pts.push(d.threat.from);
      // in a war, room beyond the border for the enemy's country and your march into it
      if (atWar) { const [fx, fy] = project(...d.threat.from), [tx, ty] = project(...d.threat.to); pts.push(unproject(tx + (fx - tx) * 1.45, ty + (fy - ty) * 1.45)); }
    }
    return fitBox(pts, 0.08);
  }, [id, atWar]);
  const z = useZoom(base);
  if (!def || !d) return null;
  const { view, k } = z;
  // a selection by index remembers what it pointed at, so that a list that changes under it (a battle dropped, a town founded) does not move it
  const identOf = (x: Sel): string | undefined => (x.kind === 'place' ? places[x.i]?.name : x.kind === 'battle' ? (b => b && `${b.year} ${b.enemy} ${b.won}`)(battles[x.i]) : x.kind === 'work' ? works[x.i]?.name : undefined);
  const still = (x: Sel & { i: number; id?: string }) => identOf(x) === x.id;
  const pick = (x: Sel) => () => setSel(sameSel(sel, x) ? undefined : 'i' in x ? { ...x, id: identOf(x) } : x);
  const places = d.places.filter((p) => live(p, year)).map((p) => asTold(s, p));
  const cmd = s.player.command?.province === id ? s.player.command : undefined;
  const war = s.world.wars.find((w) => w.province === id);
  const myWar = !!cmd && !!war && cmd.war === war.id;
  const roman = isRomanIn(def, year);
  const ps = roman ? provState(s, id) : undefined;
  const capital = places[0];
  const staff = s.player.staffPost?.province === id ? s.player.staffPost : undefined;
  const aide = !cmd && !staff && s.player.aide?.province === id ? s.player.aide : undefined;
  const soldier = s.player.soldier?.province === id ? s.player.soldier : undefined;
  const here = cmd || staff || aide || soldier;
  const foes = enemiesFor(def, year);
  const neighbours = borderCourts(s, id);
  const west = westHolder(s, id), troubles = westTroubles(s, id); // the West from 407 (engine/galliae.ts)
  const gov = !cmd && roman ? governorOf(s, id) : undefined;
  const legions = cmd ? (cmd.roster?.filter((l) => !l.auxilia) ?? []) : [];
  const allLegions = cmd?.roster ?? [];
  const nLeg = cmd ? (legions.length || cmd.legions) : 0;
  const nomen = s.families[s.playerFamilyId]?.nomen;

  // along the line of trouble: 0 is the province's side, 1 the enemy's
  const along = (t: number): LL => {
    if (!d.threat) return d.camp;
    const [fx, fy] = project(...d.threat.from), [tx, ty] = project(...d.threat.to);
    return unproject(tx + (fx - tx) * t, ty + (fy - ty) * t);
  };
  const camp = myWar && cmd?.campaign && d.threat ? cmd.campaign : undefined;
  const armyT = camp ? (camp.advance / 100) * 0.95 : 0;
  const armyAt = camp ? along(armyT) : d.threat ? d.threat.to : d.camp;
  const foeT = Math.max(1, armyT + 0.5);
  const foeAt = war && d.threat ? along(foeT) : undefined;
  // the besieged town stands where the map has it, or else to one side of the road between your army and theirs
  const besieged = camp?.siege && places.find((p) => p.name === camp.siege!.town);
  const siegeAt = besieged ? besieged.at : camp?.siege && d.threat ? (() => {
    const [fx, fy] = project(...d.threat.from), [tx, ty] = project(...d.threat.to), len = Math.hypot(fx - tx, fy - ty) || 1;
    const [x, y] = project(...along((armyT + foeT) / 2));
    return unproject(x - ((fy - ty) / len) * 55 * k, y + ((fx - tx) / len) * 55 * k);
  })() : undefined;

  // where the counters go: clear of the names on the map, of the house, your marks and each other
  const taken: Rect[] = places.map((p) => placeRect(p, k));
  const works = ps?.works ?? [];
  const workXY = (i: number): [number, number] => { const [x, y] = project(...capital.at); return [x + (capital.left ? -16 - i * 19 : 16 + i * 19) * k, y + (capital.note ? 34 : 22) * k]; };
  works.forEach((_, i) => { const [x, y] = workXY(i); taken.push([x - 9 * k, y - 9 * k, x + 9 * k, y + 9 * k]); });
  const battles = ps?.battles ?? [];
  const battleXY = (i: number): [number, number] => {
    const b = battles[i];
    const [x, y] = project(...(d.threat ? along(b.at) : d.camp));
    // spread the battles of one war across the line so they do not sit on one another
    const [fx, fy] = d.threat ? project(...d.threat.from) : [x + 1, y], [tx, ty] = d.threat ? project(...d.threat.to) : [x, y];
    const len = Math.hypot(fx - tx, fy - ty) || 1, nx = -(fy - ty) / len, ny = (fx - tx) / len;
    const off = ((i % 3) - 1) * 20 * k + (d.threat ? 0 : 30 * k);
    return [x + nx * off, y + ny * off];
  };
  battles.forEach((_, i) => { const [x, y] = battleXY(i); taken.push([x - 9 * k, y - 9 * k, x + 9 * k, y + 9 * k]); });
  if (capital) { const [x, y] = project(...capital.at); taken.push([x - 26 * k, y - 28 * k, x + 2 * k, y]); }
  if (foeAt) { const [x, y] = project(...foeAt); taken.push([x - 50 * k, y - 15 * k, x + 50 * k, y + 32 * k]); }
  if (siegeAt) { const [x, y] = project(...siegeAt); taken.push([x - 12 * k, y - 12 * k, x + 70 * k, y + 26 * k]); }
  const winterAt = capital ? spot(capital.at, k, taken) : [0, 0];
  const campAt = spot(war ? armyAt : d.camp, k, taken);
  const title = def.name.toUpperCase();
  const sub = `${def.theatre ? 'The heart of Rome' : !roman ? 'Not yet Roman' : imperialNames(s) ? (provinceKind(s, id) === 'senatorial' ? 'A senatorial province' : 'An imperial province') : def.consular ? 'A consular province' : 'A praetorian province'}${war ? ` · at war with ${war.name}` : ''} · ${yearLabel(year)}`;
  // then the names, clear of all that: the towns by their size, the peoples, the sea road, the raiders
  const peoples = d.peoples.filter((p) => live(p, year) && inside(view, p.at, 60 * k) && !(d.threat && foes.length > 0 && near(p.at, d.threat.from, 70 * k)));
  const ground: Rect[] = [...taken.slice(places.length), ...places.map((p) => markRect(p.at, k)), ...frameParts(z, title, sub)];
  const raidWords = `${cap1(foes[0] ?? '')}: raids now and then`;
  const rank = (p: Place): number => (p.kind === 'cap' ? 0 : p.kind === 'city' ? 1 : 2);
  const names = settleNames([
    ...places.map((p, i) => ({ p, i })).filter(({ p }) => p !== besieged).sort((a, b) => rank(a.p) - rank(b.p)).map(({ p, i }) => placeName(p, k, `p${i}`)),
    ...(d.threat && !war && foes.length > 0 && def.warRisk >= 0.08 ? [{ ...broadName('raid', raidWords, d.threat.from, 12.5 * k, 0.48), must: z.px >= 520 /* on a small screen it would lie on the names; the arrow says it when it is pressed (R848) */ }] : []),
    ...peoples.map((p) => broadName(`n:${p.name}`, p.name, p.at, (/^(MARE|OCEANUS)/.test(p.name) ? 13 : 14) * k)),
    ...(d.sea ? [((): MapName => { const [x, y] = project(...d.sea!.labelAt); return { id: 'sea', rows: [{ t: d.sea!.label, fs: 12 * k, em: 0.46 }], at: [[0, 0], [0, 18], [0, -18], [30, 0], [-30, 0], [0, 34], [0, -34]].map(([dx, dy]) => [x + dx * k, y + dy * k, 'start']) }; })()] : []),
  ], ground, within(view, k));

  // what the hover cards (and the selected card) say
  const placeTip = (p: Place, i: number): TipBody => {
    const lines: TipBody['lines'] = [p.desc ?? (p.note ? `${cap1(p.note)}.` : `A ${p.kind} of ${def.name}.`)];
    if (p === capital) {
      if (here) lines.push(cmd ? 'You live here, in the governor\'s house.' : 'You live here.');
      else if (gov) lines.push(`${shortName(gov)} governs the province from here.`);
      if (ps?.governed.length) lines.push(['Your house governed here', ps.governed.map(yearLabel).join(', ')]);
    } else if (capital) lines.push(distanceLine(capital, p));
    if (war && foeAt) lines.push(['From the enemy host', `${Math.round(romanMiles(foeAt, p.at) / 5) * 5} miles`, 'bad']);
    return { title: p.name, kind: KIND_WORD[p.kind], lines, foot: sameSel(sel, { kind: 'place', i }) ? undefined : cmd || staff ? 'Click for what you can order here.' : 'Click to keep it in the side panel.' };
  };
  const legRows = (ls: Legion[]): TipBody['lines'] => ls.map((l) => [`${l.name}${l.eagle ? ', with its eagle' : ''}`, `strength ${Math.round(l.strength)} · veterans ${Math.round(l.veterans)}`]);
  const armyLines = (ls: Legion[], n: number): TipBody['lines'] => [...(ls.length ? legRows(ls) : [['Legions', String(n)] as [string, string]]), ['Loyalty to you', String(Math.round(cmd?.loyalty ?? 0))]];
  const odds: TipBody['lines'] = myWar ? (Object.keys(TACTICS) as Tactic[]).map((tc) => [`Battle odds: ${TACTICS[tc].name}`, `${Math.round(battleOdds(s, tc) * 100)}%`, battleOdds(s, tc) >= 0.5 ? 'good' : 'bad']) : [];
  const campLines: TipBody['lines'] = camp ? [['Advance into their country', `${Math.round(camp.advance)}/100`], ['Supply', `${Math.round(camp.supply)}/100`, camp.supply < 25 ? 'bad' : undefined]] : [];
  const armyTip: TipBody | undefined = cmd && { title: 'Your army', kind: war ? `facing ${war.name}` : def.name, tone: 'mine', lines: [...armyLines(allLegions.length ? allLegions : legions, nLeg), ...campLines, ...odds], foot: 'Click for your orders.' };
  const winterTip: TipBody | undefined = cmd && { title: legions[0]?.name ?? 'Your legion', kind: 'in winter camp', tone: 'mine', lines: [`Quartered by ${capital?.name ?? 'the capital'}, close to your house.`, ...armyLines(legions.slice(0, 1), 1)], foot: 'Click for your orders.' };
  const frontTip: TipBody | undefined = cmd && { title: nLeg > 2 ? 'Your frontier legions' : legions[1]?.name ?? 'Your legion', kind: 'on the frontier', tone: 'mine', lines: [foes[0] ? `Watching ${foes[0]}.` : 'Guarding the frontier.', ...armyLines(legions.slice(1), Math.max(1, nLeg - 1))], foot: 'Click for your orders.' };
  const foeTip: TipBody | undefined = war && {
    title: cap1(war.name), kind: 'enemy host', tone: 'war',
    lines: [['Strength', String(Math.round(war.enemyStrength))], ['Severity', ['', 'a rising', 'a war', 'a grave threat'][war.severity] ?? String(war.severity), war.severity >= 3 ? 'bad' : undefined], ['Progress of the war', `${signed(Math.round(war.progress))} of ±100`, war.progress >= 0 ? 'good' : 'bad'], ['Began', warBegan(s, war)],
      ...(war.commanderId && s.people[war.commanderId] ? [['Roman commander', war.commanderId === s.playerId ? 'you' : shortName(s.people[war.commanderId])] as [string, string]] : [])],
    foot: myWar ? 'Click for your orders against them.' : undefined,
  };
  const warOdds = frontierWarOdds(s, def.id);
  const raidTip: TipBody | undefined = foes.length ? {
    title: cap1(foes[0]), kind: 'beyond the border',
    // under the emperors the province rolls no war (engine/military.ts frontierWarOdds reads 0): the wars are the record's (R500)
    lines: underEmperors(s)
      ? [`Enemies of the province in this age: ${foes.join(', ')}.`, 'Under the emperors a war comes here only when history records one, or when a people who hate Rome cross in a raid; a province\'s own trouble stays local and off the map.']
      : [`Enemies of the province in this age: ${foes.join(', ')}.`, ['Chance of a war here this year', `${Math.round(warOdds * 100)}%`, warOdds >= 0.15 ? 'bad' : undefined], 'Higher when Rome\'s armies are weak or the peoples beyond are hostile; none while a peace holds with them.'],
  } : undefined;
  const houseTip: TipBody = { title: 'Your house', kind: capital?.name, tone: 'mine', lines: [cmd ? `You govern ${def.name} from here until ${termEnd(cmd.untilYear)}.` : staff ? `You serve the governor here as his ${staff.role}.` : 'Your legion winters near here.'] };
  const ranksTip: TipBody = { title: soldier ? 'Your legion' : 'The governor\'s army', kind: 'on the frontier', lines: [foes[0] ? `Watching ${foes[0]}.` : 'Guarding the frontier.', soldier ? 'You serve in its ranks.' : 'You serve on the governor\'s staff.'] };
  const workTip = (i: number): TipBody => {
    const w = works[i], ours = w.by === nomen;
    return { title: w.name, kind: `built ${yearLabel(w.year)}`, tone: ours ? 'mine' : undefined, lines: [ours ? 'Built by your house: the province remembers it.' : `Built by the ${w.by}.`] };
  };
  const battleTip = (i: number): TipBody => {
    const b = battles[i];
    return { title: `${b.won ? 'Victory over' : 'Defeat by'} ${b.enemy}`, kind: yearLabel(b.year), tone: b.won ? 'mine' : 'war', lines: [b.won ? 'You won here.' : 'You were beaten here.', b.at > 0.6 ? 'Fought deep in their country.' : b.at < 0.4 ? 'Fought on the province\'s side of the border.' : 'Fought on the border.'] };
  };
  const siegeTip: TipBody | undefined = camp?.siege && { title: `The siege of ${camp.siege.town}`, kind: 'your siege', tone: 'mine', lines: [['Siege works', `${Math.round(camp.siege.progress)}/100`], ['Supply', `${Math.round(camp.supply)}/100`, camp.supply < 15 ? 'bad' : undefined], 'When the works reach 100 the walls are breached.'], foot: 'Click for your orders.' };

  // the selected card
  let selBody: TipBody | undefined, selOrders: string[] | undefined;
  if (sel?.kind === 'place' && places[sel.i] && still(sel)) {
    const p = places[sel.i];
    selBody = placeTip(p, sel.i);
    selOrders = p === capital ? (cmd ? SEAT_ORDERS : staff ? ['lead_column', 'staff_duty'] : aide ? TENT_ORDERS : undefined) : cmd ? TOWN_ORDERS : undefined;
    if (p === capital && ps?.works.length) selBody = { ...selBody, lines: [...selBody.lines, ['Works', ps.works.map((w) => w.name).join(', ')]] };
  } else if (sel?.kind === 'army' || sel?.kind === 'winter' || sel?.kind === 'front') { selBody = sel.kind === 'army' ? armyTip : sel.kind === 'winter' ? winterTip : frontTip; selOrders = ARMY_ORDERS; }
  else if (sel?.kind === 'foe') { selBody = foeTip; selOrders = myWar ? FOE_ORDERS : undefined; }
  else if (sel?.kind === 'siege') { selBody = siegeTip; selOrders = ['campaign_siege', 'campaign_storm', 'campaign_forage']; }
  else if (sel?.kind === 'house') { selBody = houseTip; selOrders = cmd ? SEAT_ORDERS : staff ? ['lead_column', 'staff_duty'] : aide ? TENT_ORDERS : undefined; }
  else if (sel?.kind === 'ranks') { selBody = ranksTip; selOrders = soldier ? ACTIONS.filter((a) => a.category === 'camp').map((a) => a.id) : staff ? ['lead_column', 'staff_duty'] : aide ? TENT_ORDERS : undefined; }
  else if (sel?.kind === 'raid') selBody = raidTip;
  else if (sel?.kind === 'battle' && battles[sel.i] && still(sel)) selBody = battleTip(sel.i);
  else if (sel?.kind === 'work' && works[sel.i] && still(sel)) selBody = workTip(sel.i);

  const ourWorks = works.filter((w) => w.by === nomen);
  const won = battles.filter((b) => b.won).length;
  const history = !!ps && (ps.governed.length > 0 || ourWorks.length > 0 || battles.length > 0 || !!ps.patron);
  const isSel = (x: Sel) => sameSel(sel, x);
  return (
    <>
      <div class="pm-row">
        <TipLayer bridge={bridge}>
          <svg {...z.svgProps} onClick={() => setSel(undefined)}>
            <Ground z={z} base={base} focus={d.border} year={year} taken={ground} />
            {war && <path d={polyD(d.border)} fill="none" stroke="rgba(179,38,30,.3)" stroke-width={14 * k} clip-path="url(#pm-land)" pointer-events="none" />}
            {peoples.map((p) => {
              const at = names.get(`n:${p.name}`);
              if (!at) return null;
              const sea = /^(MARE|OCEANUS)/.test(p.name);
              // R450: a people that stands for a court beyond the border opens it in the side panel
              const court = sea ? undefined : courtOfLabel(s, p.name);
              return <text key={p.name} x={at.x} y={at.y} text-anchor="middle" font-size={(sea ? 13 : 14) * k} font-style="italic" letter-spacing={2.5 * k} fill={sea ? '#617a74' : '#6d5638'} {...halo(k)} class={`pm-lbl pm-hit${sea ? ' pm-sea' : ''}`} data-court={court} {...hv(peopleTip(s, id, p.name, sea))} onClick={court ? (e: MouseEvent) => { e.stopPropagation(); pick({ kind: 'court', id: court })(); } : undefined}>{p.name}</text>;
            })}
            {d.sea && <g class="pm-hit" {...hv({ title: cap1(d.sea.label), kind: 'sea route', lines: ['Ships carry men, letters and supplies this way.'] })}><path d={lineD(d.sea.pts)} fill="none" stroke="transparent" stroke-width={12 * k} /><path d={lineD(d.sea.pts)} stroke="#6b4a2a" stroke-width={1.5 * k} stroke-dasharray={`${4 * k} ${4 * k}`} fill="none" /><Ship at={d.sea.ship} k={k} rot={-25} />{names.get('sea') && <text x={names.get('sea')!.x} y={names.get('sea')!.y} font-size={12 * k} font-style="italic" fill="#5b4636" {...halo(k)}>{d.sea.label}</text>}</g>}
            {/* trouble beyond the border: raiders now and then, or the enemy's host in a war */}
            {d.threat && !war && foes.length > 0 && def.warRisk >= 0.08 && (() => {
              const at = names.get('raid');
              return <g class="pm-hit raid" {...hv(raidTip)} onClick={(e) => { e.stopPropagation(); pick({ kind: 'raid' })(); }}><path d={lineD([d.threat.from, d.threat.to])} fill="none" stroke="transparent" stroke-width={14 * k} /><path d={lineD([d.threat.from, d.threat.to])} fill="none" stroke="#7a6a55" stroke-width={2 * k} stroke-dasharray={`${6 * k} ${4 * k}`} marker-end="url(#pm-grey)" opacity=".85" />{at && <text x={at.x} y={at.y} text-anchor="middle" font-size={12.5 * k} font-style="italic" fill="#5b4636" {...halo(k)}>{raidWords}</text>}</g>;
            })()}
            {war && foeAt && d.threat && (() => {
              const [fx, fy] = project(...foeAt), [tx, ty] = project(...(camp ? armyAt : d.threat.to));
              const ex = tx - (tx - fx) * 0.12, ey = ty - (ty - fy) * 0.12;
              return <g class="pm-hit" {...hv(foeTip)} onClick={(e) => { e.stopPropagation(); pick({ kind: 'foe' })(); }}><path d={`M${fx} ${fy}L${ex} ${ey}`} fill="none" stroke="rgba(140,28,19,.28)" stroke-width={18 * k} stroke-linecap="round" marker-end="url(#pm-big)" /><path d={`M${fx} ${fy}L${ex} ${ey}`} fill="none" stroke="#8c1c13" stroke-width={1.5 * k} stroke-dasharray={`${k} ${5 * k}`} stroke-linecap="round" /></g>;
            })()}
            {/* how far your campaign has gone into their country */}
            {camp && d.threat && camp.advance > 0 && <path d={lineD([d.threat.to, armyAt])} fill="none" stroke="#b8892d" stroke-width={2.2 * k} stroke-dasharray={`${7 * k} ${4 * k}`} opacity=".8" pointer-events="none" />}
            {places.map((p, i) => <PlaceMark key={p.name + i} p={p} name={names.get(`p${i}`)} k={k} sel={isSel({ kind: 'place', i })} onSel={pick({ kind: 'place', i })} tip={placeTip(p, i)} hot={hot === i} />)}
            {works.map((w, i) => { const [x, y] = workXY(i); return <Marker key={`w${i}`} x={x} y={y} k={k} kind="work" tone={w.by === nomen ? 'mine' : 'other'} tip={workTip(i)} sel={isSel({ kind: 'work', i })} onSel={pick({ kind: 'work', i })} />; })}
            {battles.map((b, i) => { const [x, y] = battleXY(i); return <Marker key={`b${i}`} x={x} y={y} k={k} kind="battle" tone={b.won ? 'won' : 'lost'} tip={battleTip(i)} sel={isSel({ kind: 'battle', i })} onSel={pick({ kind: 'battle', i })} />; })}
            {siegeAt && camp?.siege && (() => {
              const [x, y] = project(...siegeAt);
              return <g><circle cx={x} cy={y} r={18 * k} fill="none" stroke="#b8892d" stroke-width={2 * k} stroke-dasharray={`${(camp.siege.progress / 100) * 113 * k} ${200 * k}`} transform={`rotate(-90 ${x} ${y})`} pointer-events="none" /><Marker x={x} y={y} k={k} kind="siege" tone="mine" tip={siegeTip!} sel={isSel({ kind: 'siege' })} onSel={pick({ kind: 'siege' })} /><text x={x + 22 * k} y={y + 4 * k} font-size={12.5 * k} font-weight="700" fill="#2b1d14" {...halo(k)} pointer-events="none">{camp.siege.town}</text><text x={x + 22 * k} y={y + 18 * k} font-size={11.5 * k} font-style="italic" fill="#5b4636" {...halo(k)} pointer-events="none">siege {Math.round(camp.siege.progress)}/100</text></g>;
            })()}
            {war && foeAt && <Counter at={foeAt} k={k} text={shortFoe(war.name)} sub={`strength ${Math.round(war.enemyStrength)}`} foe tip={foeTip} sel={isSel({ kind: 'foe' })} onSel={pick({ kind: 'foe' })} />}
            {here && capital && <House at={capital.at} k={k} tip={houseTip} sel={isSel({ kind: 'house' })} onSel={pick({ kind: 'house' })} />}
            {cmd && (war ? (
              <>
                {(() => { const [x, y] = project(...armyAt); return <circle cx={x} cy={y} r={62 * k} fill="rgba(217,180,90,.10)" stroke="#b8892d" stroke-width={1.3 * k} stroke-dasharray={`${5 * k} ${4 * k}`} pointer-events="none" />; })()}
                <Counter at={armyAt} dx={campAt[0]} dy={campAt[1]} k={k} text={`LEG ×${nLeg}`} sub={`your army · loyalty ${Math.round(cmd.loyalty)}`} mine tip={armyTip} sel={isSel({ kind: 'army' })} onSel={pick({ kind: 'army' })} />
              </>
            ) : nLeg > 1 ? (
              <>
                <Counter at={capital.at} dx={winterAt[0]} dy={winterAt[1]} k={k} text={legions[0] ? `LEG ${numeral(legions[0].name)}` : 'LEG'} sub="in winter camp" mine tip={winterTip} sel={isSel({ kind: 'winter' })} onSel={pick({ kind: 'winter' })} />
                <Counter at={d.camp} dx={campAt[0]} dy={campAt[1]} k={k} text={nLeg > 2 ? `LEG ×${nLeg - 1}` : legions[1] ? `LEG ${numeral(legions[1].name)}` : 'LEG'} sub={foes[0] ? `watching ${foes[0]}` : 'on the frontier'} mine tip={frontTip} sel={isSel({ kind: 'front' })} onSel={pick({ kind: 'front' })} />
              </>
            ) : nLeg === 1 ? <Counter at={capital.at} dx={winterAt[0]} dy={winterAt[1]} k={k} text={legions[0] ? `LEG ${numeral(legions[0].name)}` : 'LEG'} sub="in winter camp" mine tip={winterTip} sel={isSel({ kind: 'winter' })} onSel={pick({ kind: 'winter' })} /> : null)}
            {!cmd && here && <Counter at={d.camp} dx={campAt[0]} dy={campAt[1]} k={k} text={soldier ? 'YOUR LEGION' : 'THE ARMY'} sub={soldier ? 'you serve in its ranks' : 'you serve on the staff'} tip={ranksTip} sel={isSel({ kind: 'ranks' })} onSel={pick({ kind: 'ranks' })} />}
          </svg>
          <FrameOverlay title={title} sub={sub} z={z} />
          <ZoomButtons z={z} />
          <Legend items={[LG.cap, LG.city, LG.town, LG.ruin, LG.house, LG.leg, ...(war ? [LG.foe] : [LG.raid]), LG.road, LG.border, LG.hill, ...(battles.length ? [LG.battle] : []), ...(works.length ? [LG.work] : [])]} />
          <div class="pm-hint small muted">{zoomWord()} {touch() ? 'Tap' : 'Click'} a town, your legions or the enemy for orders.</div>
        </TipLayer>
        <div class="pm-side">
          {sel?.kind === 'court' ? <CourtCard s={s} id={sel.id} onClose={() => setSel(undefined)} /> : selBody && <SelCard s={s} body={selBody} orders={selOrders} onClose={() => setSel(undefined)} />}
          {war && (
            <div class="card">
              <h3>The war with {war.name}</h3>
              <Meter label="Progress" value={(war.progress + 100) / 2} shown={`${Math.min(100, Math.round(war.progress))}/100`} tip="From −100 (lost) to +100 (won)." />
              <p class="small">Severity {war.severity} · began {warBegan(s, war)} · enemy strength {Math.round(war.enemyStrength)}{war.commanderId && s.people[war.commanderId] && war.commanderId !== s.playerId ? ` · commanded by ${shortName(s.people[war.commanderId])}` : ''}</p>
              {war.hist && <p class="small">{warStory(war)}</p>}
            </div>
          )}
          {(west !== undefined || troubles.length > 0) && (
            <div class="card">
              {west !== undefined
                ? <><h3>{west ? `Obeys ${westKing(s, west) ?? HOLDERS[west].name}` : 'Obeys nobody'}</h3><p class="small">{west ? `The land is in the hands of ${HOLDERS[west].name}. ` : ''}{LOST_LINE[id]}</p></>
                : <><h3>Not at peace</h3>{troubles.map((x) => <p class="small" key={x.line}>{x.line}</p>)}</>}
            </div>
          )}
          {ps && !cmd && west === undefined && (
            <div class="card">
              <h3>The province</h3>
              <Meter label="Prosperity" value={ps.prosperity} tip={prosperityWord(ps.prosperity)} />
              <Meter label="Unrest" value={ps.unrest} invert />
              <Meter label={`${taxFarmers(s)[0].toUpperCase()}${taxFarmers(s).slice(1)}`} value={ps.publicani} invert />
              <Meter label="Regard for you" value={(ps.rep + 100) / 2} shown={signed(Math.round(ps.rep))} />
              <p class="small">{cap1(prosperityWord(ps.prosperity))}. {gov ? <>Governor: <b>{shortName(gov)}</b></> : def.theatre ? 'Governed from the city itself.' : 'No governor this year.'}</p>
            </div>
          )}
          {history && ps && (
            <div class="card pm-history">
              <h3>Your house in {def.name}</h3>
              {ps.patron && <p class="small">★ Your house is the province's patron at Rome.</p>}
              {ps.governed.length > 0 && <p class="small">Governed by your house in {ps.governed.map(yearLabel).join(', ')}.</p>}
              {ourWorks.length > 0 && <p class="small">Built: {ourWorks.map((w) => `${w.name} (${yearLabel(w.year)})`).join(', ')}.</p>}
              {battles.length > 0 && <p class="small">Your battles here: {won} won, {battles.length - won} lost. They are marked on the map.</p>}
            </div>
          )}
          {neighbours.length > 0 && (
            <div class="card">
              <h3>Beyond the border</h3>
              {neighbours.map((n) => (
                <div key={n.id} class="small pm-court-row">
                  {knownToRome(s, n.id) ? <>
                    <button class="linkish" onClick={pick({ kind: 'court', id: n.id })}><b>{n.name}</b></button> · {rulerLine(s, n.id) ?? (n.kind === 'tribes' || n.kind === 'league' ? 'their chiefs' : `no ${n.title} this year`)} · {atWarWithRome(s, n.id) ? 'at war with Rome' : FOOTING_SHORT[footingNow(s, n)]}{foreignView(s, n.id)?.friend ? ` · your guest-friend ${foreignView(s, n.id)!.friend}` : ''}
                  </> : <><button class="linkish" onClick={pick({ kind: 'court', id: n.id })}><i>{cap1(n.people)}</i></button> · <span class="muted">known in Rome only by hearsay</span></>}
                </div>
              ))}
            </div>
          )}
          {!roman && <div class="card"><p class="small">Not yet Roman: it becomes a province in {yearLabel(def.from)}.</p></div>}
          <div class="card">
            <h3>Places</h3>
            <div class="pm-places">{places.map((p, i) => <button key={p.name + i} class={`btn small ${isSel({ kind: 'place', i }) ? 'primary' : ''}`} onClick={pick({ kind: 'place', i })} onMouseEnter={() => setHot(i)} onMouseLeave={() => setHot(undefined)}>{p.name}</button>)}</div>
          </div>
        </div>
      </div>
      {cmd && <ProvincePanel s={s} />}
    </>
  );
}

// ———————————————————— your estates ————————————————————
type Prop = GameState['player']['properties'][number];
/** Repair, improve and sell, as on the Estates tab. */
function PropertyRow({ s, pr, net, name }: { s: GameState; pr: Prop; net: number; name: string }) {
  const t = PROPERTY_TYPES[pr.type];
  const impWhy = improveBlocked(s, pr);
  return (
    <div class="pm-prop">
      <div class="pm-tip-row"><span>{name}{pr.level ? ` (improved ×${pr.level})` : ''}</span><b class={net >= 0 ? 'good' : 'bad'}>{net >= 0 ? '+' : '−'}{coins(Math.abs(Math.round(net)))} a month</b></div>
      <div class="small muted">{Math.round(pr.condition)}% kept</div>
      <div class="pm-prop-btns">
        {pr.condition < 95 && <button class="btn small" disabled={s.player.money < repairCost(pr.type, pr.condition)} onClick={() => { store.toast(repairProperty(s, pr.id)); store.commit(); }}>Repair {coins(repairCost(pr.type, pr.condition))}</button>}
        {t.income > 0 && (pr.level ?? 0) < MAX_LEVEL && <button class="btn small" disabled={!!impWhy} data-tip={impWhy ?? 'Each improvement adds a third of the base income.'} onClick={() => { store.toast(improveProperty(s, pr.id)); store.commit(); }}>Improve {coins(improveCost(pr))}</button>}
        <button class="btn small" onClick={() => askSale(s, pr, name)}>Sell {coins(estateValue(pr))}</button>
      </div>
    </div>
  );
}

const ESTATE_COUNTRIES: [string, number, number][] = [['MARE TYRRHENUM', 13.12, 40.68], ['LATIUM', 12.85, 41.55], ['CAMPANIA', 14.25, 41.38], ['SABINI', 13.35, 42.25]];
function EstatesMap({ s }: { s: GameState }) {
  const base = useMemo(() => fitBox([[ESTATES_VIEW[0], ESTATES_VIEW[1]], [ESTATES_VIEW[2], ESTATES_VIEW[3]]], 0), []);
  const z = useZoom(base);
  const [hv, bridge] = useBridge();
  const [sel, setSel] = useState<string | undefined>();
  const { view, k } = z;
  const year = s.year;
  // group the properties by kind, with what each kind earns after upkeep
  const groups = new Map<string, { n: number; net: number }>();
  const netOf = (pr: Prop): number => propertyNet(s, pr);
  const called = new Map(estateList(s).map((x) => [x.pr.id, x.name]));
  for (const pr of s.player.properties) {
    const g = groups.get(pr.type) ?? { n: 0, net: 0 };
    groups.set(pr.type, { n: g.n + 1, net: g.net + netOf(pr) });
  }
  const list = [...groups.entries()].filter(([t]) => ESTATE_PLACES[t]);
  const inCity = list.filter(([t]) => ESTATE_PLACES[t].city);
  const far = list.filter(([t]) => ESTATE_PLACES[t].far);
  const country = list.filter(([t]) => !ESTATE_PLACES[t].city && !ESTATE_PLACES[t].far);
  const total = propertyTotals(s).net; // the same sum as the Estates tab
  const money = (n: number) => `${n >= 0 ? '+' : '−'}${coins(Math.abs(Math.round(n)))} a month`;
  const name = (t: string, n: number) => `${propertyWords(t, s.year).name}${n > 1 ? ` ×${n}` : ''}`;
  const [rx, ry] = project(12.5, 41.9);
  const ROMA: Place = { name: 'Roma', at: [12.5, 41.9], kind: 'cap' };
  /** Every property of one kind: how well kept, and what it earns. */
  const estTip = (t: string): TipBody => {
    const pt = PROPERTY_TYPES[t];
    const mine = s.player.properties.filter((pr) => pr.type === t);
    const e = ESTATE_PLACES[t];
    return {
      title: name(t, mine.length), kind: e.where, tone: 'mine',
      lines: [pt.desc, ...mine.map((pr) => [`${called.get(pr.id)}${pr.level ? ` (improved ×${pr.level})` : ''}`, `${Math.round(pr.condition)}% kept · ${money(netOf(pr))}`, netOf(pr) >= 0 ? 'good' : 'bad'] as [string, string, string]),
        ...(e.city || e.far ? [] : [distanceLine(ROMA, { name: e.where, at: e.at, kind: 'town' })])],
      foot: sel === t ? undefined : 'Click to repair, improve or sell.',
    };
  };
  const townTip = (p: Place): TipBody => ({ title: p.name, kind: KIND_WORD[p.kind], lines: [...(p.note ? [`${cap1(p.note)}.`] : []), distanceLine(ROMA, p)] });
  const choose = (t: string) => (e: MouseEvent) => { e.stopPropagation(); setSel(sel === t ? undefined : t); };
  // the plan of Rome and the far estates sit on the frame, in screen units; Rome's place on screen for the leader line
  const sx = ((rx - view[0]) / view[2]) * 1000, sy = ((ry - view[1]) / view[3]) * 720;
  const farW = Math.max(220, ...far.map(([t, g]) => (name(t, g.n).length + ESTATE_PLACES[t].where.length + money(g.net).length) * 6.1 + 44));
  // on a phone's narrow map the plan of the city and the list of far estates would cover the country: the list beside has them
  const plan = z.px >= 520, planF = Math.min(z.f, 1.2), planY = 720 - 24 - 58 * Math.min(z.f, 2) - 18 - 232 * planF;
  const sub = `Latium and Campania · ${yearLabel(year)}`;
  const towns = ESTATES_TOWNS.filter((p) => !country.some(([t]) => near(ESTATE_PLACES[t].at, p.at, 40 * k)));
  const [vx, vy] = project(14.43, 40.82), [gx, gy] = project(11.92, 41.6);
  const ground: Rect[] = [...towns.map((p) => markRect(p.at, k)), markRect([12.5, 41.9], k, 15), [vx - 11 * k, vy - 8 * k, vx + 11 * k, vy + 7 * k], [gx - 13 * k, gy - 13 * k, gx + 12 * k, gy + 10 * k],
    ...country.map(([t]) => markRect(ESTATE_PLACES[t].at, k, 14)), ...frameParts(z, 'YOUR ESTATES', sub), ...(plan ? [onFrame(view, [20, planY - 4, 28 + 260 * planF, planY + 236 * planF])] : []), ...(plan && far.length ? [onFrame(view, [930 - farW, 20, 938, 58 + far.length * 18])] : [])];
  const names = settleNames([
    { id: 'roma', rows: [{ t: 'ROMA', fs: 20 * k, em: 0.72 }], at: [[rx - 18 * k, ry - 12 * k, 'end'], [rx + 18 * k, ry - 12 * k, 'start'], [rx - 18 * k, ry + 20 * k, 'end']], must: true },
    ...country.map(([t, g]): MapName => { const [x, y] = project(...ESTATE_PLACES[t].at), rows: Row[] = [{ t: `${name(t, g.n)}, ${ESTATE_PLACES[t].where}`, fs: 13.5 * k, em: 0.55 }, { t: money(g.net), fs: 12.5 * k }]; return { id: `e:${t}`, rows, at: round(x, y - 6 * k, k, rows, ESTATE_PLACES[t].left, 18), must: !z.zoomed }; }),
    ...towns.map((p, i) => ({ p, i })).sort((a, b) => Number(b.p.kind === 'city') - Number(a.p.kind === 'city')).map(({ p, i }) => placeName(p, k, `p${i}`)),
    { id: 'vesuvius', rows: [{ t: 'Vesuvius', fs: 12 * k, em: 0.46 }], at: [[vx, vy + 21 * k, 'middle'], [vx, vy - 13 * k, 'middle'], [vx + 14 * k, vy + 4 * k, 'start'], [vx + 14 * k, vy - 6 * k, 'start']] },
    ...ESTATE_COUNTRIES.map(([n, lo, la]) => broadName(n, n, [lo, la], 14 * k)),
    { id: 'grain', rows: [{ t: 'the grain ships', fs: 12 * k, em: 0.46 }], at: [[gx + 14 * k, gy + 18 * k, 'start'], [gx + 16 * k, gy + 4 * k, 'start'], [gx, gy + 24 * k, 'middle']] },
  ], ground, within(view, k));
  const selProps = sel ? s.player.properties.filter((pr) => pr.type === sel) : [];
  return (
    <div class="pm-row">
      <TipLayer bridge={bridge}>
        <svg {...z.svgProps} onClick={() => setSel(undefined)}>
          <Ground z={z} base={base} focus={PROVINCE_DETAIL.italia.border} year={year} taken={ground} mtnEvery={3} />
          {ESTATE_COUNTRIES.map(([n]) => { const at = names.get(n); return at && <text key={n} x={at.x} y={at.y} text-anchor="middle" class={n === 'MARE TYRRHENUM' ? 'pm-lbl pm-sea' : 'pm-lbl'} font-size={14 * k} font-style="italic" letter-spacing={2.5 * k} fill={n === 'MARE TYRRHENUM' ? '#617a74' : '#6d5638'} {...halo(k)} pointer-events="none">{n}</text>; })}
          <path d={lineD([[11.7, 41.42], [12.0, 41.68], [12.27, 41.73]])} stroke="#6b4a2a" stroke-width={1.5 * k} stroke-dasharray={`${4 * k} ${4 * k}`} fill="none" />
          <Ship at={[11.92, 41.6]} k={k} rot={-35} />
          {names.get('grain') && <text x={names.get('grain')!.x} y={names.get('grain')!.y} text-anchor={names.get('grain')!.anchor} font-size={12 * k} font-style="italic" fill="#5b4636" {...halo(k)}>the grain ships</text>}
          {towns.map((p, i) => <PlaceMark key={p.name} p={p} name={names.get(`p${i}`)} k={k} sel={false} tip={townTip(p)} />)}
          <g pointer-events="none"><path d={`M${vx - 11 * k} ${vy + 7 * k}L${vx - 3 * k} ${vy - 8 * k}H${vx + 3 * k}L${vx + 11 * k} ${vy + 7 * k}Z`} fill="#b9a27a" stroke="#6b4a2a" stroke-width={k} />{names.get('vesuvius') && <text x={names.get('vesuvius')!.x} y={names.get('vesuvius')!.y} text-anchor={names.get('vesuvius')!.anchor} font-size={12 * k} font-style="italic" fill="#6d5638" {...halo(k)}>Vesuvius</text>}</g>
          <circle class="pm-hit" {...hv({ title: 'Roma', kind: 'the city', lines: ['A million mouths, the Senate and the Forum.', inCity.length ? `Your property in the city earns ${money(inCity.reduce((x, [, g]) => x + g.net, 0))}: see the plan of the city.` : 'You own nothing in the city yet.'] })} cx={rx} cy={ry} r={13 * k} fill="#f7efdc" stroke="#2b1d14" stroke-width={2.2 * k} stroke-dasharray={`${4 * k} ${2 * k}`} />
          <circle cx={rx} cy={ry} r={5 * k} fill="#8c1c13" pointer-events="none" />
          {names.get('roma') && <text x={names.get('roma')!.x} y={names.get('roma')!.y} text-anchor={names.get('roma')!.anchor} class="pm-lbl" font-size={20 * k} font-weight="700" fill="#2b1d14" {...halo(k)} pointer-events="none">ROMA</text>}
          {country.map(([t, g]) => {
            const e = ESTATE_PLACES[t];
            const [x, y] = project(...e.at), at = names.get(`e:${t}`);
            return (
              <g key={t} class="pm-estate" {...hv(estTip(t))} onClick={choose(t)}>
                {sel === t && <SelRing x={x} y={y} k={k} r={17} />}
                <circle cx={x} cy={y} r={13 * k} fill="#d9b45a" stroke="#2b1d14" stroke-width={1.5 * k} />
                <g style={{ color: '#2b1d14' }} pointer-events="none"><Sign name={propertySign(t)} at={[x, y]} size={17 * k} /></g>
                {at && <text x={at.x} y={at.y} text-anchor={at.anchor} font-size={13.5 * k} font-weight="700" fill="#2b1d14" {...halo(k)}>{name(t, g.n)}, {e.where}</text>}
                {at && <text x={at.x} y={at.y + 12.5 * 1.15 * k} text-anchor={at.anchor} font-size={12.5 * k} fill={g.net >= 0 ? '#3f6b2a' : '#8c1c13'} {...halo(k)}>{money(g.net)}</text>}
              </g>
            );
          })}
        </svg>
        <FrameOverlay title="YOUR ESTATES" sub={sub} z={z}>
          {/* the plan of Rome */}
          {plan && sx > 0 && sx < 1000 && sy > 0 && sy < planY && <path d={`M${sx - 10} ${sy + 10}L${224} ${planY}`} stroke="#2b1d14" stroke-dasharray="3 3" />}
          {plan && <g transform={`translate(24,${planY}) scale(${planF})`} class="pm-live">
            <rect width="260" height="232" fill="#f7efdc" stroke="#6b4a2a" stroke-width="1.4" /><rect x="4" y="4" width="252" height="224" fill="none" stroke="#6b4a2a" stroke-width=".5" />
            <path d="M60 4C40 40 30 70 55 100S85 140 60 170S48 190 52 198" fill="none" stroke="#6f93a6" stroke-width="7" opacity=".8" /><text x="60" y="26" font-size="11" font-style="italic" fill="#4f7587">Tiberis</text>
            <ellipse cx="150" cy="112" rx="92" ry="84" fill="none" stroke="#6b4a2a" stroke-width="1.4" stroke-dasharray="5 3" />
            {ROME_HILLS.map(([n, x, y, rx2, ry2]) => <g key={n}><ellipse cx={x} cy={y} rx={rx2} ry={ry2} fill="#e3d3ae" stroke="#9a8461" stroke-width=".8" /><text x={x} y={y + 4} text-anchor="middle" font-size="10.5" font-style="italic" fill="#6d5638">{n}</text></g>)}
            <rect x="118" y="104" width="34" height="13" fill="#d8c79f" stroke="#9a8461" stroke-width=".6" /><text x="135" y="114" text-anchor="middle" font-size="9.5" fill="#2b1d14">Forum</text>
            <text x="148" y="80" text-anchor="middle" font-size="10.5" font-style="italic" fill="#6d5638">Subura</text>
            {inCity.map(([t]) => { const [x, y] = ESTATE_PLACES[t].city!; return <g key={t} class="pm-estate" {...hv(estTip(t))} onClick={choose(t)}>{sel === t && <SelRing x={x} y={y} k={1} r={12} />}<circle cx={x} cy={y} r="9" fill="#d9b45a" stroke="#2b1d14" stroke-width="1.3" /><g style={{ color: '#2b1d14' }} pointer-events="none"><Sign name={propertySign(t)} at={[x, y]} size={12} /></g></g>; })}
            <line x1="8" y1="204" x2="252" y2="204" stroke="#b99f74" />
            <text x="10" y="221" font-size="11" fill="#2b1d14">{inCity.length ? `In the city: ${money(inCity.reduce((x, [, g]) => x + g.net, 0))}` : 'You own nothing in the city.'}</text>
            <text x="248" y="22" text-anchor="end" class="pm-lbl" font-size="13" font-weight="700" fill="#2b1d14">ROMA</text>
          </g>}
          {plan && far.length > 0 && (
            <g transform={`translate(${1000 - farW - 66},24)`} class="pm-live">
              <rect width={farW} height={30 + far.length * 18} fill="#f7efdc" stroke="#6b4a2a" stroke-width="1.2" />
              <text x="10" y="20" class="pm-lbl" font-size="12" font-weight="700" fill="#2b1d14">BEYOND THIS MAP</text>
              {far.map(([t, g], i) => <g key={t} style={{ color: '#2b1d14' }}><Sign name={propertySign(t)} at={[18, 36 + i * 18]} size={14} /><text class="pm-estate" {...hv(estTip(t))} onClick={choose(t)} x="30" y={40 + i * 18} font-size="12.5" fill="#2b1d14" font-weight={sel === t ? 700 : 400}>{name(t, g.n)}, {ESTATE_PLACES[t].where} <tspan fill={g.net >= 0 ? '#3f6b2a' : '#8c1c13'}>{money(g.net)}</tspan></text></g>)}
            </g>
          )}
        </FrameOverlay>
        <ZoomButtons z={z} />
        <Legend items={[LG.estate, LG.city, LG.town, LG.road, LG.sea, LG.hill]} />
        <div class="pm-hint small muted">{zoomWord()} {touch() ? 'Tap' : 'Click'} an estate to repair, improve or sell it.</div>
      </TipLayer>
      <div class="pm-side">
        {sel && selProps.length > 0 && (
          <div class="card pm-sel mine">
            <button class="pm-sel-x" onClick={() => setSel(undefined)} aria-label="Clear the selection"><Sign name="cross" size={14} /></button>
            <TipContent tip={{ title: name(sel, selProps.length), kind: ESTATE_PLACES[sel].where, lines: [propertyWords(sel, s.year).desc] }} />
            {selProps.map((pr) => <PropertyRow key={pr.id} s={s} pr={pr} net={netOf(pr)} name={called.get(pr.id) ?? propertyWords(pr.type, s.year).name} />)}
            <div class="small muted">You have {coins(s.player.money)} denarii.</div>
          </div>
        )}
        <div class="card">
          <h3>Your property</h3>
          {!list.length && <p class="small muted">You own no property yet. Buy land on the Estates tab.</p>}
          <table class="small"><tbody>
            {list.map(([t, g]) => <tr key={t} class={`pm-proprow${sel === t ? ' on' : ''}`} onClick={() => setSel(sel === t ? undefined : t)}><td><Sign name={propertySign(t)} /> {name(t, g.n)}, {ESTATE_PLACES[t].where}</td><td style={{ textAlign: 'right' }} class={g.net >= 0 ? 'good' : 'bad'}>{g.net >= 0 ? '+' : '−'}{coins(Math.abs(Math.round(g.net)))}</td></tr>)}
            {list.length > 0 && <tr><td><b>Each month, after upkeep</b></td><td style={{ textAlign: 'right' }}><b>{total >= 0 ? '+' : '−'}{coins(Math.abs(Math.round(total)))}</b></td></tr>}
          </tbody></table>
          <p class="small muted">The upkeep of your household and rank is not counted here.</p>
          <button class="btn small" onClick={() => { store.closeMap(); store.setTab('estates'); }}>Buy more on the Estates tab</button>
        </div>
      </div>
    </div>
  );
}

export function MapWindow({ s, v }: { s: GameState; v: MapView }) {
  // Escape and clicks belong to an event or a result open over the map, not to the map
  const close = () => { if (!s.pending.length && !store.lastResult) store.closeMap(); };
  return (
    <Modal onClose={close} size="map">
      <div class="pm-head">
        <button class="btn small" onClick={close}>Back to the world</button>
        {v.kind === 'province' && s.player.properties.length > 0 && <button class="btn small" onClick={() => store.showMap({ kind: 'estates' })}>Your estates</button>}
        {v.kind === 'estates' && whereProv(s) && <button class="btn small" onClick={() => store.showMap({ kind: 'province', id: whereProv(s)! })}>{provinceNameIn(whereProv(s)!, s.year)}</button>}
      </div>
      {v.kind === 'province' ? <ProvinceMap key={v.id} s={s} id={v.id} /> : <EstatesMap s={s} />}
    </Modal>
  );
}
/** The province the player is in, if he is abroad. */
export const whereProv = (s: GameState): string | undefined => s.player.command?.province ?? s.player.staffPost?.province ?? s.player.aide?.province ?? s.player.soldier?.province;
