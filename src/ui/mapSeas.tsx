// The raiders' seas on the world map (R496, R502). In each raiders' years (data/raiderSeas.ts RAIDERS: Queen Teuta's
// Illyrians in 230 BC to the Saxons of AD 369) the Wars view,
// the Trade view and Your life (whose slider sets the year) hatch the waters the raiders hunted, beneath the land, and
// write their name there. The raiders' havens get a dark galley, the towns they took a flame, and the pirates' new homes
// after Pompey's sweep a faded galley. Hovered or focused, the line beneath the map tells what Rome knew of them that
// year and the odds that a crossing of those waters falls to them (engine/praedones.ts seaRaidOdds, which rolls it).
// The data and its sources are in data/raiderSeas.ts. The layout is pure, so the tests can check it.
import type { GameState } from '../engine/types';
import { idesCame } from '../engine/timeline';
import { project } from '../data/mapPath';
import { SEAS } from '../data/mapRegions';
import { RAIDER_BY_ID, RAIDER_MARKS, RAIDER_SEAS, RAIDERS, raidHappens, raidLines, raidShown, type RaiderMark, type RaiderSea } from '../data/raiderSeas';
import { seaRaidOdds, takenAtSea, takenBy } from '../engine/praedones';
import { SHIP_D } from './mapGeom';
import type { Box } from './map';

/** The raiders' ink: a dark slate on the grey-green sea, apart from the red of the wars and the brown of the roads. */
export const RAID_INK = '#2f3b4c';
/** A town they took: a burnt orange flame. */
export const FIRE_COLOUR = '#b4441c';
/** A flame of 5.4 by 8.2 map units at scale 1, its foot at 0, 0. */
export const FIRE_D = 'M0 0C-2.6 0 -3.4 -2.4 -2.2 -4.4C-1.6 -3.2 -1 -3 -0.8 -3.6C-1.2 -5.4 -0.2 -7 1 -8.2C0.8 -6.4 2.8 -5.2 2.6 -2.6C2.5 -1 1.6 0 0 0Z';

type Anchor = 'start' | 'middle' | 'end';
export interface SeaShape { id: string; d: string; name?: string; x: number; y: number; fs: number }
export interface RaidPlace { id: string; name: string; kind: RaiderMark['kind']; x: number; y: number; k: number; fs: number; word?: { x: number; y: number; a: Anchor } }

const f1 = (v: number): string => v.toFixed(1);
const overlaps = (a: Box, b: Box): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
function textBox(x: number, y: number, text: string, size: number, anchor: Anchor, k = 0.55): Box {
  const w = text.length * size * k;
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return [x0, y - size * 0.75, x0 + w, y + size * 0.2];
}

/** Where the seas' own names stand (ui/map.tsx writes them at fixed places, outside `taken`), so a name the raiders' or
 *  the gods' layers write keeps off them. Rotated names, far out on the edges of the known world, are left out. Pure. */
export function seaNameBoxes(known: boolean, z: number): Box[] {
  return SEAS.filter((n) => (known || !n.wide) && !n.rotate).map((n) => { const [x, y] = project(...n.at); return textBox(x, y, n.name, known ? Math.round(n.size * 1.3 * z) : n.size, 'middle', 0.62); });
}

/** The seas the raiders hunt in the state's year and month, and their marks. Pure. */
export const seasNow = (s: GameState): RaiderSea[] => RAIDER_SEAS.filter((x) => raidShown(x, s.year, s.month) && raidHappens(x, idesCame(s)));
export const raidMarksNow = (s: GameState): RaiderMark[] => RAIDER_MARKS.filter((x) => raidShown(x, s.year, s.month) && raidHappens(x, idesCame(s)));

/** Where the map draws the raiders' seas and marks: each sea's outline and its name (where its name stands clear of every
 *  name already written, the seas' own names included, trying each of its places in turn), each mark on its town or the nearest free spot (`place`, ui/map.tsx placeHouse), with the
 *  town's name beside it where there is room and the map does not write it already (`named`). Each name and mark is
 *  added to `taken`. Pure but for `taken`. */
