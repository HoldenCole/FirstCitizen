// The province maps: a province (or your estates) at real detail, opened from the world map.
import { createContext, type ComponentChildren } from 'preact';
import { useContext, useMemo, useRef, useState } from 'preact/hooks';
import type { GameState } from '../engine/types';
import { project } from '../data/mapPath';
import { DETAIL_LAKES, DETAIL_LAND, RANGES, RIVERS } from '../data/mapDetail';
import { ROADS } from '../data/mapRegions';
import { ESTATES_TOWNS, ESTATES_VIEW, ESTATE_PLACES, PROVINCE_DETAIL, ROME_HILLS, type Place } from '../data/provinceDetail';
import { PROPERTY_TYPES, PROVINCES, enemiesFor, isRomanIn } from '../data/world';
import { governorOf, provState, prosperityWord } from '../engine/provstate';
import { propertyFactor } from '../engine/commerce';
import { TACTICS, battleOdds } from '../engine/military';
import type { Tactic } from '../engine/military';
import type { Legion } from '../engine/types';
import { provinceKind } from '../engine/imperial';
import { fmtMoney, shortName, signed, yearLabel } from '../engine/util';
import { Meter, Modal } from './common';
import { ProvincePanel, warStory } from './province';
import { store, type MapView } from './store';

type LL = [number, number];

// ———————————————————— hover cards ————————————————————
/** What a hover card says: a title, a few lines (a string is a sentence, a pair is a label and a value). */
interface TipBody { title: string; kind?: string; lines: (string | [string, string, string?])[]; foot?: string; tone?: 'war' | 'mine' }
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
      <div ref={card} class={`pm-tip${tip ? ' on' : ''}${tip?.tone ? ` ${tip.tone}` : ''}`}>
        {tip && (
          <>
            <div class="pm-tip-h"><b>{tip.title}</b>{tip.kind && <span> · {tip.kind}</span>}</div>
            {tip.lines.map((l, i) => typeof l === 'string' ? <p key={i}>{l}</p> : <div key={i} class="pm-tip-row"><span>{l[0]}</span><b class={l[2]}>{l[1]}</b></div>)}
            {tip.foot && <div class="pm-tip-foot">{tip.foot}</div>}
          </>
        )}
      </div>
    </div>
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
function fitBox(pts: LL[], pad = 0.1): Box {
  const xy = pts.map((p) => project(...p));
  let x0 = Math.min(...xy.map((p) => p[0])), x1 = Math.max(...xy.map((p) => p[0]));
  let y0 = Math.min(...xy.map((p) => p[1])), y1 = Math.max(...xy.map((p) => p[1]));
  const px = (x1 - x0) * pad, py = (y1 - y0) * pad;
  x0 -= px; x1 += px; y0 -= py; y1 += py;
  let w = x1 - x0, h = y1 - y0;
  if (w / h > ASPECT) { const nh = w / ASPECT; y0 -= (nh - h) / 2; h = nh; } else { const nw = h * ASPECT; x0 -= (nw - w) / 2; w = nw; }
  return [x0, y0, w, h];
}
const polyD = (pts: LL[]): string => pts.map((p, i) => { const [x, y] = project(...p); return `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`; }).join('') + 'Z';
const lineD = (pts: LL[]): string => pts.map((p, i) => { const [x, y] = project(...p); return `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`; }).join('');
const inside = (b: Box, at: LL, m: number): boolean => { const [x, y] = project(...at); return x > b[0] + m && x < b[0] + b[2] - m && y > b[1] + m / 3 && y < b[1] + b[3] - m / 3; };
const cap1 = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const live = (p: { from?: number; to?: number }, year: number): boolean => (p.from === undefined || year >= p.from) && (p.to === undefined || year < p.to);

function inPoly(x: number, y: number, p: number[]): boolean {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
/** Hill marks on a jittered grid inside the mountain ranges in view, and where to name each range. */
function hills(b: Box, k: number): { marks: [number, number, number][]; names: { n: string; x: number; y: number }[] } {
  const [bx, by, bw, bh] = b;
  const step = 18 * k, marks: [number, number, number][] = [], names: { n: string; x: number; y: number }[] = [];
  for (const r of RANGES) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < r.p.length; i += 2) { x0 = Math.min(x0, r.p[i]); x1 = Math.max(x1, r.p[i]); y0 = Math.min(y0, r.p[i + 1]); y1 = Math.max(y1, r.p[i + 1]); }
    x0 = Math.max(x0, bx - step); x1 = Math.min(x1, bx + bw + step); y0 = Math.max(y0, by - step); y1 = Math.min(y1, by + bh + step);
    if (x0 > x1 || y0 > y1) continue;
    let n = 0, sx = 0, sy = 0;
    for (let gy = Math.floor(y0 / step) * step, row = 0; gy < y1; gy += step * 0.9, row++) {
      for (let gx = Math.floor(x0 / step) * step + (row % 2) * step * 0.5; gx < x1; gx += step) {
        const h = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453;
        const jx = gx + (h - Math.floor(h)) * step * 0.35, jy = gy + (((h * 7) % 1) + 1) % 1 * step * 0.3;
        if (!inPoly(jx, jy, r.p)) continue;
        marks.push([jx, jy, 0.8 + (((h * 13) % 1) + 1) % 1 * 0.5]);
        if (jx > bx && jx < bx + bw && jy > by + 30 * k && jy < by + bh) { n++; sx += jx; sy += jy; }
      }
    }
    if (r.n && n > 4) names.push({ n: r.n, x: sx / n, y: sy / n });
  }
  return { marks, names };
}

