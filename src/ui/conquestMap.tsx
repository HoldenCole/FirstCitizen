// Conquest: the map with its towns, roads and armies. Everything that can be pressed on it is a button that lies over the picture.
import { duxTag } from './conquestDux';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { seatCounts } from '../engine/conquest/ownFirsts';
import { canGo, oddsGoing, seatOf, type Way } from '../engine/conquest/rules';
import { offerOf } from '../engine/conquest/read';
import { armiesOf, armyAt, other, placeOf, sideOf, war, type Army, type Conquest } from '../engine/conquest/state';
import { armyArt, cellsOf, chiefArt, countryArt, heldArt, marchArt, sheetOf, townArt } from './conquestArt';
import { crossArt } from './conquestOwn';
import { nameIn, pct } from './conquestKit';
import './war.css';
import { besieged } from './conquestArt';
import { planned, reachArt, shadows, trails } from './conquestSight';
import { seenAt, sees } from '../engine/conquest/sight';
import { layMap, seasonArt, siegeSmoke, type MapTown, shiftArt } from './warMap';
import { campArt, signRoom, signsArt } from './conquestSigns';

/** How broad a word is on the page, in the letters it is written in; near enough by count until those are there. */
const RULER = new Map<string, number>(); let pen: CanvasRenderingContext2D | null | undefined;
function broad(t: string, font: string, letter: number): number {
  const key = font + t, have = RULER.get(key); if (have !== undefined) return have;
  if (typeof document === 'undefined' || !document.fonts?.check(font)) return t.length * letter;
  pen ??= document.createElement('canvas').getContext('2d'); if (!pen) return t.length * letter;
  pen.font = font; const w = Math.ceil(pen.measureText(t).width) + 2; RULER.set(key, w); return w;
}

