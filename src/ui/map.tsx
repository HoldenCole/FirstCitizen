import { yearLabel } from '../engine/util';
import { provinceKind } from '../engine/imperial';
import { warStory } from './province';
import { useState } from 'preact/hooks';
import type { GameState } from '../engine/types';
import { KNOWN_VIEW, LAKES_PATH, LAND_PATH, MAP_H, MAP_W, RIVERS, project } from '../data/mapPath';
import { PROVINCES, ROME_LONLAT, isRomanIn } from '../data/world';
import { CAPITALS, POINTERS, POWERS, POWER_HOME, POWER_HOME_WIDE, REGIONS, ROADS, SEAS, ownerOf, type MapRegion } from '../data/mapRegions';
import { POWER_DEFS, powerExists, rulerIn } from '../data/powers';
import { RANGES } from '../data/mapRelief';
import { rulerNow, warPower } from '../engine/foreignState';
import { foreignWarSummary } from '../engine/foreignWars';
import { SWORDS_D, warArc } from './mapGeom';
import { governorOf, provState, prosperityWord } from '../engine/provstate';
import { shortName } from '../engine/util';
import { store } from './store';

type View = 'wars' | 'prosperity' | 'unrest' | 'regard';
const VIEWS: { id: View; name: string }[] = [{ id: 'wars', name: 'Wars' }, { id: 'prosperity', name: 'Prosperity' }, { id: 'unrest', name: 'Unrest' }, { id: 'regard', name: 'Your standing' }];
/** 0 = bad (red) … 1 = good (green), as an rgba fill */
function ramp(v: number, a: number): string {
  const t = Math.max(0, Math.min(1, v));
  const [x, y, u] = t < 0.5 ? [[179, 38, 30], [217, 169, 58], t * 2] : [[217, 169, 58], [63, 130, 50], (t - 0.5) * 2];
  const c = x.map((q, i) => Math.round(q + (y[i] - q) * (u as number)));
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}
const rgba = (hex: string, a: number): string => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
const pathOf = (poly: [number, number][]): string => poly.map(([lo, la], i) => { const [x, y] = project(lo, la); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }).join('') + 'Z';
const PATHS = new Map(REGIONS.map((r) => [r.id, pathOf(r.poly)]));
/** each region's bounds in map units, to tell which lands a frame shows */
const BOUNDS = new Map(REGIONS.map((r) => { const pts = r.poly.map(([lo, la]) => project(lo, la)); const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); return [r.id, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]]; }));
/** The mountain ranges as small ridge marks along each crest (two staggered rows for the broad ones), one path for all. */
const RELIEF_D = RANGES.map((g) => {
  const pts = g.crest.map(([lo, la]) => project(lo, la));
  const rows = g.rows ?? 1;
  let out = '';
  for (let row = 0; row < rows; row++) {
    const off = rows === 1 ? 0 : row === 0 ? -3.4 : 3.4;
    let carry = row * 4.25; // the second row starts half a step on, so the marks interleave
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const len = Math.hypot(x1 - x0, y1 - y0);
      if (len < 0.01) continue;
      const nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
      let t = carry;
      for (; t < len; t += 8.5) {
        const x = x0 + ((x1 - x0) * t) / len + nx * off, y = y0 + ((y1 - y0) * t) / len + ny * off;
        out += `M${(x - 4).toFixed(1)} ${(y + 2).toFixed(1)}L${x.toFixed(1)} ${(y - 3.2).toFixed(1)}L${(x + 4).toFixed(1)} ${(y + 2).toFixed(1)}`;
      }
      carry = t - len; // what is left of the step runs on into the next stretch of the crest
    }
  }
  return out;
}).join('');
/** The names of the great ranges, for the known world's map. */
const RANGE_NAMES = RANGES.filter((g) => g.at).map((g) => { const [x, y] = project(...g.at!); return { name: g.name, x, y }; });
/** Rough box of a line of text in map units: [x0, y0, x1, y1]. */
type Box = [number, number, number, number];
function textBox(x: number, y: number, text: string, size: number, anchor: 'start' | 'middle' | 'end', k = 0.66): Box {
  const w = text.length * size * k;
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return [x0, y - size * 0.75, x0 + w, y + size * 0.2];
}
const overlaps = (a: Box, b: Box): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const ROAD_PATHS = ROADS.map((r) => ({ ...r, d: r.pts.map(([lo, la], i) => { const [x, y] = project(lo, la); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }).join('') }));
/** The two frames of the map: the Mediterranean (the Republic tab) and the known world (the World tab). */
export type MapFrame = 'mediterranean' | 'known';
/** A power's ruler with his title, as history (or the game) gives him this year. */
export function rulerLine(s: GameState, id: string): string | undefined {
  const def = POWER_DEFS[id];
  const name = rulerNow(s, id);
  if (!def || !name) return undefined;
  const r = rulerIn(def, s.year);
  const own = r && r.name === name ? r : undefined;
  const title = own?.title ?? def.title;
  return `${name}, ${own?.queen ? title.replace(/King/g, 'Queen').replace(/king/g, 'queen') : title}`;
}
const shortProv = (n: string): string => n.replace('Sardinia et Corsica', 'Sardinia').replace('Hispania ', 'Hisp. ');
const HALO = { 'paint-order': 'stroke', stroke: 'rgba(244,236,218,.85)', 'stroke-width': 3.5, 'stroke-linejoin': 'round' } as const;

