// Conquest: the known world as a map (R763): every country in the colour of whoever holds it, its town, the armies, and the last
// marches of the turn. The land, the frontiers and the figures are those of the other wars (ui/conquestArt.ts); only the colours
// are more than two. On a small screen the sheet is broader than the window, and is pushed with a finger.
import { useEffect, useLayoutEffect, useMemo, useRef } from 'preact/hooks';
import { lendWar, type Place, type War, type WarId } from '../data/conquest';
import { BEYOND, BORDERS, CROSSINGS } from '../data/conquest/orbis';
import { besieged, era, hostAt, KEYS, land, nameOf, power, seatsNow, sideFor, waysOf, type Host, type Orbis, type Told, type Way } from '../engine/conquest/orbis';
import type { Conquest } from '../engine/conquest/state';
import { cellsOf, chiefArt, countryArt, marchArt, sheetOf, townArt } from './conquestArt';
import { surname } from './conquestKit';

/** The whole map as a war, for those who draw wars. */
function worldOf(o: Orbis): War {
  const places: Record<string, Place> = Object.fromEntries(KEYS.map((k) => { const l = land(o, k); return [k, { name: l.name, at: l.at, rank: l.walls ? 'walls' : 'open', worth: l.worth, ground: l.ground, of: 2, ...(l.tag ? { tag: l.tag } : {}) } satisfies Place]; }));
  return { id: `o-world-${o.era}` as WarId, name: '', year: era(o).year, season: 0, of: 0, frame: [-10.5, 29.4, 51.5, 53.8], age: era(o).age, sides: [sideFor(power(o, 0)), sideFor(power(o, 1))], places, roads: BORDERS, lanes: CROSSINGS, third: '', weaker: 0, bare: BEYOND };
}
/** A power as one side of a war of its own, for the pictures of its men. */
const FLAGS = new Map<string, Conquest>();
export function flagOf(o: Pick<Orbis, 'era'>, p: number): Conquest {
  const id = `o-flag-${o.era}-${p}`; let c = FLAGS.get(id); if (c) return c; const e = era(o as Orbis), q = e.powers[p], x = e.powers[p ? 0 : 1];
  lendWar({ id: id as WarId, name: q.name, year: e.year, season: 0, of: 0, frame: [0, 0, 1, 1], age: e.age, sides: [sideFor(q), sideFor(x)], places: {}, roads: [], lanes: [], third: '', weaker: 0, bare: [] });
  c = { war: id, me: 0, towns: {}, armies: [], news: [] } as unknown as Conquest; FLAGS.set(id, c); return c;
}
const SIZE = 0.72, WAY: Record<Way, string> = { move: 'You can march there', sit: 'You can march to its walls', storm: 'You can storm it', attack: 'You would have to fight', land: 'You would have to fight at sea' };

