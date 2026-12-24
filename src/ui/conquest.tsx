// Conquest (R731): a war by itself, from the title. The page of choosing, the map with its armies, the levy, and the end. The
// rules are engine/conquest/, the battles are drawn by ui/conquestFight.tsx. What can be done is always a button that lies on
// the map or under it, so that mouse, touch, keys and controller work the same ones.
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { WARS, type Gift, type Kind, type War } from '../data/conquest';
import { foretell, handOver, hisStep } from '../engine/conquest/foe';
import { COST } from '../engine/conquest/proelium';
import { buy, canGo, canLevy, canStorm, march, missing, musters, newConquest, nightMarch, oddsAt, offered, priceOf, seatOf, storm, STRATS, toWin, watched, whyNot, WOO, woo, wooChance, type Buy, type Way } from '../engine/conquest/rules';
import { best, praises, unpack, type Praise } from '../engine/conquest/save';
import { armiesOf, armyAt, eats, held, income, other, placeOf, seasonAt, sideOf, war, yearAt, CAP, type Army, type Conquest, type Level, type Strat, type Unit, type Who } from '../engine/conquest/state';
import { yearLabel } from '../engine/util';
import { Modal } from './common';
import { armyArt, chiefArt, countryArt, heldArt, manArt, marchArt, sheetOf, townArt } from './conquestArt';
import { Fight } from './conquestFight';
import './conquestWalls';
import { crown, keepWar, keptWar, laurels, toFile } from './conquestKeep';
import { moveFocus, typing } from './keys';
import { SettingsWindow } from './settings';
import { play } from './sound';
import { store } from './store';

export const pct = (p: number): string => `${Math.round(p * 100)}%`;
const still = (): boolean => document.documentElement.dataset.still !== undefined || matchMedia('(prefers-reduced-motion: reduce)').matches;
export const colours = (w: War, me: Who): Record<string, string> => { const a = w.sides[me], b = w.sides[me === 0 ? 1 : 0]; return { '--cq-us': a.colour, '--cq-us-dark': a.dark, '--cq-him': b.colour, '--cq-him-dark': b.dark }; };
export const GIFTS: Record<Gift, string> = { horse: 'better horse', foot: 'better foot', walls: 'walls count for little', march: 'marches two places', store: 'is never hungry', voice: 'a voice that men follow' };
export const TRICKS: Record<Strat, [string, string]> = { ambush: ['An ambush', 'they begin tired and shaken'], night: ['A night march', 'one army moves again'], gate: ['A bribed gate', 'storm at once, as if there were no wall'], fresh: ['Fresh reserves', 'a second reserve in the battle'], omen: ['A good omen', 'every heart is higher'] };
export const LEVELS: Record<Level, [string, string]> = { easy: ['Easy', 'he is slow, and forgets his silver'], even: ['Middle', 'he plays as well as you do'], hard: ['Hard', 'he has two silver more a turn, and lies'] };
const KINDS: Record<Kind, string> = { foot: 'holds the middle of the line', guard: 'the best foot there is', horse: 'the two ends of the line', light: 'one volley a battle', beasts: 'one charge a battle, at a risk' };
export const surname = (t: string): string => (/^(The|A) /.test(t) ? t : t.replace(/ the (Great|Frank)$/, '').split(' ').pop()!);
const PRAISE: Record<Praise, string> = { swift: 'swiftly', sparing: 'at small cost', weaker: 'as the weaker side' };

/** A figure in a frame of its own size. */
export function Fig({ art, w = 64, h = 112, x = -32, y = -106, cls = '' }: { art: string; w?: number; h?: number; x?: number; y?: number; cls?: string }) {
  return <svg class={`cq-fig ${cls}`} viewBox={`${x} ${y} ${w} ${h}`} aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: art }} />;
}
export const wideKind = (k: Kind): boolean => k === 'horse' || k === 'beasts';
export const Man = ({ c, side, u }: { c: Conquest; side: Who; u: { k: Kind; name?: string } }) => <Fig art={manArt(c, side, u.k, u.name)} {...(wideKind(u.k) ? { w: 150, h: 160, x: -76, y: -152 } : { w: 84, h: 124, x: -38, y: -118 })} />;