/** Where the player is: a command, a staff post or the ranks put him in a province's capital; otherwise Rome. */
function whereYouAre(s: GameState): { prov?: string; at: [number, number] } {
  const prov = s.player.command?.province ?? s.player.staffPost?.province ?? s.player.soldier?.province;
  const cap = prov ? CAPITALS[prov] : undefined;
  return cap ? { prov, at: [cap[1], cap[2]] } : { at: ROME_LONLAT };
}

/** The Roman world: who holds each land, Rome's provinces, wars and your command, on a map of the Mediterranean
 * or (frame 'known') of the known world, where clicking a foreign land selects its power. */
export function WorldMap({ s, compact, frame = 'mediterranean', selected, onSelect }: { s: GameState; compact?: boolean; frame?: MapFrame; selected?: string; onSelect?: (powerId: string) => void }) {
  const known = frame === 'known';
  const [hover, setHover] = useState<string | undefined>();
  const [view, setView] = useState<View>('wars');
  const cmd = s.player.command;
  const year = s.year;
  const [rx, ry] = project(...ROME_LONLAT);
  const warIn = (id: string) => s.world.wars.find((w) => w.province === id);
  const staffProv = s.player.staffPost?.province ?? s.player.soldier?.province;
  const here = whereYouAre(s);
  const hr = hover ? REGIONS.find((r) => r.id === hover) : undefined;
  const [px, py] = project(...here.at);

  function fillFor(r: MapRegion, owner: string, n: number): string {
    if (owner !== 'rome') return rgba(POWERS[owner][1], owner === selected ? 0.5 : 0.3);
    if (!PROVINCES[r.id]) return 'rgba(140,28,19,.12)';
    const war = warIn(r.id);
    if (view === 'wars') return cmd?.province === r.id ? 'rgba(217,169,58,.62)' : war ? 'rgba(179,38,30,.32)' : `rgba(140,28,19,${0.17 + (n % 3) * 0.05})`;
    const ps = provState(s, r.id);
    if (view === 'prosperity') return ramp(ps.prosperity / 80, 0.5);
    if (view === 'unrest') return ramp(1 - ps.unrest / 90, 0.5);
    return ramp((ps.rep + 60) / 120, 0.5);
  }

  const owners = REGIONS.map((r) => ownerOf(r, year));
  const powersShown = [...new Set(owners.filter((o): o is string => !!o && o !== 'rome'))];
  const labelAt = (r: MapRegion) => (known && r.wide) || r.label;
  const vb = known ? `${KNOWN_VIEW.x} ${KNOWN_VIEW.y} ${KNOWN_VIEW.w} ${KNOWN_VIEW.h}` : `0 0 ${MAP_W} ${MAP_H}`;
  const box = known ? KNOWN_VIEW : { x: 0, y: 0, w: MAP_W, h: MAP_H };
  const pointers = known ? POINTERS.filter((p) => POWERS[p.power]) : [];
  // the powers whose lands this frame shows, for the legend
  const inFrame = (id: string) => { const b = BOUNDS.get(id)!; return b[2] > box.x + 4 && b[0] < box.x + box.w - 4 && b[3] > box.y + 4 && b[1] < box.y + box.h - 4; };
  const legendPowers = powersShown.filter((o) => REGIONS.some((r, i) => owners[i] === o && inFrame(r.id)));
  let romanN = 0;
  // the names already written (foreign powers, Roman provinces), so a capital's name or a range's name can step aside
  const taken: Box[] = [];
  const LS = known ? { power: 18, label: 16, sub: 14 } : { power: 11, label: 12.5, sub: 12 };
  const powerLabels = powersShown.map((o) => {
    const homeId = (known && POWER_HOME_WIDE[o]) || POWER_HOME[o];
    const home = REGIONS.findIndex((q) => q.id === homeId);
    const r = home >= 0 && owners[home] === o ? REGIONS[home] : REGIONS.find((q, i) => owners[i] === o && labelAt(q)) ?? REGIONS.find((_, i) => owners[i] === o)!;
    const at = labelAt(r) ?? (PROVINCES[r.id] ? [PROVINCES[r.id].lon, PROVINCES[r.id].lat] as [number, number] : undefined);
    if (!at) return null;
    const [x, y] = project(...at);
    taken.push(textBox(x, y, POWERS[o][0], o === selected ? LS.power + 2 : LS.power, 'middle', 0.7));
    return { o, x, y };
  });
  const provLabels = REGIONS.map((r, i) => {
    const p = PROVINCES[r.id];
    if (!p || owners[i] !== 'rome') return null;
    const war = warIn(r.id);
    if (p.theatre && !war) return null;
    const [x, y0] = project(...(labelAt(r) ?? [p.lon, p.lat]));
    // lift the name above the "you are here" pin rather than write over it
    const y = Math.abs(x - px) < 60 && y0 + 16 > py - 24 && y0 - 12 < py + 2 ? py - 40 : y0;
    const name = known ? shortProv(p.name) : shortProv(p.name).toUpperCase();
    const sub = war ? `⚔ ${war.name}` : cmd?.province === r.id ? 'your command' : staffProv === r.id ? 'you serve here' : undefined;
    taken.push(textBox(x, y, name, LS.label, 'middle', 0.72));
    if (sub) taken.push(textBox(x, y + 14, sub, LS.sub, 'middle', 0.5));
    return { r, p, war, x, y, name, sub };
  });
  taken.push(textBox(rx + 6, ry + 13, 'Roma', 16, 'start'), [rx - 6, ry - 6, rx + 6, ry + 6]);
  for (const p of pointers) { const [x, y] = project(...p.at); taken.push([x - 60, y - 22, x + 38, y + 22]); }
  // the wars: those between the peoples beyond the frontier (engine/foreignWars.ts), and in the Wars view Rome's own
  // against a people the map names, each from one side's name to the other's
  const labelOf = new Map(powerLabels.filter((l): l is { o: string; x: number; y: number } => !!l).map((l) => [l.o, l]));
  const inBox = (x: number, y: number) => x > box.x + 10 && x < box.x + box.w - 10 && y > box.y + 10 && y < box.y + box.h - 10;
  const lift = LS.power * 0.35; // a name's middle sits this far above its baseline
  const warArcs = [
    ...(s.foreignWars ?? []).map((w) => {
      const a = labelOf.get(w.by), b = labelOf.get(w.on);
      if (!a || !b || !inBox(a.x, a.y) || !inBox(b.x, b.y)) return null;
      return { key: `f:${w.id}`, rome: false, pick: selected === w.by ? w.on : w.by, ...warArc(a.x, a.y - lift, b.x, b.y - lift, known ? 30 : 22, known ? 46 : 30) };
    }),
    ...(view === 'wars' ? s.world.wars.map((w) => {
      const p = warPower(s, w);
      const a = p ? labelOf.get(p) : undefined;
      const b = provLabels.find((l) => l?.r.id === w.province);
      if (!p || !a || !b || !inBox(a.x, a.y) || !inBox(b.x, b.y)) return null;
      return { key: `r:${w.id}`, rome: true, pick: p, ...warArc(a.x, a.y - lift, b.x, b.y - LS.label * 0.35, known ? 30 : 22, known ? 46 : 30) };
    }) : []),
  ].filter((a): a is { key: string; rome: boolean; pick: string; d: string; mx: number; my: number } => !!a);
  for (const a of warArcs) taken.push([a.mx - 9, a.my - 9, a.mx + 9, a.my + 9]);
  // the great ranges' names, where they do not run into a land's name
  const rangeNames = known ? RANGE_NAMES.map((g) => {
    for (const [dx, dy] of [[0, 0], [0, -15], [0, 16], [-28, 0], [28, 0]]) {
      const b = textBox(g.x + dx, g.y + dy, g.name, 14, 'middle', 0.78);
      if (!taken.some((t) => overlaps(t, b))) { taken.push(b); return { ...g, x: g.x + dx, y: g.y + dy }; }
    }
    return null;
  }).filter((g): g is { name: string; x: number; y: number } => !!g) : [];
  // the capitals of the powers that stand this year (towns only: a people whose "chief place" is a forest or a plain has none to mark)
  const capitals = known ? Object.values(POWER_DEFS).filter((d) => powerExists(d, year) && POWERS[d.id] && !/^the /.test(d.capital.name)).map((d) => {
    const [x, y] = project(d.capital.lon, d.capital.lat);
    if (x < box.x + 12 || x > box.x + box.w - 12 || y < box.y + 12 || y > box.y + box.h - 12) return null;
    return { id: d.id, name: d.capital.name, x, y };
  }).filter((c): c is { id: string; name: string; x: number; y: number } => !!c) : [];
  for (const c of capitals) taken.push([c.x - 5, c.y - 5, c.x + 5, c.y + 5]);
  const capNames = capitals.map((c) => {
    const tries: [number, number, 'start' | 'middle' | 'end'][] = [[c.x + 8, c.y + 5, 'start'], [c.x - 8, c.y + 5, 'end'], [c.x, c.y - 9, 'middle'], [c.x, c.y + 19, 'middle']];
    for (const [x, y, a] of tries) {
      const b = textBox(x, y, c.name, 15, a, 0.58);
      if (b[0] < box.x + 14 || b[2] > box.x + box.w - 14 || b[1] < box.y + 14 || b[3] > box.y + box.h - 14) continue;
      if (taken.some((t) => overlaps(t, b))) continue;
      taken.push(b);
      return { x, y, a };
    }
    return null; // no room: the mark stays, and its name shows on hover
  });
  return (
    <div class="worldmap">
      {!compact && (
        <div class="map-views small">
          {VIEWS.map((v) => <button key={v.id} class={`btn small ${view === v.id ? 'primary' : ''}`} onClick={() => setView(v.id)}>{v.name}</button>)}
          <span class="map-zoom">
            {here.prov && <button class="btn small" onClick={() => store.showMap({ kind: 'province', id: here.prov! })}>⚑ Where you are</button>}
            <button class="btn small" onClick={() => store.showMap({ kind: 'estates' })}>⌂ Your estates</button>
          </span>
        </div>
      )}
      <svg viewBox={vb} class={known ? 'known' : undefined} role="img" aria-label={known ? 'Map of the known world showing Rome, its provinces and the peoples beyond its frontiers' : 'Map of the Mediterranean showing who holds each land, Rome\'s provinces and its wars'} onMouseLeave={() => setHover(undefined)}>
        <defs>
          <clipPath id="wm-land"><path d={LAND_PATH} /></clipPath>
          <pattern id="wm-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.4" height="7" fill="rgba(140,28,19,.6)" /></pattern>
          {known && (['n', 's', 'e', 'w'] as const).map((e) => (
            <linearGradient key={e} id={`wm-fade-${e}`} x1={e === 'w' ? 0 : e === 'e' ? 1 : 0} y1={e === 'n' ? 0 : e === 's' ? 1 : 0} x2={e === 'w' ? 1 : e === 'e' ? 0 : 0} y2={e === 'n' ? 1 : e === 's' ? 0 : 0}>
              <stop offset="0" stop-color="#f3ead6" stop-opacity="1" />
              <stop offset=".45" stop-color="#f3ead6" stop-opacity=".75" />
              <stop offset="1" stop-color="#f3ead6" stop-opacity="0" />
            </linearGradient>
          ))}
        </defs>
        <rect x={box.x} y={box.y} width={box.w} height={box.h} fill="#cdd5cc" />
        {SEAS.filter((sea) => known || !sea.wide).map((sea) => { const [x, y] = project(...sea.at); return <text key={sea.name} x={x} y={y} text-anchor="middle" class="map-sea" font-size={known ? Math.round(sea.size * 1.3) : sea.size} transform={sea.rotate ? `rotate(${sea.rotate} ${x.toFixed(1)} ${y.toFixed(1)})` : undefined} pointer-events="none">{sea.name}</text>; })}
        <path d={LAND_PATH} fill="#f4ecda" />
        <g clip-path="url(#wm-land)">
          {REGIONS.map((r, i) => {
            const owner = owners[i];
            if (!owner) return null;
            const rome = owner === 'rome';
            const game = !!PROVINCES[r.id];
            const d = PATHS.get(r.id)!;
            const war = rome && game && view === 'wars' && warIn(r.id);
            const fill = fillFor(r, owner, rome && game ? romanN++ : 0);
            return (
              <g key={r.id}>
                {/* a land painted over another's outline shows its own colour, not a blend of the two */}
                <path d={d} fill="#f4ecda" pointer-events="none" />
                <path d={d} fill={fill} stroke={hover === r.id ? '#5b1f14' : rome ? 'rgba(91,31,20,.55)' : owner === selected ? '#7a5a1a' : rgba(POWERS[owner][1], 0.8)} stroke-width={hover === r.id ? (known ? 2.8 : 2.2) : owner === selected ? 2 : 1} stroke-dasharray={rome && !game ? '2 3' : undefined}
                  data-id={r.id} data-owner={owner} class={`region${hover === r.id ? ' hot' : ''}`} onMouseEnter={() => setHover(r.id)}
                  onClick={() => (game && (rome || !onSelect) ? store.showMap({ kind: 'province', id: r.id }) : !rome && onSelect ? onSelect(owner) : setHover(r.id))} />
                {war && <path d={d} fill="url(#wm-hatch)" pointer-events="none" />}
              </g>
            );
          })}
          {ROAD_PATHS.filter((r) => year >= r.from).map((r) => <path key={r.name} d={r.d} fill="none" stroke="#7a5a3a" stroke-width="1.3" stroke-dasharray="5 3" opacity=".7" pointer-events="none" />)}
          {known && RIVERS.map((r) => <path key={r.n} d={r.d} fill="none" stroke="#7f9cab" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" opacity=".85" pointer-events="none"><title>{r.n}</title></path>)}
          {known && <path d={LAKES_PATH} fill="#cdd5cc" stroke="#9a8461" stroke-width=".6" pointer-events="none" />}
          <path d={RELIEF_D} class="map-relief" fill="none" stroke="#4a3626" stroke-width={known ? 1.25 : 1} stroke-linejoin="round" stroke-linecap="round" opacity={known ? 0.5 : 0.4} pointer-events="none" />
        </g>
        <path d={LAND_PATH} fill="none" stroke="#9a8461" stroke-width=".8" stroke-linejoin="round" pointer-events="none" />
        {known && (
          // where the frame cuts the land (the Sahara, Arabia, the steppe, the far east) the world fades into the unknown
          <g clip-path="url(#wm-land)" pointer-events="none">
            <rect x={box.x} y={box.y} width={box.w} height={90} fill="url(#wm-fade-n)" />
            <rect x={box.x} y={box.y + box.h - 110} width={box.w} height={110} fill="url(#wm-fade-s)" />
            <rect x={box.x + box.w - 110} y={box.y} width={110} height={box.h} fill="url(#wm-fade-e)" />
            {/* the west edge cuts land only south of the Atlas (28.8°N); the coast of Mauretania above stays clear */}
            <rect x={box.x} y={project(-11, 28.4)[1]} width={80} height={box.y + box.h - project(-11, 28.4)[1]} fill="url(#wm-fade-w)" />
          </g>
        )}
        <g pointer-events="none">
          {/* the wars, beneath every name */}
          {warArcs.map((a) => <path key={a.key} d={a.d} class={`map-warline${a.rome ? ' rome' : ''}`} fill="none" />)}
          {warArcs.map((a) => (
            <g key={a.key} transform={`translate(${a.mx.toFixed(1)},${a.my.toFixed(1)}) scale(${known ? 1.35 : 1})`} class={`map-warmark${a.rome ? ' rome' : ''}`} pointer-events="all" data-war={a.key}
              onMouseEnter={() => setHover('!' + a.key)} onClick={() => onSelect?.(a.pick)}>
              <circle r="8.5" fill="#f7f0de" />
              <path d={SWORDS_D} fill="none" stroke-width="1.7" stroke-linecap="round" />
            </g>
          ))}
          {/* the capitals of the powers that stand this year: beneath the names, so a mark never hides a name */}
          {capitals.map((c, i) => {
            const at = capNames[i];
            return (
              <g key={c.id} class={`map-cap${c.id === selected ? ' sel' : ''}`} pointer-events="all" data-owner={c.id} onClick={() => onSelect?.(c.id)} onMouseEnter={() => setHover('#' + c.id)}>
                <title>{c.name}, the seat of {POWERS[c.id][0]}</title>
                <circle cx={c.x} cy={c.y} r="5.2" fill="#f7f0de" stroke="#2b1d14" stroke-width="1.4" />
                <circle cx={c.x} cy={c.y} r="2.4" fill={POWERS[c.id][1]} />
                {at && <text x={at.x} y={at.y} text-anchor={at.a} class="map-cap-name" {...HALO}>{c.name}</text>}
              </g>
            );
          })}
          {rangeNames.map((g) => <text key={g.name} x={g.x} y={g.y} text-anchor="middle" class="map-range" {...HALO}>{g.name}</text>)}
          {/* the names of foreign powers, once each */}
          {powerLabels.map((l) => l && <text key={l.o} x={l.x} y={l.y} text-anchor="middle" class={`map-power${l.o === selected ? ' sel' : ''}`} fill={POWERS[l.o][1]} {...HALO}>{POWERS[l.o][0]}</text>)}
          {/* Roman provinces */}
          {provLabels.map((l) => {
            if (!l) return null;
            const { r, war, x, y, name, sub } = l;
            const ps = s.provinces?.[r.id];
            return (
              <g key={r.id}>
                <text x={x} y={y} text-anchor="middle" class="map-label" {...HALO}>{name}{ps?.patron ? ' ★' : ''}</text>
                {sub && <text x={x} y={y + 14} text-anchor="middle" class={`map-sub${war ? ' war' : ''}`} {...HALO}>{sub}</text>}
                {(ps?.works.length ?? 0) > 0 && <text x={x} y={y + (sub ? 27 : 13)} text-anchor="middle" class="map-works" {...HALO}>{'▪'.repeat(Math.min(5, ps!.works.length))}</text>}
              </g>
            );
          })}
          {pointers.map((p) => {
            const [x, y] = project(...p.at);
            return (
              <g key={p.power} transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`} class={`map-pointer${p.power === selected ? ' sel' : ''}`} pointer-events="all" data-owner={p.power}
                onClick={() => onSelect?.(p.power)} onMouseEnter={() => setHover('@' + p.power)}>
                <title>{p.text}</title>
                <path d="M-58 -12 H14 V-21 L36 0 L14 21 V12 H-58 Z" fill={rgba(POWERS[p.power][1], p.power === selected ? 0.75 : 0.5)} stroke={POWERS[p.power][1]} stroke-width="1.4" />
                <text x="-20" y="5" text-anchor="middle" class="map-pointer-text">{p.text}</text>
              </g>
            );
          })}
          <circle cx={rx} cy={ry} r="3.5" fill="#2b1d14" />
          <text x={rx + 6} y={ry + 13} class="map-rome" {...HALO}>Roma</text>
          {(() => (
            <g transform={`translate(${px.toFixed(1)},${py.toFixed(1)})`} class="map-pin">
              <title>You are here</title>
              <path d="M0 0 L-6 -13 A7 7 0 1 1 6 -13 Z" fill="#b8892d" stroke="#2b1d14" stroke-width="1.2" />
              <circle cy="-15" r="2.6" fill="#2b1d14" />
            </g>
          ))()}
        </g>
        {known && (
          <g pointer-events="none" class="map-frame">
            {/* a thin double frame, and the cartouche with the year over the empty Sahara */}
            <rect x={box.x + 3} y={box.y + 3} width={box.w - 6} height={box.h - 6} fill="none" stroke="#7a5a1a" stroke-width="2.6" />
            <rect x={box.x + 9} y={box.y + 9} width={box.w - 18} height={box.h - 18} fill="none" stroke="#7a5a1a" stroke-width="1" opacity=".8" />
            {/* a compass rose out in the Ocean, west of Armorica, like the province maps' */}
            <g transform={`translate(${project(-8.4, 49.2).map((v) => v.toFixed(1)).join(',')}) scale(1.3)`}>
              <circle r="22" fill="#f7efdc" stroke="#6b4a2a" /><circle r="17" fill="none" stroke="#b8892d" stroke-width=".7" />
              <path d="M0 -19L5 0L0 19L-5 0Z" fill="#6b4a2a" /><path d="M0 -19L5 0H-5Z" fill="#8c1c13" /><path d="M-19 0L0 -3.5L19 0L0 3.5Z" fill="#6b4a2a" opacity=".55" />
              <text y="-26" text-anchor="middle" class="map-compass-n">N</text>
            </g>
            <g transform={`translate(${box.x + 30},${box.y + box.h - 100})`} class="map-cartouche">
              <rect width="262" height="70" rx="4" fill="#f8f1df" stroke="#7a5a1a" stroke-width="2.2" />
              <rect x="5" y="5" width="252" height="60" rx="2" fill="none" stroke="#b8892d" stroke-width="1" />
              <text x="131" y="33" text-anchor="middle" class="map-cartouche-title">ORBIS TERRARUM</text>
              <path d="M40 46 H98 M164 46 H222" stroke="#b8892d" stroke-width="1" />
              <text x="131" y="52" text-anchor="middle" class="map-cartouche-year">{yearLabel(year)}</text>
            </g>
          </g>
        )}
      </svg>
      <div class="map-info small">
        {hover?.startsWith('!') ? <WarInfo s={s} k={hover.slice(1)} click={!!onSelect} /> : hover?.startsWith('#') ? <CapitalInfo s={s} id={hover.slice(1)} /> : hover?.startsWith('@') ? <PointerInfo s={s} id={hover.slice(1)} /> : hr ? <RegionInfo s={s} r={hr} known={known} /> : (
          <span class="muted">
            {s.world.wars.length ? `${s.world.wars.length} war${s.world.wars.length > 1 ? 's' : ''} raging. ` : 'The provinces are at peace. '}
            {(s.foreignWars?.length ?? 0) > 0 ? `${s.foreignWars!.length} war${s.foreignWars!.length > 1 ? 's' : ''} between the peoples beyond the frontier. ` : ''}
            {cmd ? `You command in ${PROVINCES[cmd.province]?.name}. ` : here.prov ? `You are in ${PROVINCES[here.prov]?.name}. ` : 'You are in Rome. '}Hover over a land for details; click a province to open its map{onSelect ? ', or a foreign land to read of its people' : ''}.
          </span>
        )}
      </div>
      {!compact && (
        <div class="map-legend small muted">
          <span><i class="sw" style={{ background: 'rgba(140,28,19,.25)' }} /> Roman province</span>
          <span><i class="sw dashed" style={{ background: 'rgba(140,28,19,.12)' }} /> Roman, no governorship</span>
          <span><i class="sw" style={{ background: 'rgba(217,169,58,.62)' }} /> your command</span>
          <span><i class="sw hatch" /> at war</span>
          {warArcs.length > 0 && <span><svg class="pin-ico" viewBox="-9 -9 18 18" width="13" height="13"><circle r="8.5" fill="#f7f0de" stroke="#8c1c13" stroke-width="1.2" /><path d={SWORDS_D} fill="none" stroke="#8c1c13" stroke-width="1.7" stroke-linecap="round" /></svg> a war, from one side's name to the other's</span>}
          <span>★ your house is patron · ▪ works you built · <svg class="pin-ico" viewBox="-8 -24 16 25" width="10" height="15"><path d="M0 0 L-6 -13 A7 7 0 1 1 6 -13 Z" fill="#b8892d" stroke="#2b1d14" stroke-width="1.2" /></svg> you are here</span>
          {!known && legendPowers.map((o) => <span key={o}><i class="sw" style={{ background: rgba(POWERS[o][1], 0.4) }} /> {POWERS[o][0]}</span>)}
          {known && <span><i class="sw" style={{ background: 'none', borderColor: '#7f9cab', borderWidth: '0 0 2px 0', borderRadius: 0 }} /> great rivers</span>}
          {known && <span><svg class="pin-ico" viewBox="-6 -6 12 12" width="11" height="11"><circle r="5" fill="#f7f0de" stroke="#2b1d14" stroke-width="1.4" /><circle r="2.3" fill="#8a6a2f" /></svg> a capital (click it to read of its people)</span>}
          {known && <span><svg class="pin-ico" viewBox="0 -7 26 10" width="22" height="9"><path d="M1 2L5 -4L9 2M9 2L13 -4L17 2M17 2L21 -4L25 2" fill="none" stroke="#4a3626" stroke-width="1.3" stroke-linejoin="round" opacity=".7" /></svg> mountains</span>}
        </div>
      )}
    </div>
  );
}

/** The ruler of a foreign holder, for the hover line. */
function RulerBit({ s, owner }: { s: GameState; owner?: string }) {
  const line = owner && owner !== 'rome' ? rulerLine(s, owner) : undefined;
  return line ? <> · ruled by {line}</> : null;
}

function CapitalInfo({ s, id }: { s: GameState; id: string }) {
  const def = POWER_DEFS[id];
  if (!def) return null;
  return <><b>{def.capital.name}</b> · the seat of {def.name}<RulerBit s={s} owner={id} /> · click to read of its people</>;
}

/** A war's crossed swords, hovered: a war between two peoples beyond the frontier, or Rome's against one of them. */
function WarInfo({ s, k, click }: { s: GameState; k: string; click: boolean }) {
  const id = k.slice(2);
  if (k.startsWith('f:')) {
    const w = s.foreignWars?.find((x) => x.id === id);
    if (!w) return null;
    return <><b>A war beyond the frontier</b> · {foreignWarSummary(w)} Rome is no party to it.{click ? <span class="muted"> Click the swords to read of one side.</span> : null}</>;
  }
  const w = s.world.wars.find((x) => x.id === id);
  const p = w ? warPower(s, w) : undefined;
  if (!w || !p) return null;
  return <><b>{w.name}</b> · Rome's war with {POWER_DEFS[p]?.people ?? POWERS[p]?.[0]} in {PROVINCES[w.province]?.name ?? w.province} (severity {w.severity}, progress {Math.min(100, Math.round(w.progress))}/100){click ? <span class="muted"> · click the swords to read of them</span> : null}</>;
}

function PointerInfo({ s, id }: { s: GameState; id: string }) {
  const def = POWER_DEFS[id];
  return <><b>{def?.name ?? POWERS[id]?.[0]}</b> · beyond the edge of this map, past {s.year >= 224 ? 'Persia' : 'Parthia'} and across the Erythraean Sea<RulerBit s={s} owner={id} />{def ? ' · click to read of its people' : ''}</>;
}

function RegionInfo({ s, r, known }: { s: GameState; r: MapRegion; known?: boolean }) {
  const owner = ownerOf(r, s.year);
  const h = PROVINCES[r.id];
  const tail = known && owner && owner !== 'rome' && POWER_DEFS[owner] ? <span class="muted"> · click to read of its people</span> : null;
  if (!h) {
    return <><b>{r.name}</b> · {owner === 'rome' ? 'Roman land, but no governorship in your time' : owner ? <>held by {POWERS[owner][0]}<RulerBit s={s} owner={owner} /></> : 'no one\'s'}{tail}</>;
  }
  if (!isRomanIn(h, s.year) || (owner && owner !== 'rome')) {
    return <><b>{h.name}</b> · held by {owner ? POWERS[owner][0] : 'others'}<RulerBit s={s} owner={owner} /> · {isRomanIn(h, s.year) ? 'Roman by right, but lost for now' : h.from > s.year ? `Roman from ${yearLabel(h.from)}` : `lost by Rome in ${yearLabel(h.to!)}`}{tail}</>;
  }
  const cmd = s.player.command;
  const war = s.world.wars.find((w) => w.province === h.id);
  const ps = provState(s, h.id);
  const gov = cmd?.province === h.id ? undefined : governorOf(s, h.id);
  return (
    <>
      <b>{h.name}</b> · {h.theatre ? 'the heart of Rome' : `Roman since ${yearLabel(h.from)}`} · governed from {CAPITALS[h.id]?.[0] ?? '—'} · {s.era === 'principate' ? (provinceKind(s, h.id) === 'senatorial' ? 'senatorial province (proconsul by lot)' : 'imperial province (the Princeps\' legate)') : h.consular ? 'consular command' : 'praetorian command'}
      {war ? <> · <span class="bad">at war with {war.name}</span> (severity {war.severity}, progress {Math.min(100, Math.round(war.progress))}/100){war.hist ? <div>{warStory(war)}</div> : null}</> : <span class="muted"> · at peace</span>}
      {cmd?.province === h.id && <> · <b>your command</b> ({cmd.legions} legions, loyalty {Math.round(cmd.loyalty)})</>}
      {!h.theatre && <div>{prosperityWord(ps.prosperity)} (prosperity {Math.round(ps.prosperity)}) · unrest {Math.round(ps.unrest)} · tax-farmers {Math.round(ps.publicani)} · regard for your house {Math.round(ps.rep)}{ps.patron ? ' · ★ you are its patron' : ''}</div>}
      {ps.works.length > 0 && <div>Works: {ps.works.map((w) => w.name).join(', ')}</div>}
      {gov && <div>Governor: {shortName(gov)}{s.player.staffPost?.governorId === gov.id ? ' — you serve on his staff' : ''}</div>}
    </>
  );
}