export function WorldMap({ o, sel, aim, onPlace, went, quiet, show }: { /** what the window opens on */ show?: string; o: Orbis; sel?: Host; aim?: string; onPlace?: (k: string) => void; /** what has just happened, to be shown with its road */ went?: Told; quiet?: boolean }) {
  const w = useMemo(() => worldOf(o), [o.era]), s = sheetOf(w), box = useRef<HTMLDivElement>(null), [bx, by, bw, bh] = s.core, X = s.box[0] + bx, Y = s.box[1] + by, u = s.u;
  const [head, rest] = useMemo(() => countryArt(w).split('<!--cells-->'), [w]), cells = useMemo(() => cellsOf(w), [w]), thrones = seatsNow(o), ways = new Map(sel && !quiet ? waysOf(o, sel).map((x) => [x.to, x.way]) : []);
  const look = aim ?? went?.at ?? sel?.at ?? show; useEffect(() => { const el = box.current; if (!el || !look || el.scrollWidth <= el.clientWidth + 2) return; const x = ((s.at[look][0] - X) / bw) * el.scrollWidth - el.clientWidth / 2, y = ((s.at[look][1] - Y) / bh) * el.scrollHeight - el.clientHeight / 2; el.scrollTo({ left: x, top: y, behavior: 'smooth' }); }, [look]);
  // what lies under the map grows with the country that is looked at, and the whole world slid and shrank under the hand (R789b): it is drawn for the most room that this window has given it
  useLayoutEffect(() => {
    const el = box.current; if (!el || quiet) return; let win = '', most = 0;
    const lay = () => { const now = `${window.innerWidth}x${window.innerHeight}`, h = el.clientHeight; if (now !== win) { win = now; most = 0; } if (h <= most) return; most = h; el.style.setProperty('--tall', `${h}px`); };
    lay(); if (typeof ResizeObserver === 'undefined') return; const ro = new ResizeObserver(lay); ro.observe(el); return () => ro.disconnect();
  }, [quiet]);
  // only a country that would lie under the panel is brought up
  useEffect(() => { const el = box.current, at = aim && !quiet ? el?.querySelector<HTMLElement>(`[data-place="${aim}"]`) : undefined; if (!el || !at) return; const low = at.getBoundingClientRect().bottom + 18 - el.getBoundingClientRect().bottom; if (low > 0) el.scrollTo({ top: el.scrollTop + low }); }, [aim, quiet]);
  const pos = (k: string) => ({ left: `${((s.at[k][0] - X) / bw) * 100}%`, top: `${((s.at[k][1] - Y) / bh) * 100}%` }), cls = (p: number): string => (p < 0 ? 'orb-none' : `orb-p${p}`);
  return <div class={`orb-map ${quiet ? 'orb-quiet' : ''}`} ref={box}><div class="orb-sheet" style={{ '--ratio': String(bw / bh) }}>
    <svg viewBox={`${X} ${Y} ${bw} ${bh}`} aria-hidden="true" focusable="false">
      <g dangerouslySetInnerHTML={{ __html: head }} />
      <g clip-path="url(#cq-land)">{KEYS.map((k) => <path key={k} class={`orb-cell ${cls(o.owner[k])} ${ways.has(k) && k !== sel?.at ? 'can' : ''} ${aim === k ? 'aim' : ''}`} d={cells[k]} />)}</g>
      <g dangerouslySetInnerHTML={{ __html: rest }} />
      {went?.from && went.from !== went.at && <g key={`${o.news.length}`} class={`orb-went ${cls(went.p)}`} dangerouslySetInnerHTML={{ __html: marchArt(w, went.from, went.at, 'orb-road') }} />}
      {sel && aim && aim !== sel.at && ways.has(aim) && <g class={cls(sel.p)} dangerouslySetInnerHTML={{ __html: marchArt(w, sel.at, aim, 'cq-mean') }} />}
      {KEYS.map((k) => <g key={k} class={cls(o.owner[k])} transform={`translate(${s.at[k][0]} ${s.at[k][1]}) scale(${SIZE * u * 0.115})`} dangerouslySetInnerHTML={{ __html: townArt(thrones.has(k) ? 'seat' : land(o, k).walls ? 'walls' : 'open', o.owner[k] < 0 ? 'none' : 'mine', land(o, k).walls ? o.garr[k] : 0) }} />)}
      {o.hosts.map((h) => { const [x, y] = s.at[h.at], camp = besieged(o, h.at); return <g key={h.id} class={`cq-army ${cls(h.p)} ${h.done && h.p === o.me ? 'orb-done' : ''}`} style={{ transform: `translate(${x + (camp ? -2.7 : 2.6) * u}px, ${y + 0.75 * u}px)` }}><g transform={`scale(${0.037 * u})`}>{sel === h && <ellipse class="cq-on" cx="0" cy="2" rx="60" ry="17" />}<g dangerouslySetInnerHTML={{ __html: chiefArt(flagOf(o, h.p), 0) }} /></g></g>; })}
    </svg>
    {KEYS.map((k) => { const l = land(o, k), h = hostAt(o, k), way = ways.get(k), own = o.owner[k];
      return <button key={k} class={`orb-at orb-${l.tag ?? 'b'} ${way ? 'can' : ''} ${aim === k ? 'aim' : ''} ${h ? 'has' : ''}`} style={pos(k)} data-place={k} disabled={!onPlace} onClick={() => onPlace?.(k)}
        aria-label={`${l.name}, ${own < 0 ? 'nobody\'s' : own === o.me ? 'yours' : nameOf(o, own)}, ${o.garr[k]} ${o.garr[k] === 1 ? 'band' : 'bands'}${h ? `. ${h.chief.name}${h.p === o.me ? ', yours,' : ''} is here with ${h.units.length}` : ''}${way ? `. ${WAY[way]}` : ''}`}>
        <span class="orb-name">{l.name}</span>{h && <span class={`orb-who ${cls(h.p)} ${besieged(o, k) ? 'camp' : ''}`}>{quiet ? h.units.length : `${surname(h.chief.name)} ${h.units.length}`}</span>}</button>; })}
  </div></div>;
}
