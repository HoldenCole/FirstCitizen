// Conquest (R731): a war by itself, from the title. The page of choosing, the map with its armies, the levy, and the end. The
// rules are engine/conquest/, the battles are drawn by ui/conquestFight.tsx. What can be done is always a button that lies on
// the map or under it, so that mouse, touch, keys and controller work the same ones.
import { atPace } from '../engine/conquest/usus';
import type { Growth } from '../engine/usus';
import { WarPace } from './pace';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { FIRST, warOf, type War } from '../data/conquest';
import { isFirst, showsNext } from '../engine/conquest/first';
import { mapHelp } from '../engine/conquest/facts';
import { general, mayOrder, orders, ownColumn, the } from '../engine/conquest/legatus';
import { asSeen, reachOf } from '../engine/conquest/read';
import { mapOpinion } from '../engine/conquest/staff';
import { Ask, AskKey } from './conquestAsk';
import { Teach, unlearn } from './conquestLearn';
import { Staff } from './conquestStaff';
import { foretell, handOver, hisStep } from '../engine/conquest/foe';
import { canGo, canStorm, FIRM, firmOf, march, masters, musters, newConquest, oneMore, priceOf, seatOf, toWin } from '../engine/conquest/rules';
import { best, praises } from '../engine/conquest/save';
import { armiesOf, armyAt, eats, green, greenAt, held, income, other, placeOf, seasonAt, sideOf, war, yearAt, type Conquest, type Level, type News, type Who } from '../engine/conquest/state';
import { yearLabel } from '../engine/util';
import { chiefArt } from './conquestArt';
import { FieldAfter, Fight } from './conquestFight';
import { Honours } from './conquestPraemia';
import './conquestWalls';
import { before, canRegret, regret, type Regret } from '../engine/conquest/regret';
import { forsake, habits, inEarnest, keepWar, keptWar, laurels, letterIs, writeDown } from './conquestKeep';
import { moveFocus, typing } from './keys';
import { SettingsWindow } from './settings';
import { play } from './sound';
import { cue, useBed } from './warSound';
import { store } from './store';
import { Evening } from './conquestEvening';
import { heed, still, colours, TRICKS, LEVELS, PRAISE, Fig } from './conquestKit';
import { UNCOVERED } from '../engine/conquest/after';
import { PracticePage } from './practice';
import { Battles, battlesLine, fought, BattlesOf } from './conquestBattles';
import type { BattleId } from '../data/conquest/battles';
import { FIRST_DAY } from '../data/conquest/battles';
import { WarMap } from './conquestMap';
import { Foot } from './conquestFoot';
import { Asked, asked, maybe, nextWar, roadSay } from './conquestDeeds';
import { Levy } from './conquestLevy';
import { Menu, End } from './conquestEnd';
import { beginWatch, endWatch, hungerIn, type Watch } from '../engine/conquest/abide';
import { almost, goalOf, OwnRule, WarList } from './conquestList';
import { twistOf } from '../engine/conquest/twists';
import type { Letter } from '../engine/conquest/duxRoad';
import { duxArmy } from '../engine/conquest/duxWar';
import { duxLine, DuxStrip } from './conquestDux';
import { Hall } from './conquestDuxHall';
import { follow, fromFile, houses, joins, nextStep } from './conquestDuxKeep';
import { openWar } from '../engine/conquest/begin';
import { look, sees, trickSeen } from '../engine/conquest/sight';
import { beginMade, factumOf, homeOf, isMade } from '../engine/conquest/factum';
import { namesOf, type HomeDoor } from '../engine/conquest/domum';
import { Make } from './conquestMake';
import { Road } from './conquestRun';
import { World } from './conquestOrbis';
import { plus } from '../engine/conquest/dux';
import { Duo, twoAt } from './conquestDuo';