export interface MapProps { c: Conquest; sel?: number; aim?: string; onPlace?: (k: string) => void; quiet?: boolean; flash?: string; label?: boolean; /** the battles of the war in their order, to be numbered where they were fought */ marks?: { at: string; won: boolean }[] }
export function WarMap({ c, sel, aim, onPlace, quiet, flash, marks }: MapProps) {
  const w = war(c), s = useMemo(() => sheetOf(w), [w]), box = useRef<HTMLDivElement>(null), sheet = useRef<HTMLDivElement>(null), [at, setAt] = useState({ k: 0, x: 0, y: 0, vw: 0 });
  const chosen = c.armies.find((a) => a.id === sel), look = aim ?? chosen?.at ?? armiesOf(c, c.me)[0]?.at;
  // how near he looks: 1 is the scale at which every name can be read; two fingers, or the wheel, change it between the whole war and near by
  /** The height that the map is drawn for. What lies under the map grows and shrinks with every town that is looked at, and the map used to slide away and change its size under the hand each time (R788): it is drawn for the most room that this window has given it. */
  const tall = useRef({ win: '', vh: 0 }), room = (el: HTMLElement): number => { if (quiet) return el.clientHeight; const win = `${window.innerWidth}x${window.innerHeight}`; tall.current = { win, vh: Math.max(tall.current.win === win ? tall.current.vh : 0, el.clientHeight) }; return tall.current.vh; };
  /** What stands at the top of the map, under "Ask the staff", can be drawn down from there. */
  const TOP = quiet ? 0 : 34;
  const zoom = useRef(1), scales = (el: HTMLElement) => { const fit = Math.min(el.clientWidth / s.core[2], room(el) / s.core[3]), base = Math.max(fit, quiet ? 0 : 8.6 / s.u); return { fit, base, most: base * 1.8 }; };
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const lay = () => { const vw = el.clientWidth, vh = el.clientHeight, z = scales(el), k = Math.min(z.most, Math.max(z.fit, z.base * zoom.current)); setAt((o) => { const cw = s.core[2] * k, ch = s.core[3] * k, p = look ? s.at[look] : undefined;
      const px = p ? (p[0] - s.box[0]) * k : 0, py = p ? (p[1] - s.box[1]) * k : 0, x0 = s.core[0] * k, y0 = s.core[1] * k;
      const x = cw <= vw + 1 ? (vw - cw) / 2 - x0 : Math.min(-x0 + 8, Math.max(vw - cw - x0 - 8, vw / 2 - px)), y = ch <= vh + 1 ? (vh - ch) / 2 - y0 : Math.min(TOP - y0, Math.max(vh - ch - y0, vh / 2 - py));
      // the sheet stays where the finger has put it, as long as what is looked at can be seen
      if (o.k === k && o.vw === vw && p && px + o.x > 0 && px + o.x < vw) { if (quiet) return o; const side = Math.min(70, vw / 5), xs = Math.min(-x0 + 8, Math.max(vw - cw - x0 - 8, px + o.x < side ? side - px : px + o.x > vw - side ? vw - side - px : o.x)), xn = cw <= vw + 1 ? o.x : xs; const low = vh - ch - y0, high = ch > vh + 1 ? TOP - y0 : -y0, held = Math.min(Math.max(high, low), Math.max(Math.min(high, low), o.y)), up = py + held > vh - 34 ? vh - 34 - py : py + held < 60 ? 60 - py : held; return Math.abs(up - o.y) < 1 && Math.abs(xn - o.x) < 1 ? o : { ...o, x: xn, y: up }; } return { k, x, y, vw }; }); };
    lay(); if (typeof ResizeObserver === 'undefined') return; const ro = new ResizeObserver(lay); ro.observe(el); return () => ro.disconnect();
  }, [s, look, quiet]);
  // a narrow screen shows a part of the war, and the rest is a push of the finger away
  const drag = useRef<{ x: number; y: number; ox: number; oy: number; on: boolean } | undefined>(undefined);
  const moved = (e: PointerEvent) => { const d = drag.current, el = box.current; if (!d || !el) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!d.on && Math.hypot(dx, dy) < 8) return; d.on = true; const cw = s.core[2] * at.k, ch = s.core[3] * at.k, x0 = s.core[0] * at.k, y0 = s.core[1] * at.k; setAt((o) => ({ ...o, ...(cw > o.vw + 1 ? { x: Math.min(-x0 + 8, Math.max(o.vw - cw - x0 - 8, d.ox + dx)) } : {}), ...(ch > el.clientHeight + 1 ? { y: Math.min(TOP - y0, Math.max(el.clientHeight - ch - y0, d.oy + dy)) } : {}) })); };
  const fingers = useRef(new Map<number, { x: number; y: number }>()), [pinch, setPinch] = useState<{ d: number; f: number; x: number; y: number } | undefined>(undefined);
  /** the sheet at another scale, with the point between the fingers where it was */
  const nearer = (f: number, x: number, y: number) => { const el = box.current; if (!el) return; const z = scales(el), k = Math.min(z.most, Math.max(z.fit, at.k * f)), g = k / at.k, cw = s.core[2] * k, ch = s.core[3] * k, x0 = s.core[0] * k, y0 = s.core[1] * k, vw = el.clientWidth, vh = el.clientHeight; if (Math.abs(g - 1) < 0.005) return; zoom.current = k / z.base;
    setAt({ k, vw, x: cw <= vw + 1 ? (vw - cw) / 2 - x0 : Math.min(-x0 + 8, Math.max(vw - cw - x0 - 8, x - (x - at.x) * g)), y: ch <= vh + 1 ? (vh - ch) / 2 - y0 : Math.min(TOP - y0, Math.max(vh - ch - y0, y - (y - at.y) * g)) }); };
  const down = (e: PointerEvent) => { if (quiet) return; const l = fingers.current; l.set(e.pointerId, { x: e.clientX, y: e.clientY }); drag.current = { x: e.clientX, y: e.clientY, ox: at.x, oy: at.y, on: false };
    if (l.size === 2) { const [p, q] = [...l.values()], r = box.current!.getBoundingClientRect(); drag.current.on = true; setPinch({ d: Math.max(20, Math.hypot(p.x - q.x, p.y - q.y)), f: 1, x: (p.x + q.x) / 2 - r.left, y: (p.y + q.y) / 2 - r.top }); } };
  const move = (e: PointerEvent) => { const l = fingers.current; if (l.has(e.pointerId)) l.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (!pinch) { moved(e); return; } if (l.size < 2) return; const [p, q] = [...l.values()], z = scales(box.current!); setPinch({ ...pinch, f: Math.min(z.most / at.k, Math.max(z.fit / at.k, Math.hypot(p.x - q.x, p.y - q.y) / pinch.d)) }); };
  const up = (e: PointerEvent) => { fingers.current.delete(e.pointerId); if (pinch) { nearer(pinch.f, pinch.x, pinch.y); setPinch(undefined); } if (!fingers.current.size) setTimeout(() => { drag.current = undefined; }, 0); };
  const country = useMemo(() => countryArt(w), [w]), [head, rest] = country.split('<!--cells-->'), kept = Object.values(c.towns).map((t) => t.owner).join(''), cells = useMemo(() => heldArt(c), [w, kept, c.me]);
  // a wreath on each seat that is worth something to the other side
  const wreath = useMemo(() => new Set(([c.me, other(c.me)] as const).filter((x) => seatCounts(c, x)).map((x) => seatOf(c, other(x)))), [w, kept, c.me]);
  // what has changed hands since the last look
  const seenAs = useRef({ w, kept, nth: 0, art: '' }); if (seenAs.current.w !== w || seenAs.current.kept !== kept) { const o = seenAs.current, tone = (x: string) => (+x === 2 ? 'none' : +x === c.me ? 'mine' : 'his'), list = o.w === w && !quiet ? Object.keys(c.towns).flatMap((k, i) => (o.kept[i] !== kept[i] ? [{ k, from: tone(o.kept[i]), to: tone(kept[i]) }] : [])) : []; seenAs.current = { w, kept, nth: o.nth + 1, art: shiftArt(cellsOf(w), list.slice(0, 6), s.u) }; }
  const go = chosen && !c.fight && c.phase === 'mine' ? canGo(c, chosen) : [], ways = new Map<string, Way>(go.map((g) => [g.to, g.way]));
  const pos = (k: string) => ({ left: `${((s.at[k][0] - s.box[0]) / s.box[2]) * 100}%`, top: `${((s.at[k][1] - s.box[1]) / s.box[3]) * 100}%` });
  // where armies stand close together the buttons lie over each other: a press on a town itself is that town's, whoever's name is on top
  const under = (e: MouseEvent, k: string): string => {
    const r = sheet.current?.getBoundingClientRect(); if (!e.detail || !r) return k;
    const far = (q: string) => Math.hypot(r.left + ((s.at[q][0] - s.box[0]) / s.box[2]) * r.width - e.clientX, r.top + ((s.at[q][1] - s.box[1]) / s.box[3]) * r.height - 10 - e.clientY), n = Object.keys(w.places).sort((a, b) => far(a) - far(b))[0];
    return far(n) < 20 ? n : k;
  };
  const size = Math.max(0.082 * s.u, Math.min(0.13 * s.u, at.k ? 1.12 / at.k : 0.11 * s.u)), figure = size * 0.37;
  // the names and the armies, each where it covers nothing (ui/warMap.ts)
  /** by the keys one comes to towns that lie outside the frame: the map goes there, and only as far as it must */
  const bring = (k: string) => { const el = box.current; if (!el || quiet || drag.current) return; const [X, Y] = px(k), to = (o: number, v: number, room: number) => (v + o > 16 && v + o < room - 16 ? o : Math.min(room - 70 - v, Math.max(70 - v, o))); setAt((o) => ({ ...o, x: to(o.x, X, o.vw), y: to(o.y, Y, el.clientHeight) })); };
  const small = at.vw < 700, px = (k: string): [number, number] => [(s.at[k][0] - s.box[0]) * at.k, (s.at[k][1] - s.box[1]) * at.k], fig = figure * at.k, stout = (a: Army) => 0.1 + Math.ceil(Math.min(8, a.units.length) / 2);
  const odds = (k: string) => { const way = ways.get(k); return way && chosen && (way === 'field' || way === 'sea') ? way === 'field' ? offerOf(c, chosen, k).p : oddsGoing(c, chosen, k) : undefined; }, whoSays = (a: Army) => `${nameIn(c, a)}${duxTag(c, a)} ${a.units.length}${a.side !== c.me && a.watch ? ', out of sight' : a.side !== c.me && c.phase === 'mine' && c.plan.some((q) => q.army === a.id && q.to === a.at) ? ', to storm' : ''}`;
  const [, again] = useState(0); useEffect(() => { let on = true; void document.fonts?.ready.then(() => { if (on) again(1); }); return () => { on = false; }; }, []);
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, says = (a: Army) => broad(whoSays(a), `600 ${(small ? 0.9 : 0.95) * rem}px Spectral`, 7.6) + 4, called = (t: string) => broad(t, `${(small ? 0.95 : quiet ? 0.9 : 1.02) * rem}px Marcellus`, small || quiet ? 7.5 : 8.4) + 4;
  const towns: MapTown[] = Object.entries(w.places).map(([k, p]) => ({ k, x: px(k)[0], y: px(k)[1], nw: called(p.name) + (wreath.has(k) ? 22 : 0) + (odds(k) !== undefined ? broad(` ${pct(odds(k)!)}${ways.get(k) === 'sea' ? ' at sea' : ''}`, `600 ${(small ? 0.9 : 1) * rem}px Spectral`, 9) : 0) + (marks?.filter((m) => m.at === k).length ?? 0) * 15, tag: p.tag, half: size * at.k * 25, ...signRoom(p, px(k)[0], px(k)[1], size * at.k), ...(!quiet && besieged(c, k) && sees(c, k) ? { smoke: true } : {}) }));
  // who is seen on the map: your own, and his that somebody looks at; the rest where they were seen last
  const there = quiet ? c.armies : c.armies.filter((a) => a.side === c.me || sees(c, a.at)), gone = quiet ? [] : shadows(c).filter((q, i, l) => l.findIndex((x) => x.at === q.at) === i), wasHere = (q: { a: Army; turn: number }) => `${nameIn(c, q.a)}, turn ${q.turn}`;
  const bodies = quiet ? [] : [...there].sort((a, b) => Number(b.side === c.me) - Number(a.side === c.me) || a.id - b.id).map((a) => ({ id: a.id, at: a.at, w: Math.max(says(a), (112 + stout(a) * 34) * fig), thin: Math.max(says(a), 112 * fig), h: 112 * fig + 17 })).concat(gone.map((q) => ({ id: -q.a.id, at: q.at, w: Math.max(broad(wasHere(q), `600 ${(small ? 0.9 : 0.95) * rem}px Spectral`, 7.6) + 4, 112 * fig), thin: 0, h: 112 * fig + 17 })));
  // it is worked out again only when something on the map has moved
  const lay = useMemo(() => (at.k > 0 ? layMap(towns, bodies, { x: s.core[0] * at.k, y: s.core[1] * at.k, w: s.core[2] * at.k, h: s.core[3] * at.k }) : { names: {}, armies: {} }), [at.k, JSON.stringify([towns, bodies])]);
  const season = useMemo(() => seasonArt(c, s.at, s.u, s.box), [w, c.turn]);
  return (
    <div class={`cq-map ${quiet ? 'cq-quiet' : ''}`} ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={(e) => { fingers.current.delete(e.pointerId); if (!pinch) drag.current = undefined; }} onWheel={(e) => { if (quiet) return; e.preventDefault(); const r = box.current!.getBoundingClientRect(); nearer(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); }}>
      {at.k > 0 && <div class="cq-sheet" ref={sheet} style={{ width: `${s.box[2] * at.k}px`, height: `${s.box[3] * at.k}px`, transform: pinch ? `translate(${pinch.x - (pinch.x - at.x) * pinch.f}px, ${pinch.y - (pinch.y - at.y) * pinch.f}px) scale(${pinch.f})` : `translate(${at.x}px, ${at.y}px)`, ...(pinch ? { transition: 'none' } : {}) }}>
        <svg viewBox={s.box.join(' ')} aria-hidden="true" focusable="false">
          <g dangerouslySetInnerHTML={{ __html: head }} /><g dangerouslySetInnerHTML={{ __html: cells }} /><g dangerouslySetInnerHTML={{ __html: season }} /><g dangerouslySetInnerHTML={{ __html: rest }} />{seenAs.current.art && <g class="cq-shift" key={`h${seenAs.current.nth}`} dangerouslySetInnerHTML={{ __html: seenAs.current.art }} />}
          {w.crossings && <g dangerouslySetInnerHTML={{ __html: crossArt(c) }} />}
          {!quiet && at.k > 0 && <g dangerouslySetInnerHTML={{ __html: signsArt(c, size) }} />}
          {!quiet && c.phase === 'mine' && <g dangerouslySetInnerHTML={{ __html: trails(c) + reachArt(c, aim) + planned(c) }} />}
          {chosen && aim && ways.has(aim) && <g dangerouslySetInnerHTML={{ __html: marchArt(w, chosen.at, aim, 'cq-mean') }} />}
          {Object.keys(w.places).map((k) => { const t = c.towns[k], tone = t.owner === 2 ? 'free' : t.owner === c.me ? 'mine' : 'his'; return <g key={k} class={flash === k ? 'cq-flash' : undefined} transform={`translate(${s.at[k][0]} ${s.at[k][1]}) scale(${size})`} dangerouslySetInnerHTML={{ __html: `${ways.has(k) ? '<ellipse class="cq-can" cx="0" cy="0" rx="27" ry="9"/>' : ''}${townArt(placeOf(c, k).rank, tone, t.garr, placeOf(c, k).camp)}${!quiet && besieged(c, k) && sees(c, k) ? siegeSmoke(k.length) : ''}` }} />; })}
          {!quiet && gone.map((q) => { const b = lay.armies[-q.a.id]; if (!b) return null; const cx = (b.x + b.w / 2) / at.k + s.box[0], cy = (b.y + 104 * fig) / at.k + s.box[1], p = s.at[q.at];
            return <g key={`g${q.a.id}`}>{Math.hypot(cx - p[0], cy - p[1]) * at.k > 74 && <g class="cq-stalk his gone"><path d={`M${p[0]} ${p[1]}L${cx} ${cy}`} stroke-width={2 / at.k} stroke-dasharray={`${5 / at.k} ${4 / at.k}`} /></g>}<g class="cq-army gone" style={{ transform: `translate(${cx}px, ${cy}px)` }}><g transform={`scale(${figure})`} dangerouslySetInnerHTML={{ __html: chiefArt(c, q.a.side) }} /></g></g>; })}
          {there.map((a) => { const b = lay.armies[a.id], right = facing(c, a, s.at); if (!b) return null; const cx = (b.x + b.w / 2) / at.k + s.box[0], cy = (b.y + 104 * fig) / at.k + s.box[1], p = s.at[a.at], back = b.thin ? 6 : 46 + (stout(a) - 1) * 17;
            return <g key={a.id}>{b.off && <g class={`cq-stalk ${a.side === c.me ? 'mine' : 'his'}`}><path class="under" d={`M${p[0]} ${p[1]}L${cx} ${cy}`} stroke-width={5 / at.k} /><path d={`M${p[0]} ${p[1]}L${cx} ${cy}`} stroke-width={2.4 / at.k} /><circle cx={p[0]} cy={p[1]} r={4 / at.k} stroke-width={1.2 / at.k} /></g>}<g class={`cq-army ${a.watch && a.side !== c.me ? 'away' : ''}`} style={{ transform: `translate(${cx + (right ? 1 : -1) * back * figure}px, ${cy}px)` }}><g transform={`scale(${(right ? 1 : -1) * figure} ${figure})`} dangerouslySetInnerHTML={{ __html: `${sel === a.id ? `<ellipse class="cq-on" cx="${-back}" cy="2" rx="${back + 50}" ry="17"/>` : ''}${b.thin ? chiefArt(c, a.side) : armyArt(c, a.side, a.units)}${campArt(!!a.dug)}` }} /></g></g>; })}
        </svg>
        {Object.entries(w.places).map(([k, p]) => {
          const t = c.towns[k], mine = armyAt(c, k, c.me), his = seenAt(c, k), was = quiet || his ? undefined : gone.find((q) => q.at === k), way = ways.get(k), chance = odds(k), nm = lay.names[k], [bx, by] = px(k), stand = (a: Army, as = 1) => { const b = lay.armies[a.id * as]; return b ? { left: `${b.x - bx + 29}px`, top: `${b.y - by + 34}px`, width: `${b.w}px`, height: `${b.h}px` } : undefined; };
          const whose = t.owner === 2 ? 'of neither side' : t.owner === c.me ? 'yours' : sideOf(c, other(c.me)).name;
          return <button key={k} class={`cq-at ${mine ? 'has' : ''} ${way ? 'can' : ''} ${aim === k ? 'aim' : ''}`} style={pos(k)} data-place={k} data-first={chosen?.at === k ? true : undefined} disabled={!onPlace} onFocus={() => bring(k)} onClick={(e) => { if (!drag.current?.on) onPlace?.(under(e, k)); }}
            aria-label={`${p.name}, ${whose}${p.rank !== 'open' ? `, ${t.garr} ${t.garr === 1 ? 'band' : 'bands'} on the walls` : ''}${mine ? `. ${mine.chief.name} stands here, ${mine.units.length} ${mine.units.length === 1 ? 'band' : 'bands'}` : ''}${his ? `. ${his.chief.name} is here, ${his.units.length} ${his.units.length === 1 ? 'band' : 'bands'}` : ''}${was ? `. ${was.a.chief.name} was here on turn ${was.turn}` : ''}${way ? `. ${WAYS[way]}` : ''}`}>
            <span class="cq-name" style={nm && { left: `${nm.x - bx + (quiet ? 15 : 29)}px`, top: `${nm.y - by + (quiet ? 20 : 34)}px`, width: `${nm.w}px` }}>{wreath.has(k) && <Wreath side={k === seatOf(c, c.me) ? 'mine' : 'his'} />}{p.name}{chance !== undefined && <b> {pct(chance)}{way === 'sea' ? ' at sea' : ''}</b>}{marks?.map((m, i) => (m.at === k ? <i class={m.won ? 'won' : 'lost'} key={i}>{i + 1}</i> : null))}</span>
            {!quiet && his && <span class="cq-who his" style={stand(his)}>{whoSays(his)}</span>}{was && <span class="cq-who his gone" style={stand(was.a, -1)}>{wasHere(was)}</span>}{!quiet && mine && <span class="cq-who mine" style={stand(mine)}>{whoSays(mine)}</span>}
          </button>;
        })}
      </div>}
    </div>
  );
}
/** The seat of each side: without it nobody wins. */
const Wreath = ({ side }: { side: 'mine' | 'his' }) => <svg class="cq-seat" viewBox="-15 -29 30 30" aria-hidden="true" focusable="false"><g fill={`var(--cq-${side})`} stroke={`var(--cq-${side})`} stroke-width="1.6" stroke-linejoin="round"><path d="M0 -1C-11 -3 -14 -14 -8 -25M0 -1C11 -3 14 -14 8 -25" fill="none" />{[-1, 1].map((d) => [[5, -3], [10, -8], [12, -14.500], [10.500, -21]].map(([x, y]) => <path key={`${d}${x}`} d={`M${d * x} ${y}q${d * 5} -.5 ${d * 4} -6.500q${-d * 5} 1 ${-d * 4} 6.500Z`} />))}</g></svg>;
/** An army looks towards the nearest of the other side, and its men stand behind it. */
const facing = (c: Conquest, a: Army, at: Record<string, [number, number]>): boolean => { const p = at[a.at], foe = c.armies.filter((x) => x.side !== a.side && (x.side === c.me || sees(c, x.at))).sort((x, y) => Math.hypot(at[x.at][0] - p[0], at[x.at][1] - p[1]) - Math.hypot(at[y.at][0] - p[0], at[y.at][1] - p[1]) || x.id - y.id)[0]; return !foe ? a.side === c.me : at[foe.at][0] === p[0] ? a.side === c.me : at[foe.at][0] > p[0]; };
export const WAYS: Record<Way, string> = { move: 'You can march there', take: 'It is open: you can walk in', field: 'You would have to fight', sit: 'You would stand before its walls', siege: 'You would have to storm it', sea: 'His ships would stop you' };
