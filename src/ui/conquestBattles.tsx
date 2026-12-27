// The second door of Conquest (R738): the great battles, one at a time, with no map round them. A list by age, the field as it
// lay seen from above, the two sides that can be taken; then the battle itself, on the screens that the whole game has for one
// (ui/fieldGame.tsx, siegeGame.tsx, seaGame.tsx); and what it came to beside what it was. The rules are engine/conquest/pugnae.ts.
import { gone, useBed } from './warSound';
import { laurels } from './conquestKeep';
import { Earned } from './conquestPraemia';
import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { BATTLES, battleOf, FIRST_DAY, type Battle, type BattleId, type Host } from '../data/conquest/battles';
import { accountOf, bestOf, canGoDown, chanceOf, comeUp, dayDone, count, fieldTurn, goDown, hostOf, MOON, newGreat, oddsOf, other, overOf, packGreat, partOf, recordOf, seaTurn, settleGreat, tellings, unpackGreat, wallTurn, type Great, type Medal, type Record1 } from '../engine/conquest/pugnae';
import type { Conquest, Fight, Level, Who } from '../engine/conquest/state';
import { doDeed } from '../engine/ordo';
import type { Pugna } from '../engine/pugna';
import type { StageView } from '../engine/stage';
import type { GameState } from '../engine/types';
import { yearLabel } from '../engine/util';
import { wordsOf } from './conquestBattlesArt';
import { dayOpinion } from '../engine/conquest/staff';
import { DONE_SAY, Fig, LEVELS, pct } from './conquestKit';
import { Staff } from './conquestStaff';
import { Ask, AskKey } from './conquestAsk';
import { dayLine, missedLine, type Verb } from './readMark';
import { aboutOf, causeLine, lieSay, playField, playSea, playWall, movedNow, wentNow, taleOf } from '../engine/conquest/tale';
import { planOf } from './fieldArt';
import { Board, Field, Rank, useTall } from './fieldGame';
import { moveFocus, typing } from './keys';
import { groundOf } from './siegeArt';
import { Sea } from './seaGame';
import { Siege } from './siegeGame';
import { play } from './sound';
import * as F from './stageFigures';
import { n } from './titleScene';
import { FieldPicture } from './warField';
import { IDLE } from './warPlay';
import { SeaPicture, seaPlan, type Coast } from './warSea';
import { layOf, SiegePicture } from './warSiege';

// —— on the shelf ——
const KEY = 'first-citizen-battle-v1', BEST = 'first-citizen-battles-won';
export function keptBattle(): Great | undefined { try { const t = localStorage.getItem(KEY); return t ? unpackGreat(t) : undefined; } catch { return undefined; } }
const keep = (g: Great | undefined): void => { try { if (g) localStorage.setItem(KEY, packGreat(g)); else localStorage.removeItem(KEY); } catch { /* it lasts as long as the page is open */ } };
export function records(): Record1[] { try { const l = JSON.parse(localStorage.getItem(BEST) ?? '[]') as Record1[]; return Array.isArray(l) ? l : []; } catch { return []; } }
/** Only the best of each side is kept. */
const crown = (r: Record1): void => { const l = records(), top = bestOf([...l, r], r.id, r.me)!; try { localStorage.setItem(BEST, JSON.stringify([...l.filter((x) => x.id !== r.id || x.me !== r.me), top])); } catch { /* unremembered */ } };
const luck = (): number => Math.floor(Math.random() * 2 ** 31);

