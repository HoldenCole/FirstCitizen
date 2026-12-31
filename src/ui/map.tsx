import type { ComponentChildren } from 'preact';
import { coins } from './coins';
import { overWord } from './pointing';
import { yearLabel } from '../engine/util';
import { imperialNames, taxFarmers } from '../engine/factionNames';
import { provinceKind } from '../engine/imperial';
import { warStory } from './province';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameState, LogEntry } from '../engine/types';
import { KNOWN_VIEW, LAKES_PATH, LAND_PATH, MAP_H, MAP_W, RIVERS, project } from '../data/mapPath';
import { PROVINCES, ROME_LONLAT, isRomanIn, provinceMapName, provinceNameIn } from '../data/world';
import { POINTERS, POWERS, POWER_HOME, POWER_HOME_WIDE, REGIONS, ROADS, SEAS, capitalIn, courtCities, type MapRegion } from '../data/mapRegions';
import { gallicEmperor, holderNow, lostForGood, westHolder, westKing, westTroubles } from '../engine/galliae';
import { HOLDERS, LOST_LINE, WEST_LANDS } from '../data/occidens';
import { civilTitle } from '../data/imperium';
import { POWER_DEFS, atSeat, nameIn, powerExists, rulerIn, seatIn, type PowerDef } from '../data/powers';
import { RANGES } from '../data/mapRelief';
import { atWarWithRome, foreignView, rulerNow, warEnemies, warPower } from '../engine/foreignState';
import { refugeSummary, refugeYears } from '../engine/abroad';
import { edgeSummary } from '../engine/extremaOrbis';
import { foreignWarSummary } from '../engine/foreignWars';
import { BONDS, type BondDef } from '../data/alliances';
import { bondInForce } from '../engine/foreignBonds';
import { houseInBond } from '../engine/nuptiaeRegum';
import { landPaths, linesOf, HOUSE_D, SHIP_D, SWORDS_D, pointAlong, smoothPath, warArc } from './mapGeom';
import { ROAD_STATE_WORD, tradeRoads, type RoadState } from '../engine/tradeRoads';
import { carrier, routeNote, ventureAvailable, ventureLeft, ventureOdds } from '../engine/commerce';
import { VENTURES } from '../data/trades';
import { governorOf, provState, prosperityWord } from '../engine/provstate';
import { shortName } from '../engine/util';
import { store } from './store';
import { hostTown } from '../engine/hospites';
import { inheritedTie } from '../engine/tieAbroad';
import { peaceOf } from '../engine/foreign';
import type { Exterus } from '../engine/types';
import { bareName, deathWords, exteriOf, isHouseFriend, isWoman } from '../engine/exteri';
import { roleShort, standingLine } from '../engine/amiciExteri';
import { houseRefuges, type Refuge } from '../engine/abroadState';
import { knownToRome } from '../data/firstContact';
import { RIVALRIES } from '../data/rivalries';
import { HIST_WARS } from '../data/histwars';
import { truceYears } from '../engine/histwars';
import { underEmperors } from '../engine/military'; // the wars on the map under the emperors are history's (R500)
import { newsKeys } from './newsKeys'; // which power a line or a battle speaks of (R515)
import { LIFE_ORDER, friendAt, friendsOf, goneLine, lifeBounds, lifeLines, lifeOf, lifeSummary, lifeYear, placeYears, roofLine, spanYears, whereIn, type Life, type LifeFriend, type LifeKind, type LifePlace } from '../engine/iterVitae';
import { foreignWarRecorded, romeWarRecorded, warRecordWords } from '../engine/warRecord'; // history's wars or this game's (R510)
import { addYears, yearsBetween } from '../engine/util';
import { TEMPERS, TEMPER_ALPHA, TEMPER_COLOUR, TEMPER_WORD, clientOfRome, temperLine, temperOf, temperSummary, warsSummary, warPlace } from './mapTemper';
import { WanderInfo, WanderLegend, WanderRoads, wanderLayout } from './mapWander'; // the wandering peoples' roads (R475)
import { placeLine, placeOf } from '../engine/place'; // where he is now, for the pin and its hover (R483)
import { AgentInfo, AgentLegend, AgentMarks, AgentRoads, agentLayout } from './mapAgents'; // the house's men abroad (R494)
import { RaiderSeaNames, RaidLegend, RaidMarks, RaidPattern, RaiderSeas, raidMarkLine, seaLayout, seaLine } from './mapSeas'; // the raiders' seas (R496)
import { GodLegend, GodMarks, GodRoads, godRoadLine, godsLayout, godsSummary, sacrumLine } from './mapGods'; // the gods of the known world (R497)
import { CursusLegend, JourneyRoads, LetterDays, LetterRoute, journeyLayout, letterLayout, letterWords } from './mapCursus'; // the living map (R507)
import { friendWhere, journeyLine, letterFrom, placeEnd, type End } from '../engine/cursus';

export type MapView = 'wars' | 'temper' | 'prosperity' | 'unrest' | 'regard' | 'life' | 'trade' | 'gods';
type View = MapView;
const VIEWS: { id: View; name: string }[] = [{ id: 'wars', name: 'Wars' }, { id: 'temper', name: 'Friends and foes' }, { id: 'prosperity', name: 'Prosperity' }, { id: 'unrest', name: 'Unrest' }, { id: 'regard', name: 'Your house' }, { id: 'life', name: 'Your life' }, { id: 'trade', name: 'Trade' }, { id: 'gods', name: 'Gods' }];
/** a trade road's colour by its state (engine/tradeRoads.ts) */
const ROAD_COLOUR: Record<RoadState, string> = { open: '#3f7a3a', uneasy: '#a8791f', war: '#8c1c13', winter: '#857b6c' };
/** A bond's colour on the Wars view: gold for kin (a royal marriage, a shared dynasty), violet for sworn allies, apart
 *  from the red of the wars, the brown of the roads and the blue of the rivers. */
const BOND_COLOUR: Record<BondDef['kind'], string> = { kin: '#a8740f', ally: '#5b3a8c' };
/** A bond's knot: a small diamond of half-width r about (x, y). */
const knotD = (x: number, y: number, r: number): string => `M${x.toFixed(1)} ${(y - r).toFixed(1)}L${(x + r).toFixed(1)} ${y.toFixed(1)}L${x.toFixed(1)} ${(y + r).toFixed(1)}L${(x - r).toFixed(1)} ${y.toFixed(1)}Z`;
/** A bond's name, for its hover line and its tooltip: "Kin: the Parthians and the Armenians", "Sworn allies: the Dacians
 *  and the Sarmatians", "In touch: the Dacians and the Parthians" for a contact that binds nothing (by people, so
 *  "the Iberians of the Caucasus and the Albanians" reads plainly). */
export const bondName = (b: BondDef): string => `${b.binds === 'none' ? 'In touch' : b.kind === 'kin' ? 'Kin' : 'Sworn allies'}: ${POWER_DEFS[b.a]?.people ?? b.a} and ${POWER_DEFS[b.b]?.people ?? b.b}`;
/** A whole number for the reader, with a true minus sign: "−2", not "-2". */
const minus = (n: number): string => (n < 0 ? `\u2212${-n}` : `${n}`);
/** 0 = bad (red) … 1 = good (green), as an rgba fill */
function ramp(v: number, a: number): string {
  const t = Math.max(0, Math.min(1, v));
  const [x, y, u] = t < 0.5 ? [[179, 38, 30], [217, 169, 58], t * 2] : [[217, 169, 58], [63, 130, 50], (t - 0.5) * 2];
  const c = x.map((q, i) => Math.round(q + (y[i] - q) * (u as number)));
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}
/** a wash of colour as it shows on the map's own paper, for the squares of the key (the page behind them may be dark) */
const onPaper = (c: string): string => `linear-gradient(${c}, ${c}), #f4ecda`;
const rgba = (hex: string, a: number): string => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
/** The lands' outlines, their frontiers kept to the rivers and the crests that they run by (ui/mapGeom.ts). */
const PATHS = new Map(landPaths(REGIONS.map((r) => r.poly.map(([lo, la]) => project(lo, la))), RIVERS.flatMap((r) => linesOf(r.d)), RANGES.map((g) => g.crest.map(([lo, la]) => project(lo, la)))).map((d, i) => [REGIONS[i].id, d]));
/** each region's bounds in map units, to tell which lands a frame shows */
const BOUNDS = new Map(REGIONS.map((r) => { const pts = r.poly.map(([lo, la]) => project(lo, la)); const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); return [r.id, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]]; }));
/** The mountain ranges as small ridge marks along each crest (two staggered rows for the broad ones), one path for all. */
export const RELIEF_D = RANGES.map((g) => {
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
export type Box = [number, number, number, number];
function textBox(x: number, y: number, text: string, size: number, anchor: 'start' | 'middle' | 'end', k = 0.66): Box {
  const w = text.length * size * k;
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return [x0, y - size * 0.75, x0 + w, y + size * 0.2];
}
export const overlaps = (a: Box, b: Box): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const overlapArea = (a: Box, b: Box): number => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
/** How sharply a line through the points bends under a name centred a fraction t of the way along it: the greatest
 *  turn at any of its points there, per unit of length about that point (the line is drawn smoothed, so a turn is spread
 *  over the stretches beside it). A name set off from a sharp bend has its letters crowd together on the inside of it or
 *  gape on the outside. */
export function bendUnder(pts: [number, number][], t: number, text: string, size: number): number {
  const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = lens.reduce((a, b) => a + b, 0);
  const w = text.length * size * 0.52, s0 = t * total - w / 2 - size, s1 = t * total + w / 2 + size;
  let d = 0, most = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    d += lens[i - 1];
    if (d <= s0 || d >= s1 || !lens[i - 1] || !lens[i]) continue;
    const a = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]), b = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
    most = Math.max(most, Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) / ((lens[i - 1] + lens[i]) / 2));
  }
  return most;
}
/** Whether the segment from a to b runs through the box (clipped against it, Liang and Barsky's way). */
function crosses(b: Box, a: [number, number], c: [number, number]): boolean {
  let t0 = 0, t1 = 1;
  const dx = c[0] - a[0], dy = c[1] - a[1];
  for (const [p, q] of [[-dx, a[0] - b[0]], [dx, b[2] - a[0]], [-dy, a[1] - b[1]], [dy, b[3] - a[1]]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const r = q / p;
    if (p < 0) { if (r > t1) return false; t0 = Math.max(t0, r); } else { if (r < t0) return false; t1 = Math.min(t1, r); }
  }
  return true;
}
/** Where a name written along a line through the points would lie, centred a fraction t of the way along it, its
 *  baseline `rise` units off the line on its upper side (on its lower side where `rise` is negative, the name's top
 *  then below the line), read from the first point to the last: a small box for each stretch of it. Null where the
 *  name would run past either end of the line. */
export function alongBoxes(pts: [number, number][], t: number, text: string, size: number, rise: number): Box[] | null {
  const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = lens.reduce((a, b) => a + b, 0);
  const w = text.length * size * 0.52;
  const s0 = t * total - w / 2;
  if (s0 < 0 || s0 + w > total) return null;
  const step = size * 0.6;
  const out: Box[] = [];
  for (let d = s0 + step / 2; d < s0 + w; d += step) {
    let left = d, i = 0;
    while (i < lens.length - 1 && left > lens[i]) { left -= lens[i]; i++; }
    const l = lens[i] || 1, dx = (pts[i + 1][0] - pts[i][0]) / l, dy = (pts[i + 1][1] - pts[i][1]) / l;
    // the letters' middle, off the line on their upper side (the line's direction turned to the left)
    const off = rise + size * 0.35;
    const cx = pts[i][0] + dx * left + dy * off, cy = pts[i][1] + dy * left - dx * off;
    out.push([cx - step / 2 - 0.5, cy - size * 0.42, cx + step / 2 + 0.5, cy + size * 0.42]);
  }
  return out;
}
const ROAD_PATHS = ROADS.map((r) => ({ ...r, d: r.pts.map(([lo, la], i) => { const [x, y] = project(lo, la); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }).join('') }));
/** The frames of the map: the Mediterranean (the Republic tab), the known world and the East (the World tab). */
/** 'wide' is the World page's own: Rome's world from the Ocean to Susa in the shape of a window, its names large enough to read where it stands whole */
export type MapFrame = 'mediterranean' | 'known' | 'east' | 'wide';
const WIDE_VIEW = (() => { const [x0, y0] = project(-11, 53.3), [x1, y1] = project(52.6, 28.4); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; })();
/** The East zoomed in (the World tab): Anatolia, the Levant and Mesopotamia, from the Aegean to the Zagros, where the
 *  client kings crowd together. Everything on it is drawn as on the known world, at half the size in map units. */
const EAST_VIEW = (() => { const [x0, y0] = project(21.5, 44.8), [x1, y1] = project(50.5, 28.6); return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; })();
/** A power's ruler with his title, as history (or the game) gives him this year. */
export function rulerLine(s: GameState, id: string): string | undefined {
  const def = POWER_DEFS[id];
  const name = rulerNow(s, id);
  if (!def || !name) return undefined;
  const r = rulerIn(def, s.year, s.month);
  const own = r && r.name === name ? r : undefined;
  const title = own?.title ?? def.title;
  return `${name}, ${own?.queen ? title.replace(/King/g, 'Queen').replace(/king/g, 'queen') : title}`;
}
const shortProv = (n: string): string => n.replace('Sardinia et Corsica', 'Sardinia').replace('Hispania ', 'Hisp. ');
/** Years as a reader writes them: "74 and 61 BC", "AD 98, 104 and 110", "60 BC and AD 2". */
export function yearsText(ys: number[]): string {
  const u = [...new Set(ys)].sort((a, b) => a - b);
  if (u.every((y) => y < 0)) { const n = u.map((y) => String(-y)); return `${n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0]} BC`; }
  if (u.every((y) => y > 0)) { const n = u.map(String); return `AD ${n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0]}`; }
  const n = u.map(yearLabel);
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0];
}
/** The house's record under a province's name: "governed 117 BC", "governed 127 and 117 BC"; past three terms the
 *  count and the last, so the line stays short ("governed 4 times, last 98 BC"; the hover gives every year). */
export function governedText(ys: number[]): string {
  const u = [...new Set(ys)].sort((a, b) => a - b);
  return u.length > 3 ? `governed ${u.length} times, last ${yearLabel(u[u.length - 1])}` : `governed ${yearsText(u)}`;
}
const and = (xs: string[]): string => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '');
/** Where a guest-friend's own town lies when it is not his court's capital (the towns engine/hospites.ts names):
 *  Bibracte on Mont Beuvray, Agedincum (Sens), Cabalaca (Qabala), Phasis (Poti), Pessinus (Ballıhisar). */
const TOWN_AT: Record<string, [number, number]> = { Bibracte: [4.04, 46.92], Agedincum: [3.28, 48.2], Cabalaca: [47.85, 40.98], Phasis: [41.67, 42.15], Pessinus: [31.58, 39.33] };
const HALO = { 'paint-order': 'stroke', stroke: 'rgba(244,236,218,.85)', 'stroke-width': 3.5, 'stroke-linejoin': 'round' } as const;

/** Where the player is now, as engine/place.ts placeOf has it (R483): a command, a staff post, a post of Caesar's or the
 *  ranks at the province's seat of the year, a king's court or a guest-friend's town, his school abroad, his exile, his
 *  captivity, his own town for a man of a home-town background; else Rome. `unmarked` when the save keeps no place the
 *  map can mark (an exile withdrawn where he pleased): the pin is then left off the map. */
function whereYouAre(s: GameState): { prov?: string; at: [number, number]; unmarked?: boolean } {
  const p = placeOf(s);
  return p.pin ? { prov: p.prov ?? p.pin.prov, at: [p.pin.lon, p.pin.lat] } : { at: ROME_LONLAT, unmarked: true };
}
/** The pin's hover and the line beneath the map: the line under the date (engine/place.ts placeLine), or "You are in
 *  Rome" (R483). */
export const pinLine = (s: GameState): string => placeLine(s) || 'You are in Rome';

/** The peaces your house made, oldest first, with whether that people has since left the map (sflags.peace_<power>,
 *  read through engine/foreign.ts peaceOf). */
export function housePeaces(s: GameState): { id: string; people: string; year: number; kind: 'easy' | 'hard'; by: string; mine: boolean; gone: boolean }[] {
  return Object.keys(s.sflags).filter((k) => k.startsWith('peace_')).map((k) => k.slice(6)).flatMap((id) => {
    const def = POWER_DEFS[id];
    const p = def ? peaceOf(s, id) : undefined;
    if (!def || !p) return [];
    return [{ id, people: def.people, ...p, gone: !powerExists(def, s.year) || !!s.foreign?.[id]?.gone }];
  }).sort((a, b) => a.year - b.year);
}
const peaceDeed = (p: ReturnType<typeof housePeaces>[number]): string =>
  `made peace with ${p.people} in ${yearLabel(p.year)} (${p.kind === 'easy' ? 'easy terms' : 'hard terms'}, ${p.mine ? 'your own' : `granted by ${p.by}`})${p.gone ? ', a people no longer' : ''}`;

/** What your house has done in a province, or with a people beyond the frontier, for the Your-house view's hover and
 *  its keyboard labels: the same record the gold edges, the battle marks, the peace labels and the record line draw on
 *  (governed, battles won and lost, works, patronage, peace made, a guest-friend, the old tie, an embassy there now).
 *  Each deed reads after "Your house": "governed it in 117 BC", "made peace with the Numidians in 105 BC (…)". */
export function houseDeeds(s: GameState, id: string): string[] {
  const out: string[] = [];
  const peaces = housePeaces(s);
  const ps = PROVINCES[id] ? s.provinces?.[id] : undefined;
  if (ps) {
    if (ps.governed.length) out.push(`governed it in ${yearsText(ps.governed)}`);
    const bs = ps.battles ?? [];
    const told = (xs: typeof bs) => xs.map((b) => `${b.enemy}, ${yearLabel(b.year)}`).join('; ');
    const won = bs.filter((b) => b.won), lost = bs.filter((b) => !b.won);
    if (won.length) out.push(`won ${won.length === 1 ? 'a battle' : `${won.length} battles`} here (${told(won)})`);
    if (lost.length) out.push(`lost ${lost.length === 1 ? 'a battle' : `${lost.length} battles`} here (${told(lost)})`);
    if (ps.works.length) out.push(`built ${and(ps.works.map((w) => w.name))}`);
    if (ps.patron) out.push('is its patron');
    // the peoples who held this land before Rome, if your house made peace with them (Pergamon in Asia)
    const held = new Set((REGIONS.find((r) => r.id === id)?.held ?? []).map(([o]) => o));
    for (const p of peaces) if (held.has(p.id)) out.push(peaceDeed(p));
  }
  const def = POWER_DEFS[id];
  if (def) {
    const p = peaces.find((q) => q.id === id);
    if (p) out.push(peaceDeed(p));
    const f = s.foreign?.[id];
    if (f?.friend) out.push(`has a guest-friend there, ${f.friend} of ${hostTown(id, f.friend, s.year)}`);
    if (inheritedTie(s)?.power === id) out.push('holds an old tie with their court, inherited with its name');
    if (s.sflags.abroadMission === id) out.push('has an embassy at their court now');
    const refuge = refugeYears(s, id);
    if (refuge.length) out.push(`took refuge at their court in exile in ${refuge.map((y) => yearLabel(y)).join(' and ')}`);
    // the battles you fought against them in the provinces, as the battle marks name the enemy (a name another power
    // of that year shares is neither's, and another power's longer name is struck out first: world.tsx newsKeys)
    const against = (enemy: string, year: number): boolean => {
      const { keys, longer } = newsKeys(def, year);
      const text = longer.reduce((t, x) => t.split(x).join(''), enemy);
      return keys.filter((k) => k.length > 3).some((k) => text.includes(k));
    };
    const fought = Object.entries(s.provinces ?? {}).flatMap(([pid, q]) => (q.battles ?? []).filter((b) => against(b.enemy, b.year)).map((b) => `${b.won ? 'won' : 'lost'} in ${provinceNameIn(pid, b.year)}, ${yearLabel(b.year)}`));
    if (fought.length) out.push(`fought them (${fought.join('; ')})`);
  }
  return out;
}

/** The "Your house" view's line when nothing is hovered: what your house has done in the provinces and beyond them,
 *  with every peace it made, a people that has since left the map included ("your peace with the Numidians, 105 BC,
 *  a people no longer"), and every refuge it took abroad in exile ("your refuge at the court of Orodes II of Parthia at
 *  Ctesiphon, 63–60 BC": engine/abroad.ts refugeSummary), and the edges of the world it stood at ("your house stood at
 *  the edges of the world: round the north of Britain in sight of Thule, AD 84": engine/extremaOrbis.ts edgeSummary). */
