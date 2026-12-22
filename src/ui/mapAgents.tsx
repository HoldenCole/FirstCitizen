// The house's men abroad on the world map (R494, after R477). Each trading city where the house keeps a freedman, or
// once kept one (engine/institorState.ts agentMarks), takes an amphora in the Your-house view, and in Your life, whose
// slider sets the year (a man is marked from the year he set up there). The amphora is full where a man of the house is
// there (in Your life: was there in the year shown), with a dashed road home to Rome, and faded where they are all gone.
// Hovered or focused, the line beneath the map names each man, his years there and how it ended; a click opens the card
// of the people whose land the city lies in. The layout is pure but for the boxes it takes, so the tests can check it;
// ui/map.tsx mapLayout calls it after the house's other marks, so it takes only the room they have left.
import type { GameState } from '../engine/types';
import { project } from '../data/mapPath';
import { EMPORIUM_BY_ID } from '../data/emporia';
import { POWER_DEFS } from '../data/powers';
import { agentLine, agentMarks, landPower, type AgentMark } from '../engine/institorState';
import type { Box } from './map';

/** Fired clay: apart from the gold of a guest-friend's house, the bronze of a bust and the rust of a refuge's gate. */
export const AGENT_COLOUR = '#b5653d';
const AGENT_INK = '#7a4024';
/** An amphora, its toe at 0 (as HOUSE_D's foot), 5.2 wide and 8.2 high at scale 1: the body, then the two handles. */
export const AMPHORA_D = {
  body: 'M0 0C-0.7 -1 -2.6 -2.9 -2.6 -4.5C-2.6 -5.3 -1.7 -5.8 -0.85 -5.95V-7.55L-1.25 -7.7V-8.2H1.25V-7.7L0.85 -7.55V-5.95C1.7 -5.8 2.6 -5.3 2.6 -4.5C2.6 -2.9 0.7 -1 0 0Z',
  handles: 'M-0.85 -7.25C-2.5 -7.3 -2.5 -6.1 -1.6 -5.75M0.85 -7.25C2.5 -7.3 2.5 -6.1 1.6 -5.75',
};

type Anchor = 'start' | 'middle' | 'end';
/** One trading city's mark: who traded there (oldest first), where the amphora stands, whether a man of the house is
 *  there, his road home, the city's name where there was room, and the people whose land it lies in that year. */
export interface AgentPlace {
  key: string;
  place: string;
  men: AgentMark[];
  x: number;
  y: number;
  k: number;
  there: boolean;
  road?: string;
  word?: { x: number; y: number; a: Anchor };
  fs: number;
  power?: string;
}

/** Rough box of a line of text in map units, measured as ui/map.tsx measures its names. */
function textBox(x: number, y: number, text: string, size: number, anchor: Anchor, k = 0.55): Box {
  const w = text.length * size * k;
  const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return [x0, y - size * 0.75, x0 + w, y + size * 0.2];
}
const overlaps = (a: Box, b: Box): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const f1 = (v: number): string => v.toFixed(1);

/** The men of the house a city's mark stands for in the year shown: in Your life, those who had set up there by then. */
export function agentsAt(s: GameState, city: string, life: boolean, year: number): AgentMark[] {
  return agentMarks(s).filter((a) => a.city === city && (!life || a.from <= year)).sort((a, b) => a.from - b.from);
}
/** Was a man of the house at the city in the year shown: there now (Your house), or there in that year (Your life)? */
const thereIn = (men: AgentMark[], life: boolean, year: number): boolean => men.some((a) => a.now || (life && (a.to ?? a.from) >= year));

/** Where the map draws each city where the house has had a man, and his road home: the amphora where `place` puts it
 *  (beside the city's mark where it is a people's seat, else on its own town, else the nearest spot clear of every box
 *  in `taken`), the city's name beside it where there is room and the map does not write it already (`named`), and from
 *  each city where a man is there a gentle dashed arc to Rome, stopping short of Rome's own mark. Each mark and name is
 *  added to `taken`. */