// —— what is drawn on the page ——
const MEDAL: Record<Medal, string> = { was: 'as it was', better: 'better than it was', turned: 'turned round' };
/** A wreath: of grass for a day as it was, of laurel for a better one, of gold for one that history lost. */
export function Wreath({ m, big }: { m: Medal; big?: boolean }) {
  const leaf = (a: number, s: 1 | -1) => { const t = a * Math.PI / 180, x = s * Math.sin(t) * 30, y = Math.cos(t) * 30; return `<path d="M0 0C5 -7 5 -14 0 -20C-5 -14 -5 -7 0 0Z" transform="translate(${n(x)} ${n(y)}) rotate(${n(s * (74 - a) + (s > 0 ? 0 : 0))})"/>`; };
  const all = [14, 38, 62, 86, 110, 134].map((a) => leaf(a, 1) + leaf(a, -1)).join('');
  return <svg class={`pb-wreath pb-${m} ${big ? 'big' : ''}`} viewBox="-46 -46 92 92" role="img" aria-label={MEDAL[m]}><g dangerouslySetInnerHTML={{ __html: `<path d="M-3 31C-26 27 -34 4 -25 -20M3 31C26 27 34 4 25 -20" fill="none"/>${all}<path d="M-7 36L0 29L7 36" fill="none"/>` }} /></svg>;
}
/** the kind of day it was, in one small drawing: a line of men, a wall, a ship */
const SIGN: Record<Battle['kind'], string> = {
  field: '<path d="M4 25h32M6 25v-9M12 25v-9M18 25v-9M24 25v-9M30 25v-9" fill="none"/><path d="M3 17a3 3.4 0 0 1 6 0v6h-6ZM9 17a3 3.4 0 0 1 6 0v6h-6ZM15 17a3 3.4 0 0 1 6 0v6h-6ZM21 17a3 3.4 0 0 1 6 0v6h-6ZM27 17a3 3.4 0 0 1 6 0v6h-6Z"/><path d="M35 25V4h-9v6h9" />',
  siege: '<path d="M4 26V8h4v3h4V8h4v3h4V8h4v3h4V8h4v3h4v15Z"/><path d="M15 26v-6a5 5 0 0 1 10 0v6" class="gate"/>',
  sea: '<path d="M3 17C8 19 28 19 33 16C35 14 34 10 31 9C37 8 39 13 37 18C35 23 32 25 28 25H9L2 22Z"/><path d="M18 17V4h-9c3 3 3 6 0 9h9M10 25l-3 5M16 25l-3 5M22 25l-3 5M28 25l-3 5" fill="none"/>',
};
const Sign = ({ k }: { k: Battle['kind'] }) => <svg class="pb-sign" viewBox="0 0 40 32" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: SIGN[k] }} />;
function chief(x: Battle, h: Host, mine: boolean): string {
  const l = h.look === 'romans' ? F.romansOf(x.age, x.year) : F.foesOf(h.look, x.age, x.year, h.folk), tone = mine ? 'cq-mine' : 'cq-his';
  return `<g transform="translate(-34 -6)">${F.banner(tone)}</g>${F.rider({ ...l[0], paint: tone, cloak: tone, plume: tone, shield: 'none', arm: 'stand', shieldNear: false }, 'toga', false)}`;
}
const colours = (x: Battle, me: Who): Record<string, string> => { const a = x.hosts[me], b = x.hosts[other(me)]; return { '--cq-us': a.colour, '--cq-us-dark': a.dark, '--cq-him': b.colour, '--cq-him-dark': b.dark }; };
export const lookFor = (x: Battle, me: Who): Pugna['look'] => ({ ground: x.kind === 'siege' ? (x.id === 'alesia' ? 'rampart' : 'walls') : x.kind === 'sea' ? 'sea' : x.ground, foe: x.hosts[other(me)].look, us: x.hosts[me].look, year: x.year, ...(x.winter ? { winter: true } : {}), ...(x.dry ? { dry: x.dry } : {}) }) as Pugna['look'];
const viewOf = (x: Battle, me: Who): StageView => { const l = lookFor(x, me), h = x.hosts[me]; return { kind: 'battle', step: 2, of: 3, title: '', place: '', us: [], them: [], against: '', tide: 0.5, unit: 'line', groups: [], says: '', look: { ground: l.ground, foe: l.foe, us: h.look, ...(h.folk ? { usFolk: h.folk } : {}), age: x.age, set: 'forum', dyed: true, rite: 'plain', winter: false, elephants: false, horse: true, woman: false, burns: false, year: x.year, ...(l.dry ? { dry: true } : {}) } } as StageView; };