export function seaLayout(s: GameState, o: { known: boolean; z: number; frame: Box; taken: Box[]; place: (cx: number, cy: number, k: number, name: string) => [number, number]; named?: (name: string) => boolean }): { seas: SeaShape[]; marks: RaidPlace[] } {
  const { known, z, frame, taken } = o;
  const inFrame = (b: Box): boolean => b[0] > frame[0] && b[2] < frame[2] && b[1] > frame[1] && b[3] < frame[3];
  const fs = (known ? 12 : 9.5) * z;
  const seaNames = seaNameBoxes(known, z);
  const seas: SeaShape[] = seasNow(s).map((sea) => {
    const d = sea.pts.map(([lon, lat], i) => { const [x, y] = project(lon, lat); return `${i ? 'L' : 'M'}${f1(x)} ${f1(y)}`; }).join('') + 'Z';
    if (sea.name) for (const at of sea.labels ?? []) {
      const [x, y] = project(...at);
      const b = textBox(x, y, sea.name, fs * 1.05, 'middle', 0.58);
      if (!inFrame(b) || taken.some((q) => overlaps(q, b)) || seaNames.some((q) => overlaps(q, b))) continue;
      taken.push(b);
      return { id: sea.id, d, name: sea.name, x, y, fs };
    }
    return { id: sea.id, d, x: 0, y: 0, fs };
  });
  const k = (known ? 0.95 : 0.75) * z;
  const mfs = (known ? 11 : 8.5) * z;
  const marks: RaidPlace[] = [];
  for (const m of raidMarksNow(s)) {
    const [cx, cy] = project(...m.at);
    if (cx < frame[0] || cx > frame[2] || cy < frame[1] || cy > frame[3]) continue;
    const [x, y] = o.place(cx, cy, k, m.name);
    const box: Box = m.kind === 'raid' ? [x - 3 * k, y - 8.4 * k, x + 3 * k, y + 0.3 * k] : [x - 6.6 * k, y - 11.2 * k, x + 6.6 * k, y + 0.3 * k];
    taken.push(box);
    const c = (m.kind === 'raid' ? 3.6 : 7.2) * k;
    const tries: [number, number, Anchor][] = [[x + c, y - 2.4 * k, 'start'], [x - c, y - 2.4 * k, 'end'], [x, box[1] - 1.4 * k, 'middle'], [x, y + mfs * 0.95, 'middle']];
    let word: RaidPlace['word'];
    if (!o.named?.(m.name)) for (const [tx, ty, a] of tries) {
      const b = textBox(tx, ty, m.name, mfs, a);
      if (!inFrame(b) || taken.some((q) => overlaps(q, b))) continue;
      taken.push(b);
      word = { x: tx, y: ty, a };
      break;
    }
    marks.push({ id: m.id, name: m.name, kind: m.kind, x, y, k, fs: mfs, word });
  }
  return { seas, marks };
}

/** "10%". */
const pct = (p: number): string => `${Math.round(p * 100)}%`;

/** A raiders' sea told: who hunts there and what Rome knows of them that year, then a crossing's odds. Pure. */
export function seaLine(s: GameState, id: string): string {
  const sea = RAIDER_SEAS.find((x) => x.id === id);
  if (!sea) return '';
  const [first, ...rest] = raidLines(sea.lines, s.year, s.month);
  const told = `${sea.who} ${first ?? 'hunt these waters'}${rest.map((l) => `; ${l}`).join('')}.`;
  if (takenAtSea(s)) {
    // a man is taken at sea once in a life (engine/praedones.ts seaFree), so no crossing's odds are his any more: his
    // captors' waters say so, and every other sea names who took him (a student's capture names no era: Cilicians)
    const by = takenBy(s);
    const who = (by && RAIDER_BY_ID[by]?.who) || 'pirates';
    return RAIDERS.some((r) => r.who === who && r.seas.includes(id)) ? `${told} You have been their captive once.` : `${told} You were taken at sea once already, by ${who}.`;
  }
  const p = seaRaidOdds(s, sea.region);
  if (!p) return told;
  const west = id === 'pirates_east' ? seaRaidOdds(s, 'hispania_citerior') : 0;
  return `${told} A crossing of these waters this year: ${pct(p)} to fall to them${west && west !== p ? ` (${pct(west)} in the western sea)` : ''}.`;
}

/** A raiders' haven, a town they took, or the pirates' new home, told. Pure. */
export function raidMarkLine(s: GameState, id: string): string {
  const m = RAIDER_MARKS.find((x) => x.id === id);
  return m ? `${m.name}, ${raidLines(m.lines, s.year, s.month).join('; ')}.` : '';
}