export function houseLine(s: GameState): string {
  const ps = Object.entries(s.provinces ?? {}).filter(([id]) => PROVINCES[id]);
  const gov = ps.filter(([, p]) => p.governed.length).sort((a, b) => Math.min(...a[1].governed) - Math.min(...b[1].governed)).map(([id, p]) => `${provinceNameIn(id, s.year)} (${yearsText(p.governed)})`);
  const battles = ps.flatMap(([, p]) => p.battles ?? []);
  const works = ps.reduce((n, [, p]) => n + p.works.length, 0);
  const patron = ps.filter(([, p]) => p.patron).map(([id]) => provinceNameIn(id, s.year));
  const deeds = [gov.length ? `governed ${and(gov)}` : '', works ? `built ${works} work${works > 1 ? 's' : ''}` : '', patron.length ? `is patron of ${and(patron)}` : ''].filter(Boolean);
  const house = deeds.length ? `Your house has ${and(deeds)}` : 'Your house has governed no province yet';
  const fought = battles.length ? `; you fought ${battles.length} battle${battles.length > 1 ? 's' : ''} in command and won ${battles.filter((b) => b.won).length}` : '';
  const peace = housePeaces(s).map((p) => `; your ${p.kind === 'hard' ? 'hard ' : ''}peace with ${p.people}, ${yearLabel(p.year)}${p.gone ? ', a people no longer' : ''}`).join('');
  const refuge = refugeSummary(s).map((r) => `; ${r}`).join('');
  const edges = edgeSummary(s).map((r) => `; ${r}`).join('');
  return `${house}${fought}${peace}${refuge}${edges}. The colour is each province's regard for your house; gold edges mark the lands your house governed.`;
}

/** The house's own lines for the strip, first in it: its old tie abroad while it holds (the court stands, is not at war
 *  with Rome, and still has the house's guest-friend or a good word for it), and every peace the house made this year.
 *  `story` is the line the chronicle wrote when the tie came to the house, which the strip then leaves out. */
export function houseYear(s: GameState, list: PowerDef[]): { def: PowerDef; text: string; tip: string; story?: (l: LogEntry) => boolean }[] {
  const out: { def: PowerDef; text: string; tip: string; story?: (l: LogEntry) => boolean }[] = [];
  const t = inheritedTie(s);
  const td = t ? list.find((d) => d.id === t.power) : undefined;
  const tf = td ? foreignView(s, td.id) : undefined;
  if (t && td && tf && !atWarWithRome(s, td.id) && (!!tf.friend || (tf.you ?? 0) > 0)) {
    const you = Math.round(tf.you ?? 0);
    const regard = `their regard for you ${you > 0 ? '+' : you < 0 ? '−' : ''}${Math.abs(you)}`;
    const text = tf.friend ? `The old tie: ${tf.friend} of ${hostTown(td.id, tf.friend, s.year)}, your guest-friend among ${td.people} (${regard})` : `The old tie: the court of ${td.name} remembers your name (${regard})`;
    const friend = tf.friend;
    out.push({ def: td, text, tip: `${text}. It came to you with the name of your house.`, story: friend ? (l) => l.text.includes(`your guest-friend: ${friend}`) : undefined });
  }
  for (const d of Object.values(POWER_DEFS)) {
    const p = peaceOf(s, d.id);
    if (!p || p.year !== s.year) continue;
    const text = `${p.kind === 'hard' ? 'A hard peace' : 'Peace'} with ${d.people}, ${yearLabel(p.year)}: ${p.kind === 'easy' ? 'easy terms, and they keep what is theirs' : 'hostages and tribute'} (${p.mine ? 'you made it' : `${p.by} made it`})`;
    out.push({ def: d, text, tip: text });
  }
  return out;
}

/** Where a sea's name is written: on its own water, moved in from an edge of the frame it would run over; null when the
 *  middle of that water is outside the frame, or a slanting name would be cut by its edge. */
export function seaSpot([x, y]: [number, number], rows: string[], fs: number, frame: { x: number; y: number; w: number; h: number }, turn = 0): [number, number] | null {
  const half = (Math.max(...rows.map((r) => r.length)) * fs * 0.72) / 2, m = fs * 0.9;
  const a = (turn * Math.PI) / 180, hx = turn ? Math.abs(Math.cos(a)) * half : 0, hy = turn ? Math.abs(Math.sin(a)) * half : 0;
  if (x - hx < frame.x || x + hx > frame.x + frame.w || y - hy < frame.y || y + hy > frame.y + frame.h) return null;
  if (turn) return [x, y];
  return [
    Math.max(frame.x + m + half, Math.min(frame.x + frame.w - m - half, x)),
    Math.max(frame.y + m + fs, Math.min(frame.y + frame.h - m - (rows.length - 1) * fs * 1.15, y)),
  ];
}

export interface SeaName { name: string; over: boolean; x: number; y: number; fs: number; rows: string[]; rotate?: number; boxes: Box[] }
/** The names of the seas, written last: each at the first place on its own water that is clear of every name and mark already on
 *  the map (`taken`), and left out where there is none; a closer map has room for it. */
export function seaNamesFor(known: boolean, z: number, box: { x: number; y: number; w: number; h: number }, taken: Box[]): SeaName[] {
  return SEAS.filter((sea) => known || !sea.wide).flatMap((sea) => {
    const fs = known ? Math.round(sea.size * 1.3 * z) : sea.size, rows = sea.stack ? sea.name.split(' ') : [sea.name];
    for (const place of [sea.at, ...(sea.also ?? [])]) {
      const at = seaSpot(project(...place), rows, fs, box, sea.rotate);
      if (!at) continue;
      const [x, y] = at, wide = (t: string) => t.length * (fs * 0.52 + 2);
      const a = ((sea.rotate ?? 0) * Math.PI) / 180, half = wide(sea.name) / 2;
      const boxes: Box[] = sea.rotate
        ? Array.from({ length: Math.ceil((2 * half) / fs) + 1 }, (_, i) => { const d = Math.min(half, -half + i * fs), cx = x + d * Math.cos(a) + fs * 0.3 * Math.sin(a), cy = y + d * Math.sin(a) - fs * 0.3 * Math.cos(a); return [cx - fs * 0.5, cy - fs * 0.5, cx + fs * 0.5, cy + fs * 0.5] as Box; })
        : rows.map((t, i): Box => [x - wide(t) / 2, y + i * fs * 1.15 - fs * 0.78, x + wide(t) / 2, y + i * fs * 1.15 + fs * 0.24]);
      if (boxes.some((b) => taken.some((q) => overlaps(q, b)))) continue;
      taken.push(...boxes);
      return [{ name: sea.name, over: !!sea.over, x, y, fs, rows, rotate: sea.rotate, boxes }];
    }
    return [];
  });
}
/** `over`: those written above the small islands of their own water; the rest lie under the land. */
const seaTexts = (seas: SeaName[], over: boolean, halo = {}) => seas.filter((q) => q.over === over).map(({ name, x, y, fs, rows, rotate }) => (
  <text key={name} text-anchor="middle" class="map-sea" font-size={fs} transform={rotate ? `rotate(${rotate} ${x.toFixed(1)} ${y.toFixed(1)})` : undefined} pointer-events="none" {...halo}>{rows.map((r, i) => <tspan key={r} x={x} y={y + i * fs * 1.15}>{r}</tspan>)}</text>
));

/** Where a guest-friend's house goes (the middle of its foot, for HOUSE_D drawn at scale k): standing on his own town,
 *  or beside his court's mark (a dot of radius r at cx, cy), first on the side away from the court's name (`side`:
 *  where that name is written), at the first spot that covers no name or mark already written (`taken`) and stays in
 *  the frame; if every spot is covered, the least covered one. A house never sits on a city's name while there is room. */
export function placeHouse(cx: number, cy: number, k: number, r: number, side: 'start' | 'end' | 'above' | 'below' | undefined, own: boolean, taken: Box[], frame: Box, name?: Box): [number, number] {
  const g = 1.2 * k; // the gap between the dot and the house
  const left: [number, number] = [cx - r - g - 4.5 * k, cy + 4 * k], right: [number, number] = [cx + r + g + 4.5 * k, cy + 4 * k];
  const above: [number, number] = [cx, cy - r - g], below: [number, number] = [cx, cy + r + g + 8 * k];
  const upL: [number, number] = [cx - r - 4.5 * k, cy - r * 0.6], upR: [number, number] = [cx + r + 4.5 * k, cy - r * 0.6];
  const dnL: [number, number] = [cx - r - 4.5 * k, cy + r * 0.6 + 8 * k], dnR: [number, number] = [cx + r + 4.5 * k, cy + r * 0.6 + 8 * k];
  // over or under the court's own name, when that name is written above or below its dot
  const overName: [number, number] | undefined = name && side === 'above' ? [cx, name[1] - g / 2] : name && side === 'below' ? [cx, name[3] + 8 * k + g / 2] : undefined;
  const ring: [number, number][] = own ? [[cx, cy], [cx, cy + 8 * k], left, right, above, below]
    : side === 'start' ? [left, upL, dnL, above, below, upR, dnR, right]
      : side === 'end' ? [right, upR, dnR, above, below, upL, dnL, left]
        : side === 'above' ? [below, ...(overName ? [overName] : []), dnL, dnR, left, right, upL, upR, above]
          : side === 'below' ? [above, ...(overName ? [overName] : []), upL, upR, left, right, dnL, dnR, below]
            : [upL, left, above, upR, right, below, dnL, dnR];
  // then the same ring a house-width further out
  const far = ring.map(([x, y]): [number, number] => [x + Math.sign(x - cx) * 9 * k, y + Math.sign(y - 4 * k - cy) * 8 * k]);
  const spots = [...ring, ...far];
  const boxOf = ([x, y]: [number, number]): Box => [x - 4.5 * k - 0.5, y - 8 * k - 0.5, x + 4.5 * k + 0.5, y + 0.5];
  const inFrame = (b: Box) => b[0] >= frame[0] && b[2] <= frame[2] && b[1] >= frame[1] && b[3] <= frame[3];
  const free = spots.find((p) => { const b = boxOf(p); return inFrame(b) && !taken.some((q) => overlaps(q, b)); });
  if (free) return free;
  const cost = (p: [number, number]) => { const b = boxOf(p); return taken.reduce((a, q) => a + overlapArea(q, b), 0) + (inFrame(b) ? 0 : 1e6); };
  return spots.reduce((best, p) => (cost(p) < cost(best) ? p : best), spots[0]);
}

/** Steps a province's name (with the lines beneath it) may take from its place, in name widths and line heights, to
 *  stand clear of a name already written: up, down, west, east, the corners, then further. */
const STEPS: [number, number][] = [[0, 0], [0, -1.15], [0, 1.15], [-0.3, 0], [0.3, 0], [-0.35, -1.15], [0.35, -1.15], [-0.35, 1.15], [0.35, 1.15], [0, -2.3], [0, 2.3], [-0.6, 0], [0.6, 0], [-0.6, -1.15], [0.6, -1.15], [-0.6, 1.15], [0.6, 1.15]];

/** The world as it stood in a year of the player's life, for the "Your life" view's slider (R463): the year moved back
 *  (data/mapRegions.ts ownerOf reads the borders of the year from it), Rome's wars and the wars beyond the frontier as
 *  they stood then (those burning now that had begun; the great wars of history the game opened, until their last
 *  battle fought, else their last dated one; the dated wars of data/rivalries.ts), the rulers as history gives them,
 *  and none of his present service. Kin and sworn allies follow the year by themselves (engine/foreignBonds.ts). Pure:
 *  a shallow copy, nothing in the save is written. This year, or a later one, is the state itself. */
export function asOf(s: GameState, y: number): GameState {
  if (y >= s.year) return s;
  // a great war broken off by its peace was not burning in its years of peace (R494: Dacia, autumn 102 to January 105)
  const atPeace = (id: string | undefined) => { const g = id ? truceYears(s, id) : undefined; return !!g && y >= g[0] && y <= g[1]; };
  const wars = s.world.wars.filter((w) => w.startedYear <= y && !atPeace(w.hist));
  for (const d of HIST_WARS) {
    const began = s.sflags[`hw_${d.id}`];
    const from = Number(began);
    if (!began || began === 'missed' || !Number.isFinite(from) || from > y || atPeace(d.id) || wars.some((w) => w.hist === d.id)) continue;
    const fought = d.chapters.filter((ch) => s.sflags[`hwc_${d.id}_${ch.id}`] !== undefined);
    const last = Math.max(from, ...(fought.length ? fought : d.chapters).map((ch) => ch.year ?? addYears(from, ch.at)));
    if (y <= last) wars.push({ id: `past_${d.id}`, name: d.name, province: d.province, enemyStrength: d.strength, startedYear: from, progress: 0, severity: d.severity, hist: d.id });
  }
  const foreignWars = (s.foreignWars ?? []).filter((w) => w.started <= y);
  for (const q of RIVALRIES) {
    for (const w of q.windows) {
      if (!w.dated || w.from > y || y > w.to || foreignWars.some((f) => f.id === q.id)) continue;
      const by = w.by ?? q.attacker ?? q.a;
      foreignWars.push({ id: q.id, by, on: by === q.a ? q.b : q.a, started: w.from, score: 0 });
    }
  }
  const foreign = Object.fromEntries(Object.entries(s.foreign ?? {}).map(([k, f]) => [k, { ...f, ruler: undefined, rulerUntil: undefined }]));
  // what Rome had not yet heard that year it did not know: a meeting told (fc_), a dated line heard (fn_), a friendship
  // (amicitia_), each kept with its year; a peace (peace_, "year|…") and a war followed under a power's name (fw_) likewise
  const later = (v: string | number | undefined) => Number(String(v).split('|')[0]) > y;
  const flags = Object.fromEntries(Object.entries(s.flags).filter(([k, v]) => !(/^(?:fc|fn|amicitia)_/.test(k) && later(v))));
  const sflags = Object.fromEntries(Object.entries(s.sflags).filter(([k, v]) => !((k.startsWith('peace_') && later(v)) || (k.startsWith('fw_') && !wars.some((w) => w.id === String(v).split('|')[0])))));
  return { ...s, year: y, month: 11, flags, sflags, world: { ...s.world, wars }, foreignWars, foreign, player: { ...s.player, command: undefined, staffPost: undefined, aide: undefined, soldier: undefined, post: undefined } };
}
/** A people's name on the map: the map's own for a people Rome knows, the people as traders name them for one it does
 *  not yet (data/firstContact.ts knownToRome), which the map writes dim, with "known by hearsay" beneath and no borders. */
const powerText = (s: GameState, o: string): string => (knownToRome(s, o) ? POWERS[o][0] : POWER_DEFS[o]?.people ?? POWERS[o][0]);
/** The colour of a life's mark by what he did there (the weightiest first: engine/iterVitae.ts LIFE_ORDER). */
export const LIFE_COLOUR: Record<LifeKind, string> = { born: '#2b1d14', governed: '#8c1c13', fought: '#8c1c13', served: '#b0662a', envoy: '#3f6a8c', comes: '#6a2c70', visited: '#2f7f7a', studied: '#3f7a3a', refuge: '#7a3b1d', exile: '#6b5a48', captive: '#4b3f63' };
const LIFE_WORD: Record<LifeKind, string> = { born: 'born', governed: 'governed', fought: 'fought', served: 'served', envoy: 'went as envoy', comes: 'rode with Caesar', visited: 'spent a season', studied: 'studied', refuge: 'found refuge', exile: 'lived in exile', captive: 'held prisoner' };
/** The legend's word for a kind of mark. A companion under the Republic rode in a general's company (R490), not with
 *  Caesar, as the life summary says (engine/iterVitae.ts lifeSummary). */
export function lifeWord(k: LifeKind, life: Life | undefined): string {
  if (k !== 'comes' || !life) return LIFE_WORD[k];
  const spans = life.places.flatMap((p) => p.spans.filter((x) => x.kind === 'comes'));
  const early = spans.some((x) => x.from < -49);
  const late = spans.some((x) => x.from >= -49);
  return early && late ? 'rode with a general, then with Caesar' : early ? 'rode with a general' : LIFE_WORD.comes;
}
/** The kind a place's mark stands for: the weightiest of what he did there. */
export const lifeKindOf = (p: LifePlace): LifeKind => LIFE_ORDER.find((k) => p.spans.some((x) => x.kind === k)) ?? 'born';
/** The words a life's mark writes small beside it: the years he went there ("61 BC, 55–54 BC"), "born 106 BC" for a
 *  birthplace and nothing else, and the town's name first where the map writes no name for it (a town, or a province
 *  whose name is not on the map). */
export function lifeMarkText(p: LifePlace, named: boolean): string {
  const onlyBorn = p.spans.every((x) => x.kind === 'born');
  const years = onlyBorn ? `born ${yearLabel(p.first)}` : placeYears(p);
  return named ? years : `${p.name}, ${years}`;
}

/** Everything the world map writes and where: the names of the powers (with the peace your house made under each in
 *  the Your-house view), the provinces with the lines beneath their names (each block stepped clear of the names
 *  already written, so neighbours such as Asia and Cilicia never run together), the wars, the trade roads and their
 *  names, the ranges, the capitals and the guest-friends' houses. Pure, so the tests can check that nothing is
 *  written over anything else. */
