import { yearLabel } from '../engine/util';
import { provinceKind } from '../engine/imperial';
import { warStory } from './province';
import { useState } from 'preact/hooks';
import type { GameState } from '../engine/types';
import { KNOWN_VIEW, LAKES_PATH, LAND_PATH, MAP_H, MAP_W, RIVERS, project } from '../data/mapPath';
import { PROVINCES, ROME_LONLAT, isRomanIn, provinceMapName, provinceNameIn } from '../data/world';
import { CAPITALS, POINTERS, POWERS, POWER_HOME, POWER_HOME_WIDE, REGIONS, ROADS, SEAS, ownerOf, type MapRegion } from '../data/mapRegions';
import { POWER_DEFS, powerExists, rulerIn } from '../data/powers';
import { RANGES } from '../data/mapRelief';
import { rulerNow, warPower } from '../engine/foreignState';
import { foreignWarSummary } from '../engine/foreignWars';
import { BONDS } from '../data/alliances';
import { bondInForce } from '../engine/foreignBonds';
import { HOUSE_D, SHIP_D, SWORDS_D, pointAlong, smoothPath, warArc } from './mapGeom';
import { ROAD_STATE_WORD, tradeRoads, type RoadState } from '../engine/tradeRoads';
import { carrier, routeNote, ventureAvailable, ventureLeft, ventureOdds } from '../engine/commerce';
import { VENTURES } from '../data/trades';
import { governorOf, provState, prosperityWord } from '../engine/provstate';
import { fmtMoney, shortName } from '../engine/util';
import { store } from './store';
import { hostTown } from '../engine/hospites';
import { inheritedTie } from '../engine/tieAbroad';
import { peaceOf } from '../engine/foreign';

type View = 'wars' | 'prosperity' | 'unrest' | 'regard' | 'trade';
const VIEWS: { id: View; name: string }[] = [{ id: 'wars', name: 'Wars' }, { id: 'prosperity', name: 'Prosperity' }, { id: 'unrest', name: 'Unrest' }, { id: 'regard', name: 'Your house' }, { id: 'trade', name: 'Trade' }];
/** a trade road's colour by its state (engine/tradeRoads.ts) */
const ROAD_COLOUR: Record<RoadState, string> = { open: '#3f7a3a', uneasy: '#a8791f', war: '#8c1c13', winter: '#857b6c' };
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
/** The frames of the map: the Mediterranean (the Republic tab), the known world and the East (the World tab). */
export type MapFrame = 'mediterranean' | 'known' | 'east';
/** The East zoomed in (the World tab): Anatolia, the Levant and Mesopotamia, from the Aegean to the Zagros, where the
 *  client kings crowd together. Everything on it is drawn as on the known world, at half the size in map units. */
const EAST_VIEW = (() => { const [x0, y0] = project(21.5, 44.8), [x1, y1] = project(50.5, 28.6); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; })();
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
/** Where a guest-friend's own town lies when it is not his court's capital (the towns engine/hospites.ts names):
 *  Bibracte on Mont Beuvray, Agedincum (Sens), Cabalaca (Qabala), Phasis (Poti), Pessinus (Ballıhisar). */
