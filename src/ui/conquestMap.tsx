// Conquest: the map with its towns, roads and armies. Everything that can be pressed on it is a button that lies over the picture.
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { seatCounts } from '../engine/conquest/ownFirsts';
import { canGo, oddsAt, seatOf, type Way } from '../engine/conquest/rules';
import { armiesOf, armyAt, other, placeOf, sideOf, war, type Army, type Conquest } from '../engine/conquest/state';
import { armyArt, countryArt, heldArt, marchArt, sheetOf, townArt } from './conquestArt';
import { crossArt } from './conquestOwn';
import { pct, surname } from './conquestKit';
import { campArt, signsArt } from './conquestSigns';

export interface MapProps { c: Conquest; sel?: number; aim?: string; onPlace?: (k: string) => void; quiet?: boolean; flash?: string; label?: boolean }
export function WarMap({ c, sel, aim, onPlace, quiet, flash }: MapProps) {
  const w = war(c), s = useMemo(() => sheetOf(w), [w]), box = useRef<HTMLDivElement>(null), sheet = useRef<HTMLDivElement>(null), [at, setAt] = useState({ k: 0, x: 0, y: 0, vw: 0 });
  const chosen = c.armies.find((a) => a.id === sel), look = aim ?? chosen?.at ?? armiesOf(c, c.me)[0]?.at;
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const lay = () => { const vw = el.clientWidth, vh = el.clientHeight, fit = Math.min(vw / s.core[2], vh / s.core[3]), k = Math.max(fit, quiet ? 0 : 8.6 / s.u); setAt((o) => { const cw = s.core[2] * k, ch = s.core[3] * k, p = look ? s.at[look] : undefined;
      const px = p ? (p[0] - s.box[0]) * k : 0, py = p ? (p[1] - s.box[1]) * k : 0, x0 = s.core[0] * k, y0 = s.core[1] * k;
      const x = cw <= vw + 1 ? (vw - cw) / 2 - x0 : Math.min(-x0 + 8, Math.max(vw - cw - x0 - 8, vw / 2 - px)), y = ch <= vh + 1 ? (vh - ch) / 2 - y0 : Math.min(-y0, Math.max(vh - ch - y0, vh / 2 - py));
      // the sheet stays where the finger has put it, as long as what is looked at can be seen
      if (o.k === k && o.vw === vw && p && px + o.x > 60 && px + o.x < vw - 60) return o; return { k, x, y, vw }; }); };
    lay(); if (typeof ResizeObserver === 'undefined') return; const ro = new ResizeObserver(lay); ro.observe(el); return () => ro.disconnect();
  }, [s, look, quiet]);
  // a narrow screen shows a part of the war, and the rest is a push of the finger away
  const drag = useRef<{ x: number; y: number; ox: number; oy: number; on: boolean } | undefined>(undefined);
  const moved = (e: PointerEvent) => { const d = drag.current, el = box.current; if (!d || !el) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.on && Math.hypot(dx, dy) < 8) return; d.on = true; const cw = s.core[2] * at.k, ch = s.core[3] * at.k, x0 = s.core[0] * at.k, y0 = s.core[1] * at.k; setAt((o) => ({ ...o, ...(cw > o.vw + 1 ? { x: Math.min(-x0 + 8, Math.max(o.vw - cw - x0 - 8, d.ox + dx)) } : {}), ...(ch > el.clientHeight + 1 ? { y: Math.min(-y0, Math.max(el.clientHeight - ch - y0, d.oy + dy)) } : {}) })); };
  const country = useMemo(() => countryArt(w), [w]), [head, rest] = country.split('<!--cells-->'), kept = Object.values(c.towns).map((t) => t.owner).join(''), cells = useMemo(() => heldArt(c), [w, kept, c.me]);
  // a wreath on each seat that is worth something to the other side
  const wreath = useMemo(() => new Set(([c.me, other(c.me)] as const).filter((x) => seatCounts(c, x)).map((x) => seatOf(c, other(x)))), [w, kept, c.me]);
  const go = chosen && !c.fight && c.phase === 'mine' ? canGo(c, chosen) : [], ways = new Map<string, Way>(go.map((g) => [g.to, g.way]));
  const pos = (k: string) => ({ left: `${((s.at[k][0] - s.box[0]) / s.box[2]) * 100}%`, top: `${((s.at[k][1] - s.box[1]) / s.box[3]) * 100}%` });
  // where armies stand close together the buttons lie over each other: a press on a town itself is that town's, whoever's name is on top
  const under = (e: MouseEvent, k: string): string => {
    const r = sheet.current?.getBoundingClientRect(); if (!e.detail || !r) return k;
    const far = (q: string) => Math.hypot(r.left + ((s.at[q][0] - s.box[0]) / s.box[2]) * r.width - e.clientX, r.top + ((s.at[q][1] - s.box[1]) / s.box[3]) * r.height - 10 - e.clientY), n = Object.keys(w.places).sort((a, b) => far(a) - far(b))[0];
    return far(n) < 20 ? n : k;
  };
  const size = Math.max(0.082 * s.u, Math.min(0.13 * s.u, at.k ? 1.12 / at.k : 0.11 * s.u)), figure = size * 0.37;
  return (
    <div class={`cq-map ${quiet ? 'cq-quiet' : ''}`} ref={box} onPointerDown={(e) => { if (!quiet) drag.current = { x: e.clientX, y: e.clientY, ox: at.x, oy: at.y, on: false }; }} onPointerMove={moved} onPointerUp={() => { setTimeout(() => { drag.current = undefined; }, 0); }} onPointerLeave={() => { drag.current = undefined; }}>
      {at.k > 0 && <div class="cq-sheet" ref={sheet} style={{ width: `${s.box[2] * at.k}px`, height: `${s.box[3] * at.k}px`, transform: `translate(${at.x}px, ${at.y}px)` }}>
        <svg viewBox={s.box.join(' ')} aria-hidden="true" focusable="false">
          <g dangerouslySetInnerHTML={{ __html: head }} /><g dangerouslySetInnerHTML={{ __html: cells }} /><g dangerouslySetInnerHTML={{ __html: rest }} />
          {w.crossings && <g dangerouslySetInnerHTML={{ __html: crossArt(c) }} />}
          {!quiet && at.k > 0 && <g dangerouslySetInnerHTML={{ __html: signsArt(c, size) }} />}
          {!quiet && c.phase === 'mine' && c.plan.map((p) => { const a = c.armies.find((x) => x.id === p.army); return a && a.at !== p.to ? <g key={`p${p.army}`} dangerouslySetInnerHTML={{ __html: marchArt(w, a.at, p.to, 'cq-plan') }} /> : null; })}
          {chosen && aim && ways.has(aim) && <g dangerouslySetInnerHTML={{ __html: marchArt(w, chosen.at, aim, 'cq-mean') }} />}
          {Object.keys(w.places).map((k) => { const t = c.towns[k], tone = t.owner === 2 ? 'free' : t.owner === c.me ? 'mine' : 'his'; return <g key={k} class={flash === k ? 'cq-flash' : undefined} transform={`translate(${s.at[k][0]} ${s.at[k][1]}) scale(${size})`} dangerouslySetInnerHTML={{ __html: `${ways.has(k) ? '<ellipse class="cq-can" cx="0" cy="0" rx="27" ry="9"/>' : ''}${townArt(placeOf(c, k).rank, tone, t.garr, placeOf(c, k).camp)}` }} />; })}
          {c.armies.map((a) => { const p = s.at[a.at], right = facing(c, a, s.at); return <g key={a.id} class={`cq-army ${a.watch && a.side !== c.me ? 'away' : ''}`} style={{ transform: `translate(${p[0] + (right ? 1 : -1) * size * 12}px, ${p[1] + size * 36}px)` }}><g transform={`scale(${(right ? 1 : -1) * figure} ${figure})`} dangerouslySetInnerHTML={{ __html: `${sel === a.id ? '<ellipse class="cq-on" cx="-46" cy="2" rx="92" ry="17"/>' : ''}${armyArt(c, a.side, a.units)}${campArt(!!a.dug)}` }} /></g>; })}
        </svg>
        {Object.entries(w.places).map(([k, p]) => {
          const t = c.towns[k], mine = armyAt(c, k, c.me), his = armyAt(c, k, other(c.me)), way = ways.get(k), odds = way && chosen && (way === 'field' || way === 'sea') ? oddsAt(c, chosen, k, []) : undefined;
          const whose = t.owner === 2 ? 'of neither side' : t.owner === c.me ? 'yours' : sideOf(c, other(c.me)).name;
          return <button key={k} class={`cq-at tag-${(mine || his) && !quiet && (p.tag ?? 'b') === 'b' ? 't' : p.tag ?? 'b'} ${mine ? 'has' : ''} ${way ? 'can' : ''} ${aim === k ? 'aim' : ''}`} style={pos(k)} data-place={k} data-first={chosen?.at === k ? true : undefined} disabled={!onPlace} onClick={(e) => { if (!drag.current?.on) onPlace?.(under(e, k)); }}
            aria-label={`${p.name}, ${whose}${p.rank !== 'open' ? `, ${t.garr} bands on the walls` : ''}${mine ? `. ${mine.chief.name} stands here, ${mine.units.length} bands` : ''}${his ? `. ${his.chief.name} is here, ${his.units.length} bands` : ''}${way ? `. ${WAYS[way]}` : ''}`}>
            <span class="cq-name">{wreath.has(k) && <Wreath side={k === seatOf(c, c.me) ? 'mine' : 'his'} />}{p.name}{odds !== undefined && <b> {pct(odds)}</b>}</span>
            {!quiet && his && <span class="cq-who his">{surname(his.chief.name)} {his.units.length}{his.watch ? ', out of sight' : c.phase === 'mine' && c.plan.some((q) => q.army === his.id && q.to === k) ? ', to storm' : ''}</span>}{!quiet && mine && <span class="cq-who mine">{surname(mine.chief.name)} {mine.units.length}</span>}
          </button>;
        })}
      </div>}
    </div>
  );
}
/** The seat of each side: without it nobody wins. */
const Wreath = ({ side }: { side: 'mine' | 'his' }) => <svg class="cq-seat" viewBox="-15 -29 30 30" aria-hidden="true" focusable="false"><g fill={`var(--cq-${side})`} stroke={`var(--cq-${side})`} stroke-width="1.6" stroke-linejoin="round"><path d="M0 -1C-11 -3 -14 -14 -8 -25M0 -1C11 -3 14 -14 8 -25" fill="none" />{[-1, 1].map((d) => [[5, -3], [10, -8], [12, -14.500], [10.500, -21]].map(([x, y]) => <path key={`${d}${x}`} d={`M${d * x} ${y}q${d * 5} -.5 ${d * 4} -6.500q${-d * 5} 1 ${-d * 4} 6.500Z`} />))}</g></svg>;
/** An army looks towards the nearest of the other side, and its men stand behind it. */
const facing = (c: Conquest, a: Army, at: Record<string, [number, number]>): boolean => { const p = at[a.at], foe = c.armies.filter((x) => x.side !== a.side).sort((x, y) => Math.hypot(at[x.at][0] - p[0], at[x.at][1] - p[1]) - Math.hypot(at[y.at][0] - p[0], at[y.at][1] - p[1]) || x.id - y.id)[0]; return !foe ? a.side === c.me : at[foe.at][0] === p[0] ? a.side === c.me : at[foe.at][0] > p[0]; };
export const WAYS: Record<Way, string> = { move: 'You can march there', take: 'It is open: you can walk in', field: 'You would have to fight', sit: 'You would stand before its walls', siege: 'You would have to storm it', sea: 'His ships would stop you' };