/** Whoever leads it: at Cremona nobody did. */
const leads = (h: Host, first = false): string => (/^nobody/.test(h.chief) ? `${first ? 'The' : 'the'} men of ${h.name}` : h.chief);
const nameIn = (h: Host): string | undefined => (/^nobody/.test(h.chief) ? undefined : h.chief);
/** Cremona is fought by night: in the dark, and then by the moon. */
const dark = (g: Great): string => (g.id !== 'cremona' ? '' : g.a!.turn < MOON ? 'pb-night' : 'pb-night pb-moon');
/** the shore they fought off: Mylae had its town, at Actium there was only the headland */
const coastOf = (x: Battle, me: Who): Coast => ({ us: x.hosts[me].look, year: x.year, ...(x.id === 'mylae' ? { name: x.name, walls: 'greek' as const } : {}) });
/** The day as it lay in the morning, seen from above: the same ground, men and ships that the battle has. */
function Lie({ g }: { g: Great }) {
  const x = battleOf(g.id)!, tall = useTall(), look = lookFor(x, g.me), them = x.hosts[other(g.me)].line, us = hostOf(g).line;
  const own = useMemo(() => wordsOf(g, look), [g]), p = useMemo(() => (g.a ? planOf(5, tall) : g.b ? planOf(3, tall) : seaPlan(tall)), [g, tall]), G = useMemo(() => groundOf(p, tall), [p]);
  const two = (t: string) => !!g.a && tall && t.includes(' '), name = (t: string, X: number, Y: number, who?: string) => `<text x="${n(X)}" y="${n(two(t) && Y < p.H / 2 ? Y - 23 : Y)}" class="pb-name">${two(t) ? `${t.replace(/ \S+$/, '')}<tspan x="${n(X)}" dy="23">${t.split(' ').at(-1)}</tspan>` : t}${who && !tall ? `<tspan x="${n(X)}" dy="21" class="who">${who}</tspan>` : ''}</text>`;
  const a = g.a, out = g.b?.side === 'out', L = layOf(G, out), core: [number, number, number, number] = g.b ? L.core : g.n ? [p.core[0], tall ? 130 : 84, p.core[2], tall ? 740 : 650] : p.core;
  // what is seen of a morning: the elephants, and no order yet
  const still = useMemo(() => a && { ...a, plan: a.plan.map((z) => (z.act === 'beasts' ? z : { act: 'stand' as const })) }, [a]);
  const words = a ? them.map((l, i) => name(l.tag, p.cx(4 - i, true), p.fy - p.bh / 2 - (l.who && !tall ? 64 : 42) + a.foe[4 - i].pos * p.step, l.who)).join('') + us.map((l, i) => name(l.tag, p.cx(i), p.my + p.bh / 2 + 30 - a.mine[i].pos * p.step, l.who)).join('') : g.b ? us.map((l, i) => name(l.tag, p.cx(i), out ? L.foot + 40 : L.top + 40)).join('') : '';
  const art = <>{still ? <FieldPicture key={`${g.id}${g.me}`} p={p} a={still} look={look} given={[]} sees={() => true} home={p.W / 2 + (tall ? 120 : 170)} show={IDLE} own={own} />
    : g.b ? <SiegePicture key={`${g.id}${g.me}`} g={G} o={{ ...g.b, plan: [] }} look={look} given={[]} show={IDLE} beat={0} name={x.name} own={own} />
      : <SeaPicture key={`${g.id}${g.me}`} p={p} n={{ ...g.n!, plan: [] }} given={[]} show={IDLE} beat={0} coast={coastOf(x, g.me)} own={own} />}
    {words && <svg class="fg-svg" viewBox={`0 0 ${p.W} ${p.H}`} preserveAspectRatio="xMidYMid slice" focusable="false" dangerouslySetInnerHTML={{ __html: words }} />}</>;
  return <div class={`pb-lie fg fg-on-${look.ground} ${look.dry ? 'fg-dry' : ''} ${dark(g)}`} aria-hidden="true"><Board w={p.W} h={p.H} core={core} label="" art={art}>{null}</Board></div>;
}

// —— the page ——
const AGES: [string, (y: number) => boolean][] = [['The Republic', (y) => y < -150], ['The great commanders', (y) => y >= -150 && y < 0], ['The emperors', (y) => y > 0]];
/** asked for when it is drawn, since these pages load one another in a ring */
const how = (): Record<Level, [string, string]> => ({ easy: [LEVELS.easy[0], 'they fight worse, and your officers think for themselves'], even: [LEVELS.even[0], 'as good as they were'], hard: [LEVELS.hard[0], 'better, and you see through no trick'] });
/** What the first page of Conquest says beside this door. */
/** a great battle was won by him already */
export const fought = (): boolean => records().length > 0;
export const battlesLine = (): string => { const l = records().length; return l ? `${l} of ${BATTLES.length * 2} sides won` : `${BATTLES.length} of them, from either side`; };