// —— the page of choosing ——
/** Two doors: a whole war, or one great battle by itself (ui/conquestBattles.tsx). */
export function ConquestPage({ onBack, battles, onLive }: { onBack: () => void; battles?: boolean; /** "Live in this war" */ onLive: (w: War, home?: Partial<HomeDoor>) => void }) {
  const [door, setDoor] = useState<{ id?: BattleId; fresh?: true } | undefined>(battles ? {} : !fought() && !laurels().length && !keptWar() ? { id: FIRST_DAY.id, fresh: true } /* whoever has fought nothing yet stands before one battle, and not before a map with a war on it (R789: two buyers of three) */ : undefined), [drill, setDrill] = useState(false);
  if (drill) return <PracticePage back={() => setDrill(false)} war={() => setDrill(false)} />;
  return door ? <Battles first={door.id} fresh={door.fresh} onBack={() => setDoor(undefined)} leave={onBack} /> : <WarPage onBack={onBack} onLive={onLive} go={(id) => setDoor({ id })} drill={() => setDrill(true)} />;
}
/** The small first war begins as it always does, for the sake of its lessons; no other begins twice alike. */
const begin = (id: War['id'], me: Who, level: Level, seed: number): Conquest => (id === FIRST.id ? newConquest(id, me, 'easy', seed) : openWar(id, me, level, seed, habits()));
/** Another war is begun: the one that is being fought must be given up for it. */
function giveUp(go: () => void): void { const old = keptWar(); if (old && old.phase !== 'over') store.ask({ title: 'Begin another war?', text: `The war you are fighting, ${war(old).name}, will be given up.${inEarnest(old) ? ` ${old.dux!.name} goes home beaten.` : ''}`, yes: 'Begin', run: () => { forsake(old); go(); } }); else go(); }
function WarPage({ onBack, onLive, go: battle, drill }: { onBack: () => void; onLive: (w: War, home?: Partial<HomeDoor>) => void; go: (id?: BattleId) => void; /** the lessons (ui/practice.tsx) */ drill: () => void }) {
  const [c, setC] = useState<Conquest | undefined>(), [hall, setHall] = useState(false), [make, setMake] = useState(false), [road, setRoad] = useState(false), [world, setWorld] = useState(false), [glory, setGlory] = useState(false), [kept] = useState(() => { const k = keptWar(); if (k) writeDown(k); return k; });
  const [id, setId] = useState<War['id']>(kept && kept.phase !== 'over' && !isMade(kept.war) ? kept.war : nextStep()?.war ?? (laurels().length ? 'hannibal' : FIRST.id)), [me, setMe] = useState<Who>(kept && kept.phase !== 'over' ? 0 : nextStep()?.me ?? 0), [level, setLevel] = useState<Level>('even'), [pace, setPace] = useState<Growth>(1);
  const w = warOf(id), first = id === FIRST.id, won = laurels(), [seed, reseed] = useState(() => Math.floor(Math.random() * 2 ** 31)), sample = useMemo(() => newConquest(id, me, 'even', seed), [id, me, seed]), top = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!c) { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); } }, [c]);
  useEffect(() => { if (c || hall || make || road || world || glory) return; const key = (e: KeyboardEvent) => { if (e.defaultPrevented || document.querySelector('.modal') || typing(e)) return; if (e.key === 'Escape') { e.preventDefault(); onBack(); } else if (e.key.startsWith('Arrow')) { e.preventDefault(); moveFocus(e.key.slice(5).toLowerCase() as 'up'); } }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, [c, hall, make, road, world, glory]);
  useBed(c || world ? undefined : 'map', w.sides[me].look); // whom you would lead is heard before he is chosen
  if (hall && !c) return <Hall back={() => setHall(false)} go={(x, k) => { setId(x); setMe(k); setHall(false); }} battle={battle} />;
  if (glory && !c) return <Honours back={() => setGlory(false)} />;
  if (world && !c) return <World back={() => setWorld(false)} />;
  if (road && !c) return <Road back={() => setRoad(false)} Campaign={Campaign} />;
  /** a war that was made on its own page (ui/conquestMake.tsx) */
  const mine = (n: Conquest) => giveUp(() => { if (n.phase === 'mine' && !n.plan.length && !n.two) foretell(n); keepWar(n); cue('theme', sideOf(n, n.me).look); setC(n); });
  if (make && !c) return <Make back={() => setMake(false)} go={mine} two={(f, k, letter) => mine(twoAt(f, k, letter))} open={(x) => { const n = fromFile(x), is = letterIs(n); if (is === 'old') return 'You have answered that letter already.'; if (is === 'same') setC(keptWar()); else if (n.two?.letter && keptWar()?.seed === n.seed) { keepWar(n); setC(n); } else mine(n); return undefined; }} />;
  if (c?.two) return <Duo key={c.seed} c={c} go={mine} leave={() => { setMake(true); setC(undefined); }} />;
  if (c) return <Campaign key={c.seed} c={c} go={mine} road={(l, h) => { const n = follow(h, l, c.level, habits()); if (n) { atPace(n, c.usus); foretell(n); keepWar(n); cue('theme', sideOf(n, n.me).look); setC(n); } }} world={() => { setC(undefined); setWorld(true); }} live={() => onLive(homeOf(war(c)), namesOf(c))} home={(d) => onLive(homeOf(war(c)), d)} leave={() => { if (isFirst(c) && c.won === c.me) { setId('hannibal'); setMe(0); } else if (isMade(c.war)) setMake(true); else if (c.phase === 'over') setId(nextWar(c).id); setC(undefined); }} again={() => { const n = isMade(c.war) ? beginMade(factumOf(c.war)!, c.me, c.level, Math.floor(Math.random() * 2 ** 31)) : joins(begin(c.war, c.me, c.level, Math.floor(Math.random() * 2 ** 31)), c); atPace(n, c.usus); if (n.phase === 'mine') foretell(n); keepWar(n); setC(n); }} />;
  const start = () => { const go = () => { if (first) unlearn(); const n = atPace(joins(begin(id, me, level, seed)), first ? undefined : pace); foretell(n); keepWar(n); cue('theme', sideOf(n, n.me).look); setC(n); reseed(Math.floor(Math.random() * 2 ** 31)); }; giveUp(go); };
  const old = keptWar();
  return (
    <div class="cq cq-choose" style={colours(w, me)} ref={top}>
      <div class="cq-top"><h1>Conquest</h1><button class="linkish pb-door" onClick={() => battle()}>Great battles</button><span class="cq-say">{battlesLine()}</span><button class="linkish pb-door" onClick={() => setMake(true)}>A war of your own</button><button class="linkish pb-door pr-door" onClick={drill}>Practice</button>{houses().length > 0 && <button class="linkish pb-door dx-door" onClick={() => setHall(true)}>The hall</button>}<button class="linkish pb-door" onClick={() => setGlory(true)}>Honours</button><button class="linkish pb-out" data-back onClick={onBack}>Back<span class="cq-far"> to the title</span></button></div>
      <div class="cq-pick">
        <WarList id={id} won={won} pick={(x) => { setId(x); if (x === FIRST.id) setMe(0); }} old={old && old.phase !== 'over' ? old : undefined} go={() => setC(old)} day={fought() ? undefined : () => battle(FIRST_DAY.id)} doors={[['War after war', 'keep your best men', () => setRoad(true)], ['The known world', 'many powers', () => setWorld(true)]]} />
        <div class="cq-tell">
          <WarMap c={sample} quiet />
          <OwnRule c={sample} goal={goalOf(sample)} />
          <div class={`cq-sides ${first ? 'one' : ''}`} role="group" aria-label="Your side">
            {(first ? [0] as const : [0, 1] as const).map((k) => { const s = w.sides[k], b = best(won, id, k); return (
              <button key={k} class={`cq-side ${me === k ? 'on' : 'other'}`} aria-pressed={me === k} onClick={() => setMe(k)}>
                <Fig art={chiefArt(sample, k)} w={150} h={165} x={-74} y={-158} />
                <span><b>{s.name}</b>{s.general.name !== s.name && <i>{s.general.name}</i>}<span>{s.say}</span>{b && <em>Won on {LEVELS[b.level][0].toLowerCase()} in {b.turns} turns{praises(b).map((p) => `, ${PRAISE[p]}`).join('')}</em>}</span>
              </button>); })}
          </div>
          <BattlesOf war={id} go={battle} />
          <DuxStrip w={w} me={me} hall={() => setHall(true)} pick={(x, k) => { setId(x); setMe(k); }} />
          {!first && <WarPace by={pace} pick={setPace} />}
          <div class="cq-begin">
            {first ? <p class="cq-first">Six places, one army, a quarter of an hour. A hand shows the way.</p> : <div class="cq-levels" role="group" aria-label="The enemy">{(['easy', 'even', 'hard'] as Level[]).map((l) => <button key={l} class={level === l ? 'on' : ''} aria-pressed={level === l} onClick={() => setLevel(l)}><b>{LEVELS[l][0]}</b><span>{LEVELS[l][1]}</span></button>)}</div>}
            <button class="btn primary cq-go" onClick={start}>To war</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** What has just happened, in the corner of the map where it covers least: Hamilcar stood under it (R754). */
function News({ t, bad }: { t: string; bad?: boolean }) {
  const el = useRef<HTMLParagraphElement>(null), [at, setAt] = useState('');
  useLayoutEffect(() => {
    const put = () => {
      const p = el.current, room = p?.parentElement?.getBoundingClientRect(); if (!p || !room || innerWidth <= 720) return; const w = p.offsetWidth, h = p.offsetHeight, things = [...p.parentElement!.querySelectorAll('.cq-who:not(.gone), .cq-at, .cq-name, .cq-stands, .cq-staff')].map((x) => x.getBoundingClientRect());
      const over = (x: number, y: number) => things.reduce((n, q) => n + Math.max(0, Math.min(x + w + 6, q.right) - Math.max(x - 6, q.left)) * Math.max(0, Math.min(y + h + 6, q.bottom) - Math.max(y - 6, q.top)), 0);
      const l = [['', room.left + 24, room.bottom - 14 - h], ['right', room.right - 24 - w, room.bottom - 14 - h], ['top', room.left + 24, room.top + 40], ['top right', room.right - 24 - w, room.top + 40]] as [string, number, number][];
      setAt(l.map(([k, x, y], i) => ({ k, n: over(x, y) + i })).sort((a, b) => a.n - b.n)[0].k);
    };
    put(); const again = setTimeout(put, 700); return () => clearTimeout(again); // armies are on the road for a moment
  }, [t]);
  return <p class={`cq-line ${bad ? 'bad' : ''}`} data-at={at || undefined} ref={el} role="status">{t}</p>;
}

// —— the war ——
/** The same war as a part of a life (ui/vitaWar.tsx, R742): what it is kept by, and what stands in place of the turn's number, the menu and the end. */
export interface InLife { /** not a life, but one war of a road (ui/conquestRun.tsx, R753) */ road?: true; keep: () => void; left: string; bar: ComponentChildren; say?: string; menu: (shut: () => void, settings: () => void) => ComponentChildren; end: ComponentChildren }
/** Two at one war (R741, ui/conquestDuo.tsx): the end of a turn, the battles, and what has happened since one sat here last. */
export interface Turns { end: () => void; Fight: typeof Fight; line?: string }
export function Campaign({ c, leave, again, live: toLife = () => {}, life, road, two, go: another, home, world }: { /** to the known world, from the end of the training war (R795) */ world?: () => void; /** the door into a life of the house after the war (R790) */ home?: (d: HomeDoor) => void; /** a war for two, out of a file: it has its own table (ui/conquestDuo.tsx) */ go?: (c: Conquest) => void; two?: Turns; /** a letter to the player's own commander is answered (R740) */ road?: (l: Letter, house: number) => void; c: Conquest; leave: () => void; again: () => void; live?: () => void; life?: InLife }) {
  useBed('map', sideOf(c, c.me).look);
  const keep = () => (life ? life.keep() : keepWar(c)); heed();
  const [, tick] = useReducer((n: number) => n + 1, 0), w = war(c), he = other(c.me);
  const [sel, setSel] = useState<number | undefined>(() => ([ownColumn(c), duxArmy(c), ...armiesOf(c, c.me)].find((a) => a && a.steps > 0) ?? armiesOf(c, c.me)[0])?.id), [aim, setAim] = useState<string>(), [page, setPage] = useState<'levy' | 'menu' | 'settings'>(), [line, setLine] = useState<{ t: string; bad?: boolean; at?: string } | undefined>(() => (two?.line ? { t: two.line } : c.news[c.news.length - 1]?.text.startsWith(UNCOVERED) ? { t: c.news[c.news.length - 1].text, bad: true } : c.turn === 1 && c.phase === 'mine' && !c.fight ? { t: duxLine(c) ?? (green(c) ? `Raiders are in ${the(placeOf(c, greenAt(c)!).name)}. ${c.column ? `${general(c)} leaves them to you.` : `Only ${armyAt(c, greenAt(c)!)?.units.length === 2 ? 'two' : 'four'} bands of them. Begin there.`}` : undefined) ?? (twistOf(c)?.goal ? goalOf(c) : `Take ${placeOf(c, seatOf(c, he)).name}, and hold ${toWin(c)} places.${typeof oneMore(c, he) === 'string' ? ` If ${placeOf(c, seatOf(c, c.me)).name} falls, ${c.turn < firmOf(c) ? `and is his on turn ${FIRM}, he has won` : 'he has won'}.` : ''}`) } : undefined));
  const a = c.armies.find((x) => x.id === sel && x.side === c.me), root = useRef<HTMLDivElement>(null);
  const done = () => { look(c); keep(); tick(0); };
  useEffect(() => { if (sel !== undefined && !a) setSel(armiesOf(c, c.me)[0]?.id); });
  /** says what has just happened, from the news that came in since */
  const tell = (from: number, or?: string) => { const l = c.news.slice(Math.max(0, from)); if (l.length) { const x = l[l.length - 1]; setLine({ t: l.slice(-2).map((q) => `${q.text}.`).join(' '), bad: x.good === false, at: x.at }); } else setLine(or ? { t: or } : undefined); };
  /** what his turn has done, for the one who comes back to the map: the towns that are gone first, then hunger and the rest, and how near the end is */
  const told = useRef<Set<News>>(new Set()), warned = useRef('');
  const report = () => {
    const l = c.news.filter((n) => !told.current.has(n) && (n.kind !== 'take' || !c.towns[n.at] || c.towns[n.at].owner === n.by /* it was taken back the same turn */)), weight = (n: News) => (n.good === false ? (n.kind === 'take' ? 4 : n.kind === 'hunger' ? 3 : 2) : 1), top = l.slice().sort((x, y) => weight(y) - weight(x)).slice(0, 2), done = masters(c, he), his = done || oneMore(c, he), mine = !masters(c, c.me) && oneMore(c, c.me); // who has it all already needs no more, only turn 7: the bar says so of you
    // no war is over before turn 7: until then what is taken must also be held
    const soon = c.turn < firmOf(c);
    const last = done && soon ? `He has all he needs. Take a place back before turn ${FIRM}.` : his ? (his === true ? (soon ? `If he takes one more place, and holds it until turn ${FIRM}, he has won.` : 'If he takes one more place, he has won.') : soon ? `If ${placeOf(c, his).name} falls, and is his on turn ${FIRM}, he has won.` : `If ${placeOf(c, his).name} falls, he has won.`) : mine ? (mine === true ? (soon ? `One more place, held until turn ${FIRM}, and the war is won.` : 'One more place, and the war is won.') : soon ? `Take ${placeOf(c, mine).name}, hold it until turn ${FIRM}, and the war is won.` : `Take ${placeOf(c, mine).name}, and the war is won.`) : '';
    // the same warning is not given turn after turn, unless he is on his way there
    const at = typeof his === 'string' ? his : undefined, close = !!at && (showsNext(c) ? c.plan.some((p) => p.to === at) : !!reachOf(c, at)), key = `${last}${close ? '!' : ''}`, say = last !== warned.current.replace('!', '') || (close && !warned.current.endsWith('!')) ? last : ''; warned.current = key;
    if (top.length || say) setLine({ t: [...l.filter((n) => top.includes(n)).map((n) => `${n.text}.`), say].filter(Boolean).join(' '), bad: (!!say && !!his) || top[0]?.good === false, at: top[0]?.at }); else setLine(undefined);
  };
  const seen = () => c.news.length >= 24 ? (c.news.splice(0, 12), c.news.length) : c.news.length;

  // the war as it can be seen: without his next move, where that is not shown (engine/conquest/read.ts)
  const veil = useMemo(() => asSeen(c), [c]), v = showsNext(c) ? c : veil;
  // a battle stays on the screen until what was left of it has been read
  /** he left before he had said what to do with the evening of a battle: it is asked again (R773) */ const night = useRef(life || two ? undefined : c.eve);
  const since = useRef(new Set<News>()), field = useRef<Conquest['fight']>(undefined), nth = useRef(0); if (c.fight && !field.current) { field.current = c.fight; nth.current++; since.current = new Set(c.news); } const busy = !!field.current || !!night.current;
  // his turn runs by itself, a step at a time, and stops where you have to answer
  const [beat, setBeat] = useState(0), blind = useRef(false);
  useEffect(() => {
    if (c.phase !== 'his' || busy) return;
    const t = setTimeout(() => {
      const from = seen(), was = new Map(c.armies.map((x) => [x.id, x.at])), on = hisStep(c), went = c.armies.find((x) => x.side === he && was.get(x.id) !== undefined && was.get(x.id) !== x.at);
      const saw = went && sees(c, went.at) ? went : undefined; blind.current = !saw && c.news.length === from;
      if (saw || c.news.length > from) { tell(from, saw && `${saw.chief.name} marches to ${placeOf(c, saw.at).name}`); play(c.news.slice(from).some((n) => n.kind === 'take' && n.good === false) ? 'bad' : 'click'); }
      if (!on && c.phase === 'mine') { report(); const x = mayOrder(c).find((y) => y.steps > 0); setSel((o) => (c.column ? c.column.id : c.armies.some((y) => y.id === o) ? o : x?.id)); setAim(undefined); live.current.watched(); }
      keep(); setBeat((n) => n + 1);
    }, blind.current ? 160 : still() ? 350 : beat ? 950 : 500);
    return () => clearTimeout(t);
  }, [c.phase, busy, beat]);
  const wasOver = useRef(c.phase === 'over');
  useEffect(() => { if (c.phase === 'over' && !wasOver.current && !busy) { wasOver.current = true; if (!life) writeDown(c); play(c.won === c.me ? 'victory' : 'defeat'); } });

  /** the last march, while it can still be taken back: whatever else is done ends that (engine/conquest/regret.ts) */
  const [sorry, setSorry] = useState<Regret>();
  const act = (f: () => void, sound: Parameters<typeof play>[0] = 'click') => { const from = seen(); setSorry(undefined); f(); tell(from); play(sound); done(); };
  const go = (to: string) => { if (!a || !orders(c, a)) return; seen(); const was = before(c, a, to), n0 = c.news.length; act(() => march(c, a, to), c.towns[to].owner === c.me ? 'click' : 'coin'); setSorry(canRegret(c, was, c.news.length !== n0)); cue('march'); setAim(undefined); if (!c.fight && a.steps <= 0) { const n = mayOrder(c).find((x) => x.steps > 0); if (n) setTimeout(() => setSel((o) => (o === a.id && c.phase === 'mine' && !canStorm(c, a) ? n.id : o)), 700); } };
  const back = () => { if (!sorry) return; const id = sorry.id; act(() => regret(c, sorry)); setSel(id); setAim(undefined); };
  const onPlace = (k: string) => {
    if (c.phase !== 'mine' || c.fight) return;
    const mine = armyAt(c, k, c.me), way = a && orders(c, a) && canGo(c, a).find((x) => x.to === k)?.way;
    if (mine) { setSel(mine.id); setAim(undefined); setLine(undefined); play('click'); return; }
    if (!way) { const b = mayOrder(c).find((x) => x.id !== a?.id && x.steps > 0 && canGo(c, x).some((y) => y.to === k)); if (b) setSel(b.id); }
    // a second press on a place marches there; a battle begins only with its own button, where its price stands
    if (aim === k && way && way !== 'move' && way !== 'take' && way !== 'sit') { play('click'); return; }
    if (aim === k ? way : (way === 'move' || way === 'take') && a && eats(c, a, k) && !maybe(c, k) && !roadSay(c, a, k)) go(k); else { setAim(k); setLine(undefined); play('click'); }
  };
  const end = () => { if (c.phase !== 'mine' || c.fight) return; if (aim && asked(c)) { setAim(undefined); play('click'); return; } setSorry(undefined); if (two) { two.end(); return; } setAim(undefined); setLine({ t: `${sideOf(c, he).name} ${/^The /.test(sideOf(c, he).name) ? 'move' : 'moves'}` }); told.current = new Set(c.news); const from = seen(); handOver(c); tell(from, `${sideOf(c, he).name} ${/^The /.test(sideOf(c, he).name) ? 'move' : 'moves'}`); play('month'); setBeat(0); done(); };
  // one press waits on: the turn is ended again and again until something has happened (engine/conquest/abide.ts)
  const watch = useRef<Watch>(undefined), waitOn = () => { if (!a || !orders(c, a)) return; watch.current = beginWatch(c, a); end(); };
  const watched = () => { const x = watch.current; if (!x) return; const why = endWatch(c, x, c.news.some((n) => !told.current.has(n) && n.good === false)); if (why === undefined) { setTimeout(() => { if (watch.current === x && c.phase === 'mine' && !c.fight) live.current.end(); }, still() ? 60 : 420); return; } watch.current = undefined; if (why) setLine((l) => ({ ...l, t: `${why}. ${l?.t ?? ''}`.trim() })); };
  const live = useRef({ end, a, watched, back }); live.current = { end, a, watched, back };
  useEffect(() => { const was = store.onEnd; store.onEnd = () => live.current.end(); return () => { store.onEnd = was; }; }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || typing(e) || document.querySelector('.modal') || busy || c.phase === 'over') return;
      const l = armiesOf(c, c.me);
      if (e.key === 'Escape') { e.preventDefault(); if (page) setPage(undefined); else if (aim) setAim(undefined); else setPage('menu'); return; }
      if (e.key.startsWith('Arrow')) { e.preventDefault(); moveFocus(e.key.slice(5).toLowerCase() as 'up'); return; }
      if (e.repeat) return;
      if (/^[1-9]$/.test(e.key)) { const b = root.current?.querySelectorAll<HTMLButtonElement>(page ? '.cq-levy [data-key]' : '.cq-verbs button:not([disabled])')[Number(e.key) - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); } } else if (page) return;
      else if (e.key === 'l' || e.key === 'L') { e.preventDefault(); if (c.phase === 'mine' && !c.column) setPage('levy'); } else if (e.key === 'n' || e.key === 'N') { const i = l.findIndex((x) => x.id === live.current.a?.id), n = l[(i + 1) % l.length]; if (n) { e.preventDefault(); setSel(n.id); setAim(undefined); } } else if (e.key === 'z' || e.key === 'Z') { e.preventDefault(); live.current.back(); } else if (e.key === 'Enter' && !(e.target as HTMLElement | null)?.closest?.('button')) { e.preventDefault(); live.current.end(); }
    };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [page, aim, busy, c.phase]);

  /** the menu lies over the map and over a battle alike */
  const pages = <>{page === 'menu' && life && life.menu(() => setPage(undefined), () => setPage('settings'))}{page === 'menu' && !life && <Menu c={c} shut={() => setPage(undefined)} leave={() => { keepWar(c); leave(); }} settings={() => setPage('settings')} open={(x) => { if (x.two) { setPage(undefined); another?.(x); return; } Object.keys(c).forEach((k) => delete (c as unknown as Record<string, unknown>)[k]); Object.assign(c, x); setPage(undefined); field.current = undefined; setSel(armiesOf(c, c.me)[0]?.id); setLine(undefined); setBeat(0); done(); }} />}{page === 'settings' && <SettingsWindow onClose={() => setPage(undefined)} />}</>;
  const Battle = two?.Fight ?? Fight;
  if (field.current) watch.current = undefined;
  if (night.current && !field.current) { const r = night.current; return <div class="cq cq-fight" style={colours(w, c.me)}><div class="fg fg-over" data-end={r.won ? 'won' : 'lost'}><FieldAfter c={c} r={r} /><h2>{r.won ? 'Victory' : 'Defeat'}</h2><p class="fg-title">{placeOf(c, r.at).name}</p><div class="fg-facts"><p>The battle is over. The evening is yours to use.</p></div><Evening c={c} r={r} commit={done} next={<button class="btn primary" data-first onClick={() => { night.current = undefined; setBeat((n) => n + 1); done(); }}>Back to the map</button>} /></div></div>; }
  if (field.current) return <><Battle key={nth.current} life={!!life && !life.road} menu={() => setPage('menu')} c={c} f={field.current} commit={done} close={(t) => { field.current = undefined; /* who came out of nowhere while you fought: the last levy of a beaten side is told, and not only seen */ const up = c.news.filter((n) => !since.current.has(n) && n.by === he && (n.kind === 'join' || n.kind === 'word')).slice(-2); setLine(t ? { t } : up.length ? { t: up.map((n) => `${n.text}.`).join(' '), bad: up[0].good === false, at: up[0].at } : undefined); setBeat((n) => n + 1); done(); }} />{pages}</>;
  if (c.phase === 'over') return life ? life.end : <End c={c} leave={leave} again={again} live={toLife} home={home} road={road} world={world} />;
  const mineTurn = c.phase === 'mine', places = held(c, c.me).length, all = Object.keys(c.towns).length;
  const camp = !c.column && !c.armies.some((x) => x.side === c.me) ? musters(c, c.me)[0] : undefined, raise = !!camp && c.silver[c.me] >= priceOf(c, { what: 'army', at: camp }); // with every army lost and 55 silver in hand it said that there was nothing to do (R849)
  const spare = mayOrder(c).filter((x) => x.steps > 0 || canStorm(c, x)), hunger = life && !life.road ? undefined : hungerIn(c, a);
  return (
    <div class="cq cq-war" style={colours(w, c.me)} ref={root}>
      <div class="cq-top">
        <h1>{w.name}</h1><span class="cq-date">{seasonAt(c)} {yearLabel(plus(yearAt(c), (c.run ?? 1) - 1))}<small>{life && !life.road ? `, ${life.left}` : ` turn ${c.turn} of ${c.of}`}</small></span>
        {almost(c) ? <span class="cq-count">{almost(c)}</span> : twistOf(c)?.goal ? <span class="cq-count">{twistOf(c)!.goal!(c, c.me)}</span> : <><span class="cq-count"><b>{places}</b> {places === 1 ? 'place' : 'places'}. To win: {toWin(c)}{c.towns[seatOf(c, he)].owner !== c.me && `, with ${placeOf(c, seatOf(c, he)).name}`}</span>
        <span class="cq-bar" aria-hidden="true"><i class="mine" style={{ width: `${(places / all) * 100}%` }} /><i class="his" style={{ width: `${(held(c, he).length / all) * 100}%` }} /><u style={{ left: `${(toWin(c) / all) * 100}%` }} /></span></>}
        <span class="cq-count"><b>{c.silver[c.me]}</b> silver, +{income(c, c.me, c.turn + 1)} a turn</span>
        {w.lanes.length > 0 && <span class="cq-count">ships <b>{c.ships[c.me]}</b> to {c.ships[he]}</span>}
        {life?.bar}<AskKey /><button class="linkish" data-back onClick={() => setPage('menu')}>Menu</button>
      </div>
      <div class="cq-mid"><WarMap c={v} sel={mineTurn ? sel : undefined} aim={aim} onPlace={onPlace} flash={line?.at} />
      {mineTurn && <Staff key={`${c.turn} ${sel}`} say={() => mapOpinion(c, a)} />}{twistOf(c)?.stands && <p class="cq-stands">{twistOf(c)!.stands!(c)}</p>}
      {line && <News key={line.t} t={line.t.replace(/([^.])$/, '$1.')} bad={line.bad} />}{life?.say && <p class="vw-say" role="status">{life.say}</p>}</div>
      <div class="cq-foot">
        {mineTurn && !aim && asked(c) ? <Asked c={c} act={act} /> : mineTurn ? <Foot c={v} a={a} aim={aim} go={go} act={act} levy={() => setPage('levy')} drop={() => setAim(undefined)} /> : <p class="cq-wait">{sideOf(c, he).name}{c.strat[he] && trickSeen(c) ? ` holds ${TRICKS[c.strat[he]!][0].toLowerCase()}` : ''}</p>}
        <div class="cq-end"><button class={`btn ${(spare.length || asked(c)) && mineTurn ? '' : 'primary'} cq-go`} disabled={!mineTurn} onClick={end}>End the turn</button>{mineTurn && spare.length ? <button class="linkish cq-next" title="Go to the next of them (N)" onClick={() => { const i = spare.findIndex((x) => x.id === a?.id), n = spare[(i + 1) % spare.length]; setSel(n.id); setAim(undefined); setLine(undefined); play('click'); }}>{`${spare.length} ${spare.length > 1 ? 'armies' : 'army'} can still act`}</button> : <span>{!mineTurn ? 'His turn' : asked(c) ? 'You have not answered yet' : raise ? 'You have no army, and the silver for one' : 'Nobody has anything left to do'}</span>}{mineTurn && sorry && <button class="linkish cq-waiton" title="Nobody saw it, and nothing has changed (Z)" onClick={back}>Take the march back</button>}{mineTurn && hunger !== undefined && <button class="linkish cq-waiton" onClick={waitOn}>Wait on, until hunger opens the gate: {hunger} {hunger === 1 ? 'turn' : 'turns'}</button>}</div>
      </div>
      {page === 'levy' && <Levy c={v} a={a} pick={(x) => setSel(x)} act={act} close={() => setPage(undefined)} />}
      {pages}
      {(!page || page === 'levy') && <Teach lessons={mapHelp(c, a, page)} turn={`${c.turn}`} many={isFirst(c)} />}
      <Ask c={v} a={a} aim={aim} />
    </div>
  );
}
