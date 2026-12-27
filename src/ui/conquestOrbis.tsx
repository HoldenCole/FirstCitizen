// Conquest: the known world (R763, engine/conquest/orbis.ts): the page of choosing, the map with one line under it, the levy, the
// battles (ui/conquestFight.tsx, as everywhere), and the end. It has a shelf of its own, beside the wars.
import type { ComponentChildren } from 'preact';
import { useEffect, useReducer, useRef, useState } from 'preact/hooks';
import type { Kind } from '../data/conquest';
import { ERAS, eraOf } from '../data/conquest/orbis';
import '../engine/conquest/modules';
import { alive, bandsOf, buy, decided, endTurn, evening, fullAt, go, hostAt, hostsOf, income, KEPT, KEYS, land, landsOf, ladders, many, midOf, nameOf, newOrbis, oddsOf, over, power, priceOf, refuge, seasonOf, seatOf, tidings, townOf, unmarch, TRICKS as HELD, wayTo, waysOf, whyNot, yearOf, type Buy, type Host, type Orbis, type Told } from '../engine/conquest/orbis';
import { step } from '../engine/conquest/orbisMind';
import type { Army, Fight as FightState, Level } from '../engine/conquest/state';
import { yearLabel } from '../engine/util';
import { Modal } from './common';
import { chiefArt } from './conquestArt';
import { Ask, AskKey } from './conquestAsk';
import { Fight } from './conquestFight';
import { Fig, GIFTS, GROUND, heed, KINDS, LEVELS, Man, pct, Roster, still, surname, TRICKS, Verb, VET } from './conquestKit';
import { crown, keep, keptWorld, worlds } from './conquestOrbisKeep';
import { flagOf, WorldMap } from './conquestOrbisMap';
import { Earned } from './conquestPraemia';
import { moveFocus, typing } from './keys';
import { orbisTable } from './orbisAsk';
import { SettingsWindow } from './settings';
import { play } from './sound';
import { store } from './store';
import { cue, useBed } from './warSound';
import './conquestOrbis.css';

const fresh = (): number => Math.floor(Math.random() * 2 ** 31);
/** Every power's colour, for the light page and the dark one (conquestOrbis.css orb-p…). */
const paints = (id: string): Record<string, string> => Object.fromEntries(eraOf(id).powers.flatMap((q, i) => [[`--p${i}`, q.colour], [`--p${i}d`, q.dark]]));
const us = (o: { era: string; me: number }): Record<string, string> => { const q = eraOf(o.era).powers[o.me]; return { ...paints(o.era), '--cq-us': q.colour, '--cq-us-dark': q.dark, '--cq-him': '#6b6255', '--cq-him-dark': '#b7ab98' }; };
const bands = (n: number): string => `${n} ${n === 1 ? 'band' : 'bands'}`;

export function World({ back }: { back: () => void }) {
  const [o, setO] = useState<Orbis | undefined>(() => { const k = keptWorld(); return k; }), [on, setOn] = useState(false);
  if (o && on) return <Table key={o.seed} o={o} leave={() => { setOn(false); if (o.phase === 'over') { keep(undefined); setO(undefined); } }} />;
  return <Choose old={o} back={back} resume={() => setOn(true)} start={(era, me, level) => { const n = newOrbis(era, me, level, fresh()); keep(n); setO(n); setOn(true); cue('theme', power(n, me).look); }} />;
}