/** The hatched waters and their names, drawn under the land. Each takes the hover where the sea shows. */
export function RaiderSeas({ seas, hover, setHover }: { seas: SeaShape[]; hover?: string; setHover: (k: string | undefined) => void }) {
  return (
    <>
      {seas.map((sea) => {
        const key = '}' + sea.id, hot = hover === key;
        return (
          <g key={sea.id} class="map-raid-sea" data-raid-sea={sea.id}>
            {/* no line is drawn in open water: the hatching thins out towards the edge of the waters they hunted */}
            <filter id={`raid-soft-${sea.id}`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="17" /></filter>
            <mask id={`raid-fade-${sea.id}`}><path d={sea.d} fill="#fff" stroke="#000" stroke-width="56" filter={`url(#raid-soft-${sea.id})`} /></mask>
            <path d={sea.d} fill="url(#wm-raid)" mask={`url(#raid-fade-${sea.id})`} stroke="none" opacity={hot ? 1 : 0.8} onMouseEnter={() => setHover(key)} onMouseLeave={() => setHover(undefined)} />
          </g>
        );
      })}
    </>
  );
}

/** The raiders' names on their waters, written above the land's edge so that no coast cuts them. */
export const RaiderSeaNames = ({ seas }: { seas: SeaShape[] }) => <>{seas.map((sea) => sea.name && <text key={sea.id} x={sea.x} y={sea.y} text-anchor="middle" class="map-raid-name" style={{ fontSize: `${f1(sea.fs * 1.05)}px`, fill: RAID_INK }} pointer-events="none">{sea.name}</text>)}</>;

/** The galleys and the flames; each takes the hover and the keyboard (an unseen box a little larger than the mark). */
export function RaidMarks({ s, marks, z, hover, setHover }: { s: GameState; marks: RaidPlace[]; z: number; hover?: string; setHover: (k: string | undefined) => void }) {
  return (
    <>
      {marks.map((m) => {
        const key = '{' + m.id, hot = hover === key;
        const k = m.k * (hot ? 1.12 : 1);
        const title = raidMarkLine(s, m.id);
        const ship = m.kind !== 'raid';
        return (
          <g key={m.id} class="map-raid map-focus" data-raid={m.id} pointer-events="all" tabIndex={0} role="img" aria-label={title} style={{ opacity: m.kind === 'after' ? 0.55 : 1 }}
            onMouseEnter={() => setHover(key)} onFocus={() => setHover(key)} onBlur={() => setHover(undefined)}>
            <title>{title}</title>
            <rect x={m.x - (ship ? 7.2 : 3.8) * m.k} y={m.y - (ship ? 12 : 9.2) * m.k} width={(ship ? 14.4 : 7.6) * m.k} height={(ship ? 13 : 10) * m.k} fill="transparent" />
            {ship ? (
              <g transform={`translate(${f1(m.x)} ${f1(m.y - 2.2 * k)}) scale(${k.toFixed(2)})`}>
                <path d={SHIP_D.hull} fill={RAID_INK} stroke="#1c140e" stroke-width={(0.9 * z / k).toFixed(2)} stroke-linejoin="round" />
                <path d={SHIP_D.sail} fill={m.kind === 'after' ? '#f7f0de' : '#5a2a3c'} stroke="#1c140e" stroke-width={(0.9 * z / k).toFixed(2)} stroke-linejoin="round" />
              </g>
            ) : (
              <path d={FIRE_D} transform={`translate(${f1(m.x)} ${f1(m.y)}) scale(${k.toFixed(2)})`} fill={FIRE_COLOUR} stroke="#2b1d14" stroke-width={(0.9 * z / k).toFixed(2)} stroke-linejoin="round" />
            )}
            {m.word && <text x={m.word.x} y={m.word.y} text-anchor={m.word.a} class="map-raid-town" style={{ fontSize: `${f1(m.fs)}px`, fill: RAID_INK }}>{m.name}</text>}
          </g>
        );
      })}
    </>
  );
}

/** The hatch the raiders' seas are drawn with, for the map's defs. */
export function RaidPattern() {
  return <pattern id="wm-raid" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="1.3" height="6" fill="rgba(47,59,76,.42)" /></pattern>;
}

/** The legend's entries: the hatch, and whichever marks the map shows. */
export function RaidLegend({ marks }: { marks: RaidPlace[] }) {
  const has = (k: RaiderMark['kind']) => marks.some((m) => m.kind === k);
  return (
    <>
      <span><svg class="pin-ico" viewBox="0 0 22 10" width="22" height="10"><rect width="22" height="10" fill="#cdd5cc" /><rect width="22" height="10" fill="url(#wm-raid-legend)" /><defs><pattern id="wm-raid-legend" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="1.2" height="5" fill="rgba(47,59,76,.55)" /></pattern></defs></svg> the raiders' seas (hover or tap for the odds that a crossing falls to them)</span>
      {has('haven') && <span><svg class="pin-ico" viewBox="-8 -12 16 15" width="14" height="13"><path d={SHIP_D.hull} fill={RAID_INK} stroke="#1c140e" stroke-width=".9" /><path d={SHIP_D.sail} fill="#5a2a3c" stroke="#1c140e" stroke-width=".9" /></svg> a raiders' haven</span>}
      {has('raid') && <span><svg class="pin-ico" viewBox="-4 -9 8 10" width="8" height="10"><path d={FIRE_D} fill={FIRE_COLOUR} stroke="#2b1d14" stroke-width=".8" /></svg> a town they took</span>}
      {has('after') && <span><svg class="pin-ico" viewBox="-8 -12 16 15" width="14" height="13" style={{ opacity: 0.55 }}><path d={SHIP_D.hull} fill={RAID_INK} stroke="#1c140e" stroke-width=".9" /><path d={SHIP_D.sail} fill="#f7f0de" stroke="#1c140e" stroke-width=".9" /></svg> where Pompey settled the pirates he spared</span>}
    </>
  );
}