const near = (a: LL, b2: LL, d: number): boolean => { const [ax, ay] = project(...a), [bx, by] = project(...b2); return Math.hypot(ax - bx, ay - by) < d; };
type Rect = [number, number, number, number]; // x0 y0 x1 y1
/** Roughly where a place's mark, name and note sit. */
function placeRect(p: Place, k: number): Rect {
  const [x, y] = project(...p.at);
  const w = Math.max(p.name.length * (p.kind === 'cap' || p.kind === 'city' ? 10 : 7.5), (p.note?.length ?? 0) * 6.2) * k + 12 * k;
  return p.left ? [x - w, y - 12 * k, x + 8 * k, y + (p.note ? 24 : 10) * k] : [x - 8 * k, y - 12 * k, x + w, y + (p.note ? 24 : 10) * k];
}
const overlap = (a: Rect, b: Rect): number => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const SPOTS: [number, number][] = [[-72, -2], [0, 46], [0, -40], [78, -32], [-72, 40], [74, 40], [0, 84], [-72, -44]];
/** The offset (in k units) from `at` where a legion counter covers the fewest names; the rect it takes is added to `taken`. */
function spot(at: LL, k: number, taken: Rect[]): [number, number] {
  const [x, y] = project(...at);
  let best: [number, number] = SPOTS[0], bestScore = Infinity;
  for (const [dx, dy] of SPOTS) {
    const cx = x + dx * k, cy = y + dy * k;
    const box: Rect = [cx - 48 * k, cy - 15 * k, cx + 48 * k, cy + 32 * k];
    const score = taken.reduce((a, r) => a + overlap(box, r), 0);
    if (score < bestScore - 1e-9) { best = [dx, dy]; bestScore = score; }
  }
  const [dx, dy] = best;
  taken.push([x + (dx - 48) * k, y + (dy - 15) * k, x + (dx + 48) * k, y + (dy + 32) * k]);
  return best;
}
const shortFoe = (n: string): string => n.replace(/^the /, '').replace(/ of .*/, '').toUpperCase();
const numeral = (n: string): string => n.replace(/^Legio /, '');
const ICONS: Record<string, string> = { domus: '🏠', insula: '🏢', bakery: '🍞', workshop: '🏺', horrea: '📦', baths: '♨', farm: '🌾', olive: '🫒', vineyard: '🍇', villa: '🏛', ship: '⛵', brickworks: '🧱', ludus: '⚔', latifundium: '🌾', mine: '⛏' };

/** The parts every map shares: sea, coast, land, hills, rivers, lakes, the paper. */
function Ground({ b, k, focus, year, mtnEvery = 1 }: { b: Box; k: number; focus?: LL[]; year: number; mtnEvery?: number }) {
  const h = useMemo(() => hills(b, k), [b.join(','), k]);
  const hv = useHover();
  const [bx, by, bw, bh] = b;
  const seen = new Set<string>();
  return (
    <>
      <defs>
        <clipPath id="pm-land"><path d={DETAIL_LAND} /></clipPath>
        <filter id="pm-paper" x={bx} y={by} width={bw} height={bh} filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency={0.85 / k} numOctaves={2} seed={7} /><feColorMatrix values="0 0 0 0 .42  0 0 0 0 .33  0 0 0 0 .2  0 0 0 .16 0" /></filter>
        <radialGradient id="pm-vig" cx="50%" cy="50%" r="75%"><stop offset="60%" stop-color="#6b4a2a" stop-opacity="0" /><stop offset="100%" stop-color="#6b4a2a" stop-opacity=".22" /></radialGradient>
        <marker id="pm-big" viewBox="0 0 10 10" refX="5" refY="5" markerUnits="userSpaceOnUse" markerWidth={30 * k} markerHeight={30 * k} orient="auto"><path d="M0 0L10 5L0 10z" fill="rgba(140,28,19,.55)" /></marker>
        <marker id="pm-grey" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#7a6a55" /></marker>
      </defs>
      <rect x={bx} y={by} width={bw} height={bh} fill="#c3d0cb" />
      {[[26, '#c9d5d0'], [18, '#cfdad5'], [11, '#d5dfda'], [5, '#dce5e0']].map(([w, c]) => <path key={c} d={DETAIL_LAND} fill="none" stroke={c as string} stroke-width={(w as number) * k} stroke-linejoin="round" />)}
      <path d={DETAIL_LAND} fill="#e6dcc0" stroke="#8f7a58" stroke-width={0.9 * k} stroke-linejoin="round" />
      <g clip-path="url(#pm-land)">
        {focus && <path d={polyD(focus)} fill="#f7efdc" />}
        <g stroke="#7a6142" stroke-width={0.9 * k} fill="none" opacity=".6" stroke-linecap="round">
          {h.marks.filter((_, i) => i % mtnEvery === 0).map(([x, y, s], i) => { const q = s * k; return <path key={i} d={`M${x - 7 * q} ${y + 3 * q}Q${x} ${y - 9 * q} ${x + 7 * q} ${y + 3 * q}M${x + q} ${y - 2 * q}l${2.5 * q} ${4 * q}M${x + 3.5 * q} ${y - 0.5 * q}l${2 * q} ${3 * q}`} />; })}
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
      {h.names.map((m) => <text key={m.n + m.x} {...hv({ title: m.n, kind: 'mountains', lines: ['Hard country: armies go slowly here, and raiders hide in it.'] })} x={m.x} y={m.y} text-anchor="middle" class="pm-lbl pm-hit" font-size={13 * k} font-style="italic" letter-spacing={3 * k} fill="#6d5638" {...halo(k)}>{m.n.toUpperCase()}</text>)}
      {RIVERS.filter((r) => r.n && r.at && r.at[0] > bx && r.at[0] < bx + bw && r.at[1] > by && r.at[1] < by + bh).filter((r) => (seen.has(r.n!) ? false : (seen.add(r.n!), true))).map((r) => <text key={r.n} x={r.at![0] + 5 * k} y={r.at![1] - 4 * k} font-size={12.5 * k} font-style="italic" fill="#4f7587" {...halo(k)}>{r.n}</text>)}
    </>
  );
}
const halo = (k: number) => ({ 'paint-order': 'stroke', stroke: 'rgba(246,238,219,.9)', 'stroke-width': 3.5 * k, 'stroke-linejoin': 'round' }) as const;