/** Which year, and whose part. */
function Choose({ old, back, resume, start }: { old?: Orbis; back: () => void; resume: () => void; start: (era: string, me: number, level: Level) => void }) {
  const [id, setId] = useState(old?.era ?? ERAS[0].id), [me, setMe] = useState(old?.me ?? 0), [level, setLevel] = useState<Level>('even'), top = useRef<HTMLDivElement>(null), e = eraOf(id), [seed] = useState(fresh), o = newOrbis(id, me, level, seed), q = power(o, me), won = worlds(), best = won.filter((x) => x.era === id && x.me === me).sort((a, b) => a.turns - b.turns)[0];
  useKeys(top, back);
  const begin = () => { const run = () => start(id, me, level); if (old && old.phase !== 'over') store.ask({ title: 'Begin another world?', text: `The one with ${midOf(old, old.me)}, turn ${old.turn}, is given up.`, yes: 'Begin another', run }); else run(); };
  return <div class="cq cq-choose orb" style={us({ era: id, me })} ref={top}>
    <div class="cq-top"><h1>The known world</h1><span class="cq-say">Take their seats, and keep your own.</span><button class="linkish pb-out" data-back onClick={back}>Back to the wars</button></div>
    <div class="orb-eras" role="group" aria-label="The year">{ERAS.map((x) => <button key={x.id} class={x.id === id ? 'on' : ''} aria-pressed={x.id === id} onClick={() => { setId(x.id); setMe(0); play('click'); }}><b>{x.name}</b><span>{yearLabel(x.year)}{x.id === id && `. ${x.say}`}</span></button>)}</div>
    <div class="orb-mid"><WorldMap o={o} quiet show={q.seat} /></div>
    <div class="orb-powers" role="group" aria-label="Your side">{e.powers.map((x, i) => <button key={x.id} class={`orb-p${i} ${i === me ? 'on' : ''}`} aria-pressed={i === me} onClick={() => { setMe(i); play('click'); }}><Fig art={chiefArt(flagOf(o, i), 0)} w={124} h={166} x={-60} y={-160} /><b>{x.name}</b></button>)}</div>
    <div class="orb-go"><p><b>{q.general.name}</b>. {q.say}{best && ` Won in ${best.turns} turns.`}</p>
      <div class="cq-levels" role="group" aria-label="The others">{(['easy', 'even', 'hard'] as Level[]).map((l) => <button key={l} class={level === l ? 'on' : ''} aria-pressed={level === l} onClick={() => setLevel(l)}><b>{LEVELS[l][0]}</b></button>)}</div>
      {old && old.phase !== 'over' && <button class="btn primary cq-go" data-first onClick={resume}>Go on: {midOf(old, old.me)}, turn {old.turn}</button>}
      <button class={`btn cq-go ${old && old.phase !== 'over' ? '' : 'primary'}`} onClick={begin}>To war</button></div>
  </div>;
}

function useKeys(top: { current: HTMLElement | null }, back: () => void, more?: (e: KeyboardEvent) => void, dep?: unknown): void {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || document.querySelector('.modal') || typing(e)) return;
      if (e.key === 'Escape') { e.preventDefault(); back(); } else if (e.key.startsWith('Arrow')) { e.preventDefault(); moveFocus(e.key.slice(5).toLowerCase() as 'up'); }
      else if (/^[1-9]$/.test(e.key) && !e.repeat) { const b = top.current?.querySelectorAll<HTMLButtonElement>('.cq-verbs button:not([disabled])')[Number(e.key) - 1]; if (b) { e.preventDefault(); b.click(); } } else more?.(e);
    }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [dep]);
}