/** Years as a reader writes them: "74 and 61 BC", "AD 98, 104 and 110", "60 BC and AD 2". */
export function yearsText(ys: number[]): string {
  const u = [...new Set(ys)].sort((a, b) => a - b);
  if (u.every((y) => y < 0)) { const n = u.map((y) => String(-y)); return `${n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0]} BC`; }
  if (u.every((y) => y > 0)) { const n = u.map(String); return `AD ${n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0]}`; }
  const n = u.map(yearLabel);
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0];
}
const TOWN_AT: Record<string, [number, number]> = { Bibracte: [4.04, 46.92], Agedincum: [3.28, 48.2], Cabalaca: [47.85, 40.98], Phasis: [41.67, 42.15], Pessinus: [31.58, 39.33] };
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
  const known = frame !== 'mediterranean'; // the known world, or the East zoomed in from it
  const east = frame === 'east';
  const z = east ? 0.5 : 1; // the East's marks and names, in map units, against the known world's
  const halo = east ? { ...HALO, 'stroke-width': 1.9 } : HALO;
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
    if (view === 'trade') return `rgba(140,28,19,${0.1 + (n % 3) * 0.03})`; // quiet, so the roads stand out
    const ps = provState(s, r.id);
    if (view === 'prosperity') return ramp(ps.prosperity / 80, 0.5);
    if (view === 'unrest') return ramp(1 - ps.unrest / 90, 0.5);
    return ramp((ps.rep + 60) / 120, 0.5);
  }

  const owners = REGIONS.map((r) => ownerOf(r, year));
  const powersShown = [...new Set(owners.filter((o): o is string => !!o && o !== 'rome'))];
  const labelAt = (r: MapRegion) => (frame === 'known' && r.wide) || r.label;
  const box = east ? EAST_VIEW : known ? KNOWN_VIEW : { x: 0, y: 0, w: MAP_W, h: MAP_H };
  const vb = `${box.x.toFixed(1)} ${box.y.toFixed(1)} ${box.w.toFixed(1)} ${box.h.toFixed(1)}`;
  const pointers = frame === 'known' ? POINTERS.filter((p) => POWERS[p.power]) : [];
  // the powers whose lands this frame shows, for the legend
  const inFrame = (id: string) => { const b = BOUNDS.get(id)!; return b[2] > box.x + 4 && b[0] < box.x + box.w - 4 && b[3] > box.y + 4 && b[1] < box.y + box.h - 4; };
  const legendPowers = powersShown.filter((o) => REGIONS.some((r, i) => owners[i] === o && inFrame(r.id)));
  let romanN = 0;
  // the names already written (foreign powers, Roman provinces), so a capital's name or a range's name can step aside
  const taken: Box[] = [];
  const LS = east ? { power: 9, label: 8, sub: 7 } : known ? { power: 18, label: 16, sub: 14 } : { power: 11, label: 12.5, sub: 12 };
  /** A name kept inside the frame: shifted in from an edge it would run over, while it stays over its own land (b, the
   *  land's bounds); null when it cannot be. */
  const fitIn = (x: number, y: number, w: number, size: number, b?: number[]): [number, number] | null => {
    const m = 8 * z;
    const nx = Math.min(Math.max(x, box.x + m + w / 2), box.x + box.w - m - w / 2);
    const ny = Math.min(Math.max(y, box.y + m + size), box.y + box.h - m);
    if (nx === x && ny === y) return [x, y];
    if (b && (nx < b[0] || nx > b[2] || ny < b[1] || ny > b[3] + size)) return null;
    return [nx, ny];
  };
  const powerBoxes: Box[] = [];
  const powerLabels = powersShown.map((o) => {
    const homeId = (frame === 'known' && POWER_HOME_WIDE[o]) || POWER_HOME[o];
    const home = REGIONS.findIndex((q) => q.id === homeId);
    const r = home >= 0 && owners[home] === o ? REGIONS[home] : REGIONS.find((q, i) => owners[i] === o && labelAt(q)) ?? REGIONS.find((_, i) => owners[i] === o)!;
    const at = labelAt(r) ?? (PROVINCES[r.id] ? [PROVINCES[r.id].lon, PROVINCES[r.id].lat] as [number, number] : undefined);
    if (!at) return null;
    const size = o === selected ? LS.power + 2 : LS.power;
    const fit = fitIn(...project(...at), POWERS[o][0].length * size * 0.7, size, BOUNDS.get(r.id));
    if (!fit) return null;
    // a name pushed in from the frame's edge may land on another people's: step it down or up, or leave it to the hover
    const placed = [0, 1.3, -1.3, 2.6].map((k) => [fit[0], fit[1] + k * size] as const).find(([x, y]) => {
      const b = textBox(x, y, POWERS[o][0], size, 'middle', 0.7);
      return b[1] >= box.y && b[3] <= box.y + box.h && !powerBoxes.some((q) => overlaps(q, b));
    });
    if (!placed) return null;
    const [x, y] = placed;
    const b = textBox(x, y, POWERS[o][0], size, 'middle', 0.7);
    powerBoxes.push(b);
    taken.push(b);
    return { o, x, y };
  });
  const provLabels = REGIONS.map((r, i) => {
    const p = PROVINCES[r.id];
    if (!p || owners[i] !== 'rome') return null;
    const war = warIn(r.id);
    if (p.theatre && !war) return null;
    const named = provinceMapName(r.id, year);
    if (!named && !war && cmd?.province !== r.id && staffProv !== r.id) return null;
    const label = shortProv(named || p.name);
    const name = known ? label : label.toUpperCase();
    const w = name.length * LS.label * 0.72;
    const fit = fitIn(...project(...(labelAt(r) ?? [p.lon, p.lat])), w, LS.label, BOUNDS.get(r.id));
    if (!fit) return null;
    // step aside from a foreign people's name: up, down, west or east, while the name stays over its own land
    const bd = BOUNDS.get(r.id)!;
    const [x, y0] = ([[0, 0], [0, -1.15], [0, 1.15], [-0.3, 0], [0.3, 0]] as const).map(([dx, dy]) => [fit[0] + dx * w, fit[1] + dy * LS.label] as const)
      .find(([cx, cy]) => cx >= bd[0] && cx <= bd[2] && cy >= bd[1] && cy <= bd[3] + LS.label && !powerBoxes.some((q) => overlaps(q, textBox(cx, cy, name, LS.label, 'middle', 0.72)))) ?? fit;
    // lift the name above the "you are here" pin rather than write over it
    const y = Math.abs(x - px) < 60 * z && y0 + 16 * z > py - 24 * z && y0 - 12 * z < py + 2 * z ? py - 40 * z : y0;
    const gov = view === 'regard' ? s.provinces?.[r.id]?.governed ?? [] : [];
    const sub = war ? `⚔ ${war.name}` : cmd?.province === r.id ? 'your command' : staffProv === r.id ? 'you serve here' : gov.length ? `governed ${yearsText(gov)}` : undefined;
    taken.push(textBox(x, y, name, LS.label, 'middle', 0.72));
    if (sub) taken.push(textBox(x, y + 14 * z, sub, LS.sub, 'middle', 0.5));
    return { r, p, war, x, y, name, sub };
  });
  taken.push(textBox(rx + 6, ry + 13, 'Roma', 16, 'start'), [rx - 6, ry - 6, rx + 6, ry + 6]);
  // in the East there is room to name the Roman lands that have no governorship of their own (Galatia, Cappadocia)
  const romanLands = east ? REGIONS.map((r, i) => {
    if (owners[i] !== 'rome' || PROVINCES[r.id] || !r.label || !r.name) return null;
    const fit = fitIn(...project(...r.label), r.name.length * 7 * 0.62, 7, BOUNDS.get(r.id));
    if (!fit) return null;
    const b = textBox(fit[0], fit[1], r.name, 7, 'middle', 0.62);
    if (taken.some((q) => overlaps(q, b))) return null;
    taken.push(b);
    return { id: r.id, name: r.name as string, x: fit[0], y: fit[1] };
  }).filter((l): l is { id: string; name: string; x: number; y: number } => !!l) : [];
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
      return { key: `f:${w.id}`, rome: false, fresh: w.started >= year, pick: selected === w.by ? w.on : w.by, ...warArc(a.x, a.y - lift, b.x, b.y - lift, known ? 30 * z : 22, known ? 46 * z : 30) };
    }),
    ...(view === 'wars' ? s.world.wars.map((w) => {
      const p = warPower(s, w);
      const a = p ? labelOf.get(p) : undefined;
      const b = provLabels.find((l) => l?.r.id === w.province);
      if (!p || !a || !b || !inBox(a.x, a.y) || !inBox(b.x, b.y)) return null;
      return { key: `r:${w.id}`, rome: true, fresh: false, pick: p, ...warArc(a.x, a.y - lift, b.x, b.y - LS.label * 0.35, known ? 30 * z : 22, known ? 46 * z : 30) };
    }) : []),
  ].filter((a): a is { key: string; rome: boolean; fresh: boolean; pick: string; d: string; mx: number; my: number } => !!a);
  for (const a of warArcs) taken.push([a.mx - 9, a.my - 9, a.mx + 9, a.my + 9]);
  // kin and sworn allies (Wars view; engine/foreignBonds.ts): a thin gold dotted line between the two capitals, when both are in the frame
  const bondLines = view === 'wars' ? BONDS.filter((b) => bondInForce(s, b)).flatMap((b) => {
    const [x1, y1] = project(POWER_DEFS[b.a].capital.lon, POWER_DEFS[b.a].capital.lat), [x2, y2] = project(POWER_DEFS[b.b].capital.lon, POWER_DEFS[b.b].capital.lat);
    return inBox(x1, y1) && inBox(x2, y2) ? [{ key: b.id, d: `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}` }] : [];
  }) : [];
  // the trade roads (Trade view): each a smooth line along its course, its name written along it (left to right, so
  // never upside down) where that point is in the frame, and your cargoes where they are along it
  const roads = view === 'trade' ? tradeRoads(s).map((v) => {
    const pts = v.pts.map(([lo, la]) => project(lo, la));
    const ltr = pts[pts.length - 1][0] >= pts[0][0];
    const at = v.road.at ?? 0.5;
    const [lx, ly] = pointAlong(pts, at);
    // the name only where it fits along the road
    const len = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
    const label = v.road.label ?? v.road.name;
    const fits = label.length * (known ? 14 * z : 10.5) * 0.5 < len * 0.9;
    const ships = (s.player.ventures ?? []).filter((x) => x.kind === v.road.venture).map((x, i) => {
      const t = 1 - ventureLeft(s, x.due) / Math.max(1, VENTURES[x.kind].months);
      return { key: `${x.kind}-${i}`, at: pointAlong(pts, Math.max(0.04, Math.min(0.96, t))) };
    });
    return { v, pts, d: smoothPath(pts), labelD: ltr ? undefined : smoothPath([...pts].reverse()), off: ltr ? at : 1 - at, label, named: fits && inBox(lx, ly), ships };
  }) : [];
  // the great ranges' names, where they do not run into a land's name
  const rangeNames = known ? RANGE_NAMES.map((g) => {
    for (const [dx, dy] of [[0, 0], [0, -15], [0, 16], [-28, 0], [28, 0]]) {
      const b = textBox(g.x + dx * z, g.y + dy * z, g.name, 14 * z, 'middle', 0.78);
      if (!taken.some((t) => overlaps(t, b))) { taken.push(b); return { ...g, x: g.x + dx * z, y: g.y + dy * z }; }
    }
    return null;
  }).filter((g): g is { name: string; x: number; y: number } => !!g) : [];
  // the capitals of the powers that stand this year (towns only: a people whose "chief place" is a forest or a plain has none to mark)
  const capitals = known ? Object.values(POWER_DEFS).filter((d) => powerExists(d, year) && POWERS[d.id] && !/^the /.test(d.capital.name)).map((d) => {
    const [x, y] = project(d.capital.lon, d.capital.lat);
    if (x < box.x + 12 * z || x > box.x + box.w - 12 * z || y < box.y + 12 * z || y > box.y + box.h - 12 * z) return null;
    return { id: d.id, name: d.capital.name, x, y };
  }).filter((c): c is { id: string; name: string; x: number; y: number } => !!c) : [];
  for (const c of capitals) taken.push([c.x - 5 * z, c.y - 5 * z, c.x + 5 * z, c.y + 5 * z]);
  const capNames = capitals.map((c) => {
    const tries: [number, number, 'start' | 'middle' | 'end'][] = [[c.x + 8 * z, c.y + 5 * z, 'start'], [c.x - 8 * z, c.y + 5 * z, 'end'], [c.x, c.y - 9 * z, 'middle'], [c.x, c.y + 19 * z, 'middle']];
    for (const [x, y, a] of tries) {
      const b = textBox(x, y, c.name, 18 * z, a, 0.58);
      if (b[0] < box.x + 14 * z || b[2] > box.x + box.w - 14 * z || b[1] < box.y + 14 * z || b[3] > box.y + box.h - 14 * z) continue;
      if (taken.some((t) => overlaps(t, b))) continue;
      taken.push(b);
      return { x, y, a };
    }
    return null; // no room: the mark stays, and its name shows on hover
  });
  // your guest-friends abroad, each at his own town (engine/hospites.ts), or beside his court's mark when he lives there
  const friends = Object.values(POWER_DEFS).filter((d) => powerExists(d, year) && s.foreign?.[d.id]?.friend).map((d) => {
    const who = s.foreign![d.id].friend!;
    const town = hostTown(d.id, who);
    const own = TOWN_AT[town];
    const [cx, cy] = project(...(own ?? [d.capital.lon, d.capital.lat]));
    const x = own ? cx : cx - 9 * z, y = own ? cy : cy - 8 * z;
    if (x < box.x + 10 * z || x > box.x + box.w - 10 * z || y < box.y + 10 * z || y > box.y + box.h - 10 * z) return null;
    const k = (known ? 1.8 : 1.4) * z;
    taken.push([x - 5 * k, y - 8 * k, x + 5 * k, y + 1 * k]);
    // his name above the house, else below, beside it, or only on hover
    const tries: [number, number, 'start' | 'middle' | 'end'][] = [[x, y - 10 * k, 'middle'], [x, y + 15 * z + 2 * k, 'middle'], [x + 6 * k, y - 1 * k, 'start'], [x - 6 * k, y - 1 * k, 'end']];
    const at = tries.find(([tx, ty, a]) => {
      const b = textBox(tx, ty, who, 15 * z, a, 0.6);
      return b[0] > box.x + 10 * z && b[2] < box.x + box.w - 10 * z && b[1] > box.y + 10 * z && b[3] < box.y + box.h - 10 * z && !taken.some((q) => overlaps(q, b));
    });
    if (at) taken.push(textBox(at[0], at[1], who, 15 * z, at[2], 0.6));
    return { id: d.id, who, town, x, y, k, at };
  }).filter((f): f is { id: string; who: string; town: string; x: number; y: number; k: number; at: [number, number, 'start' | 'middle' | 'end'] | undefined } => !!f);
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
      <svg viewBox={vb} class={east ? 'known east' : known ? 'known' : undefined} role="img" aria-label={east ? 'Map of the East, from the Aegean to the Zagros, showing the Roman provinces and the kingdoms beyond them' : known ? 'Map of the known world showing Rome, its provinces and the peoples beyond its frontiers' : 'Map of the Mediterranean showing who holds each land, Rome\'s provinces and its wars'} onMouseLeave={() => setHover(undefined)}>
        <defs>
          <clipPath id="wm-land"><path d={LAND_PATH} /></clipPath>
          <pattern id="wm-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.4" height="7" fill="rgba(140,28,19,.6)" /></pattern>
          {frame === 'known' && (['n', 's', 'e', 'w'] as const).map((e) => (
            <linearGradient key={e} id={`wm-fade-${e}`} x1={e === 'w' ? 0 : e === 'e' ? 1 : 0} y1={e === 'n' ? 0 : e === 's' ? 1 : 0} x2={e === 'w' ? 1 : e === 'e' ? 0 : 0} y2={e === 'n' ? 1 : e === 's' ? 0 : 0}>
              <stop offset="0" stop-color="#f3ead6" stop-opacity="1" />
              <stop offset=".45" stop-color="#f3ead6" stop-opacity=".75" />
              <stop offset="1" stop-color="#f3ead6" stop-opacity="0" />
            </linearGradient>
          ))}
        </defs>
        <rect x={box.x} y={box.y} width={box.w} height={box.h} fill="#cdd5cc" />
        {SEAS.filter((sea) => known || !sea.wide).map((sea) => { const [x, y] = project(...sea.at); return <text key={sea.name} x={x} y={y} text-anchor="middle" class="map-sea" font-size={known ? Math.round(sea.size * 1.3 * z) : sea.size} transform={sea.rotate ? `rotate(${sea.rotate} ${x.toFixed(1)} ${y.toFixed(1)})` : undefined} pointer-events="none">{sea.name}</text>; })}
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
                <path d={d} fill={fill} stroke={hover === r.id ? '#5b1f14' : rome ? 'rgba(91,31,20,.55)' : owner === selected ? '#7a5a1a' : rgba(POWERS[owner][1], 0.8)} stroke-width={(hover === r.id ? (known ? 2.8 : 2.2) : owner === selected ? 2 : 1) * z} stroke-dasharray={rome && !game ? '2 3' : undefined}
                  data-id={r.id} data-owner={owner} class={`region${hover === r.id ? ' hot' : ''}`} onMouseEnter={() => setHover(r.id)}
                  onClick={() => (game && (rome || !onSelect) ? store.showMap({ kind: 'province', id: r.id }) : !rome && onSelect ? onSelect(owner) : setHover(r.id))} />
                {war && <path d={d} fill="url(#wm-hatch)" pointer-events="none" />}
                {view === 'regard' && rome && game && (s.provinces?.[r.id]?.governed.length ?? 0) > 0 && <path d={d} fill="none" stroke="#b8892d" stroke-width={2.6 * z} stroke-linejoin="round" pointer-events="none" />}
              </g>
            );
          })}
          {ROAD_PATHS.filter((r) => year >= r.from).map((r) => <path key={r.name} d={r.d} fill="none" stroke="#7a5a3a" stroke-width="1.3" stroke-dasharray="5 3" opacity=".7" pointer-events="none" />)}
          {known && RIVERS.map((r) => <path key={r.n} d={r.d} fill="none" stroke="#7f9cab" stroke-width={1.3 * z} stroke-linejoin="round" stroke-linecap="round" opacity=".85" pointer-events="none"><title>{r.n}</title></path>)}
          {known && <path d={LAKES_PATH} fill="#cdd5cc" stroke="#9a8461" stroke-width={0.6 * z} pointer-events="none" />}
          <path d={RELIEF_D} class="map-relief" fill="none" stroke="#4a3626" stroke-width={known ? 1.25 * z : 1} stroke-linejoin="round" stroke-linecap="round" opacity={east ? 0.35 : known ? 0.5 : 0.4} pointer-events="none" />
        </g>
        <path d={LAND_PATH} fill="none" stroke="#9a8461" stroke-width={0.8 * z} stroke-linejoin="round" pointer-events="none" />
        {frame === 'known' && (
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
          {/* the trade roads, beneath the wars and every name */}
          {roads.map(({ v, pts, d, ships }) => {
            const id = v.road.id, hot = hover === '$' + id, c = ROAD_COLOUR[v.state], w = (known ? 2.8 * z : 2.1) + (hot ? 1.2 * z : 0);
            const [a, b] = [pts[0], pts[pts.length - 1]];
            return (
              <g key={id} class={`map-road ${v.state}`} data-road={id}>
                <path d={d} fill="none" stroke="#f7f0de" stroke-width={w + 2.6 * z} stroke-linecap="round" stroke-linejoin="round" opacity=".85" />
                <path d={d} fill="none" stroke={c} stroke-width={w} stroke-linecap="round" stroke-linejoin="round" stroke-dasharray={v.road.sea ? (east ? '4 2.5' : known ? '8 5' : '6 4') : undefined} opacity={v.state === 'winter' ? 0.75 : 0.95} />
                {[a, b].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={known ? 3.6 * z : 2.8} fill="#f7f0de" stroke={c} stroke-width={1.6 * z} />)}
                {ships.map((sh) => (
                  <g key={sh.key} transform={`translate(${sh.at[0].toFixed(1)},${sh.at[1].toFixed(1)}) scale(${known ? 1.35 * z : 1.05})`} class="map-ship">
                    {v.road.sea ? <><path d={SHIP_D.hull} fill="#2b1d14" /><path d={SHIP_D.sail} fill="#f7f0de" stroke="#2b1d14" stroke-width="1" stroke-linejoin="round" /></> : <><circle r="4.2" fill="#f7f0de" stroke="#2b1d14" stroke-width="1.2" /><circle r="1.8" fill="#2b1d14" /></>}
                  </g>
                ))}
                <path d={d} fill="none" stroke="transparent" stroke-width={14 * z} pointer-events="stroke" onMouseEnter={() => setHover('$' + id)} onClick={() => v.peoples[0] && onSelect?.(v.peoples[0])} />
              </g>
            );
          })}
          {roads.map(({ v, d, labelD, off, label, named }) => named && (
            <g key={v.road.id}>
              <path id={`road-${frame}-${v.road.id}`} d={labelD ?? d} fill="none" stroke="none" />
              <text class={`map-road-name ${v.state}`} dy={-5 * z} {...halo}><textPath href={`#road-${frame}-${v.road.id}`} startOffset={`${(off * 100).toFixed(0)}%`} text-anchor="middle">{label}</textPath></text>
            </g>
          ))}
          {bondLines.map((b) => <path key={b.key} d={b.d} fill="none" stroke="#b8892d" stroke-width={(known ? 1.8 : 1.3) * z} stroke-dasharray={`${0.1 * z} ${(known ? 5 : 4) * z}`} stroke-linecap="round" opacity=".9" pointer-events="none" />)}
          {/* the wars, beneath every name */}
          {warArcs.map((a) => <path key={a.key} d={a.d} class={`map-warline${a.rome ? ' rome' : ''}${a.fresh ? ' new' : ''}`} fill="none" />)}
          {warArcs.map((a) => (
            <g key={a.key} transform={`translate(${a.mx.toFixed(1)},${a.my.toFixed(1)}) scale(${known ? 1.35 * z : 1})`} class={`map-warmark${a.rome ? ' rome' : ''}`} pointer-events="all" data-war={a.key}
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
                <circle cx={c.x} cy={c.y} r={5.2 * z} fill="#f7f0de" stroke="#2b1d14" stroke-width={1.4 * z} />
                <circle cx={c.x} cy={c.y} r={2.4 * z} fill={POWERS[c.id][1]} />
                {at && <text x={at.x} y={at.y} text-anchor={at.a} class="map-cap-name" {...halo}>{c.name}</text>}
              </g>
            );
          })}
          {/* your guest-friends: a gold house at his town */}
          {friends.map((f) => (
            <g key={'f' + f.id} class="map-friend" pointer-events="all" onClick={() => onSelect?.(f.id)} onMouseEnter={() => setHover('&' + f.id)}>
              <title>{f.who}, your guest-friend, at {f.town}</title>
              <path d={HOUSE_D} transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) scale(${f.k.toFixed(2)})`} fill="#c9a227" stroke="#2b1d14" stroke-width={(1.4 * z / f.k).toFixed(2)} />
              {f.at && <text x={f.at[0]} y={f.at[1]} text-anchor={f.at[2]} class="map-friend-name" {...halo}>{f.who}</text>}
            </g>
          ))}
          {romanLands.map((l) => <text key={l.id} x={l.x} y={l.y} text-anchor="middle" class="map-region-name" {...halo}>{l.name}</text>)}
          {rangeNames.map((g) => <text key={g.name} x={g.x} y={g.y} text-anchor="middle" class="map-range" {...halo}>{g.name}</text>)}
          {/* the names of foreign powers, once each */}
          {powerLabels.map((l) => l && <text key={l.o} x={l.x} y={l.y} text-anchor="middle" class={`map-power${l.o === selected ? ' sel' : ''}`} fill={POWERS[l.o][1]} {...halo}>{POWERS[l.o][0]}</text>)}
          {/* in the house view, the peoples your house last made peace with */}
          {view === 'regard' && powerLabels.map((l) => {
            const p = l && peaceOf(s, l.o);
            if (!l || !p) return null;
            return <text key={'peace' + l.o} x={l.x} y={l.y + LS.power * 0.95} text-anchor="middle" class="map-peace" {...halo}><title>{p.kind === 'easy' ? 'Easy terms' : 'Hard terms'}, {p.mine ? 'your own peace' : `granted by ${p.by}`}, in {yearLabel(p.year)}</title>{p.kind === 'easy' ? 'your peace' : 'your hard peace'}, {yearLabel(p.year)}</text>;
          })}
          {/* Roman provinces */}
          {provLabels.map((l) => {
            if (!l) return null;
            const { r, war, x, y, name, sub } = l;
            const ps = s.provinces?.[r.id];
            return (
              <g key={r.id}>
                <text x={x} y={y} text-anchor="middle" class="map-label" {...halo}>{name}{ps?.patron ? ' ★' : ''}</text>
                {sub && <text x={x} y={y + 14 * z} text-anchor="middle" class={`map-sub${war ? ' war' : ''}`} {...halo}>{sub}</text>}
                {(ps?.works.length ?? 0) > 0 && <text x={x} y={y + (sub ? 27 : 13) * z} text-anchor="middle" class="map-works" {...halo}>{'▪'.repeat(Math.min(5, ps!.works.length))}</text>}
                {view === 'regard' && (ps?.battles?.length ?? 0) > 0 && (() => {
                  const bs = ps!.battles!.slice(-4);
                  const by = y + ((sub ? 27 : 13) + ((ps?.works.length ?? 0) > 0 ? 12 : 0) + 8) * z;
                  return bs.map((b, i) => {
                    const bx = x + (i - (bs.length - 1) / 2) * 18 * z;
                    return (
                      <g key={i} class="map-battle" transform={`translate(${bx.toFixed(1)} ${by.toFixed(1)}) scale(${(0.8 * z).toFixed(2)})`} onMouseEnter={() => setHover('^' + r.id + '|' + (ps!.battles!.length - bs.length + i))}>
                        <title>{b.won ? 'Victory over' : 'Defeat by'} {b.enemy}, {yearLabel(b.year)}</title>
                        <circle r="8.5" fill={b.won ? '#e8c860' : '#d9cdb8'} stroke={b.won ? '#7a5a1a' : '#8c1c13'} stroke-width="1.4" />
                        <path d={SWORDS_D} fill="none" stroke={b.won ? '#2b1d14' : '#8c1c13'} stroke-width="1.7" stroke-linecap="round" />
                      </g>
                    );
                  });
                })()}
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
          <circle cx={rx} cy={ry} r={3.5 * z} fill="#2b1d14" />
          <text x={rx + 6 * z} y={ry + 13 * z} class="map-rome" {...halo}>Roma</text>
          {(() => (
            <g transform={`translate(${px.toFixed(1)},${py.toFixed(1)}) scale(${z})`} class="map-pin">
              <title>You are here</title>
              <path d="M0 0 L-6 -13 A7 7 0 1 1 6 -13 Z" fill="#b8892d" stroke="#2b1d14" stroke-width="1.2" />
              <circle cy="-15" r="2.6" fill="#2b1d14" />
            </g>
          ))()}
        </g>
        {known && (
          <g pointer-events="none" class="map-frame">
            {/* a thin double frame, and the cartouche with the year over the empty Sahara */}
            <rect x={box.x + 3 * z} y={box.y + 3 * z} width={box.w - 6 * z} height={box.h - 6 * z} fill="none" stroke="#7a5a1a" stroke-width={2.6 * z} />
            <rect x={box.x + 9 * z} y={box.y + 9 * z} width={box.w - 18 * z} height={box.h - 18 * z} fill="none" stroke="#7a5a1a" stroke-width={z} opacity=".8" />
            {/* a compass rose out in the Ocean, west of Armorica, like the province maps'; in the East, over the Syrian desert */}
            <g transform={`translate(${(east ? project(32.4, 33.1) : project(-8.4, 49.2)).map((v) => v.toFixed(1)).join(',')}) scale(${1.3 * z})`}>
              <circle r="22" fill="#f7efdc" stroke="#6b4a2a" /><circle r="17" fill="none" stroke="#b8892d" stroke-width=".7" />
              <path d="M0 -19L5 0L0 19L-5 0Z" fill="#6b4a2a" /><path d="M0 -19L5 0H-5Z" fill="#8c1c13" /><path d="M-19 0L0 -3.5L19 0L0 3.5Z" fill="#6b4a2a" opacity=".55" />
              <text y="-26" text-anchor="middle" class="map-compass-n">N</text>
            </g>
            <g transform={`translate(${(box.x + 30 * z).toFixed(1)},${(box.y + box.h - 100 * z).toFixed(1)}) scale(${z})`} class="map-cartouche">
              <rect width="262" height="70" rx="4" fill="#f8f1df" stroke="#7a5a1a" stroke-width="2.2" />
              <rect x="5" y="5" width="252" height="60" rx="2" fill="none" stroke="#b8892d" stroke-width="1" />
              <text x="131" y="33" text-anchor="middle" class="map-cartouche-title">{east ? 'ORIENS' : 'ORBIS TERRARUM'}</text>
              <path d="M40 46 H98 M164 46 H222" stroke="#b8892d" stroke-width="1" />
              <text x="131" y="52" text-anchor="middle" class="map-cartouche-year">{yearLabel(year)}</text>
            </g>
          </g>
        )}
      </svg>
      <div class="map-info small">
        {hover?.startsWith('$') ? <RoadInfo s={s} id={hover.slice(1)} click={!!onSelect} /> : hover?.startsWith('!') ? <WarInfo s={s} k={hover.slice(1)} click={!!onSelect} /> : hover?.startsWith('#') ? <CapitalInfo s={s} id={hover.slice(1)} /> : hover?.startsWith('@') ? <PointerInfo s={s} id={hover.slice(1)} /> : hover?.startsWith('&') ? <FriendInfo s={s} id={hover.slice(1)} click={!!onSelect} /> : hover?.startsWith('^') ? <BattleInfo s={s} k={hover.slice(1)} /> : hr ? <RegionInfo s={s} r={hr} known={known} /> : (
          view === 'trade' ? <span class="muted">{roadsLine(roads.map((r) => r.v.state))}</span> : view === 'regard' ? <span class="muted">{houseLine(s)}</span> : <span class="muted">
            {s.world.wars.length ? `${s.world.wars.length} war${s.world.wars.length > 1 ? 's' : ''} raging. ` : 'The provinces are at peace. '}
            {(s.foreignWars?.length ?? 0) > 0 ? `${s.foreignWars!.length} war${s.foreignWars!.length > 1 ? 's' : ''} between the peoples beyond the frontier. ` : ''}
            {cmd ? `You command in ${provinceNameIn(cmd.province, year)}. ` : here.prov ? `You are in ${provinceNameIn(here.prov, year)}. ` : 'You are in Rome. '}Hover over a land for details; click a province to open its map{onSelect ? ', or a foreign land to read of its people' : ''}.
          </span>
        )}
      </div>
      {!compact && (
        <div class="map-legend small muted">
          <span><i class="sw" style={{ background: 'rgba(140,28,19,.25)' }} /> Roman province</span>
          <span><i class="sw dashed" style={{ background: 'rgba(140,28,19,.12)' }} /> Roman, no governorship</span>
          <span><i class="sw" style={{ background: 'rgba(217,169,58,.62)' }} /> your command</span>
          <span><i class="sw hatch" /> at war</span>
          {view === 'trade' && (['open', 'uneasy', 'war', 'winter'] as const).map((k) => <span key={k}><svg class="pin-ico" viewBox="0 -4 26 8" width="24" height="8"><path d="M2 0H24" stroke={ROAD_COLOUR[k]} stroke-width="2.6" stroke-linecap="round" /></svg> {ROAD_STATE_WORD[k].toLowerCase()}</span>)}
          {view === 'trade' && <span><svg class="pin-ico" viewBox="0 -4 26 8" width="24" height="8"><path d="M2 0H24" stroke="#5b4636" stroke-width="2.2" stroke-dasharray="5 3" /></svg> by sea (closed November to March)</span>}
          {roads.some((r) => r.ships.length) && <span><svg class="pin-ico" viewBox="-8 -12 16 15" width="14" height="13"><path d={SHIP_D.hull} fill="#2b1d14" /><path d={SHIP_D.sail} fill="#f7f0de" stroke="#2b1d14" stroke-width="1" /></svg> your cargo, where it is now</span>}
          {warArcs.length > 0 && <span><svg class="pin-ico" viewBox="-9 -9 18 18" width="13" height="13"><circle r="8.5" fill="#f7f0de" stroke="#8c1c13" stroke-width="1.2" /><path d={SWORDS_D} fill="none" stroke="#8c1c13" stroke-width="1.7" stroke-linecap="round" /></svg> a war, from one side's name to the other's</span>}
          {bondLines.length > 0 && <span><svg class="pin-ico" viewBox="0 -4 26 8" width="24" height="8"><path d="M3 0H23" stroke="#b8892d" stroke-width="2.2" stroke-dasharray="0.1 4.5" stroke-linecap="round" /></svg> kin or allies</span>}
          {view === 'regard' && <span><i class="sw" style={{ background: 'none', border: '2px solid #b8892d' }} /> governed by your house</span>}
          {view === 'regard' && <span><svg class="pin-ico" viewBox="-9 -9 18 18" width="12" height="12"><circle r="8.5" fill="#e8c860" stroke="#7a5a1a" stroke-width="1.4" /><path d={SWORDS_D} fill="none" stroke="#2b1d14" stroke-width="1.7" stroke-linecap="round" /></svg> a battle you won · <svg class="pin-ico" viewBox="-9 -9 18 18" width="12" height="12"><circle r="8.5" fill="#d9cdb8" stroke="#8c1c13" stroke-width="1.4" /><path d={SWORDS_D} fill="none" stroke="#8c1c13" stroke-width="1.7" stroke-linecap="round" /></svg> lost</span>}
          {friends.length > 0 && <span><svg class="pin-ico" viewBox="-6 -9 12 10" width="11" height="10"><path d={HOUSE_D} fill="#c9a227" stroke="#2b1d14" stroke-width="1.1" /></svg> your guest-friend's house</span>}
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
    return <><b>A war beyond the frontier</b> · {foreignWarSummary(w, s)} Rome is no party to it.{click ? <span class="muted"> Click the swords to read of one side.</span> : null}</>;
  }
  const w = s.world.wars.find((x) => x.id === id);
  const p = w ? warPower(s, w) : undefined;
  if (!w || !p) return null;
  return <><b>{w.name}</b> · Rome's war with {POWER_DEFS[p]?.people ?? POWERS[p]?.[0]} in {provinceNameIn(w.province, s.year)} (severity {w.severity}, progress {Math.min(100, Math.round(w.progress))}/100){click ? <span class="muted"> · click the swords to read of them</span> : null}</>;
}

function PointerInfo({ s, id }: { s: GameState; id: string }) {
  const def = POWER_DEFS[id];
  return <><b>{def?.name ?? POWERS[id]?.[0]}</b> · beyond the edge of this map, past {s.year >= 224 ? 'Persia' : 'Parthia'} and across the Erythraean Sea<RulerBit s={s} owner={id} />{def ? ' · click to read of its people' : ''}</>;
}

function FriendInfo({ s, id, click }: { s: GameState; id: string; click: boolean }) {
  const who = s.foreign?.[id]?.friend;
  const d = POWER_DEFS[id];
  if (!who || !d) return null;
  const old = inheritedTie(s)?.power === id;
  return <><b>{who}</b> · your guest-friend, at {hostTown(id, who)} among {d.people}{old ? ', an old tie of your house' : ''}: his door is open to you, and he writes when there is news{click ? <span class="muted"> · click to read of his people</span> : null}</>;
}

function BattleInfo({ s, k }: { s: GameState; k: string }) {
  const [id, i] = k.split('|');
  const b = s.provinces?.[id]?.battles?.[Number(i)];
  if (!b) return null;
  return <><b>{b.won ? 'Victory' : 'Defeat'}</b> · {b.won ? 'over' : 'by'} {b.enemy} in {provinceNameIn(id, b.year)}, {yearLabel(b.year)}: {b.won ? 'a battle you won in command' : 'a battle you lost in command'}</>;
}

/** The "Your house" view's line when nothing is hovered: what your house has done in the provinces. */
function houseLine(s: GameState): string {
  const ps = Object.entries(s.provinces ?? {}).filter(([id]) => PROVINCES[id]);
  const and = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '');
  const gov = ps.filter(([, p]) => p.governed.length).sort((a, b) => Math.min(...a[1].governed) - Math.min(...b[1].governed)).map(([id, p]) => `${provinceNameIn(id, s.year)} (${yearsText(p.governed)})`);
  const battles = ps.flatMap(([, p]) => p.battles ?? []);
  const works = ps.reduce((n, [, p]) => n + p.works.length, 0);
  const patron = ps.filter(([, p]) => p.patron).map(([id]) => provinceNameIn(id, s.year));
  const deeds = [gov.length ? `governed ${and(gov)}` : '', works ? `built ${works} work${works > 1 ? 's' : ''}` : '', patron.length ? `is patron of ${and(patron)}` : ''].filter(Boolean);
  const house = deeds.length ? `Your house has ${and(deeds)}` : 'Your house has governed no province yet';
  const fought = battles.length ? `; you fought ${battles.length} battle${battles.length > 1 ? 's' : ''} in command and won ${battles.filter((b) => b.won).length}` : '';
  return `${house}${fought}. The colour is each province's regard for your house; gold edges mark the lands your house governed.`;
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
      <b>{provinceNameIn(h.id, s.year)}</b> · {h.theatre ? 'the heart of Rome' : `Roman since ${yearLabel(h.from)}`} · governed from {CAPITALS[h.id]?.[0] ?? '—'} · {s.era === 'principate' ? (provinceKind(s, h.id) === 'senatorial' ? 'senatorial province (proconsul by lot)' : 'imperial province (the Princeps\' legate)') : h.consular ? 'consular command' : 'praetorian command'}
      {war ? <> · <span class="bad">at war with {war.name}</span> (severity {war.severity}, progress {Math.min(100, Math.round(war.progress))}/100){war.hist ? <div>{warStory(war)}</div> : null}</> : <span class="muted"> · at peace</span>}
      {cmd?.province === h.id && <> · <b>your command</b> ({cmd.legions} legions, loyalty {Math.round(cmd.loyalty)})</>}
      {!h.theatre && <div>{prosperityWord(ps.prosperity)} (prosperity {Math.round(ps.prosperity)}) · unrest {Math.round(ps.unrest)} · tax-farmers {Math.round(ps.publicani)} · regard for your house {Math.round(ps.rep)}{ps.patron ? ' · ★ you are its patron' : ''}</div>}
      {ps.works.length > 0 && <div>Works: {ps.works.map((w) => w.name).join(', ')}</div>}
      {(ps.governed.length > 0 || (ps.battles?.length ?? 0) > 0) && <div>{ps.governed.length > 0 ? `Your house governed it in ${yearsText(ps.governed)}.` : ''}{(ps.battles?.length ?? 0) > 0 ? ` Your battles here: ${ps.battles!.map((b) => `${b.won ? 'won' : 'lost'} against ${b.enemy}, ${yearLabel(b.year)}`).join('; ')}.` : ''}</div>}
      {gov && <div>Governor: {shortName(gov)}{s.player.staffPost?.governorId === gov.id ? ' — you serve on his staff' : ''}</div>}
    </>
  );
}