function Frame({ b, k, title, sub }: { b: Box; k: number; title: string; sub: string }) {
  const [bx, by, bw, bh] = b;
  const miles = 50, px = (miles / 75) * 23.5; // 75 Roman miles to a degree of latitude
  const tw = Math.max(250, title.length * 19.5 + 30, sub.length * 6.4 + 34) * k;
  return (
    <g pointer-events="none">
      <rect x={bx} y={by} width={bw} height={bh} fill="url(#pm-vig)" />
      <rect x={bx + 4 * k} y={by + 4 * k} width={bw - 8 * k} height={bh - 8 * k} fill="none" stroke="#6b4a2a" stroke-width={1.5 * k} />
      <rect x={bx + 9 * k} y={by + 9 * k} width={bw - 18 * k} height={bh - 18 * k} fill="none" stroke="#6b4a2a" stroke-width={0.6 * k} />
      <g transform={`translate(${bx + 24 * k},${by + bh - 82 * k})`}>
        <rect width={tw} height={58 * k} fill="#f7efdc" stroke="#6b4a2a" stroke-width={1.2 * k} />
        <rect x={4 * k} y={4 * k} width={tw - 8 * k} height={50 * k} fill="none" stroke="#6b4a2a" stroke-width={0.5 * k} />
        <text x={14 * k} y={30 * k} class="pm-lbl" font-size={22 * k} font-weight="700" letter-spacing={2 * k} fill="#2b1d14">{title}</text>
        <text x={14 * k} y={47 * k} font-size={13.5 * k} font-style="italic" fill="#5b4636">{sub}</text>
      </g>
      <g transform={`translate(${bx + bw - 60 * k},${by + bh - 80 * k}) scale(${k})`}>
        <circle r="22" fill="#f7efdc" stroke="#6b4a2a" /><path d="M0 -19L5 0L0 19L-5 0Z" fill="#6b4a2a" /><path d="M0 -19L5 0H-5Z" fill="#8c1c13" /><text y="-26" text-anchor="middle" class="pm-lbl" font-size="12" fill="#2b1d14">N</text>
      </g>
      <g transform={`translate(${bx + bw - 100 * k - px},${by + bh - 24 * k})`}>
        <rect width={px} height={6 * k} fill="#f7efdc" stroke="#2b1d14" stroke-width={k} /><rect width={px / 2} height={6 * k} fill="#2b1d14" />
        <text x={px / 2} y={-4 * k} text-anchor="middle" font-size={12 * k} fill="#2b1d14" {...halo(k)}>{miles} Roman miles</text>
      </g>
    </g>
  );
}

function PlaceMark({ p, k, sel, onSel, tip, hot, onHot }: { p: Place; k: number; sel: boolean; onSel?: () => void; tip?: TipBody; hot?: boolean; onHot?: (on: boolean) => void }) {
  const [x, y] = project(...p.at);
  const fs = (p.kind === 'cap' ? 16 : p.kind === 'city' ? 14 : 12.5) * k;
  const hv = useHover();
  return (
    <g class={`pm-place${hot ? ' hot' : ''}${onSel ? '' : ' still'}`} onClick={(e) => { if (!onSel) return; e.stopPropagation(); onSel(); }} {...hv(tip, onHot)}>
      <circle class="pm-ring" cx={x} cy={y} r={13 * k} fill="rgba(217,180,90,.25)" stroke="#d9b45a" stroke-width={1.5 * k} />
      {sel && <><circle cx={x} cy={y} r={15 * k} fill="none" stroke="#d9b45a" stroke-width={3 * k} /><circle cx={x} cy={y} r={20 * k} fill="none" stroke="#d9b45a" stroke-width={k} stroke-dasharray={`${3 * k} ${3 * k}`} /></>}
      <circle cx={x} cy={y} r={12 * k} fill="transparent" />
      {p.kind === 'cap' && <rect x={x - 6 * k} y={y - 6 * k} width={12 * k} height={12 * k} transform={`rotate(45 ${x} ${y})`} fill="#8c1c13" stroke="#2b1d14" stroke-width={1.2 * k} />}
      {p.kind === 'city' && <><circle cx={x} cy={y} r={5.5 * k} fill="#f7efdc" stroke="#2b1d14" stroke-width={1.6 * k} /><circle cx={x} cy={y} r={2 * k} fill="#2b1d14" /></>}
      {p.kind === 'town' && <circle cx={x} cy={y} r={3 * k} fill="#2b1d14" />}
      {p.kind === 'ruin' && <path d={`M${x - 5 * k} ${y + 4 * k}v${-7 * k}M${x} ${y + 4 * k}v${-4 * k}M${x + 5 * k} ${y + 4 * k}v${-8 * k}M${x - 7 * k} ${y + 4 * k}h${14 * k}`} stroke="#5b4636" stroke-width={1.4 * k} />}
      <text x={x + (p.left ? -9 : 9) * k} y={y + 5 * k} text-anchor={p.left ? 'end' : 'start'} class={p.kind === 'cap' || p.kind === 'city' ? 'pm-lbl' : ''} font-size={fs} font-weight={p.kind === 'cap' ? 700 : 400} fill="#2b1d14" {...halo(k)}>{p.name}</text>
      {p.note && <text x={x + (p.left ? -9 : 9) * k} y={y + 19 * k} text-anchor={p.left ? 'end' : 'start'} font-size={12 * k} font-style="italic" fill="#5b4636" {...halo(k)}>{p.note}</text>}
    </g>
  );
}