/** The game itself. */
function Table({ o, leave }: { o: Orbis; leave: () => void }) {
  heed(); const [, tick] = useReducer((n: number) => n + 1, 0), [sel, setSel] = useState<number | undefined>(() => hostsOf(o, o.me)[0]?.id), [aim, setAim] = useState<string>(), [page, setPage] = useState<'menu' | 'settings' | 'levy'>(), [line, setLine] = useState<Told>(), [news, setNews] = useState<string[]>(() => (o.phase === 'mine' ? tidings(o) : [])), [back, setBack] = useState<{ id: number; from: string }>(), day = useRef<{ f: FightState; n: number } | undefined>(undefined), top = useRef<HTMLDivElement>(null);
  const done = () => { keep(o); tick(0); }, mine = o.phase === 'mine', h = o.hosts.find((x) => x.id === sel && x.p === o.me) ?? hostsOf(o, o.me)[0], r = o.realms[o.me];
  useBed(o.phase === 'over' || o.fight ? undefined : 'map', power(o, o.me).look);
  // whoever went away in the evening of a battle comes back to its end
  if (o.fight && !o.fight.c.fight && !day.current) { evening(o); if ((o.phase as string) === 'over') crown(o); keep(o); }
  if (o.fight?.c.fight && !day.current) day.current = { f: o.fight.c.fight, n: o.news.length + o.turn * 100 };
  const live = useRef({ end: () => {}, next: () => {} });
  // the others move one after the other, so that it can be seen who went where
  useEffect(() => {
    if (o.phase !== 'theirs' || o.fight || page) return;
    const t = setTimeout(() => { const n = o.news.length, last = o.news[n - 1], x = step(o); decided(o); const said = o.news[o.news.length - 1]; if (said && said !== last) setLine(said); else if (typeof x === 'object') setLine({ turn: o.turn, p: x.h.p, at: x.to, from: x.from, kind: 'march', text: '' }); if (o.phase === 'over') crown(o); if (o.phase === 'mine') { play('month'); setNews(tidings(o)); const a = hostsOf(o, o.me)[0]; if (a && !o.hosts.some((y) => y.id === sel)) setSel(a.id); } done(); }, still() ? 40 : 520);
    return () => clearTimeout(t);
  });
  const march = (to: string) => { if (!h) return; const n = o.news.length, from = h.at, home = wayTo(o, h, to) === 'move'; if (!go(o, h, to)) return; setAim(undefined); setNews([]); setBack(home ? { id: h.id, from } : undefined); setLine(o.news.length > n ? o.news[o.news.length - 1] : undefined); play(o.fight ? 'battle' : 'click'); done(); };
  const onPlace = (k: string) => {
    if (!mine) return; const x = hostAt(o, k), way = h && wayTo(o, h, k); play('click');
    if (x?.p === o.me && x !== h) { setSel(x.id); setAim(undefined); return; } if (k === h?.at && way !== 'storm') { setAim(aim === k ? undefined : k); return; }
    if (way === 'move' || (aim === k && way === 'sit')) march(k); else setAim(k);
  };
  const end = () => { if (!mine || o.fight) return; setAim(undefined); setLine(undefined); setNews([]); setBack(undefined); endTurn(o); play('month'); done(); }, next = () => { const l = hostsOf(o, o.me).filter((x) => !x.done), i = l.findIndex((x) => x === h), n = l[(i + 1) % l.length]; if (n) { setSel(n.id); setAim(undefined); } };
  live.current = { end, next };
  useKeys(top, () => { if (day.current) return; if (aim) setAim(undefined); else setPage('menu'); }, (e) => { if (e.repeat || day.current) return; const k = e.key.toLowerCase(); if (k === 'l') { e.preventDefault(); if (mine) setPage('levy'); } else if (k === 'n') { e.preventDefault(); live.current.next(); } else if (e.key === 'Enter' && !(e.target as HTMLElement | null)?.closest?.('button')) { e.preventDefault(); live.current.end(); } }, `${aim} ${page} ${o.phase} ${!!day.current}`);
  const pages = <>{page === 'menu' && <Modal onClose={() => setPage(undefined)}><h2>The known world</h2><div class="cq-menu"><p>A power moves its seat once. Take the second, and it falls.</p><button class="btn primary" data-first onClick={() => setPage(undefined)}>Go on</button><button class="btn" onClick={() => setPage('settings')}>Settings</button><button class="btn" onClick={() => { keep(o); leave(); }}>Leave it for now</button><button class="btn" onClick={() => store.ask({ title: 'Give up this world?', text: `${nameOf(o, o.me)} ${many(nameOf(o, o.me)) ? 'yield' : 'yields'} on turn ${o.turn}.`, yes: 'Give it up', run: () => { day.current = undefined; over(o, false); setPage(undefined); done(); } })}>Give it up</button></div></Modal>}{page === 'settings' && <SettingsWindow onClose={() => setPage(undefined)} />}</>;
  if (day.current && o.fight) { const c = o.fight.c; return <><Fight key={day.current.n} c={c} f={day.current.f} commit={() => keep(o)} menu={() => setPage('menu')} close={() => { day.current = undefined; evening(o); if (o.phase === 'over') crown(o); setLine(o.fight ? undefined : o.news[o.news.length - 1]); done(); }} />{pages}</>; }
  if (o.phase === 'over') return <End o={o} leave={leave} />;
  const spare = hostsOf(o, o.me).filter((x) => !x.done && waysOf(o, x).length).length, said = line?.text;
  return <div class={`cq cq-war orb orb-p${o.me}`} style={us(o)} ref={top}>
    <div class="cq-top"><h1>{nameOf(o, o.me)}</h1><span class="cq-date">{seasonOf(o)} {yearLabel(yearOf(o))}<small> turn {o.turn}</small></span>
      <span class="cq-count"><b>{r.silver}</b> silver, +{income(o, o.me)} a turn</span><span class="cq-count">ships <b>{r.ships}</b></span>{r.trick && <span class="cq-count">{TRICKS[r.trick][0]}</span>}
      <AskKey /><button class="linkish" data-back onClick={() => setPage('menu')}>Menu</button></div>
    <div class="orb-mid"><WorldMap o={o} sel={mine ? h : undefined} aim={aim} onPlace={onPlace} went={line} />
      <ul class="orb-roll" aria-label="The powers">{o.realms.map((x, i) => <li key={i} class={`orb-p${i} ${x.fell ? 'fell' : ''}`}><i /><b>{nameOf(o, i)}</b><span>{x.fell ? '' : landsOf(o, i).length}</span></li>)}</ul>
      {mine && news.length > 0 ? <ul key={o.turn} class="cq-line orb-said orb-news bad" role="status">{news.map((x) => <li key={x}>{x}.</li>)}</ul> : said && <p key={`${said}${o.news.length}`} class={`cq-line orb-said ${line.good === false ? 'bad' : ''}`} role="status">{said}.</p>}</div>
    <div class="cq-foot">
      {!mine ? <p class="cq-wait">{o.queue[0] === undefined ? 'The year goes on' : `${nameOf(o, o.queue[0])} ${many(nameOf(o, o.queue[0])) ? 'move' : 'moves'}`}</p> : aim ? <Place o={o} k={aim} h={h} march={march} act={(b) => { buy(o, o.me, b); play('coin'); done(); }} /> : h ? <Mine o={o} h={h} act={(b) => { buy(o, o.me, b, h); play('coin'); done(); }} levy={() => setPage('levy')} march={march} undo={back?.id === h.id && h.done ? () => { if (unmarch(o, h, back.from)) play('click'); setBack(undefined); done(); } : undefined} /> : <p class="cq-wait">No army is left. One is called up next turn.</p>}
      <div class="cq-end"><button class={`btn ${spare && mine ? '' : 'primary'} cq-go`} disabled={!mine} onClick={end}>End the turn</button>{mine && spare > 1 ? <button class="linkish cq-next" title="Go to the next of them (N)" onClick={next}>{spare} armies can still march</button> : <span>{mine ? (spare ? 'One army can still march' : 'Everyone has marched') : ''}</span>}</div>
    </div>
    {page === 'levy' && <Levy o={o} h={h} pick={setSel} act={(b, a) => { buy(o, o.me, b, a); play('coin'); done(); }} close={() => setPage(undefined)} />}
    {pages}
    <Ask c={flagOf(o, o.me)} own={orbisTable(o, h)} />
  </div>;
}
/** An army of the known world, for those who draw armies. */
const asArmy = (h: Host): Army => ({ id: h.id, side: 0, at: h.at, units: h.units, chief: h.chief, steps: 1 });
const Men = ({ o, h, foe }: { o: Orbis; h: Host; foe?: boolean }) => <div class={`orb-p${h.p}`}><Roster c={flagOf(o, h.p)} a={asArmy(h)} foe={foe} /></div>;
const holder = (o: Orbis, k: string): string => (o.owner[k] < 0 ? land(o, k).folk : o.owner[k] === o.me ? 'Yours' : nameOf(o, o.owner[k]));
const GIVES: Record<string, string> = { stud: 'horse a silver cheaper', archers: 'archers a silver cheaper', recruits: 'foot a silver cheaper', mines: 'a silver more each turn', docks: 'ships a silver cheaper', arms: 'ranks filled at half price', corn: 'men who heal twice as fast', engineers: 'ladders on the first day' };