export function mapLayout(s0: GameState, frame: MapFrame, view: View, selected?: string, atYear?: number, letterKey?: string) {
  const known = frame !== 'mediterranean'; // the known world, or the East zoomed in from it
  const east = frame === 'east';
  const regard = view === 'regard';
  // R463: "Your life" draws the world of the year its slider shows (asOf), and the places of his life over it
  const life = view === 'life';
  const s = life && atYear !== undefined ? asOf(s0, atYear) : s0;
  const lifeRec: Life | undefined = life ? lifeOf(s0) : undefined;
  const wide = frame === 'wide';
  const z = east ? 0.5 : wide ? 0.9 : 1; // the East's marks and names, in map units, against the known world's
  const cmd = s.player.command;
  const year = s.year;
  const [rx, ry] = project(...ROME_LONLAT);
  const warIn = (id: string) => s.world.wars.find((w) => w.province === id);
  const staffProv = s.player.staffPost?.province ?? s.player.aide?.province ?? s.player.soldier?.province;
  // where he was in a past year the slider shows: the place of his life that held him then, else his birthplace (Rome);
  // this year, in every view, where he is now (engine/place.ts placeOf, R483), and the mark ringed as "now" is that
  // place's, so the pin, the ring and the line under the date agree (none is ringed while he is at home)
  const pastYear = year < s0.year;
  const nowPlace = pastYear ? undefined : placeOf(s0);
  const lifeAt = !lifeRec ? undefined : pastYear ? whereIn(s0, lifeRec, year) : nowPlace && !nowPlace.home && nowPlace.pin ? lifeRec.places.find((p) => p.key === nowPlace.pin!.key) : undefined;
  const lifeHome = lifeRec?.places.find((p) => p.spans.some((x) => x.kind === 'born'));
  const here: { prov?: string; at: [number, number]; unmarked?: boolean } = !pastYear ? whereYouAre(s0) : lifeAt ? { prov: lifeAt.prov, at: [lifeAt.lon, lifeAt.lat] } : { prov: lifeHome?.prov, at: lifeHome && lifeHome.key !== 'rome' ? [lifeHome.lon, lifeHome.lat] : ROME_LONLAT };
  const [px, py] = project(...here.at);
  const owners = REGIONS.map((r) => holderNow(s0, r, year));
  const powersShown = [...new Set(owners.filter((o): o is string => !!o && o !== 'rome'))];
  const labelAt = (r: MapRegion) => (frame === 'known' && r.wide) || r.label || (wide ? r.wide : undefined);
  const box = east ? EAST_VIEW : wide ? WIDE_VIEW : known ? KNOWN_VIEW : { x: 0, y: 0, w: MAP_W, h: MAP_H };
  const pointers = frame === 'known' ? POINTERS.filter((p) => POWERS[p.power]) : [];
  // the powers whose lands this frame shows, for the legend
  const inFrame = (id: string) => { const b = BOUNDS.get(id)!; return b[2] > box.x + 4 && b[0] < box.x + box.w - 4 && b[3] > box.y + 4 && b[1] < box.y + box.h - 4; };
  const legendPowers = powersShown.filter((o) => REGIONS.some((r, i) => owners[i] === o && inFrame(r.id)));
  // the names already written (foreign powers, Roman provinces), so a capital's name or a range's name can step aside
  const taken: Box[] = [];
  const LS = east ? { power: 9, label: 8, sub: 7, sub2: 6, peace: 7, road: 9 } : wide ? { power: 16, label: 14.4, sub: 12.6, sub2: 11.5, peace: 12, road: 15 } : known ? { power: 18, label: 16, sub: 14, sub2: 12, peace: 13, road: 19 } : { power: 11, label: 12.5, sub: 12, sub2: 10, peace: 10, road: 13.5 };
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
  // the marks of the chief towns stand where the towns stood: the names keep off them, and off Rome
  const seatMarks: Box[] = known ? Object.values(POWER_DEFS).filter((d) => powerExists(d, year) && POWERS[d.id] && knownToRome(s, d.id) && !/^the /.test(seatIn(d, year).name)).map((d) => { const seat = seatIn(d, year), [x, y] = project(seat.lon, seat.lat); return [x - 5.5 * z, y - 5.5 * z, x + 5.5 * z, y + 5.5 * z]; }) : [];
  seatMarks.push([rx - 5 * z, ry - 5 * z, rx + 5 * z, ry + 5 * z]);
  // the standard that marks where he is: on the wide map the names stand clear of it
  if (wide && !here.unmarked) seatMarks.push([px - 8 * z, py - 30 * z, px + 9 * z, py + 2 * z]);
  if (wide) seatMarks.push([box.x + 26 * z, box.y + box.h - 104 * z, box.x + 296 * z, box.y + box.h - 26 * z]);
  const powerBoxes: Box[] = [];
  const airy = (b: Box, m = 3 * z): Box => [b[0] - m, b[1] - m * 0.6, b[2] + m, b[3] + m * 0.6]; // a name with a little air round it
  // the steps a name may take from its place, in half-widths and heights of itself
  const steps = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9].flatMap((dx) => [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1, 2.8, -2.8].map((dy) => [dx, dy]));
  const powerLabels = powersShown.map((o) => {
    const homeId = (frame === 'known' && POWER_HOME_WIDE[o]) || POWER_HOME[o];
    const home = REGIONS.findIndex((q) => q.id === homeId);
    const r = home >= 0 && owners[home] === o ? REGIONS[home] : REGIONS.find((q, i) => owners[i] === o && labelAt(q)) ?? REGIONS.find((_, i) => owners[i] === o)!;
    const at = labelAt(r) ?? (PROVINCES[r.id] ? [PROVINCES[r.id].lon, PROVINCES[r.id].lat] as [number, number] : undefined);
    if (!at) return null;
    // R463: a people Rome has not dealt with is written by its people's name, dim, with "known by hearsay" beneath
    const hearsay = !knownToRome(s, o);
    const text = powerText(s, o);
    const size = o === selected ? LS.power + 2 : hearsay ? LS.power * 0.9 : LS.power;
    const boxOf = (x: number, y: number): Box => {
      const b = textBox(x, y, text, size, 'middle', 0.7);
      if (!hearsay) return b;
      const u = textBox(x, y + size * 0.95, 'known by hearsay', size * 0.7, 'middle', 0.6);
      return [Math.min(b[0], u[0]), b[1], Math.max(b[2], u[2]), u[3]];
    };
    const fit = fitIn(...project(...at), text.length * size * 0.7, size, BOUNDS.get(r.id));
    if (!fit) return null;
    // a name pushed in from the frame's edge may land on another people's: step it down or up, or leave it to the hover
    const wide = text.length * size * 0.35;
    const clear = ([x, y]: readonly [number, number], marks: Box[]): boolean => {
      const b = boxOf(x, y);
      const m = known ? 11 * z : 0; // clear of the double line of the frame
      return b[0] >= box.x + m && b[2] <= box.x + box.w - m && b[1] >= box.y + m && b[3] <= box.y + box.h - m && !powerBoxes.some((q) => overlaps(q, airy(b))) && !marks.some((q) => overlaps(q, b));
    };
    const spot = ([dx, dy]: number[]) => [fit[0] + dx * wide, fit[1] + dy * size] as const;
    const near = [...steps].sort((p, q) => Math.hypot(p[0] * wide, p[1] * size) - Math.hypot(q[0] * wide, q[1] * size)); // the nearest first
    const placed = near.map(spot).find((p) => clear(p, seatMarks))
      ?? [[0, 0], [0, 1.3], [0, -1.3], [0.6, 0], [0.6, 1.1], [0, 2.6], [1, 0.6]].map(spot).find((p) => clear(p, []));
    if (!placed) return null;
    const [x, y] = placed;
    const b = boxOf(x, y);
    powerBoxes.push(b);
    taken.push(b);
    return { o, x, y, text, hearsay, size };
  });
  // in the Your-house view, the peace your house made with each people the map names, under its name (or above it)
  const peaceLabels = regard ? powerLabels.map((l) => {
    const p = l ? peaceOf(s, l.o) : undefined;
    if (!l || !p) return null;
    const text = `${p.kind === 'easy' ? 'your peace' : 'your hard peace'}, ${yearLabel(p.year)}`;
    for (const dy of [LS.power * 0.95, -LS.power * 1.05]) {
      const b = textBox(l.x, l.y + dy, text, LS.peace, 'middle', 0.5);
      if (b[1] < box.y || b[3] > box.y + box.h || powerBoxes.some((q) => overlaps(q, b))) continue;
      powerBoxes.push(b);
      taken.push(b);
      return { o: l.o, x: l.x, y: l.y + dy, text, p };
    }
    return null;
  }).filter((l): l is NonNullable<typeof l> => !!l) : [];
  const provBoxes: Box[] = [];
  const provItems = REGIONS.map((r, i) => {
    const p = PROVINCES[r.id];
    if (!p || owners[i] !== 'rome') return null;
    const war = warIn(r.id);
    if (p.theatre && !war) return null;
    const named = provinceMapName(r.id, year);
    const post = cmd?.province === r.id ? 'your command' : staffProv === r.id ? 'you serve here' : undefined;
    if (!named && !war && !post) return null;
    const label = shortProv(named || p.name);
    const name = known ? label : label.toUpperCase();
    const w = name.length * LS.label * 0.72;
    const ps = s.provinces?.[r.id];
    // in the Your-house view the house's record wins: "governed …" stays under the name, your post drops to a smaller
    // second line and the war's name to the hover; in the other views the war's name, else your post
    const gov = regard ? ps?.governed ?? [] : [];
    // in the Your-life view the names stand alone, and his marks carry the years
    const sub = life ? undefined : regard ? (gov.length ? governedText(gov) : post) : war ? `⚔ ${war.name}` : post;
    const sub2 = regard && gov.length ? post : undefined;
    const allWorks = life ? 0 : Math.min(5, ps?.works.length ?? 0);
    const allBattles = regard ? (ps?.battles ?? []).slice(-4) : [];
    const first = (ps?.battles?.length ?? 0) - allBattles.length;
    // the lines beneath the name, as offsets from its baseline (in units of z): the record, your post, works, battles;
    // the shapes run from the whole block to the name and its record line alone
    const rowsOf = (sub2: string | undefined, works: number, bs: typeof allBattles) => {
      let dy = 0;
      const subY = sub ? (dy += wide ? 16.4 : 14) : 0;
      const sub2Y = sub2 ? (dy += wide ? 14.5 : 12) : 0;
      const worksY = works ? (dy += 13) : 0;
      const battleY = bs.length ? dy + (works ? 20 : 21) : 0;
      const bottom = bs.length ? battleY + 7.5 : dy + 3;
      const across = Math.max(w, sub ? sub.length * LS.sub * 0.52 : 0, sub2 ? sub2.length * LS.sub2 * 0.5 : 0, bs.length * 18 * z);
      return { sub2, works, bs, subY, sub2Y, worksY, battleY, bottom, wide: across };
    };
    const shapes = [rowsOf(sub2, allWorks, allBattles), rowsOf(sub2, 0, allBattles), rowsOf(sub2, allWorks, []), rowsOf(sub2, 0, []), rowsOf(undefined, 0, [])]
      .filter((v, j, all) => j === 0 || v.bottom !== all[j - 1].bottom || v.wide !== all[j - 1].wide);
    const fit = fitIn(...project(...(labelAt(r) ?? [p.lon, p.lat])), w, LS.label, BOUNDS.get(r.id));
    if (!fit) return null;
    // the places the name may take: its own, or a step aside, while it stays over its own land
    const bd = BOUNDS.get(r.id)!;
    const spots = STEPS.map(([sx, sy]): [number, number] => [fit[0] + sx * w, fit[1] + sy * LS.label]).filter(([cx, cy]) => cx >= bd[0] && cx <= bd[2] && cy >= bd[1] && cy <= bd[3] + LS.label);
    return { r, p, war, name, sub, gov: gov.length > 0, first, shapes, fit, spots };
  });
  type Shape = NonNullable<(typeof provItems)[number]>['shapes'][number];
  const blockOf = (v: Shape, x: number, y: number): Box => [x - v.wide / 2, y - LS.label * 0.75, x + v.wide / 2, y + v.bottom * z];
  const cover = (b: Box, others: Box[], marks: Box[] = []) => [...powerBoxes, ...marks, ...others].reduce((a, q) => a + overlapArea(q, b), 0);
  const inFrameY = (b: Box) => b[1] >= box.y && b[3] <= box.y + box.h;
  // first every province's name and record line, each clear of the peoples' names and of the provinces placed before
  // it (where nowhere is clear, where it covers least) ...
  const placed = provItems.map((it) => {
    if (!it) return null;
    const v = it.shapes[it.shapes.length - 1];
    const c = it.spots.find(([cx, cy]) => { const b = blockOf(v, cx, cy); return inFrameY(b) && cover(b, provBoxes, seatMarks) === 0; })
      ?? it.spots.find(([cx, cy]) => { const b = blockOf(v, cx, cy); return inFrameY(b) && cover(b, provBoxes) === 0; })
      ?? (wide ? undefined : it.spots.reduce<[number, number] | undefined>((best, q) => (!best || cover(blockOf(v, q[0], q[1]), provBoxes) < cover(blockOf(v, best[0], best[1]), provBoxes) ? q : best), undefined) ?? it.fit);
    if (!c) return null; // on the wide map no name is written over another: it is read by pointing at the land
    provBoxes.push(blockOf(v, c[0], c[1]));
    return { it, v, x: c[0], y: c[1], k: provBoxes.length - 1 };
  });
  // ... then each takes back what it can of the lines beneath (your post, the battle marks, the works), at its place or
  // a step from it, clear of every other name; what finds no room is in the hover
  for (const pl of placed) {
    if (!pl) continue;
    const others = provBoxes.filter((_, j) => j !== pl.k);
    for (const v of pl.it.shapes) {
      if (v === pl.v) break;
      const c = [[pl.x, pl.y] as [number, number], ...pl.it.spots].find(([cx, cy]) => { const b = blockOf(v, cx, cy); return inFrameY(b) && cover(b, others, wide ? seatMarks : []) === 0; });
      if (!c) continue;
      pl.v = v; pl.x = c[0]; pl.y = c[1];
      provBoxes[pl.k] = blockOf(v, c[0], c[1]);
      break;
    }
  }
  const provLabels = placed.map((pl) => {
    if (!pl) return null;
    const { it, v, x, y: y0 } = pl;
    // lift the name above the "you are here" pin rather than write over it
    const y = !wide && Math.abs(x - px) < 60 * z && y0 + 16 * z > py - 24 * z && y0 - 12 * z < py + 2 * z ? py - 40 * z : y0;
    const block = blockOf(v, x, y);
    provBoxes[pl.k] = block;
    taken.push(block);
    return { r: it.r, p: it.p, war: it.war, x, y, name: it.name, sub: it.sub, sub2: v.sub2, gov: it.gov, works: v.works, bs: v.bs, first: it.first, subY: v.subY, sub2Y: v.sub2Y, worksY: v.worksY, battleY: v.battleY, block };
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
  // against a people the map names, each from one side's name to the other's; in the Your-house view they step back
  // and leave the map to the house's record (the hover of a land still tells its war)
  const labelOf = new Map(powerLabels.filter((l): l is NonNullable<typeof l> => !!l).map((l) => [l.o, l]));
  const inBox = (x: number, y: number) => x > box.x + 10 && x < box.x + box.w - 10 && y > box.y + 10 && y < box.y + box.h - 10;
  const lift = LS.power * 0.35; // a name's middle sits this far above its baseline
  const sword = known ? 11.5 * z : 8.5, onName = (x: number, y: number) => [...powerBoxes, ...provBoxes].some((q) => overlaps(q, [x - sword, y - sword, x + sword, y + sword]));
  const warArcs = [
    ...(regard || view === 'gods' ? [] : s.foreignWars ?? []).map((w) => {
      const a = labelOf.get(w.by), b = labelOf.get(w.on);
      // a war among peoples Rome knows only by hearsay is not drawn (R463): Rome does not know of it
      if (!a || !b || a.hearsay || b.hearsay || !inBox(a.x, a.y) || !inBox(b.x, b.y)) return null;
      return { key: `f:${w.id}`, rome: false, fresh: w.started >= year, pick: selected === w.by ? w.on : w.by, recorded: foreignWarRecorded(w), ...warArc(a.x, a.y - lift, b.x, b.y - lift, known ? 30 * z : 22, known ? 46 * z : 30, onName) };
    }),
    // Rome's wars: an arc from each people fighting Rome (the war's foe and its dated allies, engine/foreignState.ts
    // warEnemies) to the province where it is fought
    ...(view === 'wars' || view === 'temper' || life ? s.world.wars.flatMap((w) => warEnemies(s, w).map((p) => {
      const a = labelOf.get(p);
      const b = provLabels.find((l) => l?.r.id === w.province);
      if (!a || !b || a.hearsay || !inBox(a.x, a.y) || !inBox(b.x, b.y)) return null;
      return { key: `r:${w.id}|${p}`, rome: true, fresh: false, pick: p, recorded: romeWarRecorded(s, w), ...warArc(a.x, a.y - lift, b.x, b.y - LS.label * 0.35, known ? 30 * z : 22, known ? 46 * z : 30, onName) };
    })) : []),
    // R510: `recorded`, a war history records (engine/warRecord.ts), else one the dice raised in this game; its hover says which
  ].filter((a): a is { key: string; rome: boolean; fresh: boolean; pick: string; recorded: boolean; d: string; mx: number; my: number } => !!a);
  for (const a of warArcs) taken.push([a.mx - 9, a.my - 9, a.mx + 9, a.my + 9]);
  // kin and sworn allies (Wars and Friends-and-foes views; engine/foreignBonds.ts): a line in the bond's colour between
  // the two capitals, when both are in the frame, named on hover or focus
  const bondLines = view === 'wars' || view === 'temper' || life ? BONDS.filter((b) => bondInForce(s, b) && knownToRome(s, b.a) && knownToRome(s, b.b)).flatMap((b) => {
    const sa = seatIn(POWER_DEFS[b.a], year), sb = seatIn(POWER_DEFS[b.b], year);
    const [x1, y1] = project(sa.lon, sa.lat), [x2, y2] = project(sb.lon, sb.lat);
    return inBox(x1, y1) && inBox(x2, y2) ? [{ key: b.id, kind: b.kind, name: bondName(b), d: `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 }] : [];
  }) : [];
  // the trade roads (Trade view): each a broad line with a pale halo along its course, its name written along it (left
  // to right, so never upside down) where it fits there and lies in the frame, else beside the road at that point, and
  // your cargoes where they are along it
  const roadW = known ? 6 * z : 4.2;
  const roads = view === 'trade' ? tradeRoads(s).map((v) => {
    const pts = v.pts.map(([lo, la]) => project(lo, la));
    const ltr = pts[pts.length - 1][0] >= pts[0][0];
    const at = v.road.at ?? 0.5;
    const [lx, ly] = pointAlong(pts, at);
    // the name along the road only where it fits there
    const len = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
    const label = v.road.label ?? v.road.name;
    const fits = label.length * LS.road * 0.5 < len * 0.9;
    // a cargo on the road: its own venture, or one that names the road (data/trades.ts VentureDef.road: Bosporan grain, R493)
    const ships = (s.player.ventures ?? []).filter((x) => x.kind === v.road.venture || VENTURES[x.kind]?.road === v.road.id).map((x, i) => {
      const t = 1 - ventureLeft(s, x.due) / Math.max(1, VENTURES[x.kind].months);
      return { key: `${x.kind}-${i}`, at: pointAlong(pts, Math.max(0.04, Math.min(0.96, t))) };
    });
    return { v, pts, d: smoothPath(pts), labelD: ltr ? undefined : smoothPath([...pts].reverse()), off: ltr ? at : 1 - at, label, named: fits && inBox(lx, ly), along: false, rise: roadW / 2 + 4 * z, lx, ly, fits, ships, beside: undefined as [number, number, 'start' | 'middle' | 'end'] | undefined };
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
  const capitals = known ? Object.values(POWER_DEFS).filter((d) => powerExists(d, year) && POWERS[d.id] && !/^the /.test(seatIn(d, year).name)).map((d) => {
    const seat = seatIn(d, year);
    const [x, y] = project(seat.lon, seat.lat);
    if (x < box.x + 12 * z || x > box.x + box.w - 12 * z || y < box.y + 12 * z || y > box.y + box.h - 12 * z) return null;
    // the chief town of a people known only by hearsay is a hollow mark without its name (R463), and gives way to a name
    const hearsay = !knownToRome(s, d.id), mark: Box = [x - 4.5 * z, y - 4.5 * z, x + 4.5 * z, y + 4.5 * z];
    if (hearsay && [...powerBoxes, ...provBoxes].some((q) => overlaps(q, mark))) return null;
    return { id: d.id, name: seat.name, x, y, hearsay };
  }).filter((c): c is { id: string; name: string; x: number; y: number; hearsay: boolean } => !!c) : [];
  for (const c of capitals) taken.push([c.x - 5 * z, c.y - 5 * z, c.x + 5 * z, c.y + 5 * z]);
  const written = new Set([...powerLabels.map((l) => l?.text), ...provLabels.map((l) => l?.name)].filter((n): n is string => !!n));
  const capNames = capitals.map((c) => {
    if (c.hearsay || written.has(c.name)) return null; // the land beside it bears the same name
    const tries: [number, number, 'start' | 'middle' | 'end'][] = [[c.x + 8 * z, c.y + 5 * z, 'start'], [c.x - 8 * z, c.y + 5 * z, 'end'], [c.x, c.y - 9 * z, 'middle'], [c.x, c.y + 19 * z, 'middle']];
    for (const [x, y, a] of tries) {
      const b = textBox(x, y, c.name, 18 * z, a, 0.58);
      if (b[0] < box.x + 14 * z || b[2] > box.x + box.w - 14 * z || b[1] < box.y + 14 * z || b[3] > box.y + box.h - 14 * z) continue;
      if (taken.some((t) => overlaps(t, airy(b, 2 * z)))) continue;
      taken.push(b);
      return { x, y, a, b };
    }
    return null; // no room: the mark stays, and its name shows on hover
  });
  // R590: the emperors' own cities of the late Empire, each where its name finds room
  const cities = courtCities(year).map((c) => {
    const [x, y] = project(c.lon, c.lat);
    if (x < box.x + 12 * z || x > box.x + box.w - 12 * z || y < box.y + 12 * z || y > box.y + box.h - 12 * z || written.has(c.name)) return null;
    const size = known ? 18 * z : 14;
    for (const [tx, ty, a] of [[x + 7 * z, y + 5 * z, 'start'], [x - 7 * z, y + 5 * z, 'end'], [x, y - 8 * z, 'middle'], [x, y + 18 * z, 'middle']] as [number, number, 'start' | 'middle' | 'end'][]) {
      const b = textBox(tx, ty, c.name, size, a, 0.58);
      if (b[0] < box.x + 8 * z || b[2] > box.x + box.w - 8 * z || b[1] < box.y + 8 * z || b[3] > box.y + box.h - 8 * z || taken.some((t) => overlaps(t, b))) continue;
      taken.push(b, [x - 4 * z, y - 4 * z, x + 4 * z, y + 4 * z]);
      return { name: c.name, x, y, tx, ty, a, size };
    }
    return { name: c.name, x, y, tx: 0, ty: 0, a: undefined, size };
  }).filter((c): c is NonNullable<typeof c> => !!c);
  // the frame's cartouche and compass rose (the known world and the East), and the "you are here" pin, which no road's
  // name or house may sit under
  if (known) {
    const [cx, cy] = east ? project(32.4, 33.1) : project(-8.4, 49.2);
    taken.push([box.x + 30 * z, box.y + box.h - 100 * z, box.x + 292 * z, box.y + box.h - 30 * z], [cx - 29 * z, cy - 43 * z, cx + 29 * z, cy + 29 * z]);
  }
  taken.push([px - 7.5 * z, py - 23 * z, px + 7.5 * z, py + z]);
  // each road's name: along the road where it fits, lies in the frame, covers no other name nor another road and runs
  // over no sharp bend, above the road or below it, at its own point or slid along (so a road that only crosses the frame
  // is named on the stretch it shows); else beside the road, level, where it covers no name and no road, by its own point
  // first, then further along; where neither is clear, along the road at its own point all the same, if in the frame
  const above = roadW / 2 + 4 * z, below = -(roadW / 2 + 3 * z + LS.road * 0.75); // the name's baseline off the road
  const clearOf = (b: Box) => b[0] >= box.x + 6 * z && b[2] <= box.x + box.w - 6 * z && b[1] >= box.y + 6 * z && b[3] <= box.y + box.h - 6 * z && !taken.some((q) => overlaps(q, b));
  const courses = roads.map((rd) => ({ pts: rd.pts, b: rd.pts.reduce<Box>((a, [x, y]) => [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)], [Infinity, Infinity, -Infinity, -Infinity]) }));
  const onRoad = (b: Box, skip?: number) => {
    const m = roadW / 2 + z, e: Box = [b[0] - m, b[1] - m, b[2] + m, b[3] + m];
    return courses.some((c, j) => j !== skip && overlaps(c.b, e) && c.pts.some((p, i) => i > 0 && crosses(e, c.pts[i - 1], p)));
  };
  roads.forEach((rd, j) => {
    if (!rd.fits) return;
    const at = rd.v.road.at ?? 0.5;
    const rp = rd.labelD ? [...rd.pts].reverse() : rd.pts; // the road in the name's reading direction
    const read = (t: number, rise: number) => alongBoxes(rp, rd.labelD ? 1 - t : t, rd.label, LS.road, rise);
    for (const t of [at, at - 0.1, at + 0.1, 0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.15, 0.85, 0.1, 0.9]) {
      if (t <= 0 || t >= 1) continue;
      const bend = bendUnder(rp, rd.labelD ? 1 - t : t, rd.label, LS.road);
      const rise = [above, below].find((r) => bend * Math.abs(r + LS.road * 0.35) < 0.25 && !!read(t, r)?.every((b) => clearOf(b) && !onRoad(b, j)));
      if (rise === undefined) continue;
      rd.off = rd.labelD ? 1 - t : t;
      rd.rise = rise;
      rd.along = rd.named = true;
      taken.push(...read(t, rise)!);
      return;
    }
  });
  for (const rd of roads) {
    if (rd.along) continue;
    const g = roadW + 3 * z;
    const at = rd.v.road.at ?? 0.5;
    // clear of the roads as well where it can be, else clear of the names only
    for (const strict of [true, false]) {
      for (const t of [at, 0.5, 0.3, 0.7, 0.15, 0.85, 0.05, 0.95]) {
        const [px0, py0] = pointAlong(rd.pts, t);
        if (!inBox(px0, py0)) continue;
        const tries: [number, number, 'start' | 'middle' | 'end'][] = [[px0 + g, py0 + LS.road * 0.35, 'start'], [px0 - g, py0 + LS.road * 0.35, 'end'], [px0, py0 - g, 'middle'], [px0, py0 + g + LS.road * 0.8, 'middle']];
        const ok = tries.find(([x, y, a]) => {
          const b = textBox(x, y, rd.label, LS.road, a, 0.5);
          return !(b[0] < box.x + 12 * z || b[2] > box.x + box.w - 12 * z || b[1] < box.y + 12 * z || b[3] > box.y + box.h - 12 * z || taken.some((q) => overlaps(q, b)) || (strict && onRoad(b)));
        });
        if (!ok) continue;
        taken.push(textBox(ok[0], ok[1], rd.label, LS.road, ok[2], 0.5));
        rd.beside = ok;
        rd.named = false;
        break;
      }
      if (rd.beside) break;
    }
    if (rd.named && !rd.beside) taken.push(...(alongBoxes(rd.labelD ? [...rd.pts].reverse() : rd.pts, rd.off, rd.label, LS.road, rd.rise) ?? []));
  }
  // your guest-friends abroad, each at his own town (engine/hospites.ts), or beside his court's mark when he lives
  // there: on the side away from the court's name, clear of every name already written
  const frameBox: Box = [box.x + 10 * z, box.y + 10 * z, box.x + box.w - 10 * z, box.y + box.h - 10 * z];
  // R463 (Your life): the places of his life, each a small seal at its town (a province at its seat, a court at its
  // seat that year, Rome beside the city's own dot), with the years he went there written small beside it where there
  // is room; a place he had not yet seen in the slider's year is faded. Placed before the houses and busts, clear of
  // every name and mark already written.
  const lifeFs = (known ? 14 : 10) * z; // the years beside a mark
  const lifeWords = (x: number, y: number, k: number, text: string): [number, number, 'start' | 'middle' | 'end'] | undefined => {
    const fs = lifeFs;
    // beside it, right or left; above or below; then aslant below, right or left
    const tries: [number, number, 'start' | 'middle' | 'end'][] = [[x + 5.5 * k, y + fs * 0.35, 'start'], [x - 5.5 * k, y + fs * 0.35, 'end'], [x, y - 6 * k, 'middle'], [x, y + 4.5 * k + fs * 0.8, 'middle'], [x + 4 * k, y + 3.5 * k + fs * 0.8, 'start'], [x - 4 * k, y + 3.5 * k + fs * 0.8, 'end']];
    const ok = tries.find(([tx, ty, a]) => {
      const b = textBox(tx, ty, text, fs, a, 0.55);
      return b[0] > frameBox[0] && b[2] < frameBox[2] && b[1] > frameBox[1] && b[3] < frameBox[3] && !taken.some((q) => overlaps(q, b));
    });
    if (ok) taken.push(textBox(ok[0], ok[1], text, fs, ok[2], 0.55));
    return ok;
  };
  const lifeMarks = lifeRec ? lifeRec.places.map((p) => {
    const isRome = p.key === 'rome';
    const [cx, cy] = isRome ? [rx, ry] : project(p.lon, p.lat);
    if (cx < frameBox[0] || cx > frameBox[2] || cy < frameBox[1] || cy > frameBox[3]) return null;
    const k = (known ? 1.5 : 1.2) * z;
    const ci = p.power ? capitals.findIndex((c) => c.id === p.power && c.name === p.name) : -1;
    const cn = ci >= 0 ? capNames[ci] : null;
    const side = isRome ? 'start' as const : cn ? (cn.a === 'middle' ? (cn.y < capitals[ci].y ? 'above' as const : 'below' as const) : cn.a) : undefined;
    const beside = isRome || ci >= 0;
    // its foot under the seal's middle, so a seal standing on its own town sits on the town
    const [x, foot] = placeHouse(cx, beside ? cy : cy + 4 * k, k, isRome ? 3.5 * z : ci >= 0 ? 5.2 * z : 0, side, !beside, taken, frameBox, cn?.b);
    const mark: Box = [x - 4.5 * k, foot - 8 * k, x + 4.5 * k, foot];
    taken.push(mark);
    const named = isRome || (!!p.prov && provLabels.some((l) => l?.r.id === p.prov));
    const text = lifeMarkText(p, named);
    return { key: p.key, p, kind: lifeKindOf(p), x, y: foot - 4 * k, r: 3.3 * k, k, text, words: lifeWords(x, foot - 4 * k, k, text), fs: lifeFs, seen: p.first <= year, now: lifeAt?.key === p.key };
  }).filter((m): m is NonNullable<typeof m> => !!m) : [];
  // R510: what became of each man your house knows abroad, and when (engine/iterVitae.ts friendsOf): the map draws him as
  // he was in the year shown (friendAt), from the year your house knew him, living at his town, greyed once dead, in the
  // mark beside Rome while he lives under your roof, and not at all once he is gone for good, no one knows where
  const fates: LifeFriend[] = lifeRec?.friends ?? friendsOf(s0);
  const fateOfMan = (power: string, name: string): LifeFriend | undefined => fates.find((f) => f.power === power && bareName(f.name) === bareName(name));
  const inFrameAt = (cx: number, cy: number) => cx >= frameBox[0] && cx <= frameBox[2] && cy >= frameBox[1] && cy <= frameBox[3];
  // the men of peoples abroad under your roof in Rome (a refugee, a prince or a boy raised in your house, a hostage), in
  // the Your-house and Your-life views: one mark beside the city's own, a bust in a gold ring, placed before every other
  // mark of the house so it keeps its place by Rome; how many on it when there are several, each named in the hover. In
  // Your life a man who died under your roof stays in it, greyed (the whole mark greyed when all of them are dead).
  const roofMen = regard || life ? fates.filter((f) => { const a = friendAt(f, year); return a === 'roof' || (life && a === 'roofDead'); }) : [];
  let roof: { x: number; y: number; k: number; men: { name: string; line: string; dead: boolean }[]; dead: boolean; mark: Box } | undefined;
  if (roofMen.length && inFrameAt(rx, ry)) {
    const k = (known ? 1.5 : 1.2) * z;
    // clear of the pin as well, which stands on Rome while you are at home and is drawn over every mark
    const pin: Box[] = here.unmarked ? [] : [[px - 7 * z, py - 22 * z, px + 7 * z, py]];
    const [x, y] = placeHouse(rx, ry, k, 3.5 * z, 'start', false, [...taken, ...pin], frameBox);
    const mark: Box = [x - 4.5 * k, y - 8 * k, x + 4.5 * k, y];
    taken.push(mark);
    const men = roofMen.map((f) => ({ name: f.name, line: roofLine(f, year), dead: friendAt(f, year) === 'roofDead' }));
    roof = { x, y, k, men, dead: men.every((m) => m.dead), mark };
  }
  const friends = Object.values(POWER_DEFS).filter((d) => powerExists(d, year) && s.foreign?.[d.id]?.friend).map((d) => {
    const who = s.foreign![d.id].friend!;
    // at his town while he lives there, greyed once he is dead (R510); not before your house knew him, once he is gone,
    // nor while he lives under your roof
    const lf = fateOfMan(d.id, who);
    const now = lf ? friendAt(lf, year) : life ? undefined : 'abroad';
    if (now !== 'abroad' && now !== 'dead') return null;
    const dead = now === 'dead' ? deathWords(lf?.dead?.year) : undefined;
    const town = hostTown(d.id, who, year);
    const own = TOWN_AT[town];
    const seatAt = seatIn(d, year);
    const [cx, cy] = project(...(own ?? [seatAt.lon, seatAt.lat]));
    if (cx < box.x + 10 * z || cx > box.x + box.w - 10 * z || cy < box.y + 10 * z || cy > box.y + box.h - 10 * z) return null;
    const k = (known ? 1.8 : 1.4) * z;
    const ci = capitals.findIndex((c) => c.id === d.id);
    const cn = ci >= 0 ? capNames[ci] : null;
    const side = cn ? (cn.a === 'middle' ? (cn.y < capitals[ci].y ? 'above' : 'below') : cn.a) : undefined;
    const [x, y] = placeHouse(cx, cy, k, own || ci < 0 ? 0 : 5.2 * z, side, !!own, taken, frameBox, cn?.b);
    const house: Box = [x - 4.5 * k, y - 8 * k, x + 4.5 * k, y];
    taken.push(house);
    // his name above the house, else below, beside it, or only on hover
    const tries: [number, number, 'start' | 'middle' | 'end'][] = [[x, y - 10 * k, 'middle'], [x, y + 15 * z + 2 * k, 'middle'], [x + 6 * k, y - 1 * k, 'start'], [x - 6 * k, y - 1 * k, 'end']];
    const at = tries.find(([tx, ty, a]) => {
      const b = textBox(tx, ty, who, 15 * z, a, 0.6);
      return b[0] > box.x + 10 * z && b[2] < box.x + box.w - 10 * z && b[1] > box.y + 10 * z && b[3] < box.y + box.h - 10 * z && !taken.some((q) => overlaps(q, b));
    });
    if (at) taken.push(textBox(at[0], at[1], who, 15 * z, at[2], 0.6));
    return { id: d.id, who, town, x, y, k, at, house, dead };
  }).filter((f): f is NonNullable<typeof f> => !!f);
  // R450 (consultant defect I10): the others your house knows abroad (engine/exteri.ts, the World tab's list), a bronze
  // bust at the town where they live this year (engine/hospites.ts), or beside their court's mark; one mark for all who
  // live in one town, placed as the houses are, clear of every name and mark already written. Their names are written
  // only in the Your-house view, and only where there is room; the rest is in the hover.
  const sideOf = (id: string): { ci: number; side: 'start' | 'end' | 'above' | 'below' | undefined; name?: Box } => {
    const ci = capitals.findIndex((c) => c.id === id);
    const cn = ci >= 0 ? capNames[ci] : null;
    return { ci, side: cn ? (cn.a === 'middle' ? (cn.y < capitals[ci].y ? 'above' : 'below') : cn.a) : undefined, name: cn?.b };
  };
  const onMap = (cx: number, cy: number) => cx >= box.x + 10 * z && cx <= box.x + box.w - 10 * z && cy >= box.y + 10 * z && cy <= box.y + box.h - 10 * z;
  /** a mark's words above it, else below, beside it, or only on hover */
  const wordsAt = (x: number, y: number, k: number, text: string): [number, number, 'start' | 'middle' | 'end'] | undefined => {
    const tries: [number, number, 'start' | 'middle' | 'end'][] = [[x, y - 10 * k, 'middle'], [x, y + 13 * z + 2 * k, 'middle'], [x + 6 * k, y - 1 * k, 'start'], [x - 6 * k, y - 1 * k, 'end']];
    const at = tries.find(([tx, ty, a]) => {
      const b = textBox(tx, ty, text, 13 * z, a, 0.6);
      return b[0] > frameBox[0] && b[2] < frameBox[2] && b[1] > frameBox[1] && b[3] < frameBox[3] && !taken.some((q) => overlaps(q, b));
    });
    if (at) taken.push(textBox(at[0], at[1], text, 13 * z, at[2], 0.6));
    return at;
  };
  // R510: still one mark for everyone of a town, and in the Your-life view the dead there too, after the living (`died`:
  // the words of each man's death, "died in 6 BC", none for the living), so a town keeps one mark however many of its
  // men have died: greyed when all of them are dead, a grey bust behind the bronze one when only some are
  const groups = new Map<string, { id: string; town: string; who: Exterus[]; died: (string | undefined)[] }>();
  const putMan = (x: Exterus, died?: string) => {
    const town = hostTown(x.power, x.name, year);
    const key = `${x.power}|${town}`;
    const g = groups.get(key) ?? { id: x.power, town, who: [], died: [] };
    const i = died === undefined ? g.died.filter((d) => d === undefined).length : g.who.length;
    g.who.splice(i, 0, x);
    g.died.splice(i, 0, died);
    groups.set(key, g);
  };
  // in the Your-life view everyone as he was in the year the slider shows (engine/iterVitae.ts friendAt), once each
  // however many records the scenes kept of him; in the others the living abroad this year (knownAbroad)
  if (lifeRec) {
    for (const f of lifeRec.friends) {
      const d = POWER_DEFS[f.power];
      const now = friendAt(f, year);
      if (!d || f.guest || (now !== 'abroad' && now !== 'dead') || !powerExists(d, year) || s.foreign?.[f.power]?.gone) continue;
      putMan(f.rec, now === 'dead' ? deathWords(f.dead?.year) : undefined);
    }
  } else for (const x of knownAbroad(s)) putMan(x);
  const acquaintances = [...groups.entries()].map(([key, g]) => {
    const d = POWER_DEFS[g.id];
    const own = TOWN_AT[g.town];
    const seatAt = seatIn(d, year);
    const [cx, cy] = project(...(own ?? [seatAt.lon, seatAt.lat]));
    if (!onMap(cx, cy)) return null;
    const k = (known ? 1.5 : 1.2) * z;
    const { ci, side, name } = sideOf(g.id);
    const [x, y] = placeHouse(cx, cy, k, own || ci < 0 ? 0 : 5.2 * z, side, !!own, taken, frameBox, name);
    const mark: Box = [x - 4.5 * k, y - 8 * k, x + 4.5 * k, y];
    taken.push(mark);
    const names = g.who.map((w) => w.name);
    const label = names.length > 2 ? `${names[0]} and ${names.length - 1} more` : names.join(' and ');
    const at = regard ? wordsAt(x, y, k, label) : undefined;
    // R510: how many of them live; `dead` when none does (the mark greyed), `ghost` when some have died (a grey bust
    // behind the bronze one); `died` only where someone has
    const living = g.died.filter((d) => d === undefined).length;
    const died = living < g.who.length ? g.died : undefined;
    return { key, id: g.id, town: g.town, who: g.who, names, label, x, y, k, at, mark, died, living, dead: living === 0, ghost: living > 0 && !!died };
  }).filter((a): a is NonNullable<typeof a> => !!a);
  // R450: the courts where your house took refuge in exile (engine/abroadState.ts houseRefuges), at the court's seat in
  // the year it came, beside the court's mark when that is where it stands, with the years written beside it where
  // there is room (engine/abroad.ts refugeSummary gives the hover); a people since gone keeps its mark, as the record does
  const refugeList = life ? [] : houseRefuges(s); // in the Your-life view his refuges are among the places of his life
  const refugeGroups = new Map<string, { id: string; seat: { name: string; lon: number; lat: number }; at: number[] }>();
  refugeList.forEach((r, i) => {
    const d = POWER_DEFS[r.id];
    if (!d) return;
    const seat = seatIn(d, r.from);
    const key = `${r.id}|${seat.name}`;
    const g = refugeGroups.get(key);
    if (g) g.at.push(i); else refugeGroups.set(key, { id: r.id, seat, at: [i] });
  });
  const refuges = [...refugeGroups.entries()].map(([key, g]) => {
    const [cx, cy] = project(g.seat.lon, g.seat.lat);
    if (!onMap(cx, cy)) return null;
    const k = (known ? 1.6 : 1.3) * z;
    const { ci, side, name } = sideOf(g.id);
    const onCap = ci >= 0 && capitals[ci].name === g.seat.name;
    const [x, y] = placeHouse(cx, cy, k, onCap ? 5.2 * z : 0, onCap ? side : undefined, !onCap, taken, frameBox, onCap ? name : undefined);
    const mark: Box = [x - 4.5 * k, y - 8 * k, x + 4.5 * k, y];
    taken.push(mark);
    const years = g.at.map((i) => refugeSpanOf(s, refugeList, i)).join(', ');
    const at = wordsAt(x, y, k, years);
    return { key, id: g.id, seat: g.seat.name, years, idx: g.at, x, y, k, at, mark, stands: powerExists(POWER_DEFS[g.id], year) && !s.foreign?.[g.id]?.gone };
  }).filter((r): r is NonNullable<typeof r> => !!r);
  // R494: the house's men abroad in the trading cities (Your house and Your life; ui/mapAgents.tsx), an amphora standing
  // on its own town where there is room, placed after the house's other marks
  const agents = regard || life ? agentLayout(s, {
    life, year, known, z, frame: frameBox, taken, rome: [rx, ry],
    // beside the city's mark where it is a people's seat (Rhodes, Alexandria), on the side away from its name
    place: (cx, cy, k, name) => {
      const ci = capitals.findIndex((c) => c.name === name);
      if (ci < 0) return placeHouse(cx, cy, k, 0, undefined, true, taken, frameBox);
      const { side, name: nb } = sideOf(capitals[ci].id);
      return placeHouse(capitals[ci].x, capitals[ci].y, k, 5.2 * z, side, false, taken, frameBox, nb);
    },
    named: (name) => capitals.some((c, i) => c.name === name && !!capNames[i]),
  }) : [];
  // R496: the raiders' seas, their havens and the towns they took, in their years (Wars, Trade and Your life;
  // ui/mapSeas.tsx): a haven or a town that is a people's seat stands beside its mark, as the house's men do
  // a mark at a town: on the town, or beside its people's seat if the town is one, clear of the seat's name
  const placeMark = (cx: number, cy: number, k: number, name: string): [number, number] => {
    const ci = capitals.findIndex((c) => c.name === name);
    if (ci < 0) return placeHouse(cx, cy, k, 0, undefined, true, taken, frameBox);
    const { side, name: nb } = sideOf(capitals[ci].id);
    return placeHouse(capitals[ci].x, capitals[ci].y, k, 5.2 * z, side, false, taken, frameBox, nb);
  };
  const capNamed = (name: string): boolean => written.has(name) || written.has(name.toUpperCase()) || capitals.some((c, i) => c.name === name && !!capNames[i]);
  const raid = view === 'wars' || view === 'trade' || life ? seaLayout(s, { known, z, frame: frameBox, taken, place: placeMark, named: capNamed }) : { seas: [], marks: [] };
  // R497: the Gods view, the sanctuaries and the gods' roads into Rome (ui/mapGods.tsx)
  const gods = view === 'gods' ? godsLayout(s, { known, z, frame: frameBox, taken, place: placeMark, named: capNamed }) : { roads: [], marks: [] };
  // R475: the wandering peoples' roads as far as Rome has heard that year (Wars and Your life; ui/mapWander.tsx), placed
  // last, so their years take only the room every other name and mark has left
  const wanders = view === 'wars' || life ? wanderLayout(s, { known, z, box, taken }) : [];
  // R507 (ui/mapCursus.tsx): in Your life, the red roads of his journeys to the year shown, a station near each end in
  // the room left; and, for the guest-friend or the one the house knows that is hovered or clicked (`letterKey`, "&power"
  // or "*power|town"), a letter's way to him from where you are (where you were, in a past year), leaving this month
  const markAt = (key: string): [number, number] | undefined => { const m = lifeMarks.find((x) => x.key === key); return m ? [m.x, m.y] : undefined; };
  const journeys = life && lifeRec ? journeyLayout(s0, lifeRec, { z, known, frame: frameBox, taken, year, markAt }) : { roads: [], towers: [] };
  let letter: ReturnType<typeof letterLayout>;
  if (life && letterKey) {
    // R510: no letter to the dead (their marks greyed); the men under your roof have no mark abroad to write to
    const f = letterKey[0] === '&' ? friends.find((x) => x.id === letterKey.slice(1) && !x.dead) : undefined;
    const g = letterKey[0] === '*' ? acquaintances.find((x) => x.key === letterKey.slice(1) && !x.dead) : undefined;
    const to = f ? friendWhere(f.id, f.who, year) : g ? friendWhere(g.id, g.who[0].name, year) : undefined;
    const mark: [number, number] | undefined = f ? [f.x, f.y - 4 * f.k] : g ? [g.x, g.y - 4 * g.k] : undefined;
    const from: End = !pastYear ? letterFrom(s0) : lifeAt ? placeEnd(lifeAt, year) : lifeHome ? placeEnd(lifeHome, year) : { at: ROME_LONLAT, name: 'Rome' };
    if (to && mark) letter = letterLayout(from, to, s0.month, year, { z, known, frame: frameBox, taken, a: [px, py], b: mark });
  }
  // last of all the seas, whose names may move about their own water
  const seas = seaNamesFor(known, z, box, taken);
  return { cities, seas, known, east, regard, life, z, box, cmd, here, px, py, rx, ry, owners, legendPowers, pointers, LS, powerLabels, peaceLabels, provLabels, romanLands, warArcs, bondLines, roadW, roads, rangeNames, capitals, capNames, friends, acquaintances, refuges, agents, raid, gods, lifeRec, lifeMarks, lifeAt, year, state: s, wanders, journeys, letter, roof, fates };
}

/** Those your house knows abroad whom the map marks (R450): everyone in the World tab's list (engine/exteri.ts
 *  exteriOf) who lives among a people that stands this year, apart from a court's guest-friend (his gold house marks
 *  him) and anyone under your own roof. Pure. */
export function knownAbroad(s: GameState): Exterus[] {
  return exteriOf(s).filter((x) => {
    const d = POWER_DEFS[x.power];
    return !!d && x.at !== 'house' && powerExists(d, s.year) && !s.foreign?.[x.power]?.gone && !isHouseFriend(s, x.power, x.name);
  });
}
/** One of them, for his mark's hover and title: who he is to your house, where he lives this year, his regard and his
 *  last answer (engine/amiciExteri.ts roleShort and standingLine): "Gauda, a go-between, at Cirta among the Numidians.
 *  His regard: well disposed (+20) · not yet written to." Pure. */
export const knownLine = (s: GameState, x: Exterus): string => `${x.name}, ${knownRest(s, x)}`;
/** The same without his name, for the hover line that writes the name in bold. */
function knownRest(s: GameState, x: Exterus): string {
  const d = POWER_DEFS[x.power];
  return `${roleShort(s, x)}, ${atSeat(hostTown(x.power, x.name, s.year))}${d ? ` among ${d.people}` : ''}. ${standingLine(s, x)}`;
}
/** A refuge mark's hover and title (its key "power|seat"): the house's record of each refuge there, as the Your-house
 *  view's summary writes it (engine/abroad.ts refugeSummary): "Your refuge at the court of King Juba of Numidia at
 *  Zama, 49–46 BC". Pure. */
export function refugeLine(s: GameState, key: string): string {
  const [id, seat] = key.split('|');
  const d = POWER_DEFS[id];
  if (!d) return '';
  const all = refugeSummary(s);
  const t = houseRefuges(s).flatMap((r, i) => (r.id === id && seatIn(d, r.from).name === seat && all[i] ? [all[i]] : [])).join('; ');
  return t ? `${t.charAt(0).toUpperCase()}${t.slice(1)}` : '';
}
/** R510: one of them who is dead by the year shown, for his greyed mark's hover and title: who he was to your house,
 *  where he lived, and when he died ("Gauda, a go-between, at Cirta among the Numidians; died in 6 BC"). Pure. */
export const deadLine = (s: GameState, x: Exterus, died: string): string => `${x.name}, ${deadRest(s, x, died)}`;
/** The same without his name, for the hover line that writes the name in bold. A dead king does not reign. */
function deadRest(s: GameState, x: Exterus, died: string): string {
  const d = POWER_DEFS[x.power];
  const r = roleShort(s, x);
  const role = r === 'reigning' ? `a ${isWoman(x) ? 'queen' : 'king'} your house knew` : r;
  return `${role}, ${atSeat(hostTown(x.power, x.name, s.year))}${d ? ` among ${d.people}` : ''}; ${died}`;
}
/** The grey of a mark for one who is dead by the year shown (R510): his house or bust, desaturated (the CSS fades it). */
const DEAD_FILL = '#a8a196', DEAD_STROKE = '#6b6358';
/** The bust that marks one your house knows abroad, its foot at 0 (as HOUSE_D's): a head over the shoulders. */
const BUST_D = 'M0 -8.2a2.25 2.25 0 1 1 -0.01 0Z M-3.7 0C-3.7 -2.6 -2.1 -3.5 0 -3.5C2.1 -3.5 3.7 -2.6 3.7 0Z';
/** The gate that marks a refuge abroad, its foot at 0: an arch with its opening. */
const GATE_D = 'M-4 0V-4.5A4 3.5 0 0 1 4 -4.5V0H1.8V-4A1.8 1.8 0 0 0 -1.8 -4V0Z';
/** The years of the house's i-th refuge, as its mark writes them: "63–60 BC", "AD 5–9", "since 63 BC" while you are
 *  there (as engine/abroad.ts writes them in refugeSummary). */
function refugeSpanOf(s: GameState, list: Refuge[], i: number): string {
  const r = list[i];
  const open = !!s.sflags.refugeCourt && r.id === s.sflags.refugeCourt && r.to === undefined && list.map((q) => q.id === r.id && q.to === undefined).lastIndexOf(true) === i;
  if (r.to === undefined) return open ? `since ${yearLabel(r.from)}` : yearLabel(r.from);
  if (r.to === r.from) return yearLabel(r.from);
  if (r.from < 0 && r.to < 0) return `${-r.from}–${-r.to} BC`;
  if (r.from > 0) return `AD ${r.from}–${r.to}`;
  return `${yearLabel(r.from)}–${yearLabel(r.to)}`;
}

/** Where he is: a small standard set in the ground, its foot at 0, 0. */
const Standard = () => (
  <>
    <ellipse cy="0.4" rx="3.4" ry="1.3" fill="#2b1d14" opacity=".55" />
    <path d="M0 0.5V-28.5" stroke="#f7f0de" stroke-width="4" stroke-linecap="round" />
    <path d="M-7.2 -24H7.2L6.6 -12.2L4.4 -10.4L2.2 -12.2L0 -10.4L-2.2 -12.2L-4.4 -10.4L-6.6 -12.2Z" fill="#a8281c" stroke="#f7f0de" stroke-width="3" stroke-linejoin="round" paint-order="stroke" />
    <path d="M0 0.5V-28.5M-8 -24H8" stroke="#2b1d14" stroke-width="1.5" stroke-linecap="round" />
    <path d="M-7.2 -24H7.2L6.6 -12.2L4.4 -10.4L2.2 -12.2L0 -10.4L-2.2 -12.2L-4.4 -10.4L-6.6 -12.2Z" fill="#a8281c" stroke="#2b1d14" stroke-width="1" stroke-linejoin="round" />
    <path d="M0 -21L1.1 -18.6L3.7 -18.4L1.7 -16.7L2.3 -14.2L0 -15.5L-2.3 -14.2L-1.7 -16.7L-3.7 -18.4L-1.1 -18.6Z" fill="#e0b83a" />
    <path d="M0 -31L1.8 -28L0 -26.4L-1.8 -28Z" fill="#e0b83a" stroke="#2b1d14" stroke-width=".8" />
  </>
);

/** The Roman world: who holds each land, Rome's provinces, wars and your command, on a map of the Mediterranean
 * or (frame 'known') of the known world, where clicking a foreign land selects its power. */
export function WorldMap({ s: s0, compact, frame = 'mediterranean', selected, onSelect: pick, drawer }: { /** what is told of a land, over the map */ drawer?: ComponentChildren; s: GameState; compact?: boolean; frame?: MapFrame; selected?: string; onSelect?: (powerId: string) => void }) {
  const [hover, setHover] = useState<string | undefined>(), wide = frame === 'wide';
  const [near, setNear] = useState(() => window.innerWidth < 721); // a phone opens it near, or not a name could be read; drawn large, in a frame that scrolls: the only way to read it on a phone
  const frameBox = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false); // the map as the room he stands in: the whole window, until Escape or Close
  // a people picked on the wide map is read of below the small one
  const onSelect = pick && ((id: string) => { setFull(false); pick(id); });
  useEffect(() => {
    if (!full) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.modal')) { e.stopPropagation(); setFull(false); } };
    document.addEventListener('keydown', key, true);
    return () => document.removeEventListener('keydown', key, true);
  }, [full]);
  // in the page, Closer opens a frame that scrolls. In the window the whole map stands; the wheel brings it nearer
  // and back, about the place pointed at, and a drag moves it
  useEffect(() => {
    const f = frameBox.current, svg = f?.querySelector<SVGSVGElement>(':scope > svg'); if (!f || !svg) return;
    if (!full) { if (near) { f.scrollLeft = (f.scrollWidth - f.clientWidth) * 0.42; f.scrollTop = (f.scrollHeight - f.clientHeight) * 0.45; } return; }
    const box = svg.viewBox.baseVal, shape = box.height / box.width, whole = Math.min(1, f.clientHeight / (f.clientWidth * shape));
    let k = window.innerWidth < 721 ? 0 : near ? 1.8 : whole; // it opens with its whole frame in sight; the wheel brings it nearer
    if (!k) { // on a phone the finger does the rest
      svg.style.minWidth = '0'; svg.style.height = 'auto'; svg.style.width = near ? `${Math.round(Math.max(1400, f.clientHeight / shape))}px` : '100%';
      if (near) { f.scrollLeft = (f.scrollWidth - f.clientWidth) * 0.42; f.scrollTop = (f.scrollHeight - f.clientHeight) * 0.4; }
      return () => { svg.style.minWidth = svg.style.width = svg.style.height = ''; };
    }
    const size = (): void => { svg.style.width = `${(k * 100).toFixed(1)}%`; svg.style.height = 'auto'; svg.style.margin = k < 1 ? '0 auto' : '0'; };
    size(); f.scrollLeft = (f.scrollWidth - f.clientWidth) * 0.42; f.scrollTop = near ? (f.scrollHeight - f.clientHeight) * 0.4 : 0;
    const wheel = (e: WheelEvent): void => {
      e.preventDefault();
      const was = k, r = f.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      k = Math.max(whole, Math.min(3, k * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.004))); if (k === was) return;
      const left = (f.scrollLeft + x) * (k / was) - x, top = (f.scrollTop + y) * (k / was) - y; size(); f.scrollLeft = left; f.scrollTop = top;
    };
    let from: [number, number, number, number] | undefined, moved = false;
    const down = (e: PointerEvent): void => { moved = false; if (e.pointerType === 'mouse' && e.button === 0) from = [e.clientX, e.clientY, f.scrollLeft, f.scrollTop]; };
    const move = (e: PointerEvent): void => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; if (Math.hypot(dx, dy) > 5) moved = true; if (moved) { f.scrollLeft = from[2] - dx; f.scrollTop = from[3] - dy; } };
    const up = (): void => { from = undefined; };
    const click = (e: MouseEvent): void => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } };
    f.addEventListener('wheel', wheel, { passive: false }); f.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); f.addEventListener('click', click, true);
    return () => { f.removeEventListener('wheel', wheel); f.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); f.removeEventListener('click', click, true); svg.style.width = svg.style.height = svg.style.margin = ''; };
  }, [near, full]);
  const [view, setView] = useState<View>('wars');
  // R463 (Your life): the slider's step (undefined: this year), and the mark clicked, whose year's lines stay in the line
  // beneath the map until another is clicked
  const [lifeStep, setLifeStep] = useState<number | undefined>();
  const [lifePick, setLifePick] = useState<string | undefined>();
  // R507: the guest-friend or the one the house knows whose letter's way stays drawn ("&power" or "*power|town")
  const [letterPick, setLetterPick] = useState<string | undefined>();
  const bounds = lifeBounds(s0);
  const step = lifeStep === undefined ? bounds.steps : Math.min(lifeStep, bounds.steps);
  const letterKey = view !== 'life' ? undefined : hover && (hover[0] === '&' || hover[0] === '*') ? hover : letterPick;
  const L = mapLayout(s0, frame, view, selected, view === 'life' && lifeStep !== undefined ? lifeYear(s0, step) : undefined, letterKey);
  const { cities, known, east, regard, life, z, box, cmd, here, px, py, rx, ry, owners, legendPowers, pointers, powerLabels, peaceLabels, provLabels, romanLands, warArcs, bondLines, roadW, roads, rangeNames, capitals, capNames, friends, acquaintances, refuges, agents, raid, gods, lifeRec, lifeMarks, year } = L;
  // the world of the year shown: this year's, or in the Your-life view the slider's (borders, wars, rulers of that year)
  const s = L.state;
  const past = year < s0.year;
  const halo = east ? { ...HALO, 'stroke-width': 1.9 } : HALO;
  const pickLife = (k: string) => setLifePick(lifePick === k ? undefined : k);
  const toYear = (y: number) => setLifeStep(Math.max(0, Math.min(bounds.steps, yearsBetween(bounds.from, y))));
  const warIn = (id: string) => s.world.wars.find((w) => w.province === id);
  const hr = hover ? REGIONS.find((r) => r.id === hover) : undefined;
  const vb = `${box.x.toFixed(1)} ${box.y.toFixed(1)} ${box.w.toFixed(1)} ${box.h.toFixed(1)}`;
  /** In the Your-house view the house's marks take the keyboard: each focuses to show its hover line, and Enter opens
   *  what a click on it would. */
  const focusable = (key: string, label: string, open?: () => void) => (regard ? {
    tabIndex: 0, role: 'button' as const, 'aria-label': label,
    onFocus: () => setHover(key), onBlur: () => setHover(undefined),
    onKeyDown: (e: KeyboardEvent) => { if (open && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(); } },
  } : {});

  const temper = view === 'temper';
  /** A people's colour in this view: its mind to Rome in Friends and foes (R478, ui/mapTemper.ts), else its own. */
  const tone = (o: string): string => { const t = temper ? temperOf(s, o) : undefined; return t ? TEMPER_COLOUR[t] : POWERS[o][1]; };
  function fillFor(r: MapRegion, owner: string, n: number): string {
    // a people Rome knows only by hearsay has no borders on the map: its land is left as blank parchment (R463)
    if (owner !== 'rome') return knownToRome(s, owner) ? rgba(tone(owner), temper ? (owner === selected ? TEMPER_ALPHA.selected : TEMPER_ALPHA.land) : owner === selected ? 0.5 : 0.3) : 'rgba(0,0,0,0)';
    if (!PROVINCES[r.id]) return 'rgba(140,28,19,.12)';
    const war = warIn(r.id);
    if (view === 'wars') return cmd?.province === r.id ? 'rgba(217,169,58,.62)' : war ? 'rgba(179,38,30,.32)' : `rgba(140,28,19,${0.17 + (n % 3) * 0.05})`;
    if (view === 'trade' || view === 'gods' || temper) return `rgba(140,28,19,${0.1 + (n % 3) * 0.03})`; // quiet, so the roads (or the peoples' minds) stand out
    if (view === 'life') return war ? 'rgba(179,38,30,.24)' : `rgba(140,28,19,${0.1 + (n % 3) * 0.03})`; // quiet, so his marks stand out
    const ps = provState(s, r.id);
    if (view === 'prosperity') return ramp(ps.prosperity / 80, 0.5);
    if (view === 'unrest') return ramp(1 - ps.unrest / 90, 0.5);
    return ramp((ps.rep + 60) / 120, 0.5);
  }

  let romanN = 0;
  return (
    <div class={full ? 'worldmap full' : 'worldmap'}>
      {!compact && (
        <div class="map-head">
          <div class="map-views" role="group" aria-label="What the map shows">
            {VIEWS.map((v) => <button key={v.id} class="map-view" aria-pressed={view === v.id} onClick={() => setView(v.id)}>{v.name}</button>)}
          </div>
          <span class="map-zoom">
            <button class="map-view" data-on={full || undefined} aria-pressed={full} onClick={() => setFull(!full)}>{full ? 'Close the map' : 'Fill the window'}</button>
            <button class="map-view" aria-pressed={near} onClick={() => setNear(!near)}>{near ? 'The whole map' : 'Closer'}</button>
            {!life && here.prov && <button class="map-view" onClick={() => store.showMap({ kind: 'province', id: here.prov! })}>Where you are</button>}
            <button class="map-view" onClick={() => store.showMap({ kind: 'estates' })}>Your estates</button>
          </span>
        </div>
      )}
      {!compact && life && (
        // R463: the years of his life, from his birth to this one; the map redraws the world as it stood in the year shown
        <div class="map-life-bar small" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', margin: '0 0 6px' }}>
          <span class="muted">The world in</span>
          <b style={{ minWidth: '4.6em' }}>{yearLabel(year)}</b>
          <span class="muted">{yearLabel(bounds.from)}</span>
          <input type="range" min={0} max={bounds.steps} step={1} value={step} style={{ flex: '1 1 240px', accentColor: '#b8892d' }}
            aria-label="The year of your life the map shows" aria-valuetext={`${yearLabel(year)}, aged ${yearsBetween(bounds.from, year)}`}
            onInput={(e) => setLifeStep(Number((e.target as HTMLInputElement).value))} />
          <span class="muted">{yearLabel(bounds.to)}</span>
          <span class="muted">· aged {yearsBetween(bounds.from, year)}</span>
          {past && <button class="btn small" onClick={() => setLifeStep(undefined)}>This year</button>}
        </div>
      )}
      <div class="world-stage">
      <div class={near ? 'map-frame near' : wide ? 'map-frame whole' : 'map-frame'} ref={frameBox} tabIndex={near ? 0 : undefined}>
      <svg viewBox={vb} class={east ? 'known east' : wide ? 'known wide' : known ? 'known' : undefined} role={regard || life ? 'group' : 'img'} aria-label={(east ? 'Map of the East, from the Aegean to the Zagros, showing the Roman provinces and the kingdoms beyond them' : known ? 'Map of the known world showing Rome, its provinces and the peoples beyond its frontiers' : 'Map of the Mediterranean showing who holds each land, Rome\'s provinces and its wars') + (regard ? ', with what your house has done in each' : life ? `, as it stood in ${yearLabel(year)}, with the places of your life` : '')} onMouseLeave={() => setHover(undefined)}>
        <defs>
          <clipPath id="wm-frame"><rect x={box.x + (known ? 3 * z : 0)} y={box.y + (known ? 3 * z : 0)} width={box.w - (known ? 6 * z : 0)} height={box.h - (known ? 6 * z : 0)} /></clipPath>
          <clipPath id="wm-land"><path d={LAND_PATH} /></clipPath>
          <pattern id="wm-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.4" height="7" fill="rgba(140,28,19,.6)" /></pattern>
          <RaidPattern />
          {(frame === 'known' || wide) && (['n', 's', 'e', 'w'] as const).map((e) => (
            <linearGradient key={e} id={`wm-fade-${e}`} x1={e === 'w' ? 0 : e === 'e' ? 1 : 0} y1={e === 'n' ? 0 : e === 's' ? 1 : 0} x2={e === 'w' ? 1 : e === 'e' ? 0 : 0} y2={e === 'n' ? 1 : e === 's' ? 0 : 0}>
              <stop offset="0" stop-color="#f3ead6" stop-opacity="1" />
              <stop offset=".45" stop-color="#f3ead6" stop-opacity=".75" />
              <stop offset="1" stop-color="#f3ead6" stop-opacity="0" />
            </linearGradient>
          ))}
        </defs>
        {/* nothing of the world runs past the frame */}
        <g clip-path="url(#wm-frame)">
        <rect x={box.x} y={box.y} width={box.w} height={box.h} fill="#cdd5cc" />
        {seaTexts(L.seas, false)}
        <RaiderSeas seas={raid.seas} hover={hover} setHover={setHover} />
        <path d={LAND_PATH} fill="#f4ecda" />
        <g clip-path="url(#wm-land)">
          {REGIONS.map((r, i) => {
            const owner = owners[i];
            if (!owner) return null;
            const rome = owner === 'rome';
            const game = !!PROVINCES[r.id];
            const d = PATHS.get(r.id)!;
            const war = rome && game && (view === 'wars' || temper || life) && warIn(r.id);
            const fill = fillFor(r, owner, rome && game ? romanN++ : 0);
            // a people known only by hearsay: no border is drawn, save a faint dotted one under the pointer (R463)
            const met = rome || knownToRome(s, owner);
            // Friends and foes: a people fighting Rome is hatched for war, and a client of Rome ringed in gold (R478)
            const foe = temper && !rome && met && temperOf(s, owner) === 'war';
            return (
              <g key={r.id}>
                {/* a land painted over another's outline shows its own colour, not a blend of the two */}
                <path d={d} fill="#f4ecda" pointer-events="none" />
                <path d={d} fill={fill} stroke={!met ? (hover === r.id || owner === selected ? 'rgba(107,90,72,.6)' : 'none') : hover === r.id ? '#5b1f14' : rome ? 'rgba(91,31,20,.55)' : owner === selected ? '#7a5a1a' : rgba(tone(owner), 0.8)} stroke-width={(hover === r.id ? (known ? 2.8 : 2.2) : owner === selected ? 2 : 1) * z * (met ? 1 : 0.6)} stroke-dasharray={(rome && !game) || !met ? '2 3' : undefined}
                  data-id={r.id} data-owner={owner} class={`region${hover === r.id ? ' hot' : ''}`} onMouseEnter={() => setHover(r.id)}
                  onClick={() => (game && (rome || !onSelect) ? store.showMap({ kind: 'province', id: r.id }) : !rome && onSelect ? onSelect(owner) : setHover(r.id))} />
                {(war || foe) && <path d={d} fill="url(#wm-hatch)" pointer-events="none" />}
                {temper && !rome && met && clientOfRome(s, owner) && <path d={d} fill="none" stroke="#b8892d" stroke-width={2.4 * z} stroke-dasharray={`${5 * z} ${3 * z}`} stroke-linejoin="round" pointer-events="none" />}
                {regard && rome && game && (s.provinces?.[r.id]?.governed.length ?? 0) > 0 && <path d={d} fill="none" stroke="#b8892d" stroke-width={2.6 * z} stroke-linejoin="round" pointer-events="none" />}
              </g>
            );
          })}
          {ROAD_PATHS.filter((r) => year >= r.from).map((r) => <path key={r.name} d={r.d} fill="none" stroke="#7a5a3a" stroke-width="1.3" stroke-dasharray="5 3" opacity=".7" pointer-events="none" />)}
          {known && RIVERS.map((r) => <path key={r.n} d={r.d} fill="none" stroke="#7f9cab" stroke-width={1.3 * z} stroke-linejoin="round" stroke-linecap="round" opacity=".85" pointer-events="none"><title>{r.n}</title></path>)}
          {known && <path d={LAKES_PATH} fill="#cdd5cc" stroke="#9a8461" stroke-width={0.6 * z} pointer-events="none" />}
          <path d={RELIEF_D} class="map-relief" fill="none" stroke="#4a3626" stroke-width={known ? 1.25 * z : 1} stroke-linejoin="round" stroke-linecap="round" opacity={east ? 0.35 : known ? 0.5 : 0.4} pointer-events="none" />
        </g>
        <path d={LAND_PATH} fill="none" stroke="#9a8461" stroke-width={0.8 * z} stroke-linejoin="round" pointer-events="none" />
        {(frame === 'known' || wide) && (
          // where the frame cuts the land (the Sahara, Arabia, the steppe, the far east) the world fades into the unknown
          <g clip-path="url(#wm-land)" pointer-events="none">
            <rect x={box.x} y={box.y} width={box.w} height={wide ? 34 : 90} fill="url(#wm-fade-n)" />
            <rect x={box.x} y={box.y + box.h - (wide ? 50 : 110)} width={box.w} height={wide ? 50 : 110} fill="url(#wm-fade-s)" />
            <rect x={box.x + box.w - (wide ? 50 : 110)} y={box.y} width={wide ? 50 : 110} height={box.h} fill="url(#wm-fade-e)" />
            {/* the west edge cuts land only south of the Atlas (28.8°N); the coast of Mauretania above stays clear */}
            {!wide && <rect x={box.x} y={project(-11, 28.4)[1]} width={80} height={box.y + box.h - project(-11, 28.4)[1]} fill="url(#wm-fade-w)" />}
          </g>
        )}
        <g pointer-events="none">
          {/* the trade roads, beneath the wars and every name: a pale halo, then the road itself */}
          {roads.map(({ v, pts, d, ships }) => {
            const id = v.road.id, hot = hover === '$' + id, c = ROAD_COLOUR[v.state], w = roadW + (hot ? 1.6 * z : 0);
            const [a, b] = [pts[0], pts[pts.length - 1]];
            return (
              <g key={id} class={`map-road ${v.state}`} data-road={id}>
                <path d={d} fill="none" stroke="#f7f0de" stroke-width={w + 4.4 * z} stroke-linecap="round" stroke-linejoin="round" opacity=".9" />
                <path d={d} fill="none" stroke={c} stroke-width={w} stroke-linecap="round" stroke-linejoin="round" stroke-dasharray={v.road.sea ? `${(roadW * 2.2).toFixed(1)} ${(roadW * 1.3).toFixed(1)}` : undefined} opacity={v.state === 'winter' ? 0.8 : 0.95} />
                {[a, b].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={known ? 5.2 * z : 4} fill="#f7f0de" stroke={c} stroke-width={1.8 * z} />)}
                {ships.map((sh) => (
                  <g key={sh.key} transform={`translate(${sh.at[0].toFixed(1)},${sh.at[1].toFixed(1)}) scale(${known ? 1.6 * z : 1.2})`} class="map-ship">
                    {v.road.sea ? <><path d={SHIP_D.hull} fill="#2b1d14" /><path d={SHIP_D.sail} fill="#f7f0de" stroke="#2b1d14" stroke-width="1" stroke-linejoin="round" /></> : <><circle r="4.2" fill="#f7f0de" stroke="#2b1d14" stroke-width="1.2" /><circle r="1.8" fill="#2b1d14" /></>}
                  </g>
                ))}
                <path d={d} fill="none" stroke="transparent" stroke-width={(known ? 16 : 14) * z} pointer-events="stroke" onMouseEnter={() => setHover('$' + id)} onClick={() => v.peoples[0] && onSelect?.(v.peoples[0])} />
              </g>
            );
          })}
          {roads.map(({ v, d, labelD, off, rise, label, named, beside }) => named ? (
            <g key={v.road.id}>
              <path id={`road-${frame}-${v.road.id}`} d={labelD ?? d} fill="none" stroke="none" />
              <text class={`map-road-name ${v.state}`} dy={-rise} {...halo}><textPath href={`#road-${frame}-${v.road.id}`} startOffset={`${(off * 100).toFixed(0)}%`} text-anchor="middle">{label}</textPath></text>
            </g>
          ) : beside ? <text key={v.road.id} x={beside[0]} y={beside[1]} text-anchor={beside[2]} class={`map-road-name ${v.state}`} {...halo}>{label}</text> : null)}
          {/* R497: the gods' roads into Rome, beneath the wars and every name (Gods view) */}
          <GodRoads roads={gods.roads} known={known} z={z} hover={hover} setHover={setHover} />
          {/* kin and sworn allies: a pale halo, then the line in the bond's colour (kin solid, allies dashed), and a wide
              invisible stroke that takes the hover and the keyboard and names the bond */}
          {bondLines.map((b) => {
            const hot = hover === '~' + b.key, w = (known ? 3 : 2.2) * z + (hot ? 1.4 * z : 0);
            return (
              <g key={b.key} class={`map-bond ${b.kind}${hot ? ' hot' : ''}`} data-bond={b.key}>
                <path d={b.d} fill="none" stroke="#f7f0de" stroke-width={w + 3 * z} stroke-linecap="round" opacity=".85" />
                <path d={b.d} fill="none" stroke={BOND_COLOUR[b.kind]} stroke-width={w} stroke-linecap="round" stroke-dasharray={b.kind === 'ally' ? `${(9 * z).toFixed(1)} ${(4.5 * z).toFixed(1)}` : undefined} />
                <path d={b.d} fill="none" stroke="transparent" stroke-width={(known ? 16 : 12) * z} pointer-events="stroke" class="map-bond-hit" tabIndex={0} role="img" aria-label={b.name}
                  onMouseEnter={() => setHover('~' + b.key)} onFocus={() => setHover('~' + b.key)} onBlur={() => setHover(undefined)}><title>{b.name}</title></path>
                {/* a knot at its middle, so a bond between near capitals still shows, and takes the hover too */}
                <path d={knotD(b.mx, b.my, (known ? 5 : 4) * z + (hot ? 1.2 * z : 0))} fill={BOND_COLOUR[b.kind]} stroke="#f7f0de" stroke-width={1.5 * z} pointer-events="all" class="map-bond-knot" onMouseEnter={() => setHover('~' + b.key)}><title>{b.name}</title></path>
              </g>
            );
          })}
          {/* the wars, beneath every name */}
          {warArcs.map((a) => <path key={a.key} d={a.d} class={`map-warline${a.rome ? ' rome' : ''}${a.fresh ? ' new' : ''}`} fill="none" />)}
          {warArcs.map((a) => (
            <g key={a.key} transform={`translate(${a.mx.toFixed(1)},${a.my.toFixed(1)}) scale(${known ? 1.35 * z : 1})`} class={`map-warmark${a.rome ? ' rome' : ''}${hover === '!' + a.key ? ' hot' : ''}`} pointer-events="all" data-war={a.key}
              onMouseEnter={() => setHover('!' + a.key)} onClick={() => onSelect?.(a.pick)}>
              <circle r="8.5" fill="#f7f0de" />
              <path d={SWORDS_D} fill="none" stroke-width="1.7" stroke-linecap="round" />
            </g>
          ))}
          {/* R475: the wandering peoples' roads, over the wars and beneath the capitals and every name (ui/mapWander.tsx) */}
          <WanderRoads marks={L.wanders} known={known} z={z} hover={hover} setHover={setHover} />
          {/* R507: the roads of his journeys, red, with their stations, beneath the capitals and every name (ui/mapCursus.tsx) */}
          {life && <JourneyRoads roads={L.journeys.roads} towers={L.journeys.towers} z={z} hover={hover} setHover={setHover} />}
          {/* R510: the swords keep their own hover (whether history records the war) where a road's wider hit-line,
              drawn over the wars, crosses them */}
          {warArcs.map((a) => <circle key={'h' + a.key} cx={a.mx.toFixed(1)} cy={a.my.toFixed(1)} r={(8.5 * (known ? 1.35 * z : 1)).toFixed(1)} fill="transparent" pointer-events="all" class="map-warhit" data-war-hit={a.key}
            onMouseEnter={() => setHover('!' + a.key)} onClick={() => onSelect?.(a.pick)} />)}
          {/* R507: a letter's way to the one hovered or clicked, over his roads and beneath the capitals, the house's marks
              and every name (its days are written over them) */}
          {L.letter && <LetterRoute way={L.letter} z={z} />}
          {/* the capitals of the powers that stand this year: beneath the names, so a mark never hides a name */}
          {capitals.map((c, i) => {
            const at = capNames[i];
            return (
              <g key={c.id} class={`map-cap${c.id === selected ? ' sel' : ''}${c.hearsay ? ' hearsay' : ''}`} pointer-events="all" data-owner={c.id} onClick={() => onSelect?.(c.id)} onMouseEnter={() => setHover('#' + c.id)}>
                <title>{c.hearsay ? `${c.name}, the chief town of ${POWER_DEFS[c.id]?.people ?? POWERS[c.id][0]}, as traders tell it` : `${c.name}, the seat of ${POWERS[c.id][0]}`}</title>
                {c.hearsay ? <circle cx={c.x} cy={c.y} r={4.2 * z} fill="#f7f0de" stroke="#8a7f70" stroke-width={1.1 * z} stroke-dasharray={`${(1.6 * z).toFixed(1)} ${(1.4 * z).toFixed(1)}`} /> : <>
                  <circle cx={c.x} cy={c.y} r={5.2 * z} fill="#f7f0de" stroke="#2b1d14" stroke-width={1.4 * z} />
                  <circle cx={c.x} cy={c.y} r={2.4 * z} fill={POWERS[c.id][1]} />
                </>}
                {at && <text x={at.x} y={at.y} text-anchor={at.a} class="map-cap-name" {...halo}>{c.name}</text>}
              </g>
            );
          })}
          {/* R494: the roads home from the trading cities where a man of the house is, beneath the house's marks */}
          <AgentRoads places={agents} z={z} />
          {/* your guest-friends: a gold house at his town, or beside his court's mark, clear of its name */}
          {/* R510: greyed once he is dead by the year shown, still hovered, and no letter's way drawn to him */}
          {friends.map((f) => {
            const title = `${f.who}, your guest-friend, ${atSeat(f.town)}${f.dead ? `; ${f.dead}` : ''}`;
            return (
              <g key={'f' + f.id} class={`map-friend map-focus${f.dead ? ' dead' : ''}`} pointer-events="all" data-friend={f.id} data-dead={f.dead ? 'yes' : undefined} onClick={() => { if (life && !f.dead) setLetterPick(letterPick === '&' + f.id ? undefined : '&' + f.id); onSelect?.(f.id); }} onMouseEnter={() => setHover('&' + f.id)} {...focusable('&' + f.id, title, onSelect ? () => onSelect(f.id) : undefined)}>
                <title>{title}</title>
                <path d={HOUSE_D} transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) scale(${f.k.toFixed(2)})`} fill={f.dead ? DEAD_FILL : '#c9a227'} stroke={f.dead ? DEAD_STROKE : '#2b1d14'} stroke-width={(1.4 * z / f.k).toFixed(2)} />
                {f.at && <text x={f.at[0]} y={f.at[1]} text-anchor={f.at[2]} class="map-friend-name" {...halo}>{f.who}</text>}
              </g>
            );
          })}
          {/* R450: the others your house knows abroad, a bronze bust at their town (with how many live there), and the
              courts that took your house in exile, a gate with the years; each opens its people's card */}
          {acquaintances.map((a) => {
            const title = a.who.map((x, i) => { const died = a.died?.[i]; return died ? deadLine(s, x, died) : knownLine(s, x); }).join('\n');
            // R510: how many the badge counts: the living, or where all are dead, the dead
            const n = a.dead ? a.who.length : a.living;
            const bust = a.ghost ? { x: a.x + 0.9 * a.k, k: 0.85 * a.k } : { x: a.x, k: a.k };
            return (
              <g key={'k' + a.key} class={`map-known map-focus${a.dead ? ' dead' : ''}`} pointer-events="all" data-known={a.key} data-dead={a.dead ? 'yes' : a.ghost ? 'some' : undefined} style={onSelect || (life && !a.dead) ? { cursor: 'pointer' } : undefined} onClick={() => { if (life && !a.dead) setLetterPick(letterPick === '*' + a.key ? undefined : '*' + a.key); onSelect?.(a.id); }} onMouseEnter={() => setHover('*' + a.key)} {...focusable('*' + a.key, title, onSelect ? () => onSelect(a.id) : undefined)}>
                <title>{title}</title>
                {/* R510: one of them dead by the year shown, behind the living: a grey bust */}
                {a.ghost && <path d={BUST_D} transform={`translate(${(a.x - 1.5 * a.k).toFixed(1)} ${(a.y - 1.2 * a.k).toFixed(1)}) scale(${(0.8 * a.k).toFixed(2)})`} fill={DEAD_FILL} stroke={DEAD_STROKE} stroke-width={(1.1 * z / (0.8 * a.k)).toFixed(2)} opacity=".6" />}
                <path d={BUST_D} transform={`translate(${bust.x.toFixed(1)} ${a.y.toFixed(1)}) scale(${bust.k.toFixed(2)})`} fill={a.dead ? DEAD_FILL : '#9c7a3c'} stroke={a.dead ? DEAD_STROKE : '#2b1d14'} stroke-width={(1.2 * z / bust.k).toFixed(2)} />
                {n > 1 && <circle cx={a.x + 2.9 * a.k} cy={a.y - 6.3 * a.k} r={1.6 * a.k} fill="#f7f0de" stroke="#2b1d14" stroke-width={0.35 * a.k} />}
                {n > 1 && <text x={a.x + 2.9 * a.k} y={a.y - 5.3 * a.k} text-anchor="middle" style={{ fontSize: `${2.7 * a.k}px`, fontWeight: 700, fill: '#2b1d14', pointerEvents: 'none' }}>{n}</text>}
                {a.at && <text x={a.at[0]} y={a.at[1]} text-anchor={a.at[2]} style={{ fontFamily: 'var(--body)', fontStyle: 'italic', fontSize: `${(known ? 13 : 10) * z}px`, fill: '#5b4636', pointerEvents: 'none' }} {...halo}>{a.label}</text>}
              </g>
            );
          })}
          {/* R510: the men of peoples abroad under your roof in Rome, a bust in a gold ring beside the city, with how many
              when there are several (greyed when all of them are dead); no letter's way, for they live in your house */}
          {L.roof && (() => {
            const r = L.roof;
            const title = r.men.map((m) => m.line).join('\n');
            return (
              <g class={`map-roof map-focus${r.dead ? ' dead' : ''}`} pointer-events="all" data-roof={r.men.length} onMouseEnter={() => setHover('<roof')} {...focusable('<roof', title)}>
                <title>{title}</title>
                <circle cx={r.x} cy={r.y - 4.1 * r.k} r={4.4 * r.k} fill="#f7f0de" stroke={r.dead ? DEAD_FILL : '#c9a227'} stroke-width={1.4 * z} />
                <path d={BUST_D} transform={`translate(${r.x.toFixed(1)} ${(r.y - r.k).toFixed(1)}) scale(${(0.72 * r.k).toFixed(2)})`} fill={r.dead ? DEAD_FILL : '#9c7a3c'} stroke={r.dead ? DEAD_STROKE : '#2b1d14'} stroke-width={(1.1 * z / (0.72 * r.k)).toFixed(2)} />
                {r.men.length > 1 && <circle cx={r.x + 3.4 * r.k} cy={r.y - 7.2 * r.k} r={1.6 * r.k} fill="#f7f0de" stroke="#2b1d14" stroke-width={0.35 * r.k} />}
                {r.men.length > 1 && <text x={r.x + 3.4 * r.k} y={r.y - 6.2 * r.k} text-anchor="middle" style={{ fontSize: `${2.7 * r.k}px`, fontWeight: 700, fill: '#2b1d14', pointerEvents: 'none' }}>{r.men.length}</text>}
              </g>
            );
          })()}
          {refuges.map((r) => {
            const title = refugeLine(s, r.key);
            const open = r.stands && onSelect ? () => onSelect(r.id) : undefined;
            return (
              <g key={'r' + r.key} class="map-refuge map-focus" pointer-events="all" data-refuge={r.key} style={open ? { cursor: 'pointer' } : undefined} onClick={() => open?.()} onMouseEnter={() => setHover('+' + r.key)} {...focusable('+' + r.key, title, open)}>
                <title>{title}</title>
                <path d={GATE_D} transform={`translate(${r.x.toFixed(1)} ${r.y.toFixed(1)}) scale(${r.k.toFixed(2)})`} fill="#a0522d" stroke="#2b1d14" stroke-width={(1.2 * z / r.k).toFixed(2)} />
                {r.at && <text x={r.at[0]} y={r.at[1]} text-anchor={r.at[2]} style={{ fontFamily: 'var(--body)', fontSize: `${(known ? 13 : 10) * z}px`, fontWeight: 600, fill: '#7a3b1d', pointerEvents: 'none' }} {...halo}>{r.years}</text>}
              </g>
            );
          })}
          {/* R494: the house's men abroad, an amphora at each trading city, faded where they are gone */}
          <AgentMarks places={agents} z={z} hover={hover} setHover={setHover} onSelect={onSelect} />
          <RaidMarks s={L.state} marks={raid.marks} z={z} hover={hover} setHover={setHover} />
          <GodMarks s={L.state} marks={gods.marks} z={z} hover={hover} setHover={setHover} />
          {/* R463: the places of his life, a seal in the colour of what he did there (a gold rim where he did more than one
              thing), the years written small beside it; faded where he had not yet been in the year shown, ringed in gold
              where he was. A click keeps that year's lines about the place in the line beneath the map. */}
          {lifeMarks.map((m) => {
            const hot = hover === '=' + m.key || lifePick === m.key;
            const several = new Set(m.p.spans.map((x) => x.kind)).size > 1;
            const label = `${m.p.name}: ${m.p.spans.map((x) => `${x.text} (${spanYears(x)})`).join('; ')}`;
            return (
              <g key={'l' + m.key} class="map-life map-focus" data-life={m.key} pointer-events="all" style={{ cursor: 'pointer', opacity: m.seen ? 1 : 0.4 }}
                tabIndex={0} role="button" aria-label={label} aria-pressed={lifePick === m.key}
                onMouseEnter={() => setHover('=' + m.key)} onFocus={() => setHover('=' + m.key)} onBlur={() => setHover(undefined)} onClick={() => pickLife(m.key)}
                onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickLife(m.key); } }}>
                <title>{label}</title>
                {m.now && <circle cx={m.x} cy={m.y} r={m.r + 2.4 * z} fill="none" stroke="#c9a227" stroke-width={1.7 * z} />}
                <circle cx={m.x} cy={m.y} r={m.r + (hot ? 0.9 * z : 0)} fill={LIFE_COLOUR[m.kind]} stroke={several ? '#c9a227' : '#f7f0de'} stroke-width={(several ? 1.6 : 1.2) * z} />
                <circle cx={m.x} cy={m.y} r={m.r * 0.36} fill="#f7f0de" pointer-events="none" />
                {m.words && <text x={m.words[0]} y={m.words[1]} text-anchor={m.words[2]} style={{ fontFamily: 'var(--body)', fontSize: `${m.fs}px`, fontStyle: 'italic', fontWeight: 600, fill: m.seen ? '#4a3626' : '#8a7f70', pointerEvents: 'none' }} {...halo}>{m.text}</text>}
              </g>
            );
          })}
          {L.letter && <LetterDays way={L.letter} halo={halo} />}
          {seaTexts(L.seas, true, halo)}
          <RaiderSeaNames seas={raid.seas} />
          {romanLands.map((l) => <text key={l.id} x={l.x} y={l.y} text-anchor="middle" class="map-region-name" {...halo}>{l.name}</text>)}
          {rangeNames.map((g) => <text key={g.name} x={g.x} y={g.y} text-anchor="middle" class="map-range" {...halo}>{g.name}</text>)}
          {/* the names of foreign powers, once each */}
          {powerLabels.map((l) => l && (l.hearsay ? (
            // R463: a people Rome has not dealt with, dim, as traders name them
            <g key={l.o} class={`map-power-hearsay${l.o === selected ? ' sel' : ''}`} data-hearsay={l.o} pointer-events="none">
              <text x={l.x} y={l.y} text-anchor="middle" class="map-power" style={{ fontSize: `${l.size}px`, fill: '#5f5344' }} {...halo}>{l.text}</text>
              <text class="map-by-hearsay" x={l.x} y={l.y + l.size * 0.95} text-anchor="middle" style={{ fontFamily: 'var(--body)', fontStyle: 'italic', fontSize: `${(l.size * 0.7).toFixed(1)}px`, fill: '#5f5344' }} {...halo}>known by hearsay</text>
            </g>
          ) : <text key={l.o} x={l.x} y={l.y} text-anchor="middle" class={`map-power${l.o === selected ? ' sel' : ''}`} fill={POWERS[l.o][1]} style={{ '--pc': POWERS[l.o][1] }} {...halo}>{l.text}</text>))}
          {/* in the house view, the peoples your house last made peace with */}
          {peaceLabels.map(({ o, x, y, text, p }) => {
            const tip = `${p.kind === 'easy' ? 'Easy terms' : 'Hard terms'}, ${p.mine ? 'your own peace' : `granted by ${p.by}`}, in ${yearLabel(p.year)}`;
            return <text key={'peace' + o} x={x} y={y} text-anchor="middle" class="map-peace map-focus" data-peace={o} {...halo} {...focusable('%' + o, `${POWERS[o][0]}: ${text}. ${tip}`, onSelect ? () => onSelect(o) : undefined)} onMouseEnter={() => setHover('%' + o)} onClick={() => onSelect?.(o)}><title>{tip}</title>{text}</text>;
          })}
          {/* Roman provinces: the name, the line beneath it, works and (in the house view) battles */}
          {provLabels.map((l) => {
            if (!l) return null;
            const { r, war, x, y, name, sub, sub2 } = l;
            const ps = s.provinces?.[r.id];
            const deeds = regard ? houseDeeds(s, r.id) : [];
            return (
              <g key={r.id} class={regard ? 'map-focus' : undefined} data-label={r.id} {...focusable(r.id, `${name}: ${deeds.length ? `your house ${deeds.join('; ')}` : 'your house has done nothing here yet'}`, () => store.showMap({ kind: 'province', id: r.id }))}>
                <text x={x} y={y} text-anchor="middle" class="map-label" {...halo}>{name}{ps?.patron ? ' ★' : ''}</text>
                {sub && <text x={x} y={y + l.subY * z} text-anchor="middle" class={`map-sub${!regard && war ? ' war' : ''}${l.gov ? ' gov' : ''}`} {...halo}>{sub.replace(/^⚔ /, '')}</text>}
                {sub2 && <text x={x} y={y + l.sub2Y * z} text-anchor="middle" class="map-sub2" {...halo}>{sub2}</text>}
                {l.works > 0 && <text x={x} y={y + l.worksY * z} text-anchor="middle" class="map-works" {...halo}>{'▪'.repeat(l.works)}</text>}
                {l.bs.map((b, i) => {
                  const bx = x + (i - (l.bs.length - 1) / 2) * 18 * z;
                  return (
                    <g key={i} class="map-battle" transform={`translate(${bx.toFixed(1)} ${(y + l.battleY * z).toFixed(1)}) scale(${(0.8 * z).toFixed(2)})`} onMouseEnter={() => setHover('^' + r.id + '|' + (l.first + i))}>
                      <title>{b.won ? 'Victory over' : 'Defeat by'} {b.enemy}, {yearLabel(b.year)}</title>
                      <circle r="8.5" fill={b.won ? '#e8c860' : '#d9cdb8'} stroke={b.won ? '#7a5a1a' : '#8c1c13'} stroke-width="1.4" />
                      <path d={SWORDS_D} fill="none" stroke={b.won ? '#2b1d14' : '#8c1c13'} stroke-width="1.7" stroke-linecap="round" />
                    </g>
                  );
                })}
              </g>
            );
          })}
          {pointers.map((p) => {
            const [x, y] = project(...p.at);
            const met = knownToRome(s, p.power); // India by hearsay: a pale pointer, dotted (R463)
            return (
              <g key={p.power} transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`} class={`map-pointer${p.power === selected ? ' sel' : ''}`} pointer-events="all" data-owner={p.power}
                onClick={() => onSelect?.(p.power)} onMouseEnter={() => setHover('@' + p.power)}>
                <title>{met ? p.text : `${p.text}: known in Rome only by hearsay`}</title>
                <path d="M-58 -12 H14 V-21 L36 0 L14 21 V12 H-58 Z" fill={met ? rgba(tone(p.power), p.power === selected ? 0.75 : 0.5) : 'rgba(244,236,218,.85)'} stroke={met ? tone(p.power) : '#8a7f70'} stroke-width="1.4" stroke-dasharray={met ? undefined : '3 2.5'} />
                <text x="-20" y="5" text-anchor="middle" class="map-pointer-text">{p.text}</text>
              </g>
            );
          })}
          {cities.map((c) => (
            <g key={'city' + c.name} data-city={c.name}>
              <title>{`${c.name}, where the emperors live when they are not on the road`}</title>
              <circle cx={c.x} cy={c.y} r={2.8 * z} fill="#2b1d14" />
              {c.a && <text x={c.tx} y={c.ty} text-anchor={c.a} class="map-city" style={{ fontSize: `${c.size}px` }} {...halo}>{c.name}</text>}
            </g>
          ))}
          <circle cx={rx} cy={ry} r={3.5 * z} fill="#2b1d14" />
          <text x={rx + 6 * z} y={ry + 13 * z} class="map-rome" {...halo}>Roma</text>
          {/* where he is now (or was, in a past year of the Your-life view); its hover reads the line under the date (R483) */}
          {!here.unmarked && (() => (
            <g transform={`translate(${px.toFixed(1)},${py.toFixed(1)}) scale(${z})`} class="map-pin" data-pin={past ? 'then' : 'now'} pointer-events="all" onMouseEnter={() => setHover('/')}>
              <title>{past ? `Where you were in ${yearLabel(year)}` : pinLine(s0)}</title>
              <Standard />
            </g>
          ))()}
        </g>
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
              <rect width="262" height="70" fill="#f8f1df" stroke="#7a5a1a" stroke-width="2.2" />
              <rect x="5" y="5" width="252" height="60" fill="none" stroke="#b8892d" stroke-width="1" />
              <text x="131" y="33" text-anchor="middle" class="map-cartouche-title">{east ? 'ORIENS' : 'ORBIS TERRARUM'}</text>
              <path d="M40 46 H98 M164 46 H222" stroke="#b8892d" stroke-width="1" />
              <text x="131" y="52" text-anchor="middle" class="map-cartouche-year">{yearLabel(year)}</text>
            </g>
          </g>
        )}
      </svg>
      </div>
      {drawer}
      </div>
      <div class="map-info small">
        {hover === '/' ? <span>{past ? `Where you were in ${yearLabel(year)}: ${lifeRec && L.lifeAt ? L.lifeAt.name : lifeRec?.places.find((p) => p.spans.some((x) => x.kind === 'born'))?.name ?? 'Rome'}.` : `${pinLine(s0)}.`}</span> : hover?.startsWith('=') && lifeRec ? <LifeInfo s={s0} life={lifeRec} k={hover.slice(1)} year={year} /> : hover?.startsWith('$') ? <RoadInfo s={s} id={hover.slice(1)} click={!!onSelect} /> : hover?.startsWith('!') ? <WarInfo s={s} k={hover.slice(1)} click={!!onSelect} /> : hover?.startsWith('#') ? <CapitalInfo s={s} id={hover.slice(1)} /> : hover?.startsWith('@') ? <PointerInfo s={s} id={hover.slice(1)} /> : hover?.startsWith('&') ? <FriendInfo s={s} id={hover.slice(1)} click={!!onSelect} letter={L.letter ? letterWords(L.letter.letter) : undefined} dead={friends.find((f) => f.id === hover.slice(1))?.dead} /> : hover?.startsWith('*') ? <KnownInfo s={s} a={acquaintances.find((a) => a.key === hover.slice(1))} click={!!onSelect} letter={L.letter ? letterWords(L.letter.letter) : undefined} /> : hover?.startsWith('<') ? <RoofInfo men={L.roof?.men ?? []} /> : hover?.startsWith(';') ? <span>{(() => { const r = L.journeys.roads.find((x) => x.key === hover.slice(1)); return r ? journeyLine(r.road, year) : ''; })()}</span> : hover?.startsWith('+') ? <RefugeInfo s={s} k={hover.slice(1)} click={!!onSelect} /> : hover?.startsWith(':') ? <AgentInfo s={s} k={hover.slice(1)} life={life} year={year} click={!!onSelect} /> : hover?.startsWith('}') ? <span>{seaLine(L.state, hover.slice(1))}</span> : hover?.startsWith('{') ? <span>{raidMarkLine(L.state, hover.slice(1))}</span> : hover?.startsWith('|') ? <span>{sacrumLine(L.state, hover.slice(1))}</span> : hover?.startsWith('`') ? <span>{godRoadLine(L.state, hover.slice(1))}</span> : hover?.startsWith('^') ? <BattleInfo s={s} k={hover.slice(1)} /> : hover?.startsWith('%') ? <PeopleDeeds s={s} id={hover.slice(1)} /> : hover?.startsWith('~') ? <BondInfo s={s} id={hover.slice(1)} /> : hover?.startsWith('>') ? <WanderInfo s={s} id={hover.slice(1)} /> : hr ? <RegionInfo s={s} r={hr} known={known} regard={regard} past={past} temper={temper} gone={life ? goneLine(L.fates, holderNow(s, hr) ?? '', year) : ''} /> : (
          life && lifeRec ? (lifePick && lifeRec.places.some((p) => p.key === lifePick) ? <LifeInfo s={s0} life={lifeRec} k={lifePick} year={year} toYear={toYear} /> : <span class="muted">{lifeSummary(s0, lifeRec)} Move the years to see the world as it stood in any year of your life; click a mark for that year's lines about the place.</span>)
          : view === 'gods' ? <span class="muted">{godsSummary(s)}</span>
          : view === 'trade' ? <span class="muted">{roadsLine(roads.map((r) => r.v.state))}</span>
          : temper ? <span class="muted">{temperSummary(s, legendPowers)} {overWord()} a land for its mind to Rome{onSelect ? '; click it to read of its people' : ''}.</span> : regard ? <span class="muted">{houseLine(s)}</span> : <span class="muted">
            {warsSummary(s)}{' '}
            {`${pinLine(s0)}. ${overWord()} `}a land for details, a province to open its map{onSelect ? ', or a foreign land to read of its people' : ''}.{full && window.innerWidth > 720 ? ' The wheel brings the map nearer; drag to move it.' : ''}
          </span>
        )}
      </div>
      {!compact && (
        <details class="map-signs"><summary class="small">What the signs mean</summary>
        <div class="map-legend small muted">
          {view !== 'prosperity' && view !== 'unrest' && <span><i class="sw" style={{ background: onPaper('rgba(140,28,19,.25)') }} /> Roman province</span>}
          <span><i class="sw dashed" style={{ background: onPaper('rgba(140,28,19,.12)') }} /> Roman, not a province you can be sent to</span>
          <span><i class="sw" style={{ background: onPaper('rgba(217,169,58,.62)') }} /> your command</span>
          <span><i class="sw hatch" /> at war{view === 'wars' && underEmperors(s) ? ' (under the emperors, only the wars history records; local trouble stays off the map)' : ''}</span>
          {temper && TEMPERS.map((t) => <span key={t}><i class={`sw${t === 'war' ? ' hatch' : ''}`} style={t === 'war' ? undefined : { background: onPaper(rgba(TEMPER_COLOUR[t], TEMPER_ALPHA.land)) }} /> {TEMPER_WORD[t]}</span>)}
          {temper && <span><i class="sw" style={{ background: 'none', border: '2px dashed #b8892d' }} /> a client of Rome, whatever its mind</span>}
          {(view === 'prosperity' || view === 'unrest') && <span><i class="sw" style={{ width: '64px', background: `linear-gradient(90deg, ${onPaper(ramp(1, 0.5))}, ${onPaper(ramp(0.5, 0.5))}, ${onPaper(ramp(0, 0.5))})` }} /> {view === 'prosperity' ? 'from a rich province to a poor one' : 'from a quiet province to one near revolt'}</span>}
          {view === 'trade' && (['open', 'uneasy', 'war', 'winter'] as const).map((k) => <span key={k}><svg class="pin-ico" viewBox="0 -4 26 8" width="24" height="8"><path d="M2 0H24" stroke={ROAD_COLOUR[k]} stroke-width="3.4" stroke-linecap="round" /></svg> {ROAD_STATE_WORD[k].toLowerCase()}</span>)}
          {view === 'trade' && <span><svg class="pin-ico" viewBox="0 -4 26 8" width="24" height="8"><path d="M2 0H24" stroke="#5b4636" stroke-width="3" stroke-dasharray="6 3.5" /></svg> by sea (closed November to March)</span>}
          {roads.some((r) => r.ships.length) && <span><svg class="pin-ico" viewBox="-8 -12 16 15" width="14" height="13"><path d={SHIP_D.hull} fill="#2b1d14" /><path d={SHIP_D.sail} fill="#f7f0de" stroke="#2b1d14" stroke-width="1" /></svg> your cargo, where it is now</span>}
          {warArcs.length > 0 && <span><svg class="pin-ico" viewBox="-9 -9 18 18" width="13" height="13"><circle r="8.5" fill="#f7f0de" stroke="#8c1c13" stroke-width="1.2" /><path d={SWORDS_D} fill="none" stroke="#8c1c13" stroke-width="1.7" stroke-linecap="round" /></svg> a war, from one side's name to the other's; its hover says if history records it</span>}
          {bondLines.some((b) => b.kind === 'kin') && <span><svg class="pin-ico" viewBox="0 -4 26 8" width="24" height="8"><path d="M3 0H23" stroke={BOND_COLOUR.kin} stroke-width="3" stroke-linecap="round" /><path d={knotD(13, 0, 3.6)} fill={BOND_COLOUR.kin} stroke="#f7f0de" stroke-width="1" /></svg> kin (royal houses bound by marriage or blood)</span>}
          {bondLines.some((b) => b.kind === 'ally') && <span><svg class="pin-ico" viewBox="0 -4 26 8" width="24" height="8"><path d="M3 0H23" stroke={BOND_COLOUR.ally} stroke-width="3" stroke-dasharray="7 3.5" stroke-linecap="round" /><path d={knotD(13, 0, 3.6)} fill={BOND_COLOUR.ally} stroke="#f7f0de" stroke-width="1" /></svg> sworn allies</span>}
          {L.wanders.length > 0 && <WanderLegend />}
          {regard && <span><i class="sw" style={{ background: 'none', border: '2px solid #b8892d' }} /> governed by your house</span>}
          {regard && <span><svg class="pin-ico" viewBox="-9 -9 18 18" width="12" height="12"><circle r="8.5" fill="#e8c860" stroke="#7a5a1a" stroke-width="1.4" /><path d={SWORDS_D} fill="none" stroke="#2b1d14" stroke-width="1.7" stroke-linecap="round" /></svg> a battle you won · <svg class="pin-ico" viewBox="-9 -9 18 18" width="12" height="12"><circle r="8.5" fill="#d9cdb8" stroke="#8c1c13" stroke-width="1.4" /><path d={SWORDS_D} fill="none" stroke="#8c1c13" stroke-width="1.7" stroke-linecap="round" /></svg> lost</span>}
          {regard && <span>hover, tap or tab to a land for what your house did there</span>}
          {life && lifeMarks.length > 0 && <span>{LIFE_ORDER.filter((k) => k !== 'fought' && lifeMarks.some((m) => m.kind === k)).map((k, i) => <span key={k}>{i ? ' · ' : ''}<svg class="pin-ico" viewBox="-6 -6 12 12" width="11" height="11"><circle r="4.6" fill={LIFE_COLOUR[k]} stroke="#f7f0de" stroke-width="1.1" /><circle r="1.6" fill="#f7f0de" /></svg> {lifeWord(k, lifeRec)}</span>)}</span>}
          {life && <CursusLegend roads={L.journeys.roads.length > 0} letter={friends.some((f) => !f.dead) || acquaintances.some((a) => !a.dead)} />}
          {life && lifeMarks.length > 0 && <span><svg class="pin-ico" viewBox="-7 -7 14 14" width="12" height="12"><circle r="6" fill="none" stroke="#c9a227" stroke-width="1.5" /><circle r="3.6" fill="#8c1c13" /></svg> where you were in {yearLabel(year)} · faded: not yet seen that year · gold rim: more than one thing done there</span>}
          {powerLabels.some((l) => l?.hearsay) && <span><i class="sw" style={{ background: 'none', border: '1px dashed #8a7f70' }} /> <i>a people known in Rome only by hearsay</i>: no borders drawn until Rome first deals with them</span>}
          {friends.some((f) => !f.dead) && <span><svg class="pin-ico" viewBox="-6 -9 12 10" width="11" height="10"><path d={HOUSE_D} fill="#c9a227" stroke="#2b1d14" stroke-width="1.1" /></svg> your guest-friend's house</span>}
          {acquaintances.some((a) => !a.dead) && <span><svg class="pin-ico" viewBox="-5 -9 10 10" width="9" height="10"><path d={BUST_D} fill="#9c7a3c" stroke="#2b1d14" stroke-width="1" /></svg> others your house knows there (hover or tap for their regard and last answer)</span>}
          {L.roof && <span><svg class="pin-ico" viewBox="-5.5 -10 11 11" width="11" height="11"><circle cy="-4.1" r="4.6" fill="#f7f0de" stroke={L.roof.dead ? DEAD_FILL : '#c9a227'} stroke-width="1.2" /><path d={BUST_D} transform="translate(0 -1) scale(0.72)" fill={L.roof.dead ? DEAD_FILL : '#9c7a3c'} stroke={L.roof.dead ? DEAD_STROKE : '#2b1d14'} stroke-width="1.2" /></svg> {L.roof.men.length > 1 ? 'men of peoples abroad under your roof in Rome' : 'a man of a people abroad under your roof in Rome'}</span>}
          {(friends.some((f) => f.dead) || acquaintances.some((a) => a.died) || L.roof?.men.some((m) => m.dead)) && <span><svg class="pin-ico" viewBox="-5 -9 10 10" width="9" height="10" opacity=".55"><path d={BUST_D} fill={DEAD_FILL} stroke={DEAD_STROKE} stroke-width="1" /></svg> greyed: dead by {yearLabel(year)} (the hover says when he died)</span>}
          {refuges.length > 0 && <span><svg class="pin-ico" viewBox="-5 -9 10 10" width="9" height="10"><path d={GATE_D} fill="#a0522d" stroke="#2b1d14" stroke-width="1" /></svg> where your house found refuge in exile, with the years</span>}
          {agents.length > 0 && <AgentLegend life={life} />}
          {raid.seas.length + raid.marks.length > 0 && <RaidLegend marks={raid.marks} />}
          {view === 'gods' && <GodLegend marks={gods.marks} roads={gods.roads} />}
          <span>★ your house is patron · ▪ works you built · <svg class="pin-ico" viewBox="-9 -31 18 33" width="11" height="19"><Standard /></svg> {past ? `where you were in ${yearLabel(year)}` : 'you are here'}</span>
          {!known && !temper && legendPowers.filter((o) => knownToRome(s, o)).map((o) => <span key={o}><i class="sw" style={{ background: onPaper(rgba(POWERS[o][1], 0.4)) }} /> {POWERS[o][0]}</span>)}
          {known && <span><i class="sw" style={{ background: 'none', borderColor: '#7f9cab', borderWidth: '0 0 2px 0', borderRadius: 0 }} /> great rivers</span>}
          {known && <span><svg class="pin-ico" viewBox="-6 -6 12 12" width="11" height="11"><circle r="5" fill="#f7f0de" stroke="#2b1d14" stroke-width="1.4" /><circle r="2.3" fill="#8a6a2f" /></svg> a capital (click it to read of its people)</span>}
          {known && <span><svg class="pin-ico" viewBox="0 -7 26 10" width="22" height="9"><path d="M1 2L5 -4L9 2M9 2L13 -4L17 2M17 2L21 -4L25 2" fill="none" stroke="#4a3626" stroke-width="1.3" stroke-linejoin="round" opacity=".7" /></svg> mountains</span>}
        </div>
        </details>
      )}
    </div>
  );
}