// —— the map ——
interface MapProps { c: Conquest; sel?: number; aim?: string; onPlace?: (k: string) => void; quiet?: boolean; flash?: string; label?: boolean }
export function WarMap({ c, sel, aim, onPlace, quiet, flash }: MapProps) {
  const w = war(c), s = useMemo(() => sheetOf(w), [w]), box = useRef<HTMLDivElement>(null), [at, setAt] = useState({ k: 0, x: 0, y: 0, vw: 0 });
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
  const go = chosen && !c.fight && c.phase === 'mine' ? canGo(c, chosen) : [], ways = new Map<string, Way>(go.map((g) => [g.to, g.way]));
  const pos = (k: string) => ({ left: `${((s.at[k][0] - s.box[0]) / s.box[2]) * 100}%`, top: `${((s.at[k][1] - s.box[1]) / s.box[3]) * 100}%` });
  const size = Math.max(0.082 * s.u, Math.min(0.13 * s.u, at.k ? 1.12 / at.k : 0.11 * s.u)), figure = size * 0.37;
  return (
    <div class={`cq-map ${quiet ? 'cq-quiet' : ''}`} ref={box} onPointerDown={(e) => { if (!quiet) drag.current = { x: e.clientX, y: e.clientY, ox: at.x, oy: at.y, on: false }; }} onPointerMove={moved} onPointerUp={() => { setTimeout(() => { drag.current = undefined; }, 0); }} onPointerLeave={() => { drag.current = undefined; }}>
      {at.k > 0 && <div class="cq-sheet" style={{ width: `${s.box[2] * at.k}px`, height: `${s.box[3] * at.k}px`, transform: `translate(${at.x}px, ${at.y}px)` }}>
        <svg viewBox={s.box.join(' ')} aria-hidden="true" focusable="false">
          <g dangerouslySetInnerHTML={{ __html: head }} /><g dangerouslySetInnerHTML={{ __html: cells }} /><g dangerouslySetInnerHTML={{ __html: rest }} />
          {!quiet && c.phase === 'mine' && c.plan.map((p) => { const a = c.armies.find((x) => x.id === p.army); return a && a.at !== p.to ? <g key={`p${p.army}`} dangerouslySetInnerHTML={{ __html: marchArt(w, a.at, p.to, 'cq-plan') }} /> : null; })}
          {chosen && aim && ways.has(aim) && <g dangerouslySetInnerHTML={{ __html: marchArt(w, chosen.at, aim, 'cq-mean') }} />}
          {Object.keys(w.places).map((k) => { const t = c.towns[k], tone = t.owner === 2 ? 'free' : t.owner === c.me ? 'mine' : 'his'; return <g key={k} class={flash === k ? 'cq-flash' : undefined} transform={`translate(${s.at[k][0]} ${s.at[k][1]}) scale(${size})`} dangerouslySetInnerHTML={{ __html: `${ways.has(k) ? '<ellipse class="cq-can" cx="0" cy="0" rx="27" ry="9"/>' : ''}${townArt(placeOf(c, k).rank, tone, t.garr)}` }} />; })}
          {c.armies.map((a) => { const p = s.at[a.at], right = facing(c, a, s.at); return <g key={a.id} class="cq-army" style={{ transform: `translate(${p[0] + (right ? 1 : -1) * size * 12}px, ${p[1] + size * 36}px)` }}><g transform={`scale(${(right ? 1 : -1) * figure} ${figure})`} dangerouslySetInnerHTML={{ __html: `${sel === a.id ? '<ellipse class="cq-on" cx="-46" cy="2" rx="92" ry="17"/>' : ''}${armyArt(c, a.side, a.units)}` }} /></g>; })}
        </svg>
        {Object.entries(w.places).map(([k, p]) => {
          const t = c.towns[k], mine = armyAt(c, k, c.me), his = armyAt(c, k, other(c.me)), way = ways.get(k), odds = way && chosen && (way === 'field' || way === 'sea') ? oddsAt(c, chosen, k, []) : undefined;
          const whose = t.owner === 2 ? 'of neither side' : t.owner === c.me ? 'yours' : sideOf(c, other(c.me)).name;
          return <button key={k} class={`cq-at tag-${(mine || his) && !quiet && (p.tag ?? 'b') === 'b' ? 't' : p.tag ?? 'b'} ${mine ? 'has' : ''} ${way ? 'can' : ''} ${aim === k ? 'aim' : ''}`} style={pos(k)} data-place={k} data-first={chosen?.at === k ? true : undefined} disabled={!onPlace} onClick={() => { if (!drag.current?.on) onPlace?.(k); }}
            aria-label={`${p.name}, ${whose}${p.rank !== 'open' ? `, ${t.garr} bands on the walls` : ''}${mine ? `. ${mine.chief.name} stands here, ${mine.units.length} bands` : ''}${his ? `. ${his.chief.name} is here, ${his.units.length} bands` : ''}${way ? `. ${WAYS[way]}` : ''}`}>
            <span class="cq-name">{p.name}{odds !== undefined && <b> {pct(odds)}</b>}</span>
            {!quiet && his && <span class="cq-who his">{surname(his.chief.name)} {his.units.length}{c.phase === 'mine' && c.plan.some((q) => q.army === his.id && q.to === k) ? ', to storm' : ''}</span>}{!quiet && mine && <span class="cq-who mine">{surname(mine.chief.name)} {mine.units.length}</span>}
          </button>;
        })}
      </div>}
    </div>
  );
}
/** An army looks towards the nearest of the other side, and its men stand behind it. */
const facing = (c: Conquest, a: Army, at: Record<string, [number, number]>): boolean => { const p = at[a.at], foe = c.armies.filter((x) => x.side !== a.side).sort((x, y) => Math.hypot(at[x.at][0] - p[0], at[x.at][1] - p[1]) - Math.hypot(at[y.at][0] - p[0], at[y.at][1] - p[1]) || x.id - y.id)[0]; return !foe ? a.side === c.me : at[foe.at][0] === p[0] ? a.side === c.me : at[foe.at][0] > p[0]; };
const WAYS: Record<Way, string> = { move: 'You can march there', take: 'It is open: you can walk in', field: 'You would have to fight', sit: 'You would stand before its walls', siege: 'You would have to storm it', sea: 'His ships would stop you' };