function Counter({ at, k, text, sub, mine, foe, dx = 0, dy = 0, subAbove, tip }: { at: LL; k: number; text: string; sub?: string; mine?: boolean; foe?: boolean; dx?: number; dy?: number; subAbove?: boolean; tip?: TipBody }) {
  const [x0, y0] = project(...at);
  const x = x0 + dx * k, y = y0 + dy * k;
  const w = Math.max(46, text.length * 8 + 14) * k;
  const hv = useHover();
  return (
    <g class={tip ? 'pm-counter' : undefined} pointer-events={tip ? undefined : 'none'} {...hv(tip)}>
      <rect x={x - w / 2} y={y - 13 * k} width={w} height={24 * k} rx={3 * k} fill={foe ? '#3a2e25' : '#8c1c13'} stroke={mine ? '#d9b45a' : '#1b1512'} stroke-width={(mine ? 2.5 : 1.2) * k} />
      <text x={x} y={y + 4 * k} text-anchor="middle" class="pm-lbl" font-size={12 * k} font-weight="700" fill="#f7efdc" letter-spacing={k}>{text}</text>
      {sub && <text x={x} y={y + (subAbove ? -19 : 26) * k} text-anchor="middle" font-size={12 * k} font-style="italic" fill={foe ? '#8c1c13' : '#2b1d14'} {...halo(k)}>{sub}</text>}
    </g>
  );
}
function House({ at, k, tip }: { at: LL; k: number; tip?: TipBody }) {
  const [x, y] = project(...at);
  const hv = useHover();
  return <g class="pm-counter" transform={`translate(${x - 22 * k},${y - 24 * k}) scale(${k})`} {...hv(tip)}><path d="M0 8L9 0L18 8V18H0Z" fill="#d9b45a" stroke="#2b1d14" stroke-width="1.3" /><rect x="7" y="11" width="4" height="7" fill="#2b1d14" /></g>;
}
function Ship({ at, k, rot }: { at: LL; k: number; rot: number }) {
  const [x, y] = project(...at);
  return <g transform={`translate(${x},${y}) rotate(${rot}) scale(${k})`} opacity=".8" pointer-events="none"><path d="M-11 2H11L7 7H-7Z" fill="#6b4a2a" /><path d="M0 2V-13M0 -12L9 -1H0Z" stroke="#6b4a2a" stroke-width="1.2" fill="#f7efdc" /></g>;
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
  leg: ['<rect x="-10" y="-6" width="20" height="12" rx="2" fill="#8c1c13" stroke="#d9b45a" stroke-width="1.5"/>', 'your legions'],
  foe: ['<rect x="-10" y="-6" width="20" height="12" rx="2" fill="#3a2e25"/>', 'enemy host'],
  road: ['<path d="M-10 0H10" stroke="#6b4a2a" stroke-width="4"/><path d="M-10 0H10" stroke="#f0d9a8" stroke-width="2"/>', 'road'],
  border: ['<path d="M-10 0H10" stroke="#7a2418" stroke-width="1.6" stroke-dasharray="5 2 1 2"/>', 'province border'],
  hill: ['<path d="M-7 4Q0 -6 7 4M1 -1l2.5 4M3.5 1l2 3" stroke="#7a6142" fill="none"/>', 'hills'],
  sea: ['<path d="M-10 0H10" stroke="#6b4a2a" stroke-dasharray="3 3"/>', 'sea route'],
  estate: ['<circle r="6.5" fill="#d9b45a" stroke="#2b1d14"/>', 'your estate'],
  raid: ['<path d="M-10 0H6" stroke="#7a6a55" stroke-width="2" stroke-dasharray="4 3"/><path d="M5 -4L10 0L5 4z" fill="#7a6a55"/>', 'raiders\' road'],
};