/** The ruler of a foreign holder, for the hover line. */
function RulerBit({ s, owner }: { s: GameState; owner?: string }) {
  // a people Rome has not dealt with: no ruler's name has reached it (R463, data/firstContact.ts)
  if (owner && owner !== 'rome' && !knownToRome(s, owner)) return <> · <i>known in Rome only by hearsay</i>: no ruler's name has reached the city</>;
  const line = owner === 'galliae' ? gallicEmperor(s) : owner && HOLDERS[owner] ? westKing(s, owner) : owner && owner !== 'rome' ? rulerLine(s, owner) : undefined;
  return line ? <> · ruled by {line}</> : null;
}

/** Friends and foes (R478): a foreign holder's mind to Rome, for the hover line: " · friendly to Rome (+22), a client of
 *  Rome". Nothing for Rome itself or a people known only by hearsay. */
function TemperBit({ s, owner }: { s: GameState; owner: string }) {
  const line = owner !== 'rome' ? temperLine(s, owner) : undefined;
  return line ? <> · <b>{line}</b></> : null;
}

/** The house's deeds with a people or in a province, as one line for a hover. */
function DeedsLine({ s, id, people }: { s: GameState; id: string; people?: string }) {
  const deeds = houseDeeds(s, id);
  return <div class="map-deeds"><b>Your house{people ? ` and ${people}` : ' here'}:</b> {deeds.length ? `${deeds.join('; ')}.` : 'nothing yet.'}</div>;
}