// —— the page of choosing ——
export function ConquestPage({ onBack }: { onBack: () => void }) {
  const [c, setC] = useState<Conquest | undefined>(), [kept] = useState(keptWar);
  const [id, setId] = useState<War['id']>(kept && kept.phase !== 'over' ? kept.war : 'hannibal'), [me, setMe] = useState<Who>(0), [level, setLevel] = useState<Level>('even');
  const w = WARS.find((x) => x.id === id)!, won = laurels(), sample = useMemo(() => newConquest(id, me, 'even', 11), [id, me]), top = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!c) { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); } }, [c]);
  useEffect(() => { if (c) return; const key = (e: KeyboardEvent) => { if (e.defaultPrevented || document.querySelector('.modal') || typing(e)) return; if (e.key === 'Escape') { e.preventDefault(); onBack(); } else if (e.key.startsWith('Arrow')) { e.preventDefault(); moveFocus(e.key.slice(5).toLowerCase() as 'up'); } }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, [c]);
  if (c) return <Campaign c={c} leave={() => setC(undefined)} again={() => { const n = newConquest(c.war, c.me, c.level, Math.floor(Math.random() * 2 ** 31)); foretell(n); keepWar(n); setC(n); }} />;
  const start = () => { const go = () => { const n = newConquest(id, me, level, Math.floor(Math.random() * 2 ** 31)); foretell(n); keepWar(n); play('battle'); setC(n); }; const old = keptWar(); if (old && old.phase !== 'over') store.ask({ title: 'Begin another war?', text: `The war you are fighting, ${war(old).name}, will be given up.`, yes: 'Begin', run: go }); else go(); };
  const old = keptWar();
  return (
    <div class="cq cq-choose" style={colours(w, me)} ref={top}>
      <div class="cq-top"><h1>Conquest</h1><span class="cq-say">Two sides, one map. Hold two places in three, and his seat.</span><button class="linkish" data-back onClick={onBack}>Back to the title</button></div>
      <div class="cq-pick">
        <div class="ng-list cq-wars" role="group" aria-label="The war">
          {old && old.phase !== 'over' && <button class="cq-old" data-first onClick={() => setC(old)}><b>Go on with your war</b><span>{sideOf(old, old.me).name}, turn {old.turn}</span></button>}
          {WARS.map((x) => <button key={x.id} class={x.id === id ? 'sel' : ''} aria-pressed={x.id === id} data-first={x.id === id ? true : undefined} onClick={() => setId(x.id)}><b>{x.name}</b><span>{yearLabel(x.year)}{[0, 1].some((k) => best(won, x.id, k as Who)) && <em>won</em>}</span></button>)}
        </div>
        <div class="cq-tell">
          <WarMap c={sample} quiet />
          <div class="cq-sides" role="group" aria-label="Your side">
            {([0, 1] as const).map((k) => { const s = w.sides[k], b = best(won, id, k); return (
              <button key={k} class={`cq-side ${me === k ? 'on' : 'other'}`} aria-pressed={me === k} onClick={() => setMe(k)}>
                <Fig art={chiefArt(sample, k)} w={150} h={165} x={-74} y={-158} />
                <span><b>{s.name}</b><i>{s.general.name}</i><span>{s.say}</span>{b && <em>Won on {LEVELS[b.level][0].toLowerCase()} in {b.turns} turns{praises(b).map((p) => `, ${PRAISE[p]}`).join('')}</em>}</span>
              </button>); })}
          </div>
          <div class="cq-begin">
            <div class="cq-levels" role="group" aria-label="The enemy">{(['easy', 'even', 'hard'] as Level[]).map((l) => <button key={l} class={level === l ? 'on' : ''} aria-pressed={level === l} onClick={() => setLevel(l)}><b>{LEVELS[l][0]}</b><span>{LEVELS[l][1]}</span></button>)}</div>
            <button class="btn primary cq-go" onClick={start}>To war</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// —— the war ——
function Campaign({ c, leave, again }: { c: Conquest; leave: () => void; again: () => void }) {
  const [, tick] = useReducer((n: number) => n + 1, 0), w = war(c), he = other(c.me);
  const [sel, setSel] = useState<number | undefined>(() => armiesOf(c, c.me).find((a) => a.steps > 0)?.id), [aim, setAim] = useState<string>(), [page, setPage] = useState<'levy' | 'menu' | 'settings'>(), [line, setLine] = useState<{ t: string; bad?: boolean; at?: string } | undefined>(() => (c.turn === 1 && c.phase === 'mine' && !c.fight ? { t: `Take ${placeOf(c, seatOf(c, he)).name}, and hold ${toWin(c)} places` } : undefined));
  const a = c.armies.find((x) => x.id === sel && x.side === c.me), root = useRef<HTMLDivElement>(null);
  const done = () => { keepWar(c); tick(0); };
  useEffect(() => { if (sel !== undefined && !a) setSel(armiesOf(c, c.me)[0]?.id); });
  /** says what has just happened, from the news that came in since */
  const tell = (from: number, or?: string) => { const l = c.news.slice(Math.max(0, from)); if (l.length) { const x = l[l.length - 1]; setLine({ t: l.slice(-2).map((q) => `${q.text}.`).join(' '), bad: x.good === false, at: x.at }); } else setLine(or ? { t: or } : undefined); };
  const seen = () => c.news.length >= 24 ? (c.news.splice(0, 12), c.news.length) : c.news.length;

  // a battle stays on the screen until what was left of it has been read
  const field = useRef<Conquest['fight']>(undefined), nth = useRef(0); if (c.fight && !field.current) { field.current = c.fight; nth.current++; } const busy = !!field.current;
  // his turn runs by itself, a step at a time, and stops where you have to answer
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    if (c.phase !== 'his' || busy) return;
    const t = setTimeout(() => {
      const from = seen(), was = new Map(c.armies.map((x) => [x.id, x.at])), on = hisStep(c), went = c.armies.find((x) => x.side === he && was.get(x.id) !== undefined && was.get(x.id) !== x.at);
      if (went || c.news.length > from) { tell(from, went && `${went.chief.name} marches to ${placeOf(c, went.at).name}`); play(c.news.slice(from).some((n) => n.kind === 'take' && n.good === false) ? 'bad' : 'click'); }
      if (!on && c.phase === 'mine') { const x = armiesOf(c, c.me).find((y) => y.steps > 0); setSel((o) => (c.armies.some((y) => y.id === o) ? o : x?.id)); setAim(undefined); }
      keepWar(c); setBeat((n) => n + 1);
    }, still() ? 350 : beat ? 950 : 500);
    return () => clearTimeout(t);
  }, [c.phase, busy, beat]);
  const wasOver = useRef(c.phase === 'over');
  useEffect(() => { if (c.phase === 'over' && !wasOver.current && !busy) { wasOver.current = true; crown(c); keepWar(c); play(c.won === c.me ? 'victory' : 'defeat'); } });

  const act = (f: () => void, sound: Parameters<typeof play>[0] = 'click') => { const from = seen(); f(); tell(from); play(sound); done(); };
  const go = (to: string) => { if (!a) return; act(() => march(c, a, to), c.towns[to].owner === c.me ? 'click' : 'coin'); setAim(undefined); if (!c.fight && a.steps <= 0) { const n = armiesOf(c, c.me).find((x) => x.steps > 0); if (n) setTimeout(() => setSel((o) => (o === a.id && c.phase === 'mine' && !canStorm(c, a) ? n.id : o)), 700); } };
  const onPlace = (k: string) => {
    if (c.phase !== 'mine' || c.fight) return;
    const mine = armyAt(c, k, c.me), way = a && canGo(c, a).find((x) => x.to === k)?.way;
    if (mine) { setSel(mine.id); setAim(undefined); setLine(undefined); play('click'); return; }
    if (!way) { const b = armiesOf(c, c.me).find((x) => x.id !== a?.id && x.steps > 0 && canGo(c, x).some((y) => y.to === k)); if (b) setSel(b.id); }
    if (aim === k ? way : (way === 'move' || way === 'take') && a && eats(c, a, k)) go(k); else { setAim(k); setLine(undefined); play('click'); }
  };
  const end = () => { if (c.phase !== 'mine' || c.fight) return; setAim(undefined); setLine({ t: `${sideOf(c, he).name} ${/^The /.test(sideOf(c, he).name) ? 'move' : 'moves'}` }); const from = seen(); handOver(c); tell(from, `${sideOf(c, he).name} ${/^The /.test(sideOf(c, he).name) ? 'move' : 'moves'}`); play('month'); setBeat(0); done(); };
  const live = useRef({ end, a }); live.current = { end, a };
  useEffect(() => { store.onEnd = () => live.current.end(); return () => { store.onEnd = undefined; }; }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || typing(e) || document.querySelector('.modal') || busy || c.phase === 'over') return;
      const l = armiesOf(c, c.me);
      if (e.key === 'Escape') { e.preventDefault(); if (page) setPage(undefined); else if (aim) setAim(undefined); else setPage('menu'); return; }
      if (e.key.startsWith('Arrow')) { e.preventDefault(); moveFocus(e.key.slice(5).toLowerCase() as 'up'); return; }
      if (e.repeat) return;
      if (/^[1-9]$/.test(e.key)) { const b = root.current?.querySelectorAll<HTMLButtonElement>(page ? '.cq-levy [data-key]' : '.cq-verbs button:not([disabled])')[Number(e.key) - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); } } else if (page) return;
      else if (e.key === 'l' || e.key === 'L') { e.preventDefault(); setPage('levy'); } else if (e.key === 'n' || e.key === 'N') { const i = l.findIndex((x) => x.id === live.current.a?.id), n = l[(i + 1) % l.length]; if (n) { e.preventDefault(); setSel(n.id); setAim(undefined); } } else if (e.key === 'Enter' && !(e.target as HTMLElement | null)?.closest?.('button')) { e.preventDefault(); live.current.end(); }
    };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [page, aim, busy, c.phase]);

  if (field.current) return <Fight key={nth.current} c={c} f={field.current} commit={done} close={(t) => { field.current = undefined; setLine(t ? { t } : undefined); setBeat((n) => n + 1); done(); }} />;
  if (c.phase === 'over') return <End c={c} leave={leave} again={again} />;
  const mineTurn = c.phase === 'mine', places = held(c, c.me).length, all = Object.keys(c.towns).length;
  const spare = armiesOf(c, c.me).filter((x) => x.steps > 0 || canStorm(c, x));
  return (
    <div class="cq cq-war" style={colours(w, c.me)} ref={root}>
      <div class="cq-top">
        <h1>{w.name}</h1><span class="cq-date">{seasonAt(c)} {yearLabel(yearAt(c))}<small> turn {c.turn} of {c.of}</small></span>
        <span class="cq-count"><b>{places}</b> of {all} places, {toWin(c)} to win</span>
        <span class="cq-bar" aria-hidden="true"><i class="mine" style={{ width: `${(places / all) * 100}%` }} /><i class="his" style={{ width: `${(held(c, he).length / all) * 100}%` }} /><u style={{ left: `${(toWin(c) / all) * 100}%` }} /></span>
        <span class="cq-count"><b>{c.silver[c.me]}</b> silver, +{income(c, c.me)} a turn</span>
        <span class="cq-count">ships <b>{c.ships[c.me]}</b> to {c.ships[he]}</span>
        <button class="linkish" data-back onClick={() => setPage('menu')}>Menu</button>
      </div>
      <div class="cq-mid"><WarMap c={c} sel={mineTurn ? sel : undefined} aim={aim} onPlace={onPlace} flash={line?.at} />
      {line && <p class={`cq-line ${line.bad ? 'bad' : ''}`} key={line.t} role="status">{line.t.replace(/([^.])$/, '$1.')}</p>}</div>
      <div class="cq-foot">
        {mineTurn ? <Foot c={c} a={a} aim={aim} go={go} act={act} levy={() => setPage('levy')} drop={() => setAim(undefined)} /> : <p class="cq-wait">{sideOf(c, he).name}{c.strat[he] ? ` holds ${TRICKS[c.strat[he]!][0].toLowerCase()}` : ''}</p>}
        <div class="cq-end"><button class={`btn ${spare.length && mineTurn ? '' : 'primary'} cq-go`} disabled={!mineTurn} onClick={end}>End the turn</button><span>{mineTurn ? spare.length ? `${spare.length} ${spare.length > 1 ? 'armies' : 'army'} can still act` : 'Nobody has anything left to do' : 'His turn'}</span></div>
      </div>
      {page === 'levy' && <Levy c={c} a={a} pick={(x) => setSel(x)} act={act} close={() => setPage(undefined)} />}
      {page === 'menu' && <Menu c={c} shut={() => setPage(undefined)} leave={() => { keepWar(c); leave(); }} settings={() => setPage('settings')} open={(x) => { Object.keys(c).forEach((k) => delete (c as unknown as Record<string, unknown>)[k]); Object.assign(c, x); setPage(undefined); setSel(armiesOf(c, c.me)[0]?.id); setLine(undefined); setBeat(0); done(); }} />}
      {page === 'settings' && <SettingsWindow onClose={() => setPage(undefined)} />}
    </div>
  );
}