export function agentLayout(s: GameState, o: { life: boolean; year: number; known: boolean; z: number; frame: Box; taken: Box[]; rome: [number, number]; place: (cx: number, cy: number, k: number, name: string) => [number, number]; named?: (name: string) => boolean }): AgentPlace[] {
  const { life, year, known, z, frame, taken, rome } = o;
  const cities = [...new Set(agentMarks(s).filter((a) => !life || a.from <= year).map((a) => a.city))];
  const inFrame = (b: Box): boolean => b[0] > frame[0] && b[2] < frame[2] && b[1] > frame[1] && b[3] < frame[3];
  const k = (known ? 1.8 : 1.4) * z;
  const fs = (known ? 12 : 9) * z;
  const out: AgentPlace[] = [];
  for (const city of cities) {
    const men = agentsAt(s, city, life, year);
    const e = EMPORIUM_BY_ID[city];
    if (!e || !men.length) continue;
    const [cx, cy] = project(e.lon, e.lat);
    if (cx < frame[0] || cx > frame[2] || cy < frame[1] || cy > frame[3]) continue;
    const [x, y] = o.place(cx, cy, k, e.name);
    taken.push([x - 2.8 * k, y - 8.4 * k, x + 2.8 * k, y + 0.3 * k]);
    const there = thereIn(men, life, year);
    // the road home: from the amphora's middle to just short of Rome's mark, bowed a little to the north
    let road: string | undefined;
    const x0 = x, y0 = y - 4.1 * k;
    const dx = rome[0] - x0, dy = rome[1] - y0, len = Math.hypot(dx, dy);
    if (there && len > 14 * z) {
      const ux = dx / len, uy = dy / len;
      const x1 = rome[0] - ux * 5 * z, y1 = rome[1] - uy * 5 * z;
      const sx = x0 + ux * 3.4 * k, sy = y0 + uy * 3.4 * k;
      let px = -uy, py = ux;
      if (py > 0) { px = -px; py = -py; }
      const bow = Math.min(0.14 * len, 40 * z);
      road = `M${f1(sx)} ${f1(sy)}Q${f1((sx + x1) / 2 + px * bow)} ${f1((sy + y1) / 2 + py * bow)} ${f1(x1)} ${f1(y1)}`;
    }
    // the city's name, unless the map writes it already: right of the amphora, left, above, below, or only in the hover
    const c = 3.4 * k;
    const tries: [number, number, Anchor][] = [[x + c, y - 2.6 * k, 'start'], [x - c, y - 2.6 * k, 'end'], [x, y - 9.4 * k, 'middle'], [x, y + fs * 0.95, 'middle']];
    let word: AgentPlace['word'];
    if (!o.named?.(e.name)) for (const [tx, ty, a] of tries) {
      const b = textBox(tx, ty, e.name, fs, a);
      if (!inFrame(b) || taken.some((q) => overlaps(q, b))) continue;
      taken.push(b);
      word = { x: tx, y: ty, a };
      break;
    }
    out.push({ key: city, place: e.name, men, x, y, k, there, road, word, fs, power: landPower(s, e) });
  }
  return out;
}

/** The roads home, drawn beneath the house's marks and every name: a pale halo under a dashed line of fired clay. */
export function AgentRoads({ places, z }: { places: AgentPlace[]; z: number }) {
  return (
    <>
      {places.filter((p) => p.road).map((p) => (
        <g key={p.key} class="map-agent-road" data-agent-road={p.key} pointer-events="none">
          <path d={p.road} fill="none" stroke="#f7f0de" stroke-width={3.2 * z} stroke-linecap="round" opacity=".7" />
          <path d={p.road} fill="none" stroke={AGENT_COLOUR} stroke-width={1.3 * z} stroke-linecap="round" stroke-dasharray={`${f1(4.5 * z)} ${f1(3 * z)}`} />
        </g>
      ))}
    </>
  );
}

/** The amphorae and the cities' names; each takes the hover (an unseen box a little larger than the amphora, so that so small
 *  a mark is easy to find), the keyboard and the click. */