/** A people's peace label, hovered or focused in the Your-house view. */
function PeopleDeeds({ s, id }: { s: GameState; id: string }) {
  const def = POWER_DEFS[id];
  if (!def) return null;
  return <><b>{nameIn(def, s.year)}</b><RulerBit s={s} owner={id} /><DeedsLine s={s} id={id} people={def.people} /></>;
}

/** A bond's line, hovered or focused: its name, what made it and where history tells it, and its first year; then the
 *  house's part in it, a wedding gift or a speech in the Senate (engine/nuptiaeRegum.ts, Round 474). */
function BondInfo({ s, id }: { s: GameState; id: string }) {
  const b = BONDS.find((x) => x.id === id);
  if (!b) return null;
  const ours = houseInBond(s, b.id);
  return <><b>{bondName(b)}</b> · {b.card.charAt(0).toUpperCase() + b.card.slice(1)} ({b.source.split(';')[0].trim()}), since {yearLabel(b.from)}{ours ? <> · {ours}</> : null}</>;
}

function CapitalInfo({ s, id }: { s: GameState; id: string }) {
  const def = POWER_DEFS[id];
  if (!def) return null;
  if (!knownToRome(s, id)) return <><b>{seatIn(def, s.year).name}</b> · the chief town of {def.people}, as traders tell it<RulerBit s={s} owner={id} /> · click to read what traders say</>;
  return <><b>{seatIn(def, s.year).name}</b> · the seat of {nameIn(def, s.year) === def.name ? def.name : def.people}<RulerBit s={s} owner={id} /> · click to read of its people</>;
}