/** One thing to do, and what it is worth or costs. */
export function Verb({ name, say, onClick, why, on }: { name: ComponentChildren; say?: ComponentChildren; onClick: () => void; why?: string; on?: boolean }) {
  return <button class={`fg-verb ${on ? 'on' : ''}`} disabled={!!why} onClick={onClick}><span class="v">{name}</span><span class="n">{why ?? say}</span></button>;
}
function Roster({ c, a, foe }: { c: Conquest; a: Army; foe?: boolean }) {
  return <div class={`cq-roster ${foe ? 'foe' : ''}`} aria-label={`${a.chief.name}: ${a.units.length} of ${CAP} bands`}>{a.units.map((u, i) => <span key={i} data-tip={`${bandName(c, a.side, u)}: ${u.men} men in a hundred${u.vet ? `, ${VET[Math.min(2, u.vet)]}` : ''}`}><Man c={c} side={a.side} u={u} /><i class="cq-men"><i style={{ width: `${u.men}%` }} /></i>{u.vet > 0 && <b>{'I'.repeat(Math.min(2, u.vet))}</b>}</span>)}</div>;
}
export const VET = ['', 'have won a battle', 'veterans'];
export const bandName = (c: Conquest, side: Who, u: { k: Kind; name?: string }): string => u.name ?? sideOf(c, side).units[u.k] ?? '';