export function Battles({ first, fresh, onBack, leave }: { first?: BattleId; /** he comes from the title and has never fought: this page is Conquest to him */ fresh?: boolean; onBack: () => void; leave: () => void }) {
  const [g, setG] = useState<Great | undefined>(), old = keptBattle(), won = records();
  const [shown, setShown] = useState(!!first && !won.length) /* the plan of a first battle is told without asking (R770) */, [id, setId] = useState<BattleId>(first ?? old?.id ?? FIRST_DAY.id), [me, setMe] = useState<Who>(first ? battleOf(first)!.winner : old?.me ?? FIRST_DAY.winner), [level, setLevel] = useState<Level>(first && !won.length ? 'easy' : 'even') /* whoever only gives the plain answers wins Cannae 26 times in a hundred on Middle, and 61 on Easy (R770) */, [open, setOpen] = useState(!!first);
  const x = battleOf(id)!, sample = useMemo(() => newGreat(id, me, 'even', 7), [id, me]), top = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!g) { const el = top.current?.querySelector<HTMLElement>('.sel'); el?.scrollIntoView({ block: 'nearest' }); el?.focus({ preventScroll: true }); } }, [g]);
  useEffect(() => { if (g) return; const key = (e: KeyboardEvent) => { if (e.defaultPrevented || document.querySelector('.modal') || typing(e)) return; if (e.key === 'Escape') { e.preventDefault(); if (open && matchMedia('(max-width: 720px)').matches) setOpen(false); else onBack(); } else if (e.key.startsWith('Arrow')) { e.preventDefault(); moveFocus(e.key.slice(5).toLowerCase() as 'up'); } }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, [g, open]);
  const begin = (which: BattleId, side: Who, how: Level) => { const q = newGreat(which, side, how, luck()); keep(q); play('battle'); setId(which); setMe(side); setG(q); };
  useBed(g ? undefined : 'map', x.hosts[me].look);
  if (g) return <Great1 key={g.seed} g={g} leave={() => { setOpen(false); setG(undefined); }} again={(side) => begin(g.id, side, g.level)} war={laurels().length ? undefined : onBack} />;
  const take = (y: Battle) => { setShown(false); setId(y.id); setMe(y.winner); setOpen(true); top.current?.querySelector('.pb-tell')?.scrollTo?.({ top: 0 }); };
  return (
    <div class="cq cq-choose pb" style={colours(x, me)} ref={top} data-open={open ? 'yes' : undefined}>
      <div class="cq-top"><h1>{fresh ? 'Conquest' : 'Great battles'}</h1><span class="cq-say">{fresh ? 'One battle first. The wars come after it.' : 'One day by itself, from either side.'}</span>{open && <button class="linkish pb-all" onClick={() => setOpen(false)}>All battles</button>}<button class={`linkish pb-war ${fresh ? 'pb-new' : ''}`} data-back onClick={onBack}>{fresh ? 'The wars' : 'A whole war'}</button><button class="linkish pb-out" onClick={leave}>Back to the title</button></div>
      <div class="cq-pick">
        <div class="ng-list cq-wars pb-list" role="group" aria-label="The battle">
          {old && !overOf(old) && <button class="cq-old" onClick={() => { setLevel(old.level); setG(old); }}><b>Go on with {battleOf(old.id)!.name.replace(/^The /, 'the ')}</b><span>{hostOf(old).name}, {old.b ? 'round' : 'turn'} {partOf(old).turn}</span></button>}
          {AGES.map(([age, of]) => <div class="pb-age" key={age}><h2>{age}</h2>{BATTLES.filter((y) => of(y.year)).map((y) => { const best = ([0, 1] as const).map((k) => bestOf(won, y.id, k)); return (
            <button key={y.id} class={`pb-row ${y.id === id ? 'sel' : ''}`} aria-pressed={y.id === id} onClick={() => take(y)}><Sign k={y.kind} /><b>{y.name}</b>{y.first && !won.length ? <em>begin here</em> : <i>{best.map((r, k) => r && <Wreath key={k} m={r.medal} />)}</i>}<span>{yearLabel(y.year)}</span></button>); })}</div>)}
        </div>
        <div class="cq-tell pb-tell">
          <div class="pb-over"><Lie g={sample} /><p class="pb-where"><b>{x.name}</b> <span>{x.when ?? yearLabel(x.year)}, {x.place}</span></p></div>
          <div class="cq-sides" role="group" aria-label="Your side">
            {([0, 1] as const).map((k) => { const h = x.hosts[k], r = bestOf(won, id, k); return (
              <button key={k} class={`cq-side ${me === k ? 'on' : 'other'}`} aria-pressed={me === k} onClick={() => setMe(k)}>
                <Fig art={chief(x, h, true)} w={150} h={165} x={-74} y={-158} />
                <span><b>{h.name}</b><i>{h.chief}: {h.men}</i><span class="pb-say">{h.say}</span><small>{r ? <><Wreath m={r.medal} /> {MEDAL[r.medal]}, {LEVELS[r.level][0].toLowerCase()}</> : <>{x.winner === k ? 'It won. ' : 'It lost. '}The staff give you {pct(oddsOf(x, k, level))}</>}</small></span>
              </button>); })}
          </div>
          {/* the plan of the day is told to whoever learns; to the others when they have fought it (R787) */}
          <div class="pb-did">{level === 'easy' || bestOf(won, id, 0) || bestOf(won, id, 1) ? <button class="linkish" aria-expanded={shown} onClick={() => { setShown(!shown); play('click'); }}>What was done then</button> : <p>What was done then is told when the day is over, or on Easy.</p>}{shown && (level === 'easy' || bestOf(won, id, 0) || bestOf(won, id, 1)) && <p>{x.hosts[me].did} {x.hosts[other(me)].did}</p>}</div>
          <div class="cq-begin">
            <div class="cq-levels" role="group" aria-label="The enemy">{(['easy', 'even', 'hard'] as Level[]).map((l) => <button key={l} class={level === l ? 'on' : ''} aria-pressed={level === l} onClick={() => setLevel(l)}><b>{how()[l][0]}</b><span>{how()[l][1]}</span></button>)}</div>
            <button class="btn primary cq-go" onClick={() => begin(id, me, level)}>Fight it</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** What the day cost, man for man: a shield for each thousand (or hundred). Those that history lost are outlined, those that fell now are filled. */
function Fallen({ x, me, mine, foe }: { x: Battle; me: Who; mine?: number; foe?: number }) {
  const all = [mine, foe, ...([me, other(me)] as Who[]).map((k) => x.hosts[k].lost)].filter((v): v is number => !!v), top = Math.max(...all, 1), one = [1, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((u) => top / u <= 60) ?? 5000;
  const row = (now: number | undefined, side: Who) => { const then = x.hosts[side].lost; if (!now || !then) return null; const a = Math.max(1, Math.round(then / one)), b = Math.max(1, Math.round(now / one)), k = Math.max(a, b); return <svg class={`pb-fell ${side === me ? 'ours' : ''}`} viewBox={`0 0 ${k * 10 + 2} 15`} style={{ width: `${(k * 10 + 2) * 0.92}px` }} role="img" aria-label={`${x.hosts[side].name}: ${then} then, ${now} now`}>{Array.from({ length: k }, (_, i) => <path key={i} class={`${i < b ? 'now' : ''} ${i < a ? 'then' : ''}`} d={`M${i * 10 + 2} 2h7v7a3.5 4.5 0 0 1 -7 0Z`} />)}</svg>; };
  const l = [row(mine, me), row(foe, other(me))].filter(Boolean); if (!l.length) return null;
  return <div class="pb-fallen">{l}<small>One shield for {one === 1 ? 'one' : count(one)}: outlined as it was, filled as it is now</small></div>;
}

// —— one battle ——
/** "What is this?" asks a war who is in it, and there is none round a great battle. */
/** what the last of them was told by: it is not said twice running */
let lastTale: string | undefined;
const ALONE = { war: '', me: 0, tally: { won: 0, lost: 0 } } as unknown as Conquest;
function Great1({ g, leave, again, war }: { g: Great; leave: () => void; again: (side: Who) => void; /** to the wars, for whoever has won none yet */ war?: () => void }) {
  const x = battleOf(g.id)!, us = hostOf(g), them = hostOf(g, other(g.me)), look = useMemo(() => lookFor(x, g.me), [g]), view = useMemo(() => viewOf(x, g.me), [g]);
  const [, tick] = useReducer((k: number) => k + 1, 0), [end, setEnd] = useState<{ art?: string; tale?: string }>(), top = useRef<HTMLDivElement>(null), at = partOf(g), step = end ? 'end' : g.o ? 'rank' : 'field';
  useBed(end ? (overOf(g) === 'won' ? 'won' : 'lost') : x.kind, us.look, gone(at));
  const redraw = () => { keep(g); tick(0); };
  const close = (art?: string, left?: number) => { const won = overOf(g) === 'won', tale = taleOf(g, won, g.p, left, lastTale, !!g.b); if (tale) lastTale = aboutOf(tale); const r = recordOf(g); if (r) crown(r); keep(undefined); setEnd({ art, tale: [tale, (won ? undefined : missedLine(g, { a: g.a, x: g.b ?? g.n }, wordsOf(g, look).verb as Verb | undefined)) ?? dayLine(g)].filter(Boolean).join(' ') || undefined }); };
  const settle = () => { const left = chanceOf(g); settleGreat(g); play(overOf(g) === 'won' ? 'victory' : 'defeat'); close([...(top.current?.querySelectorAll('.fg-svg') ?? [])].map((y) => y.outerHTML).join(''), left); };
  const finish = () => close([...(top.current?.querySelectorAll('.fg-svg, .fg-back svg, .fg-front svg') ?? [])].map((y) => y.outerHTML).join(''));
  useEffect(() => { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }, [step]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.defaultPrevented || typing(e) || e.repeat || document.querySelector('.modal')) return; if (e.key === 'Escape') { e.preventDefault(); leave(); } else if (step === 'end' && e.key.startsWith('Arrow')) { e.preventDefault(); moveFocus(e.key.slice(5).toLowerCase() as 'up'); } }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, [step]);
  const cls = `fg fg-on-${look.ground} ${look.dry ? 'fg-dry' : ''} ${dark(g)}`;
  if (end) {
    const a = accountOf(g), lines = end.tale ? [tellings(g)[0], end.tale, ...tellings(g).slice(1)] : tellings(g), turned = x.winner !== g.me;
    return <div class="cq cq-fight pb-fight" style={colours(x, g.me)} ref={top}><div class={`${cls} fg-over`} data-end={a.won ? 'won' : 'lost'}>
      {end.art && <div class="fg-last" aria-hidden="true" dangerouslySetInnerHTML={{ __html: end.art }} />}
      <h2>{a.medal && <Wreath m={a.medal} big />}{a.won ? 'Victory' : 'Defeat'}</h2>
      <p class="fg-title">{a.medal ? `${x.name}, ${MEDAL[a.medal]}` : turned ? `${x.name}: lost, as it was then` : `${x.name}: ${us.chief} won it then`}</p>
      <div class="pb-told">{lines.map((l) => <p key={l}>{l}</p>)}<p><b>What was done then:</b> {them.did} {us.did}{partOf(g).mark?.hist !== undefined && (partOf(g).mark!.hist || partOf(g).mark!.told ? overOf(g) === 'lost' ? ` This time ${/^nobody/.test(them.chief) ? 'they' : them.chief} did the same, and beat you.` : ` This time ${/^nobody/.test(them.chief) ? 'they' : them.chief} did the same.` : ` This time ${/^nobody/.test(them.chief) ? 'they' : them.chief} had another plan.`)}</p><Fallen x={x} me={g.me} mine={a.menMine} foe={a.menFoe} /><p class="pb-then"><b>As it was in {yearLabel(x.year)}:</b> {x.then}</p><p class="pb-from">Told by {x.from}.</p></div>
      {a.won && <Earned />}
      <div class="pb-next"><button class="btn primary" data-first onClick={() => again(other(g.me))}>Fight it again from the other side</button><button class="btn" onClick={() => again(g.me)}>Once more</button>{war && <button class="btn" onClick={war}>Now a whole war</button>}<button class="linkish" data-back onClick={leave}>All battles</button></div>
    </div></div>;
  }
  /** his first battle of all, on Easy: how it was won then stands where he gives his first orders (R789) */
  const learning = g.level === 'easy' && !fought() && x.winner === g.me, own = { ...wordsOf(g, look), ...(learning && { line: `Then: ${us.did}` }) }, turn = g.o ?? at, dice = g as unknown as GameState;
  return (
    <div class="cq cq-fight pb-fight" style={colours(x, g.me)} ref={top}>
      <div class={cls}>
        <div class="fg-head"><h2>{x.name}</h2><span class="fg-place">{leads(us, true)} against {leads(them)}</span>
          <span class="fg-turns" aria-label={`${x.kind === 'siege' ? 'Round' : 'Turn'} ${turn.turn} of ${turn.of}`}>{Array.from({ length: turn.of }, (_, i) => <i class={i + 1 < turn.turn ? 'past' : i + 1 === turn.turn ? 'on' : ''} key={i} />)}<span>{turn.over ? '' : turn.turn === turn.of ? `last ${x.kind === 'siege' ? 'round' : 'turn'}` : <><em class="pb-turn">{x.kind === 'siege' ? 'round ' : 'turn '}</em>{`${turn.turn} of ${turn.of}`}</>}</span></span>
          {step === 'field' && !at.over && <button class="linkish fg-quick" onClick={settle}>{dayDone(g) ? DONE_SAY : `Settle it, ${pct(chanceOf(g))}`}</button>}
          {step === 'field' && !at.over && <Staff key={at.turn} say={() => dayOpinion(g)} />}
          {step === 'field' && !at.over && <button class="linkish fg-quick" data-back onClick={leave}>Leave it</button>}
          <AskKey />
        </div>
        {step === 'field' && g.a && <Field key="field" a={g.a} army look={look} own={own} him={nameIn(them)} odds={chanceOf(g)} send={(o) => { playField(g, dice, g.a!, o, () => chanceOf(g), () => fieldTurn(g, o)); redraw(); }} said={causeLine(g, g.a.last?.says ?? [])} went={wentNow(g, g.a)} moved={movedNow(g, g.a)} lied={lieSay(g, g.a)} done={finish} down={canGoDown(g) ? (lane) => { if (goDown(g, lane)) { play('battle'); redraw(); } } : undefined} />}
        {step === 'field' && g.b && <Siege o={g.b} look={look} name={x.name} own={own} him={nameIn(them)} odds={chanceOf(g)} turn={(l) => { playWall(g, dice, g.b!, l, () => chanceOf(g), () => wallTurn(g, l)); redraw(); }} waits said={causeLine(g, g.b.last?.says ?? [])} went={wentNow(g, g.b)} moved={movedNow(g, g.b)} lied={lieSay(g, g.b)} done={finish} />}
        {step === 'field' && g.n && <Sea n={g.n} coast={coastOf(x, g.me)} own={own} him={nameIn(them)} odds={chanceOf(g)} turn={(l) => { playSea(g, dice, g.n!, l, () => chanceOf(g), () => seaTurn(g, l)); redraw(); }} said={causeLine(g, g.n.last?.says ?? [])} went={wentNow(g, g.n)} moved={movedNow(g, g.n)} lied={lieSay(g, g.n)} done={finish} />}
        {step === 'rank' && g.o && <Rank key="rank" o={g.o} v={view} send={(d) => { doDeed(dice, g.o!, d); redraw(); }} done={() => { comeUp(g); redraw(); }} />}
      </div>
      <Ask c={ALONE} now={chanceOf(g)} f={{ kind: x.kind, p: g.p, a: g.a, x: g.b ?? g.n, o: g.o } as Fight} />
    </div>
  );
}
/** The battles of a war, for the page that chooses it. */
export function BattlesOf({ war, go }: { war: string; go: (id: BattleId) => void }) {
  const l = BATTLES.filter((x) => x.war === war); if (!l.length) return null;
  return <p class="pb-of">{l.length > 1 ? 'Its great battles:' : 'Its great battle:'} {l.map((x) => <button key={x.id} class="linkish" onClick={() => go(x.id)}>{x.name.replace(/^The /, 'the ')}</button>)}</p>;
}