// ———————————————————— a province ————————————————————
function ProvinceMap({ s, id }: { s: GameState; id: string }) {
  const def = PROVINCES[id];
  const d = PROVINCE_DETAIL[id];
  const year = s.year;
  const [sel, setSel] = useState<number | undefined>();
  const [hot, setHot] = useState<number | undefined>();
  const [hv, bridge] = useBridge();
  const b = useMemo(() => (d ? fitBox([...d.border, ...d.places.map((p) => p.at), ...(d.threat ? [d.threat.from] : [])], 0.08) : ([0, 0, 1000, 720] as Box)), [id]);
  if (!def || !d) return null;
  const places = d.places.filter((p) => live(p, year));
  const k = b[2] / 1000;
  const cmd = s.player.command?.province === id ? s.player.command : undefined;
  const war = s.world.wars.find((w) => w.province === id);
  const roman = isRomanIn(def, year);
  const ps = roman ? provState(s, id) : undefined;
  const capital = places[0];
  const here = cmd || s.player.staffPost?.province === id || s.player.soldier?.province === id;
  const foes = enemiesFor(def, year);
  const gov = !cmd && roman ? governorOf(s, id) : undefined;
  const legions = cmd ? (cmd.roster?.filter((l) => !l.auxilia) ?? []) : [];
  const nLeg = cmd ? (legions.length || cmd.legions) : 0;
  const campNear = d.threat ? d.threat.to : d.camp;
  const sp = sel !== undefined ? places[sel] : undefined;
  // where the counters go: clear of the names on the map, of the house and of each other
  const taken: Rect[] = places.map((p) => placeRect(p, k));
  if (capital) { const [x, y] = project(...capital.at); taken.push([x - 26 * k, y - 28 * k, x + 2 * k, y]); }
  if (war && d.threat) { const [x, y] = project(...d.threat.from); taken.push([x - 50 * k, y - 15 * k, x + 50 * k, y + 32 * k]); }
  const winterAt = capital ? spot(capital.at, k, taken) : [0, 0];
  const campAt = spot(war ? campNear : d.camp, k, taken);
  // what the hover cards say
  const placeTip = (p: Place, i: number): TipBody => {
    const lines: TipBody['lines'] = [p.desc ?? (p.note ? `${cap1(p.note)}.` : `A ${p.kind} of ${def.name}.`)];
    if (p === capital) {
      if (here) lines.push(cmd ? 'You live here, in the governor\'s house.' : 'You live here.');
      else if (gov) lines.push(`${shortName(gov)} governs the province from here.`);
      if (ps?.works.length) lines.push(['Works', ps.works.map((w) => w.name).join(', ')]);
    } else if (capital) lines.push(distanceLine(capital, p));
    if (war && d.threat) lines.push(['From the enemy host', `${Math.round(romanMiles(d.threat.from, p.at) / 5) * 5} miles`, 'bad']);
    return { title: p.name, kind: KIND_WORD[p.kind], lines, foot: sel === i ? undefined : 'Click to pin it in the side panel.' };
  };
  const legRows = (ls: Legion[]): TipBody['lines'] => ls.map((l) => [`${l.name}${l.eagle ? ' 🦅' : ''}`, `strength ${Math.round(l.strength)} · veterans ${Math.round(l.veterans)}`]);
  const armyLines = (ls: Legion[], n: number): TipBody['lines'] => [...(ls.length ? legRows(ls) : [['Legions', String(n)] as [string, string]]), ['Loyalty to you', String(Math.round(cmd?.loyalty ?? 0))]];
  const odds: TipBody['lines'] = cmd && war && cmd.war === war.id ? (Object.keys(TACTICS) as Tactic[]).map((tc) => [`Battle odds: ${TACTICS[tc].name}`, `${Math.round(battleOdds(s, tc) * 100)}%`, battleOdds(s, tc) >= 0.5 ? 'good' : 'bad']) : [];
  const armyTip: TipBody | undefined = cmd && { title: 'Your army', kind: war ? `facing ${war.name}` : def.name, tone: 'mine', lines: [...armyLines(legions, nLeg), ...odds] };
  const winterTip: TipBody | undefined = cmd && { title: legions[0]?.name ?? 'Your legion', kind: 'in winter camp', tone: 'mine', lines: [`Quartered by ${capital?.name ?? 'the capital'}, close to your house.`, ...armyLines(legions.slice(0, 1), 1)] };
  const frontTip: TipBody | undefined = cmd && { title: nLeg > 2 ? 'Your frontier legions' : legions[1]?.name ?? 'Your legion', kind: 'on the frontier', tone: 'mine', lines: [foes[0] ? `Watching ${foes[0]}.` : 'Guarding the frontier.', ...armyLines(legions.slice(1), Math.max(1, nLeg - 1))] };
  const foeTip: TipBody | undefined = war && {
    title: cap1(war.name), kind: 'enemy host', tone: 'war',
    lines: [['Strength', String(Math.round(war.enemyStrength))], ['Severity', ['', 'a rising', 'a war', 'a grave threat'][war.severity] ?? String(war.severity), war.severity >= 3 ? 'bad' : undefined], ['Progress of the war', `${signed(Math.round(war.progress))} of ±100`, war.progress >= 0 ? 'good' : 'bad'], ['Began', yearLabel(war.startedYear)],
      ...(war.commanderId && s.people[war.commanderId] ? [['Roman commander', war.commanderId === s.playerId ? 'you' : shortName(s.people[war.commanderId])] as [string, string]] : [])],
  };
  const warOdds = Math.min(1, Math.max(0, def.warRisk * (1.5 - s.world.militaryStrength / 100)));
  const raidTip: TipBody | undefined = foes.length ? {
    title: cap1(foes[0]), kind: 'beyond the border',
    lines: [`Enemies of the province in this age: ${foes.join(', ')}.`, ['Chance of a war here this year', `${Math.round(warOdds * 100)}%`, warOdds >= 0.15 ? 'bad' : undefined], 'Higher when Rome\'s armies are weak, lower when they are strong.'],
  } : undefined;
  const houseTip: TipBody = { title: 'Your house', kind: capital?.name, tone: 'mine', lines: [cmd ? `You govern ${def.name} from here until the end of ${yearLabel(cmd.untilYear)}.` : s.player.staffPost?.province === id ? `You serve the governor here as his ${s.player.staffPost.role}.` : 'Your legion winters near here.'] };
  const peopleTip = (n: string, sea: boolean): TipBody => {
    const foe = foes.find((f) => f.toLowerCase().includes(n.toLowerCase().slice(0, 5)));
    return { title: cap1(n.toLowerCase()), kind: sea ? 'sea' : 'beyond the border', lines: [sea ? 'Open water: ships, grain and pirates.' : foe ? `${cap1(foe)} raid the province in this age.` : 'A people outside Rome\'s rule here.'] };
  };
  const title = def.name.toUpperCase();
  const sub = `${def.theatre ? 'The heart of Rome' : !roman ? 'Not yet Roman' : s.era === 'principate' ? (provinceKind(s, id) === 'senatorial' ? 'A senatorial province' : 'An imperial province') : def.consular ? 'A consular province' : 'A praetorian province'}${war ? ` · at war with ${war.name}` : ''} · ${yearLabel(year)}`;
  return (
    <>
      <div class="pm-row">
        <TipLayer bridge={bridge}>
          <svg class="pm-map" viewBox={b.join(' ')} onClick={() => setSel(undefined)}>
            <Ground b={b} k={k} focus={d.border} year={year} />
            {war && <path d={polyD(d.border)} fill="none" stroke="rgba(179,38,30,.3)" stroke-width={14 * k} clip-path="url(#pm-land)" pointer-events="none" />}
            {d.peoples.filter((p) => live(p, year) && inside(b, p.at, 60 * k) && !(d.threat && foes.length > 0 && near(p.at, d.threat.from, 70 * k))).map((p) => { const [x, y] = project(...p.at); const sea = /^(MARE|OCEANUS)/.test(p.name); return <text key={p.name} x={x} y={y} text-anchor="middle" font-size={(sea ? 13 : 14) * k} font-style="italic" letter-spacing={2.5 * k} fill={sea ? '#7f948f' : '#6d5638'} {...halo(k)} class="pm-lbl pm-hit" {...hv(peopleTip(p.name, sea))}>{p.name}</text>; })}
            {d.sea && <g class="pm-hit" {...hv({ title: cap1(d.sea.label), kind: 'sea route', lines: ['Ships carry men, letters and supplies this way.'] })}><path d={lineD(d.sea.pts)} fill="none" stroke="transparent" stroke-width={12 * k} /><path d={lineD(d.sea.pts)} stroke="#6b4a2a" stroke-width={1.5 * k} stroke-dasharray={`${4 * k} ${4 * k}`} fill="none" /><Ship at={d.sea.ship} k={k} rot={-25} /><text x={project(...d.sea.labelAt)[0]} y={project(...d.sea.labelAt)[1]} font-size={12 * k} font-style="italic" fill="#5b4636" {...halo(k)}>{d.sea.label}</text></g>}
            {/* trouble beyond the border: raiders now and then, or the enemy's host in a war */}
            {d.threat && !war && foes.length > 0 && def.warRisk >= 0.08 && (() => {
              const [x, y] = project(...d.threat.from);
              return <g class="pm-hit raid" {...hv(raidTip)}><path d={lineD([d.threat.from, d.threat.to])} fill="none" stroke="transparent" stroke-width={14 * k} /><path d={lineD([d.threat.from, d.threat.to])} fill="none" stroke="#7a6a55" stroke-width={2 * k} stroke-dasharray={`${6 * k} ${4 * k}`} marker-end="url(#pm-grey)" opacity=".85" /><text x={x} y={y - 8 * k} text-anchor="middle" font-size={12.5 * k} font-style="italic" fill="#5b4636" {...halo(k)}>{cap1(foes[0])}: raids now and then</text></g>;
            })()}
            {war && d.threat && (() => {
              const [fx, fy] = project(...d.threat.from), [tx, ty] = project(...d.threat.to);
              const ex = tx - (tx - fx) * 0.12, ey = ty - (ty - fy) * 0.12;
              return <g class="pm-hit" {...hv(foeTip)}><path d={`M${fx} ${fy}L${ex} ${ey}`} fill="none" stroke="rgba(140,28,19,.28)" stroke-width={18 * k} stroke-linecap="round" marker-end="url(#pm-big)" /><path d={`M${fx} ${fy}L${ex} ${ey}`} fill="none" stroke="#8c1c13" stroke-width={1.5 * k} stroke-dasharray={`${k} ${5 * k}`} stroke-linecap="round" /></g>;
            })()}
            {places.map((p, i) => <PlaceMark key={p.name + i} p={p} k={k} sel={sel === i} onSel={() => setSel(i)} tip={placeTip(p, i)} hot={hot === i} />)}
            {war && d.threat && <Counter at={d.threat.from} k={k} text={shortFoe(war.name)} sub={`strength ${Math.round(war.enemyStrength)}`} foe tip={foeTip} />}
            {here && capital && <House at={capital.at} k={k} tip={houseTip} />}
            {cmd && (war ? (
              <>
                {(() => { const [x, y] = project(...campNear); return <circle cx={x} cy={y} r={62 * k} fill="rgba(217,180,90,.10)" stroke="#b8892d" stroke-width={1.3 * k} stroke-dasharray={`${5 * k} ${4 * k}`} pointer-events="none" />; })()}
                <Counter at={campNear} dx={campAt[0]} dy={campAt[1]} k={k} text={`LEG ×${nLeg}`} sub={`your army · loyalty ${Math.round(cmd.loyalty)}`} mine tip={armyTip} />
              </>
            ) : nLeg > 1 ? (
              <>
                <Counter at={capital.at} dx={winterAt[0]} dy={winterAt[1]} k={k} text={legions[0] ? `LEG ${numeral(legions[0].name)}` : 'LEG'} sub="in winter camp" mine tip={winterTip} />
                <Counter at={d.camp} dx={campAt[0]} dy={campAt[1]} k={k} text={nLeg > 2 ? `LEG ×${nLeg - 1}` : legions[1] ? `LEG ${numeral(legions[1].name)}` : 'LEG'} sub={foes[0] ? `watching ${foes[0]}` : 'on the frontier'} mine tip={frontTip} />
              </>
            ) : nLeg === 1 ? <Counter at={capital.at} dx={winterAt[0]} dy={winterAt[1]} k={k} text={legions[0] ? `LEG ${numeral(legions[0].name)}` : 'LEG'} sub="in winter camp" mine tip={winterTip} /> : null)}
            {!cmd && here && <Counter at={d.camp} dx={campAt[0]} dy={campAt[1]} k={k} text={s.player.soldier ? 'YOUR LEGION' : 'THE ARMY'} sub={s.player.soldier ? 'you serve in its ranks' : 'you serve on the staff'} tip={{ title: s.player.soldier ? 'Your legion' : 'The governor\'s army', kind: 'on the frontier', lines: [foes[0] ? `Watching ${foes[0]}.` : 'Guarding the frontier.'] }} />}
            <Frame b={b} k={k} title={title} sub={sub} />
          </svg>
          <Legend items={[LG.cap, LG.city, LG.town, LG.ruin, LG.house, LG.leg, ...(war ? [LG.foe] : [LG.raid]), LG.road, LG.border, LG.hill]} />
        </TipLayer>
        <div class="pm-side">
          {sp && (
            <div class="card pm-sel">
              <h3>{sp.name} <span class="small muted">· {sp.kind === 'cap' ? 'seat of the governor' : sp.kind === 'ruin' ? 'ruins' : sp.kind}</span></h3>
              <p class="small">{sp.desc ?? (sp.note ? `${sp.name}: ${sp.note}.` : `A ${sp.kind} of ${def.name}.`)}</p>
              {sp === capital && here && <p class="small"><b>You live here</b>{cmd ? ', in the governor\'s house.' : '.'}</p>}
              {sp === capital && ps && ps.works.length > 0 && <p class="small">Works: {ps.works.map((w) => w.name).join(', ')}</p>}
            </div>
          )}
          {war && (
            <div class="card">
              <h3>The war with {war.name}</h3>
              <Meter label="Progress" value={(war.progress + 100) / 2} shown={`${Math.round(war.progress)}/100`} tip="From −100 (lost) to +100 (won)." />
              <p class="small">Severity {war.severity} · began {yearLabel(war.startedYear)} · enemy strength {Math.round(war.enemyStrength)}{war.commanderId && s.people[war.commanderId] && war.commanderId !== s.playerId ? ` · commanded by ${shortName(s.people[war.commanderId])}` : ''}</p>
              {war.hist && <p class="small">{warStory(war)}</p>}
            </div>
          )}
          {ps && !cmd && (
            <div class="card">
              <h3>The province</h3>
              <Meter label="Prosperity" value={ps.prosperity} tip={prosperityWord(ps.prosperity)} />
              <Meter label="Unrest" value={ps.unrest} invert />
              <Meter label="Tax-farmers" value={ps.publicani} invert />
              <Meter label="Regard for you" value={(ps.rep + 100) / 2} shown={signed(Math.round(ps.rep))} />
              <p class="small">{cap1(prosperityWord(ps.prosperity))}. {gov ? <>Governor: <b>{shortName(gov)}</b></> : def.theatre ? 'Governed from the city itself.' : 'No governor this year.'}{ps.patron ? ' · ★ your house is its patron' : ''}{ps.works.length ? ` · works: ${ps.works.map((w) => w.name).join(', ')}` : ''}</p>
            </div>
          )}
          {!roman && <div class="card"><p class="small">Not yet Roman: it becomes a province in {yearLabel(def.from)}.</p></div>}
          <div class="card">
            <h3>Places</h3>
            <div class="pm-places">{places.map((p, i) => <button key={p.name + i} class={`btn small ${sel === i ? 'primary' : ''}`} onClick={() => setSel(i)} onMouseEnter={() => setHot(i)} onMouseLeave={() => setHot(undefined)}>{p.name}</button>)}</div>
          </div>
        </div>
      </div>
      {cmd && <ProvincePanel s={s} />}
    </>
  );
}