/** What he is seen to be about, at a place, or with an army of his. */
export function threat(c: Conquest, at: string): string | undefined {
  const p = c.plan.find((x) => x.to === at), a = p && c.armies.find((x) => x.id === p.army); if (!a || !p) return undefined;
  const name = surname(a.chief.name), here = a.at === at, odds = p.p !== undefined ? `: your chance ${pct(p.p)}` : '';
  return here ? `${name} means to storm it${odds}.` : `${name} means to come here${odds}.`;
}
function Foot({ c, a, aim, go, act, levy, drop }: { c: Conquest; a?: Army; aim?: string; go: (to: string) => void; act: (f: () => void) => void; levy: () => void; drop: () => void }) {
  const he = other(c.me), way = a && aim ? canGo(c, a).find((x) => x.to === aim)?.way : undefined;
  if (aim && aim !== a?.at) {
    const p = placeOf(c, aim), t = c.towns[aim], foe = armyAt(c, aim, he), odds = a && (way === 'field' || way === 'sea') ? oddsAt(c, a, aim) : a && way === 'sit' ? oddsAt(c, { ...a, at: aim }, aim) : undefined;
    return <>
      <div class="cq-about"><h2>{p.name}</h2><p>{t.owner === 2 ? p.folk : t.owner === c.me ? 'Yours' : sideOf(c, he).name}. {p.worth} silver, {GROUND[p.ground]}{p.rank !== 'open' ? `, ${t.garr} ${t.garr === 1 ? 'band' : 'bands'} on the walls` : t.owner === 2 ? `, ${t.garr} bands` : ''}.</p>{foe && <Roster c={c} a={foe} foe />}</div>
      <div class="cq-verbs" role="group" aria-label={p.name}>
        {foe && <b class="fg-whom">{surname(foe.chief.name)}{foe.chief.gift ? `: ${GIFTS[foe.chief.gift]}` : ''}{foe.aide ? `. ${foe.aide.name}: ${GIFTS[foe.aide.gift]}` : ''}</b>}
        {threat(c, aim) && <em class="cq-threat">{threat(c, aim)}</em>}
        {way && a && !eats(c, a, aim) && <em class="cq-threat">No bread there: one man in seven lost each turn.</em>}
        {way && a && <Verb name={way === 'field' ? 'Give battle' : way === 'sit' ? 'March to its walls' : way === 'sea' ? 'Fight at sea and land' : 'March there'} say={way === 'sit' ? `storm next turn ${pct(odds!)}, or starve it in ${t.garr} ${t.garr === 1 ? 'turn' : 'turns'}` : odds !== undefined ? `your chance ${pct(odds)}` : WAYS[way]} onClick={() => go(aim)} />}
        {t.owner === 2 && <Verb name="Win them over" say={`${WOO} silver, ${pct(wooChance(c, c.me))}${p.sends ? `, with ${p.sends[1]}` : ''}`} why={c.sent[c.me] ? 'One embassy a turn' : c.silver[c.me] < WOO ? `${WOO} silver` : undefined} onClick={() => { act(() => { woo(c, c.me, aim); }); drop(); }} />}
        {!way && a && t.owner !== 2 && <span class="cq-far">{a.steps > 0 ? `${surname(a.chief.name)} cannot reach it in one step.` : `${surname(a.chief.name)} has marched already.`}</span>}
      </div>
    </>;
  }
  if (!a) return <><p class="cq-wait">You have no army in the field.</p><div class="cq-verbs"><Verb name="Raise an army" say="7 silver" onClick={levy} /></div></>;
  const t = c.towns[a.at], before = t.owner !== c.me, fedNow = eats(c, a);
  return <>
    <div class="cq-about"><h2>{a.chief.name}</h2><Roster c={c} a={a} /></div>
    <div class="cq-verbs" role="group" aria-label={`What ${a.chief.name} can do`}>
      <b class="fg-whom">{[a.chief.gift && `His gift: ${GIFTS[a.chief.gift]}`, a.aide && `${a.aide.name}: ${GIFTS[a.aide.gift]}`, a.chief.health < 100 && `health ${Math.round(a.chief.health)}`].filter(Boolean).map((x) => `${x}.`).join(' ')}{!fedNow && <em> His men are hungry here.</em>}{before && t.garr > 0 && ` ${placeOf(c, a.at).name} starves in ${t.garr} ${t.garr === 1 ? 'turn' : 'turns'}.`}{threat(c, a.at) && <em> {threat(c, a.at)}</em>}</b>
      {before && t.garr > 0 && <Verb name="Storm the walls" say={`your chance ${pct(oddsAt(c, a, a.at, c.strat[c.me] === 'gate' ? ['gate'] : []) ?? 0)}`} why={canStorm(c, a) ? undefined : a.camped ? 'Next turn: ladders are being made' : 'Not again this turn'} onClick={() => act(() => { storm(c, a); })} />}
      {c.strat[c.me] === 'night' && <Verb name="March by night" say="one step more, now" why={a.steps > 1 ? 'He can still march twice' : undefined} onClick={() => act(() => { nightMarch(c, a); })} />}
      <Verb name="Levy and buy" say={canLevy(c, a) ? `${missing(a) >= 20 ? 'fill the ranks, ' : ''}new bands, officers, stratagems` : 'stratagems, ships, another army'} onClick={levy} />
      <span class="cq-hint">{a.steps > 0 ? before && t.garr > 0 ? 'Storm, wait, or march on.' : `Choose a place to march to${a.steps > 1 ? ': two steps' : ''}.` : 'He has marched.'}{c.strat[c.me] && ` You hold ${TRICKS[c.strat[c.me]!][0].toLowerCase()}.`}{c.strat[he] && ` He holds ${TRICKS[c.strat[he]!][0].toLowerCase()}.`}</span>
    </div>
  </>;
}
/** the same, as a place where men fight */
export const ON = { plain: 'on open ground', hills: 'in the hills', river: 'across a river', forest: 'in the forest' } as const;
export const GROUND = { plain: 'open ground', hills: 'hills', river: 'a river', forest: 'forest' } as const;

