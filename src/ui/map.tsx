import { yearLabel } from '../engine/util';
import { provinceKind } from '../engine/imperial';
import { warStory } from './province';
import { useState } from 'preact/hooks';
import type { GameState } from '../engine/types';
import { KNOWN_VIEW, LAKES_PATH, LAND_PATH, MAP_H, MAP_W, RIVERS, project } from '../data/mapPath';
import { PROVINCES, ROME_LONLAT, isRomanIn } from '../data/world';
import { CAPITALS, POINTERS, POWERS, POWER_HOME, POWER_HOME_WIDE, REGIONS, ROADS, SEAS, ownerOf, type MapRegion } from '../data/mapRegions';
import { POWER_DEFS, rulerIn } from '../data/powers';
import { rulerNow } from '../engine/foreignState';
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
const ROAD_PATHS = ROADS.map((r) => ({ ...r, d: r.pts.map(([lo, la], i) => { const [x, y] = project(lo, la); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }).join('') }));
/** The two frames of the map: the Mediterranean (the Republic tab) and the known world (the World tab). */
export type MapFrame = 'mediterranean' | 'known';
/** A power's ruler with his title, as history (or the game) gives him this year. */
export function rulerLine(s: GameState, id: string): string | undefined {
  const def = POWER_DEFS[id];
  const name = rulerNow(s, id);
  if (!def || !name) return undefined;
  const r = rulerIn(def, s.year);
  return `${name}, ${r?.queen ? 'queen' : def.title}`;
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
                <path d={d} fill={fill} stroke={rome ? 'rgba(91,31,20,.55)' : owner === selected ? '#7a5a1a' : rgba(POWERS[owner][1], 0.8)} stroke-width={hover === r.id ? 2.2 : owner === selected ? 2 : 1} stroke-dasharray={rome && !game ? '2 3' : undefined}
                  data-id={r.id} data-owner={owner} class={`region${hover === r.id ? ' hot' : ''}`} onMouseEnter={() => setHover(r.id)}
                  onClick={() => (game && (rome || !onSelect) ? store.showMap({ kind: 'province', id: r.id }) : !rome && onSelect ? onSelect(owner) : setHover(r.id))} />
                {war && <path d={d} fill="url(#wm-hatch)" pointer-events="none" />}
              </g>
            );
          })}
          {ROAD_PATHS.filter((r) => year >= r.from).map((r) => <path key={r.name} d={r.d} fill="none" stroke="#7a5a3a" stroke-width="1.3" stroke-dasharray="5 3" opacity=".7" pointer-events="none" />)}
          {known && RIVERS.map((r) => <path key={r.n} d={r.d} fill="none" stroke="#7f9cab" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" opacity=".85" pointer-events="none"><title>{r.n}</title></path>)}
          {known && <path d={LAKES_PATH} fill="#cdd5cc" stroke="#9a8461" stroke-width=".6" pointer-events="none" />}
        </g>
        <path d={LAND_PATH} fill="none" stroke="#9a8461" stroke-width=".8" stroke-linejoin="round" pointer-events="none" />
        <g pointer-events="none">
          {/* the names of foreign powers, once each */}
          {powersShown.map((o) => {
            const homeId = (known && POWER_HOME_WIDE[o]) || POWER_HOME[o];
            const home = REGIONS.findIndex((q) => q.id === homeId);
            const r = home >= 0 && owners[home] === o ? REGIONS[home] : REGIONS.find((q, i) => owners[i] === o && labelAt(q)) ?? REGIONS.find((_, i) => owners[i] === o)!;
            const at = labelAt(r) ?? (PROVINCES[r.id] ? [PROVINCES[r.id].lon, PROVINCES[r.id].lat] as [number, number] : undefined);
            if (!at) return null;
            const [x, y] = project(...at);
            return <text key={o} x={x} y={y} text-anchor="middle" class={`map-power${o === selected ? ' sel' : ''}`} fill={POWERS[o][1]} {...HALO}>{POWERS[o][0]}</text>;
          })}
          {/* Roman provinces */}
          {REGIONS.map((r, i) => {
            const p = PROVINCES[r.id];
            if (!p || owners[i] !== 'rome') return null;
            const war = warIn(r.id);
            if (p.theatre && !war) return null;
            const [x, y0] = project(...(labelAt(r) ?? [p.lon, p.lat]));
            // lift the name above the "you are here" pin rather than write over it
            const y = Math.abs(x - px) < 60 && y0 + 16 > py - 24 && y0 - 12 < py + 2 ? py - 40 : y0;
            const ps = s.provinces?.[r.id];
            const sub = war ? `⚔ ${war.name}` : cmd?.province === r.id ? 'your command' : staffProv === r.id ? 'you serve here' : undefined;
            const name = known ? shortProv(p.name) : shortProv(p.name).toUpperCase();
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
      </svg>
      <div class="map-info small">
        {hover?.startsWith('@') ? <PointerInfo s={s} id={hover.slice(1)} /> : hr ? <RegionInfo s={s} r={hr} known={known} /> : (
          <span class="muted">
            {s.world.wars.length ? `${s.world.wars.length} war${s.world.wars.length > 1 ? 's' : ''} raging. ` : 'The provinces are at peace. '}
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
          <span>★ your house is patron · ▪ works you built · <svg class="pin-ico" viewBox="-8 -24 16 25" width="10" height="15"><path d="M0 0 L-6 -13 A7 7 0 1 1 6 -13 Z" fill="#b8892d" stroke="#2b1d14" stroke-width="1.2" /></svg> you are here</span>
          {!known && legendPowers.map((o) => <span key={o}><i class="sw" style={{ background: rgba(POWERS[o][1], 0.4) }} /> {POWERS[o][0]}</span>)}
          {known && <span><i class="sw" style={{ background: 'none', borderColor: '#7f9cab', borderWidth: '0 0 2px 0', borderRadius: 0 }} /> great rivers</span>}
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