/** The Trade view's line when nothing is hovered: how many roads run, and in what state. */
function roadsLine(states: RoadState[]): string {
  const n = (k: RoadState) => states.filter((x) => x === k).length;
  const parts = [`${n('open')} open`, n('uneasy') ? `${n('uneasy')} uneasy` : '', n('war') ? `${n('war')} shut by war` : '', n('winter') ? `${n('winter')} closed for the winter` : ''].filter(Boolean);
  return `${states.length} trade roads: ${parts.join(', ')}. Hover over a road for what it carries, who holds its way, and how a venture along it would fare.`;
}

/** A trade road, hovered: what it carries, its state and why, the venture along it with its odds, and your cargoes on it. */
function RoadInfo({ s, id, click }: { s: GameState; id: string; click: boolean }) {
  const v = tradeRoads(s).find((x) => x.road.id === id);
  if (!v) return null;
  const r = v.road;
  const kind = r.venture && VENTURES[r.venture] && ventureAvailable(s, r.venture) ? r.venture : undefined;
  const ven = kind ? VENTURES[kind] : undefined;
  const note = kind ? routeNote(s, kind) : '';
  const mine = (s.player.ventures ?? []).filter((x) => x.kind === r.venture);
  return (
    <>
      <b>{r.name}</b> · {v.desc}. <span class={v.state === 'open' ? 'good' : v.state === 'war' ? 'bad' : undefined}>{ROAD_STATE_WORD[v.state]}</span>: {v.why}.
      {ven && <div>A venture along it, {ven.name}: a stake of {fmtMoney(ven.stake)} for {ven.months} months, {Math.round(ventureOdds(s, kind!) * 100)}% to come home{note ? ` (${note})` : ''}. Finance one under Actions → Trade &amp; Business.</div>}
      {mine.map((x, i) => { const left = ventureLeft(s, x.due); return <div key={i}>Your cargo: {carrier(x)}{x.partner ? `, with ${x.partner}` : ''}, {left ? `due in ${left} month${left > 1 ? 's' : ''}` : 'due home'}.</div>; })}
      {click && v.peoples.length > 0 && <span class="muted"> Click the road to read of {POWER_DEFS[v.peoples[0]].people}.</span>}
    </>
  );
}