/** A country that has been pressed: who has it, what it gives, and what can be done about it. */
function Place({ o, k, h, march, act }: { o: Orbis; k: string; h?: Host; march: (k: string) => void; act: (b: Buy) => void }) {
  const l = land(o, k), way = h && wayTo(o, h, k), x = hostAt(o, k), foe = x && x.p !== o.me ? x : undefined, p = way === 'sit' ? oddsOf(o, { ...h!, at: k }, k) : way && way !== 'move' ? oddsOf(o, h!, k) : undefined, seat = o.realms.findIndex((q, i) => !q.fell && seatOf(o, i) === k), n = o.garr[k], own = o.owner[k] === o.me;
  const walls: Buy = { what: 'walls', at: k }, army: Buy = { what: 'host', at: k };
  return <><div class="cq-about"><h2>{l.name}</h2><p>{holder(o, k)}. {seat >= 0 ? `The ${o.realms[seat].moved ? 'last ' : ''}seat of ${midOf(o, seat)}. ` : ''}{l.worth} silver, {GROUND[l.ground]}, {bands(n)}{l.walls ? ' on the walls' : ''}.</p>{foe ? <Men o={o} h={foe} foe /> : l.gives && <p>It gives {GIVES[l.gives]}.</p>}</div>
    <div class="cq-verbs" role="group" aria-label={l.name}>
      {foe && <b class="fg-whom">{foe.chief.name}{foe.chief.gift ? `: ${GIFTS[foe.chief.gift]}` : ''}.</b>}
      {way && <Verb name={way === 'storm' ? 'Storm the walls' : way === 'sit' ? 'March to its walls' : way === 'land' ? 'Fight at sea and land' : way === 'move' ? 'March there' : 'Attack'} say={way === 'sit' ? `storm next turn ${pct(p ?? 0)}, or starve it: ${n} ${n === 1 ? 'turn' : 'turns'}` : way === 'land' ? `at sea ${pct(p ?? 0)}; beaten there, a third drown` : p !== undefined ? `your chance ${pct(p)}` : 'nobody is in the way'} onClick={() => march(k)} />}
      {own && <Verb name="Another band to hold it" say={`${priceOf(o, o.me, walls)} silver, ${n} of ${fullAt(o, k)}`} why={whyNot(o, o.me, walls)} onClick={() => act(walls)} />}
      {own && !x && <Verb name="Raise an army here" say={`${priceOf(o, o.me, army)} silver`} why={whyNot(o, o.me, army)} onClick={() => act(army)} />}
      {!way && h && !own && <span class="cq-far">{h.done ? `${surname(h.chief.name)} has marched already.` : 'Too far for this turn.'}</span>}
    </div></>;
}
/** The army that is chosen. */
function Mine({ o, h, act, levy, march, undo }: { o: Orbis; h: Host; act: (b: Buy) => void; levy: () => void; march: (k: string) => void; undo?: () => void }) {
  const out = o.owner[h.at] !== o.me, fill: Buy = { what: 'fill' }, thin = h.units.some((u) => u.men < 85), foot: Buy = { what: 'band', kind: 'foot' }, n = o.garr[h.at], way = wayTo(o, h, h.at);
  return <><div class="cq-about"><h2>{h.chief.name}</h2><Men o={o} h={h} /></div>
    <div class="cq-verbs" role="group" aria-label={`What ${h.chief.name} can do`}>
      <b class="fg-whom">{h.chief.gift ? `His gift: ${GIFTS[h.chief.gift]}.` : ''}{h.chief.health < 85 ? ` Hurt, health ${Math.round(h.chief.health)}.` : ''}{out ? ` ${townOf(land(o, h.at))} starves in ${n} ${n === 1 ? 'turn' : 'turns'}.` : ''}</b>
      {out && <Verb name="Storm the walls" say={`your chance ${pct(oddsOf(o, { ...h, done: undefined }, h.at) ?? 0)}`} why={way === 'storm' ? undefined : 'Next turn: ladders are being made'} onClick={() => march(h.at)} />}
      {undo && <Verb name="Take the march back" say={`${surname(h.chief.name)} goes back to where he was`} onClick={undo} />}
      {!out && thin && <Verb name="Fill the ranks" say={`${priceOf(o, o.me, fill, h)} silver`} why={whyNot(o, o.me, fill, h)} onClick={() => act(fill)} />}
      {!out && h.units.length < 8 && <Verb name={`A band of ${power(o, o.me).units.foot!.replace(/^(The |Hill |Freed |Spearmen|Legionaries)/, (w) => w.toLowerCase())}`} say={`${priceOf(o, o.me, foot, h)} silver`} why={whyNot(o, o.me, foot, h)} onClick={() => act(foot)} />}
      <Verb name="Levy and buy" say={out ? 'ships, stratagems' : 'men, ships, stratagems'} onClick={levy} />
      <span class="cq-hint">{h.done ? 'He has marched.' : out ? 'Storm, wait, or march on.' : 'Choose a country beside him.'}</span>
    </div></>;
}
/** Men, ships and a trick. */
function Levy({ o, h, pick, act, close }: { o: Orbis; h?: Host; pick: (id: number) => void; act: (b: Buy, h?: Host) => void; close: () => void }) {
  const me = o.me, q = power(o, me), c = flagOf(o, me), at = h && o.owner[h.at] === me, others = alive(o).filter((p) => p !== me).map((p) => ({ n: midOf(o, p), s: o.realms[p].ships })).sort((a, b) => b.s - a.s)[0], extra = bandsOf(o, me) - KEPT;
  const Row = ({ b, name, say, art }: { b: Buy; name: string; say: string; art?: ComponentChildren }) => { const why = whyNot(o, me, b, h); return <button class="cq-buy" data-key disabled={!!why} onClick={() => act(b, h)}>{art}<span class="v"><b>{name}</b><span>{why && why !== 'Not enough silver' ? why : say}</span></span><span class="cq-price">{priceOf(o, me, b, h)}</span></button>; };
  return <Modal size="stage" onClose={close}><div class={`cq cq-levy orb-p${me}`} style={us(o)}>
    <div class="cq-top"><h1>The levy</h1><span class="cq-count"><b>{o.realms[me].silver}</b> silver, +{income(o, me)} a turn</span><span class="cq-count">{extra > 1 ? `${bandsOf(o, me)} bands cost you ${Math.floor(extra / 2)} a turn` : `More than ${KEPT} bands cost silver each turn`}</span><span class="cq-armies">{hostsOf(o, me).map((x) => <button key={x.id} class={x === h ? 'on' : ''} aria-pressed={x === h} onClick={() => pick(x.id)}>{surname(x.chief.name)}, {land(o, x.at).name}</button>)}</span></div>
    {h && <div class="cq-ranks"><div class="cq-chief"><Fig art={chiefArt(c, 0)} w={150} h={165} x={-74} y={-158} /><b>{h.chief.name}</b></div>
      {Array.from({ length: 8 }, (_, i) => h.units[i]).map((u, i) => <div class={`cq-band ${u ? '' : 'none'}`} key={i}>{u ? <><Man c={c} side={0} u={u} /><i class="cq-men"><i style={{ width: `${u.men}%` }} /></i><b>{u.title ?? q.units[u.k]}</b>{u.vet > 0 && <span>{VET[Math.min(2, u.vet)]}</span>}</> : <span>room for a band</span>}</div>)}</div>}
    {h && !at && <p class="cq-note">{h.chief.name} is not in a country of yours: no men can join him here.</p>}
    <div class="cq-shop">
      <div><h2>Men</h2>{h && <Row b={{ what: 'fill' }} name="Fill the ranks" say="your old bands, brought back to strength" />}{(Object.keys(q.units) as Kind[]).map((k) => <Row key={k} b={{ what: 'band', kind: k }} name={q.units[k]!} say={KINDS[k]} art={<Man c={c} side={0} u={{ k }} />} />)}</div>
      <div><h2>A stratagem for the next battle</h2>{HELD.map((k) => <Row key={k} b={{ what: 'trick', trick: k }} name={TRICKS[k][0]} say={TRICKS[k][1]} />)}{ladders(o, me) && o.realms[me].trick !== 'gate' && <p class="cq-note">Your engineers have ladders on the first day.</p>}</div>
      <div><h2>The state</h2><Row b={{ what: 'ship' }} name="A squadron" say={others ? `you have ${o.realms[me].ships}, ${others.n} ${others.s}: the fewer cannot stop a landing` : `you have ${o.realms[me].ships}`} />
        {landsOf(o, me).filter((k) => !hostAt(o, k)).sort((a, b) => land(o, b).worth - land(o, a).worth).slice(0, 2).map((k) => <Row key={k} b={{ what: 'host', at: k }} name={`An army at ${townOf(land(o, k))}`} say="two bands of foot, and a man to lead them" />)}
        <Row b={{ what: 'walls', at: seatOf(o, me) }} name={`Men for the walls of ${townOf(land(o, seatOf(o, me)))}`} say={`${bands(o.garr[seatOf(o, me)])} there; ${refuge(o, me) ? 'lost once, you go on elsewhere' : 'lose it, and it is over'}`} /></div>
    </div>
    <button class="btn primary cq-shut" data-first onClick={close}>Back to the map</button>
  </div></Modal>;
}
/** The last page: the map as it is, and five numbers. */
function End({ o, leave }: { o: Orbis; leave: () => void }) {
  const top = useRef<HTMLDivElement>(null), t = o.tally, by = o.realms[o.me].fell; useEffect(() => { cue(o.won ? 'theme' : 'call', power(o, o.me).look); play(o.won ? 'victory' : 'defeat'); top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }, []);
  const n = landsOf(o, o.me).length;
  return <div class={`cq cq-choose orb orb-p${o.me}`} style={us(o)} data-won={o.won ? 'yes' : 'no'} ref={top}>
    <div class="orb-mid"><WorldMap o={o} quiet show={seatOf(o, o.me)} /></div>
    <div class="cq-last"><h1>{o.won ? 'Nobody is left to fight' : `${nameOf(o, o.me)} ${many(nameOf(o, o.me)) ? 'have' : 'has'} fallen`}</h1><p>{o.won ? `${n} of the ${KEYS.length} countries are ${midOf(o, o.me)}'${/s$/.test(nameOf(o, o.me)) ? '' : 's'}, and no other seat stands.` : by ? `${nameOf(o, by.by)} took ${townOf(land(o, seatOf(o, o.me)))} on turn ${by.turn}.` : `It was given up on turn ${o.turn}.`}</p>
      <dl class="cq-sum">{([['Turns', o.turn], ['Battles won', t.won + t.lost ? `${t.won} of ${t.won + t.lost}` : 'none fought'], ['Countries taken', t.taken], ['Seats taken', t.seats]] as [string, string | number][]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {o.won && <Earned />}
      <div class="row"><button class="btn primary" data-first onClick={leave}>{o.won ? 'Another world' : 'Try again'}</button></div></div>
  </div>;
}
