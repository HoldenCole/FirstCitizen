// Conquest (R740): the hall of a house. Its men in their order, the country they have fought over with the places that each of
// them took, what they brought home, the triumph to be seen again, and the evenings that nobody has had yet.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { warOf, type WarId } from '../data/conquest';
import { BATTLES, type BattleId } from '../data/conquest/battles';
import { LAKES_PATH, LAND_PATH, project, RIVERS } from '../data/mapPath';
import { fame, houseName, manOf, SCARS, short, type House, type Man, type Past } from '../engine/conquest/dux';
import { marks, pastLine, span, undone, type Goal, type Mark } from '../engine/conquest/duxTold';
import { WAYS } from '../engine/conquest/duxWays';
import { newConquest } from '../engine/conquest/rules';
import type { Conquest, Who } from '../engine/conquest/state';
import { yearLabel } from '../engine/util';
import { DuxFace } from './conquestDux';
import { houses } from './conquestDuxKeep';
import { records, Wreath } from './conquestBattles';
import { colours, Verb } from './conquestKit';
import { laurels } from './conquestKeep';
import { moveFocus, typing } from './keys';
import * as F from './stageFigures';
import { EndScene } from './warEnd';
import './war.css';
import './conquestDux.css';

const low = (t: string): string => t.replace(/^The /, 'the ');
const [X0, Y0] = project(-10.5, 53.5), [X1, Y1] = project(45.5, 27), BOX = [X0, Y0, X1 - X0, Y1 - Y0] as const;
/** The known world, and on it where the house has been: a town that was taken, a field that was won or lost, a grave. */
function World({ h, man }: { h: House; man: number }) {
  const box = useRef<HTMLDivElement>(null), [k, setK] = useState(0); useLayoutEffect(() => { const el = box.current; if (!el) return; const see = () => { const r = el.getBoundingClientRect(); setK(Math.max(r.width / BOX[2], r.height / BOX[3])); }; see(); const o = new ResizeObserver(see); o.observe(el); return () => o.disconnect(); }, []);
  const art = useMemo(() => `<path d="${LAND_PATH}" fill="none" stroke="var(--cq-shoal)" stroke-width="7" stroke-linejoin="round"/><path d="${LAND_PATH}" fill="var(--cq-land)" stroke="var(--cq-coast)" stroke-width="1.2"/>${RIVERS.map((r) => `<path d="${r.d}" fill="none" stroke="var(--cq-river)" stroke-width="1.3"/>`).join('')}<path d="${LAKES_PATH}" fill="var(--cq-sea)"/>`, []);
  const all = useMemo(() => marks(h), [h, h.wars.length]), said: [number, number, number, number][] = [], u = k ? 1 / k : 1, put = (m: Mark, x: number, y: number): { x: number; y: number; end: 'start' | 'end' | 'middle' } | undefined => {
    const w = (m.name.length * 7.6 + 6) * u, t = 17 * u; for (const [px, py, end] of [[x + 9 * u, y + 5 * u, 'start'], [x - 9 * u, y + 5 * u, 'end'], [x, y - 11 * u, 'middle'], [x, y + 21 * u, 'middle']] as const) { const a = end === 'start' ? px : end === 'end' ? px - w : px - w / 2, b = [a, py - t, a + w, py + 4 * u] as [number, number, number, number]; if (!said.some((q) => a < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) { said.push(b); return { x: px, y: py, end }; } } return undefined; };
  const list = [...all].sort((a, b) => Number(b.man === man) - Number(a.man === man)).map((m) => { const [x, y] = project(...m.at), on = m.man === man; return { m, x, y, on, t: on ? put(m, x, y) : undefined }; }).reverse();
  return <div class="dx-world" ref={box}><svg viewBox={BOX.join(' ')} preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Where they fought: ${all.map((m) => low(m.name)).join(', ')}`}><g dangerouslySetInnerHTML={{ __html: art }} />
    {k > 0 && list.map(({ m, x, y, on, t }) => <g key={m.name + m.man} class={`dx-mark ${m.k} ${on ? 'on' : ''}`}>{m.k === 'fell' ? <path d={`M${x - 7 * u} ${y + 7 * u}H${x + 7 * u}M${x - 4.5 * u} ${y + 7 * u}V${y - 4 * u}a${4.5 * u} ${4.5 * u} 0 0 1 ${9 * u} 0V${y + 7 * u}M${x - 1.8 * u} ${y - 2 * u}h${3.6 * u}M${x - 1.8 * u} ${y + 1.5 * u}h${3.6 * u}`} stroke-width={1.5 * u} /> : m.k === 'took' ? <path d={`M${x - 6 * u} ${y + 5 * u}V${y - 4 * u}h${3 * u}v${2 * u}h${2 * u}v${-2 * u}h${2 * u}v${2 * u}h${2 * u}v${-2 * u}h${3 * u}V${y + 5 * u}Z`} stroke-width={1.2 * u} /> : <circle cx={x} cy={y} r={4.4 * u} stroke-width={1.8 * u} />}{t && <text x={t.x} y={t.y} text-anchor={t.end} style={{ fontSize: `${15 * u}px`, strokeWidth: `${3.4 * u}px` }}>{m.name}</text>}</g>)}
  </svg></div>;
}
/** A war of his that was won, as it ended: the same picture, from the war's own page. */
const again = (h: House, p: Past): Conquest => { const c = newConquest(p.war, p.me, p.level, p.seed), m = h.men[p.man]; c.won = p.me; c.phase = 'over'; c.dux = { ...m, role: p.role, people: m.people } as unknown as Conquest['dux']; return c; };

export function Hall({ back, go, battle }: { back: () => void; go: (id: WarId, me: Who) => void; battle: (id: BattleId) => void }) {
  const l = houses(), [seed, setSeed] = useState(l[0].seed), h = l.find((x) => x.seed === seed) ?? l[0], [at, setAt] = useState(h.wars.length ? h.wars[h.wars.length - 1].man : h.now), [show, setShow] = useState<Conquest>(), i = Math.min(at, h.men.length - 1), m = h.men[i], top = useRef<HTMLDivElement>(null);
  const mine = h.wars.filter((p) => p.man === i), won = laurels(), days = records(), goals = useMemo(() => undone({ houses: l, won, days }, h.seed).slice(0, 4), [h]), signs = h.wars.flatMap((p) => p.standards.map((t) => ({ t, war: warOf(p.war).name }))).slice(-6), first = mine[0] ?? h.wars[0], w = warOf(first?.war ?? 'hannibal'), side = first?.me ?? 0;
  useEffect(() => { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); const on = top.current?.querySelector<HTMLElement>('.dx-men .on'), row = on?.parentElement; if (on && row) row.scrollLeft = on.offsetLeft - row.offsetLeft - (row.clientWidth - on.clientWidth) / 2; }, [show]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.defaultPrevented || document.querySelector('.modal') || typing(e)) return; if (e.key === 'Escape') { e.preventDefault(); if (show) setShow(undefined); else back(); } else if (e.key.startsWith('Arrow')) { e.preventDefault(); moveFocus(e.key.slice(5).toLowerCase() as 'up'); } }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, [show]);
  if (show) return <div class="cq cq-over dx-again" style={colours(warOf(show.war), show.me)} data-won="yes" ref={top}><EndScene c={show} /><div class="cq-last"><h1>{show.dux!.name}</h1><p>{warOf(show.war).name}, {yearLabel(warOf(show.war).year)}</p><div class="row"><button class="btn primary" data-first data-back onClick={() => setShow(undefined)}>Back to the hall</button></div></div></div>;
  const try1 = (g: Goal): void => { if (g.battle) battle(g.battle); else if (g.war) go(g.war, g.me ?? 0); else back(); };
  const line = (x: Man): string => [fame(x), x.died ? `fell at ${low(x.died.at)}` : ''].filter(Boolean)[x.died ? (fame(x) ? 1 : 0) : 0] ?? '';
  return <div class="cq cq-choose dx-hall" style={colours(w, side)} ref={top}>
    <div class="cq-top"><h1>{m.people === 'romans' ? `The house of ${houseName(h.men[0])}` : `The house of ${h.men[0].name}`}</h1><span class="cq-say">{span(h)}</span>{l.filter((x) => x !== h).slice(0, 3).map((x) => <button key={x.seed} class="linkish dx-other" onClick={() => { setSeed(x.seed); setAt(x.now); }}>{short(manOf(x).name)}</button>)}<button class="linkish pb-out" data-back onClick={back}>Back</button></div>
    <div class="dx-rooms">
      <div class="dx-left"><World h={h} man={i} />
        <div class="dx-men" role="group" aria-label="The men of the house">{h.men.map((x, k) => { const p = h.wars.filter((q) => q.man === k), y = warOf((p[p.length - 1] ?? first)?.war ?? 'hannibal'); return <button key={k} class={k === i ? 'on' : ''} aria-pressed={k === i} data-first={k === i ? true : undefined} onClick={() => setAt(k)}><DuxFace m={x} year={p.length ? p[p.length - 1].year : y.year} cloak={y.sides[p[p.length - 1]?.me ?? 0].colour} cls={x.died ? 'dx-dead' : ''} /><b>{x.people === 'romans' ? x.name.split(' ').filter((_w, q) => q !== 1).join(' ') : x.name}</b><span>{line(x) || (p.length ? yearLabel(p[0].year) : 'waits for his war')}</span></button>; })}</div>
      </div>
      <div class="dx-right">
        <h2>{m.name}</h2>
        {mine.length ? <ul class="dx-wars">{mine.map((p) => <li key={p.seed}><b>{warOf(p.war).name}, {yearLabel(p.year)}</b><span>{pastLine(p)}{p.how === 'won' && !p.fell && <> <button class="linkish" onClick={() => setShow(again(h, p))}>See it again</button></>}</span></li>)}</ul> : <p>He has not been to war yet.</p>}
        {(m.ways.length > 0 || m.scars.length > 0) && <p>{[m.ways.length ? `Known for ${m.ways.map((x) => WAYS[x].name.toLowerCase()).join(', ')}.` : '', ...m.scars.map((x) => `${SCARS[x.k].say}.`)].filter(Boolean).join(' ')}</p>}
        {(signs.length > 0 || days.length > 0) && <><h3>Brought home</h3><div class="dx-spoils">{signs.map((s, q) => <figure key={q}><svg viewBox="-26 -152 52 62" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: F.banner('cq-his') }} /><figcaption>{s.t}</figcaption></figure>)}{days.slice(-6).map((r) => <figure key={r.id + r.me}><Wreath m={r.medal} /><figcaption>{BATTLES.find((b) => b.id === r.id)?.name}</figcaption></figure>)}</div></>}
        {goals.length > 0 && <><h3>Not done yet</h3><div class="cq-verbs dx-goals">{goals.map((g) => <Verb key={g.id} name={g.name} say={g.say} onClick={() => try1(g)} />)}</div></>}
      </div>
    </div>
  </div>;
}