/** A war's crossed swords, hovered: a war between two peoples beyond the frontier, or Rome's against one of them. */
function WarInfo({ s, k, click }: { s: GameState; k: string; click: boolean }) {
  const id = k.slice(2);
  if (k.startsWith('f:')) {
    const w = s.foreignWars?.find((x) => x.id === id);
    if (!w) return null;
    // R510: a war history records, or one of this game's (engine/warRecord.ts), in the same words for Rome's wars
    return <><b>A war beyond the frontier</b>: {warRecordWords(foreignWarRecorded(w))} · {foreignWarSummary(w, s)} Rome is no party to it.{click ? <span class="muted"> Click the swords to read of one side.</span> : null}</>;
  }
  const [wid, side] = id.split('|');
  const w = s.world.wars.find((x) => x.id === wid);
  const main = w ? warPower(s, w) : undefined;
  const p = side || main;
  if (!w || !p) return null;
  const people = (q: string) => POWER_DEFS[q]?.people ?? POWERS[q]?.[0];
  const tail = <>{warPlace(s, w).slice(1)} (severity {w.severity}, progress {minus(Math.min(100, Math.round(w.progress)))}/100){click ? <span class="muted"> · click the swords to read of them</span> : null}</>;
  const rec = warRecordWords(romeWarRecorded(s, w));
  if (main && p !== main) return <><b>{w.name}</b>: {rec} · {people(p)} fight beside {people(main)} in Rome's war{tail}</>;
  return <><b>{w.name}</b>: {rec} · Rome's war with {people(p)}{tail}</>;
}