export function AgentMarks({ places, z, hover, setHover, onSelect }: { places: AgentPlace[]; z: number; hover?: string; setHover: (k: string | undefined) => void; onSelect?: (id: string) => void }) {
  return (
    <>
      {places.map((p) => {
        const key = ':' + p.key, hot = hover === key;
        const title = p.men.map(agentLine).join('\n');
        const open = p.power && onSelect ? () => onSelect(p.power!) : undefined;
        const k = p.k * (hot ? 1.12 : 1);
        return (
          <g key={p.key} class="map-agent map-focus" data-agent={p.key} pointer-events="all" style={{ cursor: open ? 'pointer' : undefined, opacity: p.there ? 1 : 0.45 }}
            tabIndex={0} role="button" aria-label={title}
            onMouseEnter={() => setHover(key)} onFocus={() => setHover(key)} onBlur={() => setHover(undefined)} onClick={() => open?.()}
            onKeyDown={(e: KeyboardEvent) => { if (open && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(); } }}>
            <title>{title}</title>
            <rect x={p.x - 3.6 * p.k} y={p.y - 9 * p.k} width={7.2 * p.k} height={9.6 * p.k} fill="transparent" />
            <path d={AMPHORA_D.body} transform={`translate(${f1(p.x)} ${f1(p.y)}) scale(${k.toFixed(2)})`} fill={AGENT_COLOUR} stroke="#2b1d14" stroke-width={(1.1 * z / k).toFixed(2)} stroke-linejoin="round" />
            <path d={AMPHORA_D.handles} transform={`translate(${f1(p.x)} ${f1(p.y)}) scale(${k.toFixed(2)})`} fill="none" stroke="#2b1d14" stroke-width={(1.1 * z / k).toFixed(2)} stroke-linecap="round" />
            {p.men.length > 1 && <circle cx={p.x + 2.6 * p.k} cy={p.y - 7.4 * p.k} r={1.6 * p.k} fill="#f7f0de" stroke="#2b1d14" stroke-width={0.35 * p.k} />}
            {p.men.length > 1 && <text x={p.x + 2.6 * p.k} y={p.y - 6.45 * p.k} text-anchor="middle" style={{ fontSize: `${f1(2.7 * p.k)}px`, fontWeight: 700, fill: '#2b1d14', pointerEvents: 'none' }}>{p.men.length}</text>}
            {p.word && <text x={p.word.x} y={p.word.y} text-anchor={p.word.a} class="map-agent-name" style={{ fontSize: `${f1(p.fs)}px`, fill: AGENT_INK }}>{p.place}</text>}
          </g>
        );
      })}
    </>
  );
}

/** A city's mark hovered: each man of the house there, his years and how it ended; and the click, where it opens a card. */
export function AgentInfo({ s, k, life, year, click }: { s: GameState; k: string; life: boolean; year: number; click: boolean }) {
  const men = agentsAt(s, k, life, year);
  if (!men.length) return null;
  const e = EMPORIUM_BY_ID[k];
  const power = e ? landPower(s, e) : undefined;
  return <>{men.map((a, i) => { const [name, ...rest] = agentLine(a).split(', '); return <span key={i}>{i ? ' · ' : ''}<b>{name}</b>, {rest.join(', ')}</span>; })}{click && power ? <span class="muted"> · click to read of {POWER_DEFS[power].people}</span> : null}</>;
}

/** The legend's entry: an amphora, and the road home. */
export function AgentLegend({ life }: { life: boolean }) {
  return (
    <span>
      <svg class="pin-ico" viewBox="-4 -9 26 10" width="23" height="9">
        <path d="M3.2 -4.3Q11 -8 20 -4.3" fill="none" stroke={AGENT_COLOUR} stroke-width="1.3" stroke-dasharray="2.6 1.8" />
        <path d={AMPHORA_D.body} fill={AGENT_COLOUR} stroke="#2b1d14" stroke-width=".9" />
        <path d={AMPHORA_D.handles} fill="none" stroke="#2b1d14" stroke-width=".9" />
      </svg>{' '}
      the house's men abroad, with the road home where one {life ? 'was there that year' : 'is there now'}; faded where they are gone (hover or tap for each man)
    </span>
  );
}