// ———————————————————— your estates ————————————————————
function EstatesMap({ s }: { s: GameState }) {
  const b = useMemo(() => fitBox([[ESTATES_VIEW[0], ESTATES_VIEW[1]], [ESTATES_VIEW[2], ESTATES_VIEW[3]]], 0), []);
  const [hv, bridge] = useBridge();
  const k = b[2] / 1000;
  const year = s.year;
  // group the properties by kind, with what each kind earns after upkeep
  const groups = new Map<string, { n: number; net: number }>();
  const netOf = (pr: GameState['player']['properties'][number]): number => { const t = PROPERTY_TYPES[pr.type]; return t.income * (pr.condition / 100) * propertyFactor(s, pr) - t.upkeep; };
  for (const pr of s.player.properties) {
    const net = netOf(pr);
    const g = groups.get(pr.type) ?? { n: 0, net: 0 };
    groups.set(pr.type, { n: g.n + 1, net: g.net + net });
  }
  const list = [...groups.entries()].filter(([t]) => ESTATE_PLACES[t]);
  const inCity = list.filter(([t]) => ESTATE_PLACES[t].city);
  const far = list.filter(([t]) => ESTATE_PLACES[t].far);
  const country = list.filter(([t]) => !ESTATE_PLACES[t].city && !ESTATE_PLACES[t].far);
  const total = list.reduce((a, [, g]) => a + g.net, 0);
  const money = (n: number) => `${n >= 0 ? '+' : '−'}${fmtMoney(Math.abs(Math.round(n)))} a month`;
  const name = (t: string, n: number) => `${PROPERTY_TYPES[t].name}${n > 1 ? ` ×${n}` : ''}`;
  const [rx, ry] = project(12.5, 41.9);
  const ROMA: Place = { name: 'Roma', at: [12.5, 41.9], kind: 'cap' };
  /** Every property of one kind: how well kept, and what it earns. */
  const estTip = (t: string): TipBody => {
    const pt = PROPERTY_TYPES[t];
    const mine = s.player.properties.filter((pr) => pr.type === t);
    const e = ESTATE_PLACES[t];
    return {
      title: name(t, mine.length), kind: e.where, tone: 'mine',
      lines: [pt.desc, ...mine.map((pr) => [`${pr.name}${pr.level ? ` (improved ×${pr.level})` : ''}`, `${Math.round(pr.condition)}% kept · ${money(netOf(pr))}`, netOf(pr) >= 0 ? 'good' : 'bad'] as [string, string, string]),
        ...(e.city || e.far ? [] : [distanceLine(ROMA, { name: e.where, at: e.at, kind: 'town' })])],
      foot: 'Repair, improve or sell on the Estates tab.',
    };
  };
  const townTip = (p: Place): TipBody => ({ title: p.name, kind: KIND_WORD[p.kind], lines: [...(p.note ? [`${cap1(p.note)}.`] : []), distanceLine(ROMA, p)] });
  const ix = b[0] + 24 * k, iy = b[1] + b[3] - 334 * k;
  const farW = Math.max(220, ...far.map(([t, g]) => (name(t, g.n).length + ESTATE_PLACES[t].where.length + money(g.net).length) * 6.9 + 40));
  return (
    <div class="pm-row">
      <TipLayer bridge={bridge}>
        <svg class="pm-map" viewBox={b.join(' ')}>
          <Ground b={b} k={k} focus={PROVINCE_DETAIL.italia.border} year={year} mtnEvery={3} />
          {[['MARE TYRRHENUM', 12.3, 41.0], ['LATIUM', 12.85, 41.55], ['CAMPANIA', 14.25, 41.38], ['SABINI', 13.35, 42.25]].map(([n, lo, la]) => { const [x, y] = project(lo as number, la as number); return <text key={n} x={x} y={y} text-anchor="middle" class="pm-lbl" font-size={14 * k} font-style="italic" letter-spacing={2.5 * k} fill={n === 'MARE TYRRHENUM' ? '#7f948f' : '#6d5638'} {...halo(k)}>{n}</text>; })}
          <path d={lineD([[11.7, 41.42], [12.0, 41.68], [12.27, 41.73]])} stroke="#6b4a2a" stroke-width={1.5 * k} stroke-dasharray={`${4 * k} ${4 * k}`} fill="none" />
          <Ship at={[11.92, 41.6]} k={k} rot={-35} />
          {(() => { const [x, y] = project(11.92, 41.6); return <text x={x + 14 * k} y={y + 18 * k} font-size={12 * k} font-style="italic" fill="#5b4636" {...halo(k)}>the grain ships</text>; })()}
          {ESTATES_TOWNS.filter((p) => !country.some(([t]) => near(ESTATE_PLACES[t].at, p.at, 40 * k))).map((p, i) => <PlaceMark key={i} p={p} k={k} sel={false} tip={townTip(p)} />)}
          {(() => { const [x, y] = project(14.43, 40.82); return <g pointer-events="none"><path d={`M${x - 11 * k} ${y + 7 * k}L${x - 3 * k} ${y - 8 * k}H${x + 3 * k}L${x + 11 * k} ${y + 7 * k}Z`} fill="#b9a27a" stroke="#6b4a2a" stroke-width={k} /><text x={x} y={y + 21 * k} text-anchor="middle" font-size={12 * k} font-style="italic" fill="#6d5638" {...halo(k)}>Vesuvius</text></g>; })()}
          <circle class="pm-hit" {...hv({ title: 'Roma', kind: 'the city', lines: ['A million mouths, the Senate and the Forum.', inCity.length ? `Your property in the city earns ${money(inCity.reduce((x, [, g]) => x + g.net, 0))}: see the plan below.` : 'You own nothing in the city yet.'] })} cx={rx} cy={ry} r={13 * k} fill="#f7efdc" stroke="#2b1d14" stroke-width={2.2 * k} stroke-dasharray={`${4 * k} ${2 * k}`} />
          <circle cx={rx} cy={ry} r={5 * k} fill="#8c1c13" />
          <text x={rx - 18 * k} y={ry - 12 * k} text-anchor="end" class="pm-lbl" font-size={20 * k} font-weight="700" fill="#2b1d14" {...halo(k)}>ROMA</text>
          {country.map(([t, g]) => {
            const e = ESTATE_PLACES[t];
            const [x, y] = project(...e.at);
            const left = !!e.left;
            return (
              <g key={t} class="pm-estate" {...hv(estTip(t))}>
                <circle cx={x} cy={y} r={13 * k} fill="#d9b45a" stroke="#2b1d14" stroke-width={1.5 * k} />
                <text x={x} y={y + 5 * k} text-anchor="middle" font-size={14 * k}>{ICONS[t]}</text>
                <text x={left ? x - 18 * k : x + 18 * k} y={y - k} text-anchor={left ? 'end' : 'start'} font-size={13.5 * k} font-weight="700" fill="#2b1d14" {...halo(k)}>{name(t, g.n)}, {e.where}</text>
                <text x={left ? x - 18 * k : x + 18 * k} y={y + 14 * k} text-anchor={left ? 'end' : 'start'} font-size={12.5 * k} fill={g.net >= 0 ? '#3f6b2a' : '#8c1c13'} {...halo(k)}>{money(g.net)}</text>
              </g>
            );
          })}
          {/* the plan of Rome */}
          <path d={`M${rx - 10 * k} ${ry + 10 * k}L${ix + 200 * k} ${iy}`} stroke="#2b1d14" stroke-width={k} stroke-dasharray={`${3 * k} ${3 * k}`} />
          <g transform={`translate(${ix},${iy}) scale(${k})`}>
            <rect width="260" height="232" fill="#f7efdc" stroke="#6b4a2a" stroke-width="1.4" /><rect x="4" y="4" width="252" height="224" fill="none" stroke="#6b4a2a" stroke-width=".5" />
            <path d="M60 4C40 40 30 70 55 100S85 140 60 170S48 190 52 198" fill="none" stroke="#6f93a6" stroke-width="7" opacity=".8" /><text x="26" y="58" font-size="11" font-style="italic" fill="#4f7587">Tiberis</text>
            <ellipse cx="150" cy="112" rx="92" ry="84" fill="none" stroke="#6b4a2a" stroke-width="1.4" stroke-dasharray="5 3" />
            {ROME_HILLS.map(([n, x, y, rx2, ry2]) => <g key={n}><ellipse cx={x} cy={y} rx={rx2} ry={ry2} fill="#e3d3ae" stroke="#9a8461" stroke-width=".8" /><text x={x} y={y + 4} text-anchor="middle" font-size="10.5" font-style="italic" fill="#6d5638">{n}</text></g>)}
            <rect x="118" y="104" width="34" height="13" fill="#d8c79f" stroke="#9a8461" stroke-width=".6" /><text x="135" y="114" text-anchor="middle" font-size="9.5" fill="#2b1d14">Forum</text>
            <text x="152" y="88" text-anchor="end" font-size="10.5" font-style="italic" fill="#6d5638">Subura</text>
            {inCity.map(([t]) => { const [x, y] = ESTATE_PLACES[t].city!; return <g key={t} class="pm-estate" {...hv(estTip(t))}><circle cx={x} cy={y} r="9" fill="#d9b45a" stroke="#2b1d14" stroke-width="1.3" /><text x={x} y={y + 4} text-anchor="middle" font-size="10">{ICONS[t]}</text></g>; })}
            <line x1="8" y1="204" x2="252" y2="204" stroke="#b99f74" />
            <text x="10" y="221" font-size="11" fill="#2b1d14">{inCity.length ? `In the city: ${money(inCity.reduce((x, [, g]) => x + g.net, 0))}` : 'You own nothing in the city.'}</text>
            <text x="248" y="22" text-anchor="end" class="pm-lbl" font-size="13" font-weight="700" fill="#2b1d14">ROMA</text>
          </g>
          {far.length > 0 && (
            <g transform={`translate(${b[0] + b[2] - (farW + 24) * k},${b[1] + 24 * k}) scale(${k})`}>
              <rect width={farW} height={30 + far.length * 18} fill="#f7efdc" stroke="#6b4a2a" stroke-width="1.2" />
              <text x="10" y="20" class="pm-lbl" font-size="12" font-weight="700" fill="#2b1d14">BEYOND THIS MAP</text>
              {far.map(([t, g], i) => <text key={t} class="pm-estate" {...hv(estTip(t))} x="10" y={40 + i * 18} font-size="12.5" fill="#2b1d14">{ICONS[t]} {name(t, g.n)}, {ESTATE_PLACES[t].where} <tspan fill={g.net >= 0 ? '#3f6b2a' : '#8c1c13'}>{money(g.net)}</tspan></text>)}
            </g>
          )}
          <Frame b={b} k={k} title="YOUR ESTATES" sub={`Latium and Campania · ${yearLabel(year)}`} />
        </svg>
        <Legend items={[LG.estate, LG.city, LG.town, LG.road, LG.sea, LG.hill]} />
      </TipLayer>
      <div class="pm-side">
        <div class="card">
          <h3>Your property</h3>
          {!list.length && <p class="small muted">You own no property yet. Buy land on the Estates tab.</p>}
          <table class="small"><tbody>
            {list.map(([t, g]) => <tr key={t}><td>{ICONS[t]} {name(t, g.n)}, {ESTATE_PLACES[t].where}</td><td style={{ textAlign: 'right' }} class={g.net >= 0 ? 'good' : 'bad'}>{g.net >= 0 ? '+' : '−'}{fmtMoney(Math.abs(Math.round(g.net)))}</td></tr>)}
            {list.length > 0 && <tr><td><b>Each month, after upkeep</b></td><td style={{ textAlign: 'right' }}><b>{total >= 0 ? '+' : '−'}{fmtMoney(Math.abs(Math.round(total)))}</b></td></tr>}
          </tbody></table>
          <p class="small muted">The upkeep of your household and rank is not counted here.</p>
          <button class="btn small" onClick={() => { store.closeMap(); store.setTab('estates'); }}>Buy, improve or sell on the Estates tab</button>
        </div>
      </div>
    </div>
  );
}

export function MapWindow({ s, v }: { s: GameState; v: MapView }) {
  const close = () => store.closeMap();
  return (
    <Modal onClose={close} size="map">
      <div class="pm-head">
        <button class="btn small" onClick={close}>⟲ Back to the world</button>
        {v.kind === 'province' && s.player.properties.length > 0 && <button class="btn small" onClick={() => store.showMap({ kind: 'estates' })}>⌂ Your estates</button>}
        {v.kind === 'estates' && whereProv(s) && <button class="btn small" onClick={() => store.showMap({ kind: 'province', id: whereProv(s)! })}>⚑ {PROVINCES[whereProv(s)!]?.name}</button>}
      </div>
      {v.kind === 'province' ? <ProvinceMap key={v.id} s={s} id={v.id} /> : <EstatesMap s={s} />}
    </Modal>
  );
}
/** The province the player is in, if he is abroad. */
export const whereProv = (s: GameState): string | undefined => s.player.command?.province ?? s.player.staffPost?.province ?? s.player.soldier?.province;