function PointerInfo({ s, id }: { s: GameState; id: string }) {
  const def = POWER_DEFS[id];
  return <><b>{def?.name ?? POWERS[id]?.[0]}</b> · beyond the edge of this map, past {s.year >= 224 ? 'Persia' : 'Parthia'} and across the Erythraean Sea<RulerBit s={s} owner={id} />{def ? ' · click to read of its people' : ''}</>;
}

function FriendInfo({ s, id, click, letter, dead }: { s: GameState; id: string; click: boolean; letter?: string; dead?: string }) {
  const who = s.foreign?.[id]?.friend;
  const d = POWER_DEFS[id];
  if (!who || !d) return null;
  const old = inheritedTie(s)?.power === id;
  // R510: dead by the year shown, his mark greyed: when he died, and no letter
  if (dead) return <><b>{who}</b> · your guest-friend, {atSeat(hostTown(id, who, s.year))} among {d.people}{old ? ', an old tie of your house' : ''}; {dead}{click ? <span class="muted"> · click to read of his people</span> : null}</>;
  return <><b>{who}</b> · your guest-friend, {atSeat(hostTown(id, who, s.year))} among {d.people}{old ? ', an old tie of your house' : ''}: his door is open to you, and he writes when there is news{letter ? `; ${letter}` : ''}{click ? <span class="muted"> · click to read of his people</span> : null}</>;
}