// —— the levy ——
function Levy({ c, a, pick, act, close }: { c: Conquest; a?: Army; pick: (id: number) => void; act: (f: () => void, sound?: 'coin') => void; close: () => void }) {
  const s = sideOf(c, c.me), at = a && canLevy(c, a), get = (b: Buy) => act(() => { buy(c, c.me, b, a); }, 'coin'), no = (b: Buy) => whyNot(c, c.me, b, a), mine = armiesOf(c, c.me);
  const Row = ({ b, name, say, art }: { b: Buy; name: string; say: string; art?: ComponentChildren }) => { const why = no(b); return <button class="cq-buy" data-key disabled={!!why} onClick={() => get(b)}>{art}<span class="v"><b>{name}</b><span>{why && why !== 'Not enough silver' ? why : say}</span></span><span class="cq-price">{priceOf(c, b, a)}</span></button>; };
  return (
    <Modal size="stage" onClose={close}><div class="cq cq-levy" style={colours(war(c), c.me)}>
      <div class="cq-top"><h1>The levy</h1><span class="cq-count"><b>{c.silver[c.me]}</b> silver, +{income(c, c.me)} a turn</span><span class="cq-armies">{mine.map((x) => <button key={x.id} class={x.id === a?.id ? 'on' : ''} aria-pressed={x.id === a?.id} onClick={() => pick(x.id)}>{surname(x.chief.name)}, {placeOf(c, x.at).name}</button>)}</span></div>
      {a && <div class="cq-ranks"><div class="cq-chief"><Fig art={chiefArt(c, c.me)} w={150} h={165} x={-74} y={-158} /><b>{a.chief.name}</b>{a.aide && <span>with {a.aide.name}</span>}</div>
        {Array.from({ length: CAP }, (_, i) => a.units[i]).map((u, i) => <div class={`cq-band ${u ? '' : 'none'}`} key={i}>{u ? <><Man c={c} side={c.me} u={u} /><i class="cq-men"><i style={{ width: `${u.men}%` }} /></i><b>{bandName(c, c.me, u)}</b>{u.vet > 0 && <span>{VET[Math.min(2, u.vet)]}</span>}</> : <span>room for a band</span>}</div>)}
      </div>}
      {a && !at && <p class="cq-note">{a.chief.name} is not in a town of yours that is fed: no men can join him here.</p>}
      <div class="cq-shop">
        <div><h2>Men</h2>{a && <Row b={{ what: 'fill' }} name="Fill the ranks" say="your old bands, brought back to strength" />}
          {(Object.keys(s.units) as Kind[]).sort((x, y) => COST[x] - COST[y]).map((k) => <Row key={k} b={{ what: 'band', kind: k }} name={s.units[k]!} say={KINDS[k]} art={<Man c={c} side={c.me} u={{ k }} />} />)}</div>
        <div><h2>A stratagem for the next battle</h2>{(Object.keys(STRATS) as Strat[]).map((k) => <Row key={k} b={{ what: 'strat', strat: k }} name={TRICKS[k][0]} say={TRICKS[k][1]} />)}{c.strat[c.me] && <p class="cq-note">You hold {TRICKS[c.strat[c.me]!][0].toLowerCase()}. One at a time.</p>}</div>
        <div><h2>Officers</h2>{offered(c, c.me).map((o) => <Row key={o.name} b={{ what: 'aide', name: o.name }} name={o.name} say={GIFTS[o.gift]} />)}
          <h2>The state</h2><Row b={{ what: 'ships' }} name="A squadron" say={`you have ${c.ships[c.me]}, he has ${c.ships[other(c.me)]}`} />
          {musters(c, c.me).slice(0, 2).map((k) => <Row key={k} b={{ what: 'army', at: k }} name={`An army at ${placeOf(c, k).name}`} say="two bands of foot, and a man to lead them" />)}
          {held(c, c.me).filter((k) => !whyNot(c, c.me, { what: 'walls', at: k }) && armiesOf(c, other(c.me)).some((x) => x.at === k) === false && (k === seatOf(c, c.me) || c.plan.some((p) => p.to === k))).slice(0, 2).map((k) => <Row key={`w${k}`} b={{ what: 'walls', at: k }} name={`Men for the walls of ${placeOf(c, k).name}`} say={`${c.towns[k].garr} bands are there`} />)}</div>
      </div>
      <button class="btn primary cq-shut" data-first onClick={close}>Back to the map</button>
    </div></Modal>
  );
}

// —— the menu, and the end ——
function Menu({ c, shut, leave, settings, open }: { c: Conquest; shut: () => void; leave: () => void; settings: () => void; open: (c: Conquest) => void }) {
  const file = useRef<HTMLInputElement>(null), [code, setCode] = useState(''), [bad, setBad] = useState(false);
  return <Modal onClose={shut}><h2>{war(c).name}</h2><div class="cq-menu">
    <ol class="cq-rules"><li>One march a turn. An open town falls to whoever walks in.</li><li>Walls: storm them the turn after you come, or starve them.</li><li>No road of your own towns behind you: your men starve.</li><li>The side with fewer ships must fight for every landing.</li><li>Arrows show what he means to do next.{c.level === 'hard' ? ' He may be lying.' : ''}</li><li>You win with {toWin(c)} places, {placeOf(c, seatOf(c, other(c.me))).name} among them.</li><li>After turn {c.of} the side with more places wins.</li></ol>
    <button class="btn primary" data-first onClick={shut}>Go on</button>
    <button class="btn" onClick={() => toFile(c, war(c).name)}>Save as a file</button>
    <button class="btn" onClick={settings}>Settings</button>
    <button class="btn" onClick={leave}>Leave the war</button>
    <button class="btn" onClick={() => file.current?.click()}>Open a file</button><input ref={file} type="file" hidden accept=".txt,text/plain" onChange={(e) => { void (e.target as HTMLInputElement).files?.[0]?.text().then((t) => { const x = unpack(t); if (x) open(x); else setBad(true); }); }} />
    <label class="cq-code"><span>Or paste a war</span><input value={code} placeholder="CONQUEST1:" onInput={(e) => { const t = (e.target as HTMLInputElement).value; setCode(t); const x = t.length > 40 ? unpack(t) : undefined; if (x) open(x); }} /></label>
    {bad && <p class="bad">That is not a war of Conquest.</p>}
  </div></Modal>;
}
function End({ c, leave, again }: { c: Conquest; leave: () => void; again: () => void }) {
  const won = c.won === c.me, t = c.tally, l = { war: c.war, me: c.me, level: c.level, turns: t.turns, bands: t.bands }, he = sideOf(c, other(c.me)).name;
  const top = useRef<HTMLDivElement>(null); useEffect(() => { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }, []);
  return <div class="cq cq-over" style={colours(war(c), c.me)} data-won={won ? 'yes' : 'no'} ref={top}>
    <WarMap c={c} quiet />
    <div class="cq-last"><h1>{won ? 'The war is won' : 'The war is lost'}</h1>
      <p>{c.how === 'army' ? won ? `${he} ${/^The /.test(he) ? 'have' : 'has'} no army left.` : 'You have no army left, and no silver for another.' : c.how === 'end' ? `The seasons have run out: ${held(c, c.me).length} places to ${held(c, other(c.me)).length}.` : won ? `You hold ${placeOf(c, seatOf(c, other(c.me))).name}, and two places in three.` : `${placeOf(c, seatOf(c, c.me)).name} has fallen.`}</p>
      <dl class="cq-sum">{([['Turns', t.turns], ['Battles won', `${t.won} of ${t.won + t.lost}`], ['Places taken', t.taken], ['Bands lost', t.bands], ['Bands destroyed', t.hisBands]] as [string, string | number][]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {won && praises(l).length > 0 && <p class="cq-praise">Won {praises(l).map((p) => PRAISE[p]).join(', ')}.</p>}
      <div class="row"><button class="btn primary" data-first onClick={again}>Fight it again</button><button class="btn" data-back onClick={leave}>Another war</button></div></div>
  </div>;
}
export type { Unit };
export { watched };