/** R450: the others your house knows in one town, hovered (its mark, keyed "power|town"): who each is to your house, his
 *  regard and his last answer; R510: for one dead by the year shown, when he died, and the letter only to the living. */
function KnownInfo({ s, a, click, letter }: { s: GameState; a?: { who: Exterus[]; died?: (string | undefined)[] }; click: boolean; letter?: string }) {
  const who = a?.who ?? [];
  if (!a || !who.length) return null;
  const living = who.filter((_, i) => !a.died?.[i]);
  return <>{who.map((x, i) => { const died = a.died?.[i]; return <span key={x.name}>{i ? ' · ' : ''}<b>{x.name}</b>, {died ? deadRest(s, x, died) : knownRest(s, x)}</span>; })}{letter && living.length ? <span> · {living.length > 1 ? letter.replace('reaches him', 'reaches them') : isWoman(living[0]) ? letter.replace('reaches him', 'reaches her') : letter}</span> : null}{click ? <span class="muted"> · click to read of {who.length > 1 ? 'their' : pronounOf(who[0])} people</span> : null}</>;
}
/** R510: the men under your roof in Rome, hovered: each by name, of his people, and since when (engine/iterVitae.ts
 *  roofLine); one who died there, when. */
function RoofInfo({ men }: { men: { name: string; line: string }[] }) {
  if (!men.length) return null;
  return <>{men.map((m, i) => <span key={m.name}>{i ? ' · ' : ''}<b>{m.name}</b>{m.line.slice(m.name.length)}</span>)}</>;
}
/** "his", or "her" for a woman (engine/exteri.ts isWoman). */
const pronounOf = (x: Exterus): string => (isWoman(x) ? 'her' : 'his');
/** R450: a refuge of your house abroad, hovered: the house's record of it, and a click to the court's card while the
 *  court stands. */
function RefugeInfo({ s, k, click }: { s: GameState; k: string; click: boolean }) {
  const line = refugeLine(s, k);
  if (!line) return null;
  const id = k.split('|')[0];
  const d = POWER_DEFS[id];
  const stands = !!d && powerExists(d, s.year) && !s.foreign?.[id]?.gone;
  return <>{line}{click && stands ? <span class="muted"> · click to read of {d.people}</span> : null}</>;
}

/** R463: a place of his life, hovered or clicked in the Your-life view: what he did there, each with its years, then the
 *  lines of the year the slider shows that name it (engine/iterVitae.ts lifeLines); where that year has none, a step to
 *  the first year he was there. */
function LifeInfo({ s, life, k, year, toYear }: { s: GameState; life: Life; k: string; year: number; toYear?: (y: number) => void }) {
  const p = life.places.find((x) => x.key === k);
  if (!p) return null;
  const lines = lifeLines(s, p, year);
  const first = p.spans.find((x) => x.kind !== 'born')?.from ?? p.first;
  return (
    <>
      <b>{p.name}</b> · {p.spans.map((x) => `${x.text} (${spanYears(x)})`).join('; ')}.
      <div class="map-deeds"><b>{yearLabel(year)}:</b> {lines.length ? lines.join(' ') : <>no line of that year names {p.name}.{toYear && first !== year ? <> <button class="linkish" onClick={() => toYear(first)}>Show {yearLabel(first)}</button></> : null}</>}</div>
    </>
  );
}

function BattleInfo({ s, k }: { s: GameState; k: string }) {
  const [id, i] = k.split('|');
  const b = s.provinces?.[id]?.battles?.[Number(i)];
  if (!b) return null;
  return <><b>{b.won ? 'Victory' : 'Defeat'}</b> · {b.won ? 'over' : 'by'} {b.enemy} in {provinceNameIn(id, b.year)}, {yearLabel(b.year)}: {b.won ? 'a battle you won in command' : 'a battle you lost in command'}</>;
}

function RegionInfo({ s, r, known, regard, past, temper, gone }: { s: GameState; r: MapRegion; known?: boolean; regard?: boolean; past?: boolean; temper?: boolean; gone?: string }) {
  const owner = holderNow(s, r);
  const h = PROVINCES[r.id];
  // R510 (Your life): the men of its people your house knew who are gone for good by the year shown, no one knows where,
  // whom the map no longer marks at their towns
  const lost = gone ? <> · {gone}</> : null;
  const tail = known && owner && owner !== 'rome' && POWER_DEFS[owner] ? <>{lost}<span class="muted"> · click to read of its people</span></> : lost;
  // in the Your-house view a foreign land's hover tells what your house did with its people
  const deeds = regard && owner && owner !== 'rome' && POWER_DEFS[owner] ? <DeedsLine s={s} id={owner} people={POWER_DEFS[owner].people} /> : null;
  if (owner && HOLDERS[owner] && !PROVINCES[r.id]) {
    const k = westKing(s, owner), w = HOLDERS[owner];
    return <><b>{r.name}</b> · {k ? `obeys ${k}` : 'obeys nobody that Rome knows'}, of {w.name}{w.seat ? `, who sits at ${w.seat}` : ''}{WEST_LANDS.some((x) => x.id === r.id) ? '. No governor goes there, and nothing comes from it' : ''}.{lost}{deeds}</>;
  }
  if (!h) {
    return <><b>{r.name}</b> · {owner === 'rome' ? 'Roman land, but not a province you can be sent to' : owner ? <>held by {powerText(s, owner)}<RulerBit s={s} owner={owner} />{temper && <TemperBit s={s} owner={owner} />}</> : 'no one\'s'}{tail}{deeds}</>;
  }
  if (westHolder(s, r.id) !== undefined || (!past && lostForGood(s, h.id))) {
    const by = westHolder(s, r.id), k = by ? westKing(s, by) : undefined;
    return <><b>{provinceNameIn(h.id, s.year)}</b> · {by ? `obeys ${k ? `${k}, of ` : ''}${HOLDERS[by].name}` : 'no longer Rome\'s to govern'}. {LOST_LINE[h.id] ?? ''}{lost}{deeds}</>;
  }
  if (!isRomanIn(h, s.year) || (owner && owner !== 'rome')) {
    return <><b>{h.name}</b> · held by {owner ? powerText(s, owner) : 'others'}<RulerBit s={s} owner={owner} />{temper && owner && <TemperBit s={s} owner={owner} />} · {isRomanIn(h, s.year) ? 'Roman by right, but lost for now' : h.from > s.year ? 'not a Roman province' : `lost by Rome in ${yearLabel(h.to!)}`}{tail}{deeds}</>;
  }
  const cmd = s.player.command;
  const war = s.world.wars.find((w) => w.province === h.id);
  // a past year of the Your-life view: who held it and its war then; today's figures are not that year's (R463)
  if (past) return <><b>{provinceNameIn(h.id, s.year)}</b> · {h.theatre ? 'the heart of Rome' : `Roman since ${yearLabel(h.from)}`} · governed from {capitalIn(h.id, s.year)?.[0] ?? '—'}{war ? <> · <span class="bad">at war with {war.name}</span> in {yearLabel(s.year)}</> : s.year >= 407 ? null : <span class="muted"> · at peace in {yearLabel(s.year)}, as far as the record tells</span>}</>;
  const troubles = westTroubles(s, h.id);
  const ps = provState(s, h.id);
  const gov = cmd?.province === h.id ? undefined : governorOf(s, h.id);
  return (
    <>
      <b>{provinceNameIn(h.id, s.year)}</b> · {h.theatre ? 'the heart of Rome' : `Roman since ${yearLabel(h.from)}`} · governed from {capitalIn(h.id, s.year)?.[0] ?? '—'} {h.theatre ? '' : ` · ${s.year >= 284 ? `under a ${civilTitle(h.id, s.year)}` : imperialNames(s) ? (provinceKind(s, h.id) === 'senatorial' ? 'senatorial province (proconsul by lot)' : 'imperial province (the Princeps\' legate)') : h.consular ? 'consular command' : 'praetorian command'}`}
      {war ? <> · <span class="bad">at war with {war.name}</span> (severity {war.severity}, progress {minus(Math.min(100, Math.round(war.progress)))}/100){war.hist ? <div>{warStory(war)}</div> : null}</> : troubles.length ? <div>{troubles.map((x) => x.line).join(' ')}</div> : <span class="muted"> · at peace</span>}
      {cmd?.province === h.id && <> · <b>your command</b> ({cmd.legions ? `${cmd.legions} ${cmd.legions === 1 ? 'legion' : 'legions'}, loyalty ${Math.round(cmd.loyalty)}` : 'no legions'})</>}
      {!h.theatre && <div>{prosperityWord(ps.prosperity)} (prosperity {Math.round(ps.prosperity)}) · unrest {Math.round(ps.unrest)} · {taxFarmers(s)} {Math.round(ps.publicani)} · regard for your house {Math.round(ps.rep)}{ps.patron ? ' · ★ you are its patron' : ''}</div>}
      {regard ? <DeedsLine s={s} id={h.id} /> : <>
        {ps.works.length > 0 && <div>Works: {ps.works.map((w) => w.name).join(', ')}</div>}
        {(ps.governed.length > 0 || (ps.battles?.length ?? 0) > 0) && <div>{ps.governed.length > 0 ? `Your house governed it in ${yearsText(ps.governed)}.` : ''}{(ps.battles?.length ?? 0) > 0 ? ` Your battles here: ${ps.battles!.map((b) => `${b.won ? 'won' : 'lost'} against ${b.enemy}, ${yearLabel(b.year)}`).join('; ')}.` : ''}</div>}
      </>}
      {gov && <div>Governor: {shortName(gov)}{s.player.staffPost?.governorId === gov.id ? ' — you serve on his staff' : s.player.aide?.general === gov.id ? ' — you live in his tent' : ''}</div>}
    </>
  );
}

/** The Trade view's line when nothing is hovered: how many roads run, and in what state. */
function roadsLine(states: RoadState[]): string {
  const n = (k: RoadState) => states.filter((x) => x === k).length;
  const parts = [`${n('open')} open`, n('uneasy') ? `${n('uneasy')} uneasy` : '', n('war') ? `${n('war')} shut by war` : '', n('winter') ? `${n('winter')} closed for the winter` : ''].filter(Boolean);
  return `${states.length} trade roads: ${parts.join(', ')}. ${overWord()} a road for what it carries, who holds its way, and how a venture along it would fare.`;
}

/** A trade road, hovered: what it carries, its state and why, the venture along it with its odds, and your cargoes on it. */
function RoadInfo({ s, id, click }: { s: GameState; id: string; click: boolean }) {
  const v = tradeRoads(s).find((x) => x.road.id === id);
  if (!v) return null;
  const r = v.road;
  const kind = r.venture && VENTURES[r.venture] && ventureAvailable(s, r.venture) ? r.venture : undefined;
  const ven = kind ? VENTURES[kind] : undefined;
  const note = kind ? routeNote(s, kind) : '';
  const mine = (s.player.ventures ?? []).filter((x) => x.kind === r.venture || VENTURES[x.kind]?.road === r.id);
  return (
    <>
      <b>{r.name}</b> · {v.desc}. <span class={v.state === 'open' ? 'good' : v.state === 'war' ? 'bad' : undefined}>{ROAD_STATE_WORD[v.state]}</span>: {v.why}.
      {ven && <div>A venture along it, {ven.name}: a stake of {coins(ven.stake)} for {ven.months} months, {Math.round(ventureOdds(s, kind!) * 100)}% to come home{note ? ` (${note})` : ''}. Finance one under Actions: Trade &amp; Business.</div>}
      {mine.map((x, i) => { const left = ventureLeft(s, x.due); return <div key={i}>Your cargo: {carrier(x)}{x.partner ? `, with ${x.partner}` : ''}, {left ? `due in ${left} month${left > 1 ? 's' : ''}` : 'due home'}.</div>; })}
      {click && v.peoples.length > 0 && <span class="muted"> Click the road to read of {POWER_DEFS[v.peoples[0]].people}.</span>}
    </>
  );
}
