// A battle of Conquest (R731): the two armies before it, with the staff's odds and what may be used; the field or the front
// rank, which are the life's own (ui/fieldGame.tsx); and what was left. A siege and a sea fight are drawn by modules of their
// own where there are any (R732): FIGHTS says which.
import { skilled } from '../engine/conquest/usus';
import { PER, nameOf } from '../engine/usus';
import type { ComponentType } from 'preact';
import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { cap, laneName, type Order } from '../engine/acies';
import { doDeed } from '../engine/ordo';
import { foeOf, garrisonMen, usable } from '../engine/conquest/proelium';
import { amid, byHand, canJoin, canStay, join, leaveRank, quitRank, stay } from '../engine/conquest/rank';
import { MODULES } from '../engine/conquest/seam';
import { seaToll, canCut, canLift, canSail, canTurn, canYield, chanceNow, closeFight, dayDone, firmOf, MOURNS, mourns, CUT, cutBack, lift, noLadders, openFight, playStrat, refuge, sailHome, settleFight, turnBack, weigh, yieldGround, type Result } from '../engine/conquest/rules';
import type { Place } from '../data/conquest';
import { adviser, weighField } from '../engine/conquest/advice';
import { isFirst, showsNext } from '../engine/conquest/first';
import { shapeLine } from '../engine/conquest/line';
import { fightHelp } from '../engine/conquest/facts';
import { asSeen, noteTurn } from '../engine/conquest/read';
import { firstDay, learning } from '../engine/conquest/firstDay';
import { sumOfDay } from '../engine/conquest/worth';
import { missedLine, points, TELLS } from './readMark';
import { aboutOf, atDusk, causeLine, lieSay, playField, movedNow, wentNow, taleOf } from '../engine/conquest/tale';
import { liar } from '../engine/conquest/wits';
import { fightOpinion } from '../engine/conquest/staff';
import { alsoLost, Ask, AskKey, whyLost } from './conquestAsk';
import { whyFight } from '../engine/conquest/why';
import { Teach } from './conquestLearn';
import { Staff } from './conquestStaff';
import { dice, other, placeOf, sideOf, war, wintry, type Conquest, type Fight as FightState, type Unit } from '../engine/conquest/state';
import type { StageView } from '../engine/stage';
import type { Pugna } from '../engine/pugna';
import { Facts } from './factList';
import type { Fact } from './facts';
import { chiefArt, manArt } from './conquestArt';
import { colours, DONE_SAY, GIFTS, ON, pct, surname, TRICKS, Verb } from './conquestKit';
import { Evening } from './conquestEvening';
import { nightfall } from '../engine/conquest/after';
import { Lineup } from './conquestLineup';
import { Field, Rank } from './fieldGame';
import { Safe } from './safe';
import { sally } from '../engine/conquest/orders';
import { honourFacts } from './conquestDeeds';
import { moveFocus, typing } from './keys';
import { ranked, stood, type Ranked } from './warField';
import { chiefFace, Muster, rgbOf, type Host } from './warScene';
import { remember } from './warStory';
import { Duel } from './duel';
import { strike } from '../engine/conquest/duel';
import { SKY_SAY, skyOf } from '../engine/conquest/caelum';
import { DuelEnd, DuxBeside, DuxEve, duxFace, DuxStands, swornFace } from './conquestDux';
import { inFight } from '../engine/conquest/duxWar';
import { farTown, wallKind } from './warWalls';
import { bandName, heed, VET } from './conquestKit';
import { play } from './sound';
import { cue, gone, useBed } from './warSound';
import { plays, playsWar } from './playing';
import { Offer } from './practiceOffer';

/** The windows of the battles that are not fields (engine/conquest/seam.ts MODULES): each draws `f.x`, and calls `done` at its end. */
export const FIGHTS: Partial<Record<'siege' | 'sea', ComponentType<{ c: Conquest; f: FightState; commit: () => void; done: () => void; /** he goes there himself, where he can (engine/conquest/rank.ts) */ down?: (at: number) => void }>>> = {};

/** Snow does not lie by the sea in Africa and the far south, though a winter's day is as hard there: there was snow under the palms of Carthage (R752). */
const snows = (p: Place): boolean => p.at[1] > 38.2 || (p.at[1] > 37.4 && p.ground === 'hills');
export const lookOf = (c: Conquest, f: FightState): Pugna['look'] => { const p = placeOf(c, f.at), dry = !!p.dry; return { ground: f.kind === 'siege' ? p.camp ? 'rampart' : 'walls' : f.kind === 'sea' && f.x ? 'sea' : p.ground, foe: foeOf(c, f).look, us: sideOf(c, c.me).look, year: war(c).year, ...(wintry(c) && !dry && snows(p) ? { winter: true } : {}), ...(dry ? { dry: true } : {}) }; };
/** The scene behind the front rank. */
function viewOf(c: Conquest, f: FightState): StageView {
  const l = lookOf(c, f), s = sideOf(c, c.me);
  return { kind: 'battle', step: 2, of: 3, title: '', place: '', us: [], them: [], against: '', tide: 0.5, unit: 'line', groups: [], says: '', look: { ground: l.ground, foe: l.foe, us: s.look, ...(s.folk ? { usFolk: s.folk } : {}), age: war(c).age, set: 'forum', dyed: true, rite: 'plain', winter: !!l.winter, elephants: false, horse: true, woman: false, burns: false, year: l.year, ...(l.dry ? { dry: true } : {}), ...(l.winter ? { sky: 'snow' as const } : {}) } } as StageView;
}
const bandsOf = (n: number): string => `${n} ${n === 1 ? 'band' : 'bands'}`;
const titleOf = (c: Conquest, f: FightState): string => `${f.kind === 'siege' ? placeOf(c, f.at).camp ? 'The camp on' : 'The walls of' : f.kind === 'sea' ? 'The sea off' : ''} ${placeOf(c, f.at).name}`.trim();

/** Two at one battle (R741, ui/conquestDuo.tsx): what is done when there is a man on either side of it. */
export interface Pair { ready: () => void; settle: () => void; /** what stands on the button of settling */ say: string; send: (orders: Order[]) => void; finish: () => void; end?: Result; head?: string; way?: string; /** on the trumpet, when the turn waits for the other */ horn?: string; /** the chance on that button, for the one who sits here */ odds?: () => number; X?: ComponentType<{ c: Conquest; f: FightState; done: () => void }> }
interface FightIn { pair?: Pair; /** it belongs to a life, whose own column of the settings it goes by (R742) */ life?: boolean; /** the war's own menu, over the battle */ menu?: () => void; c: Conquest; f: FightState; commit: () => void; close: (say?: string) => void }
/** The battle, and a way out of it should it ever not be drawn: it is settled at the odds of the moment (R769). */
export function Fight(x: FightIn) {
  return <Safe on={x.pair ? undefined : { name: 'Settle this battle', run: () => { quitRank(x.c, x.f); if (x.c.fight) settleFight(x.c, x.f.a || x.f.x ? chanceNow(x.c) : undefined); x.commit(); x.close(); } }}><Day {...x} /></Safe>;
}
function Day({ c, f, commit, close, menu, life, pair }: FightIn) {
  heed(); const [, tick] = useReducer((n: number) => n + 1, 0), [end, setEnd] = useState<Result & { /** what is to be learnt from it (engine/conquest/advice.ts) */ say?: string; /** the turn that won it, or cost most (engine/conquest/tale.ts) */ tale?: string; /** the second reason of a day that was settled and lost */ also?: string } | undefined>(pair?.end), [lining, setLining] = useState(false), [duelt, setDuelt] = useState<string>(), [evening, setEve] = useState<string>(), top = useRef<HTMLDivElement>(null), view = useMemo(() => viewOf(c, f), [f, !!f.x]), look = useMemo(() => lookOf(c, f), [f, !!f.x]), w = war(c);
  const names = useMemo(() => { const me = c.armies.find((a) => a.id === f.mine), him = c.armies.find((a) => a.id === f.foe), p = placeOf(c, f.at); return { me: me?.chief, meAide: me?.aide, him: him?.chief, himAide: him?.aide, mineUnits: me ? me.units.map((u) => ({ ...u })) : garrisonMen(c.towns[f.at].garr), hisUnits: him ? him.units.map((u) => ({ ...u })) : garrisonMen(f.garr ?? 0).map((u) => (c.towns[f.at].owner === 2 ? { ...u, name: p.folk ? 'Tribal foot' : 'Town foot' } : u)), hisName: f.kind === 'sea' && (f.attack || f.fleet) ? `the ships of ${sideOf(c, other(c.me)).name.replace(/^The /, 'the ')}` : him?.chief.name ?? (c.towns[f.at].owner === 2 ? p.folk ?? p.name : `The men ${p.camp ? 'on' : 'of'} ${p.name}`), myName: f.kind === 'sea' && (!f.attack || f.fleet) ? 'Your ships' : me?.chief.name ?? `The men ${p.camp ? 'on' : 'of'} ${p.name}` }; }, [f]);
  const seen = useMemo(() => (f.a && !showsNext(c) ? asSeen(f.a) : f.a), [f.a]);
  useBed(f.o && !end ? 'field' : undefined, sideOf(c, c.me).look, f.o && gone(f.o));
  const redraw = () => { commit(); tick(0); };
  const armies = useMemo(() => hosts(c, f, names), [names]), turnNow = useRef(c.turn).current;
  /** the day goes into the story of the war (ui/warStory.ts) */
  const tell = (r: Result) => nightfall(c, r) ?? remember(c, f, r, turnNow, names.me?.name, names.him?.name, [names.mineUnits.length, names.hisUnits.length]);
  const bands = useMemo((): [Ranked, Ranked] | undefined => (f.a && f.line && f.his ? [stood(names.mineUnits.map((u) => ({ ...u, name: bandName(c, c.me, u) })), f.line.at), stood(names.hisUnits.map((u) => ({ ...u, name: bandName(c, other(c.me), u) })), f.his.at)] : f.a ? [ranked(names.mineUnits.map((u) => ({ ...u, name: bandName(c, c.me, u) })), f.a.mine.length, f.a.reserve, f.kind === 'field'), ranked(names.hisUnits.map((u) => ({ ...u, name: bandName(c, other(c.me), u) })), f.a.foe.length, f.a.foeReserve, f.kind === 'field')] : undefined), [f.a, names]);
  const horizon = useMemo(() => { const p = placeOf(c, f.at), dx = f.at.length % 2 ? 330 : -360; return { far: `<g transform="translate(${1100 + dx} 130)">${farTown(wallKind({ name: p.name, look: p.look ?? (p.of < 2 ? sideOf(c, p.of as 0 | 1).look : 'romans') }), p.name, 0.42, w.year)}</g>` }; }, [f]);
  const scene = (e?: Result) => ({ look: { ground: look.ground === 'walls' ? 'plain' : look.ground, foe: look.foe, age: w.age, year: w.year, winter: !!look.winter, ...(look.dry ? { dry: true } : {}) } as never, us: { ...armies[0], ...(e ? { left: e.men } : {}) }, them: { ...armies[1], ...(e ? { left: e.his } : {}) }, town: placeOf(c, f.at).name, ...(f.kind === 'sea' ? { sea: { ships: [c.ships[c.me], c.ships[other(c.me)]] as [number, number], lost: [e && !e.won ? e.sunk ?? 0 : 0, e?.won ? e.sunk ?? 0 : 0] as [number, number] } } : {}), ...(f.kind === 'siege' ? { wall: f.attack ? 'them' as const : 'us' as const } : {}), ...(e ? { end: e.won ? 'won' as const : 'lost' as const } : {}) });
  const faces = (e?: Result): [ReturnType<typeof chiefFace> | undefined, ReturnType<typeof chiefFace> | undefined] => [names.me && (duxFace(c, names.me.name, e ? (e.won ? 1 : -1) : undefined) ?? chiefFace(names.me.name, sideOf(c, c.me).look, w.year, rgbOf(sideOf(c, c.me).colour), e ? (e.won ? 1 : -1) : undefined)), names.him && (swornFace(c, names.him.name, e ? (e.won ? -1 : 1) : undefined) ?? chiefFace(names.him.name, sideOf(c, other(c.me)).look, w.year, rgbOf(sideOf(c, other(c.me)).colour), e ? (e.won ? -1 : 1) : undefined))];
  const eve = useMemo(() => scene(), [f]), shut = useMemo(() => (end ? scene(end) : undefined), [end]), eveFaces = useMemo(() => faces(), [f]), endFaces = useMemo(() => (end ? faces(end) : undefined), [end]);
  useEffect(() => { cue('theme', f.attack || f.foe === undefined ? sideOf(c, c.me).look : foeOf(c, f).look); }, []);
  // the staff's number is for a common line: what his own is worth nobody tells him before the first blow
  useMemo(() => { if (!pair && !f.a && !f.x && f.line && f.line.shape !== 'even') { shapeLine(c, f, 'even'); weigh(c, f); } }, []);
  const [skill0] = useState(() => skilled(c));
  const step = end ? 'end' : f.d ? 'duel' : f.o ? 'rank' : f.a || f.x ? 'field' : lining && f.line ? 'line' : 'eve';
  useEffect(() => { top.current?.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); }, [step]);
  /** the line of the page after it, and what it was about: the next one is about something else */
  const why = (won: boolean, left?: number) => { const t = taleOf(f, won, f.p, left, c.tale, f.kind === 'siege'), it = aboutOf(t); if (it) c.tale = it; return t; };
  const settle = () => { if (pair) { pair.settle(); return; } const sure = dayDone(c), p = f.a || f.x ? chanceNow(c) : undefined, lost = p === undefined ? whyLost(whyFight(c, f), f.p) : undefined, also = p === undefined ? alsoLost(whyFight(c, f), f.p) : missedLine(f, f); quitRank(c, f); const told = adviser(c, f), r = settleFight(c, p !== undefined && sure ? 1 : p); if (r) { tell(r); setEnd({ ...r, say: told(r.won), tale: why(r.won, p) ?? (r.won ? undefined : lost), ...(r.won || !also ? {} : { also }) }); play(r.won ? 'victory' : 'defeat'); } commit(); };
  const leaveWall = () => { quitRank(c, f); const told = adviser(c, f), r = lift(c); if (r) { tell(r); setEnd({ ...r, say: told(false), tale: 'You broke off, and led your men down again.' }); play('defeat'); } commit(); };
  const finish = () => { if (pair) { pair.finish(); return; } const told = adviser(c, f), also = missedLine(f, f), r = closeFight(c); if (r) { tell(r); setEnd({ ...r, say: told(r.won), tale: why(r.won), ...(r.won || !also ? {} : { also }) }); } commit(); };
  const begin = () => { if (f.line && !f.a && !firstDay(c) && !isFirst(c)) { setLining(true); play('click'); } else if (pair) pair.ready(); else { openFight(c); redraw(); } };
  const leave = () => close();
  // whoever settles his fights in the front rank, in a life, is not sent down there
  const down = pair || life && !plays('ranks') ? undefined : (at: number) => { if (join(c, f, at)) { play('battle'); redraw(); } };
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.defaultPrevented || typing(e) || e.repeat || document.querySelector('.modal')) return; if (e.key === 'Escape' && menu) { e.preventDefault(); menu(); } else if ((step === 'eve' || step === 'line') && /^[1-9]$/.test(e.key)) { const b = top.current?.querySelectorAll<HTMLButtonElement>('.cq-verbs button')[Number(e.key) - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); } } else if ((step === 'eve' || step === 'line' || step === 'end') && e.key.startsWith('Arrow')) { e.preventDefault(); moveFocus(e.key.slice(5).toLowerCase() as 'up'); } else if (step === 'end' && /^[1-9]$/.test(e.key)) { const b = top.current?.querySelectorAll<HTMLButtonElement>('.cq-evening button')[Number(e.key) - 1]; if (b) { e.preventDefault(); b.click(); } } else if (step === 'end' && e.key === 'Enter' && !top.current?.querySelector('.cq-evening') && !(e.target as HTMLElement | null)?.closest?.('button')) { e.preventDefault(); leave(); } };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [step]);
  // whoever settles this kind of fight in Conquest is offered that first (ui/playing.ts); the field stays open to him
  const quick = pair ? false : life ? !plays(f.kind) : !playsWar(f.kind), X = f.x && f.kind !== 'field' ? pair?.X ?? FIGHTS[f.kind] : undefined;
  if (end) {
    const p = placeOf(c, end.at), night = atDusk(f), day = sumOfDay(f), facts: Fact[] = [...(f.fleet || end.destroyed === 'mine' || (f.kind === 'sea' && end.mine === undefined) ? [] : [{ label: 'Your men fit to fight again', value: pct(end.men), cls: end.men > 0.75 ? 'up' as const : 'down' as const }]), ...(f.kind === 'sea' ? [{ label: end.won ? 'His ships lost' : 'Your ships lost', value: String(end.sunk ?? 0), cls: end.won ? 'up' as const : 'down' as const }] : end.destroyed === 'his' ? [] : [{ label: 'His', value: pct(end.his), cls: end.his < 0.6 ? 'up' as const : 'down' as const }]), ...(night ? [{ label: night.label, value: night.value, cls: end.won ? 'up' as const : 'down' as const }] : []), ...(day ? [{ label: 'Your orders were worth', value: points(day.orders), cls: day.orders > 0 ? 'up' as const : 'down' as const }, { label: 'Luck', value: points(day.luck) }, ...(Math.abs(day.rest) >= TELLS ? [{ label: f.fleet || f.kind === 'field' || f.kind === 'sea' ? 'The enemy' : 'Time and walls', value: points(day.rest), cls: day.rest > 0 ? 'up' as const : 'down' as const }] : [])] : []), ...(end.bands ? [{ label: 'Bands lost', value: String(end.bands), cls: 'down' as const }] : []), ...(end.hisBands ? [{ label: 'Bands destroyed', value: String(end.hisBands), cls: 'up' as const }] : []), ...(end.silver ? [{ label: 'Silver', value: `+${end.silver}`, cls: 'up' as const }] : []), ...(end.taken ? [{ label: end.won ? `${p.name} is yours` : `${p.name} is lost`, value: '', cls: end.won ? 'up' as const : 'down' as const }] : []), ...(!f.fleet && !end.taken && end.won && f.attack && placeOf(c, end.at).rank !== 'open' && c.towns[end.at].owner !== c.me && c.towns[end.at].garr > 0 ? [{ label: `${p.camp ? 'The camp on' : 'The walls of'} ${p.name} still ${p.camp ? 'holds' : 'hold'}`, value: bandsOf(c.towns[end.at].garr) }] : []), ...(end.destroyed ? [{ label: end.destroyed === 'his' ? 'His army is no more' : 'Your army is no more', value: '', cls: end.destroyed === 'his' ? 'up' as const : 'down' as const }, ...(c.phase !== 'over' && !/^o-/.test(c.war) && mourns(c, end.destroyed === 'his' ? other(c.me) : c.me) ? [{ label: 'No new one before turn', value: `${c.turn + MOURNS + 1}${c.turn < firmOf(c) ? `, unless ${end.destroyed === 'his' ? 'they call' : 'you call'} up every man` : ''}`, cls: end.destroyed === 'his' ? 'up' as const : 'down' as const }] : [])] : []), ...(skilled(c) > skill0 ? [{ label: `War has made you ${nameOf(skilled(c))}`, value: `chances +${Math.round(skilled(c) * PER.odds * 100)}%`, cls: 'up' as const }] : []), ...honourFacts(end), ...(end.fell ? [{ label: `${end.fell} fell in the line`, value: '', cls: 'down' as const }] : [])];
    return <div class="cq cq-fight" style={colours(w, c.me)} ref={top}><div class={`fg fg-over fg-on-${look.ground} ${look.winter ? 'fg-winter' : ''} ${look.dry ? 'fg-dry' : ''}`} data-end={end.won ? 'won' : 'lost'} data-fell={end.fell && end.fell === c.dux?.name ? 'yes' : undefined} data-evening={evening}>{shut && <Muster m={shut} faces={endFaces} />}<h2>{pair?.head ?? (end.won ? 'Victory' : 'Defeat')}</h2><p class="fg-title">{titleOf(c, f)}</p><div class="fg-facts"><Facts facts={facts} /></div>{byHand(f) && <p class="fg-hand">By your own hand: <b>{byHand(f)}</b>.</p>}{end.tale ? <p class="cq-advice">{end.tale}{end.also && <><br />{end.also}</>}</p> : end.say && isFirst(c) && <p class="cq-advice">{end.say}.</p>}{end.say && !isFirst(c) && <Staff flow say={() => end.say} />}<Evening c={c} r={end} commit={redraw} done={(x, bad) => setEve(bad ? 'bad' : x)} next={<button class="btn primary" data-first onClick={leave}>Back to the map</button>} /></div></div>;
  }
  const air = skyOf(c, f), mod = f.x && f.kind !== 'field' ? MODULES[f.kind] : undefined, turn: { turn: number; of: number; over?: unknown } | undefined = (step === 'duel' ? f.d : undefined) ?? f.o ?? f.a ?? (mod && { ...mod.at(f.x), over: mod.over(f.x) }), trick = c.strat[c.me], can = usable(trick, f.kind, f.attack), me = c.armies.find((a) => a.id === f.mine), yieldTo = canYield(c) && me ? refuge(c, me, f.from) : undefined;
  return (
    <div class="cq cq-fight" style={colours(w, c.me)} ref={top}>
      <div class={`fg fg-on-${look.ground} ${look.winter ? 'fg-winter' : ''} ${look.dry ? 'fg-dry' : ''} ${f.night && (step === 'line' || step === 'field') ? 'pb-night' : ''}`} data-air={air && !(air === 'mist' && f.a && !f.a.mist) ? air : undefined}>
        <div class={`fg-head ${pair || titleOf(c, f).length > 9 ? 'long' : ''}`}><h2>{titleOf(c, f)}</h2>{(step === 'rank' || step === 'duel' && !f.champ) && inFight(c, f) ? <DuxStands c={c} /> : <span class="fg-place">{names.myName} against {names.hisName.replace(/^The /, 'the ')}</span>}
          {turn && <span class="fg-turns" aria-label={`${f.kind === 'siege' && !f.o ? 'Round' : 'Turn'} ${turn.turn} of ${turn.of}`}>{Array.from({ length: turn.of }, (_, i) => <i class={i + 1 < turn.turn ? 'past' : i + 1 === turn.turn ? 'on' : ''} key={i} />)}<span>{turn.over ? '' : turn.turn === turn.of ? `last ${f.kind === 'siege' && !f.o ? 'round' : 'turn'}` : `${f.kind === 'siege' && !f.o ? 'round' : 'turn'} ${turn.turn} of ${turn.of}`}</span></span>}
          {(step === 'field' || step === 'rank' && f.o?.over !== 'dead') && !(f.a ?? (mod && { over: mod.over(f.x) }))?.over && <button class="linkish fg-quick" onClick={settle}>{pair ? pair.say : dayDone(c) ? DONE_SAY : <>Settle it, {pct(chanceNow(c))}</>}</button>}{step === 'field' && canLift(c) && <button class="linkish fg-quick fg-lift" onClick={leaveWall}>Break off</button>}{step === 'field' && !pair && !(f.a ?? (mod && { over: mod.over(f.x) }))?.over && <Staff key={turn?.turn} say={() => fightOpinion(c)} />}{step === 'rank' && !pair && <Offer k="rank" />}<AskKey />
          {menu && <button class="linkish fg-menu" data-back onClick={menu}>Menu</button>}
        </div>
        {step === 'eve' && <div class="cq-eve ws-eve">
          <div class="dx-with"><Muster m={eve} faces={eveFaces} /><DuxBeside c={c} f={f} /></div>
          <div class="ws-foot"><Muster2 c={c} side={c.me} name={names.myName} units={names.mineUnits} cls="mine" /><div class="ws-mid">
          <p class="cq-odds"><b>{pct(f.p)}</b> <span>your chance, as the staff see it</span></p>
          <p class="cq-hint">{[f.kind === 'sea' ? `${c.ships[c.me]} ${c.ships[c.me] === 1 ? 'ship' : 'ships'} against ${c.ships[other(c.me)]}. The beaten side loses two` : `${bandsOf(names.mineUnits.length)} against ${names.hisUnits.length}, ${f.kind === 'field' ? `${ON[placeOf(c, f.at).ground]}${wintry(c) && !placeOf(c, f.at).dry ? ', in winter' : ''}${air ? `. ${SKY_SAY[air]}` : ''}` : f.kind === 'siege' ? f.attack ? 'and they have the wall' : 'and you have the wall' : ''}`, names.meAide && `${names.meAide.name} is with you: ${GIFTS[names.meAide.gift]}`, names.himAide && `He has ${names.himAide.name}: ${GIFTS[names.himAide.gift]}`, f.lair && f.attack ? 'He was lying in wait: your men begin tired and shaken' : f.hisUsed.length ? f.hisUsed[0] === 'ambush' ? 'He has laid an ambush: your men begin tired and shaken' : `He has ${TRICKS[f.hisUsed[0]][0].toLowerCase()}: ${TRICKS[f.hisUsed[0]][1]}` : '', f.fleet ? f.attack ? 'Win, and its harbour burns' : 'Win, and your harbour is safe' : f.kind === 'sea' ? f.attack ? `Win, and your army lands; beaten, ${me && seaToll(me) ? `${seaToll(me) === me.units.length ? 'all' : seaToll(me)} of ${me.units.length === 1 ? 'your men' : `its ${me.units.length} bands`} go down` : 'a third of it drowns'}` : 'Win, and he cannot land' : f.lair ? f.attack ? '' : 'You were lying in wait: they begin tired and shaken' : sally(c, f.attack ? c.me : other(c.me), f.at) && f.foe !== undefined && f.mine >= 0 && f.kind === 'field' ? f.attack ? 'The garrison comes out to help you' : 'The garrison comes out to help him' : ''].filter(Boolean).map((x) => `${String(x).replace(/\.$/, '')}.`).join(' ')}</p>
          {!pair && <Offer k={f.kind === 'field' ? 'field' : f.kind === 'sea' ? 'sea' : f.attack ? 'out' : 'in'} />}
          <div class="cq-verbs">
            <Verb name={quick ? 'Settle it' : 'Fight it yourself'} say={quick ? pct(f.p) : f.line && !firstDay(c) ? 'draw up your men, then one to three minutes' : 'one to three minutes'} onClick={() => { if (quick) settle(); else begin(); }} />
            <Verb name={quick ? 'Fight it yourself' : pair ? pair.say : 'Settle it'} say={quick ? 'one to three minutes' : pair ? 'only if you both will' : `at these odds, ${pct(f.p)}`} onClick={() => { if (!quick) settle(); else begin(); }} />
            {trick && trick !== 'night' && <Verb on={f.used.length > 0} name={`${f.used.includes(trick) ? 'Do without' : 'Use'} ${TRICKS[trick][0].toLowerCase()}`} say={f.used.includes(trick) ? 'it is in use, and counted in your chance' : trick === 'gate' && f.used.includes('gate') && noLadders(c, me) ? 'it opens tonight; there are no ladders yet' : TRICKS[trick][1]} why={can ? undefined : trick === 'gate' ? 'It is for taking a town, and waits until then' : trick === 'ambush' ? 'It is for the open field, and waits until then' : 'Not in a fight like this'} onClick={() => { playStrat(c); play('click'); redraw(); }} />}
            <DuxEve c={c} f={f} commit={redraw} byHand={!pair && (!life || plays('ranks'))} was={duelt} />
            {canSail(c) && me && <Verb name="Sail home" say={`back to ${placeOf(c, me.at).name}; the sea is won, the day is gone`} onClick={() => { sailHome(c); commit(); close(); }} />}
            {!pair && me && canTurn(c) && !firstDay(c) && <Verb name="Call it off" say={me.at === f.at ? 'no storm this turn; nobody is lost' : `back to ${placeOf(c, me.at).name}; nobody is lost, the turn is`} onClick={() => { turnBack(c); commit(); close(); }} />}
            {canCut(c) && <Verb name="Cut your way back" say={`${pct(CUT)} of your men are lost`} onClick={() => { cutBack(c); commit(); close(); }} />}
            {yieldTo && <Verb name={`Fall back to ${placeOf(c, yieldTo).name}`} say="nobody is lost but the ground" onClick={() => { yieldGround(c); commit(); close(); }} />}
          </div>
          </div><Muster2 c={c} side={other(c.me)} name={names.hisName} units={names.hisUnits} cls="his" /></div>
        </div>}
        {step === 'line' && <Lineup c={c} f={f} look={look} far={horizon} commit={redraw} fight={() => { if (pair) { pair.ready(); return; } openFight(c); play('battle'); redraw(); }} open={showsNext(c)} settle={settle} back={() => { shapeLine(c, f, 'even'); weigh(c, f); setLining(false); redraw(); }} {...(pair ? { say: pair.say } : {})} />}
        {step === 'field' && (X ? <X c={c} f={f} commit={redraw} done={finish} down={down} /> : f.a && <Field key="field" a={seen!} open={showsNext(c)} him={names.him && surname(names.him.name)} look={look} far={horizon} bands={bands} {...(pair ? { way: pair.way, own: { horn: pair.horn } } : {})} send={(o) => { if (pair) { pair.send(o); return; } weighField(f, f.a!, o); noteTurn(f); playField(f, dice(c), f.a!, o, () => chanceNow(c)); redraw(); }} army={!pair && !learning(c)} few={firstDay(c)} odds={pair ? pair.odds?.() : chanceNow(c)} said={causeLine(f, f.a.last?.says ?? [])} went={pair ? undefined : wentNow(f, f.a)} moved={pair ? undefined : movedNow(f, f.a)} lied={lieSay(f, f.a, liar(c, f))} done={finish} downs={2 - (f.downs ?? 0)} down={!learning(c) && [0, 1, 2, 3, 4].some((i) => canJoin(c, f, i)) ? down : undefined} />)}
        {step === 'duel' && f.d && <Duel d={f.d} v={view} me={f.champ ? 'Your man' : c.dux?.name} send={(m) => { strike(dice(c), f.d!, m); redraw(); }} end={<DuelEnd c={c} f={f} done={(w) => { setDuelt(w); redraw(); }} />} />}
        {step === 'rank' && f.o && <Rank open={showsNext(c)} key={`rank${f.o.war?.told === 1 && f.o.turn === 1 ? 'n' : ''}`} o={f.o} v={view} send={(d) => { doDeed(dice(c), f.o!, d); amid(c, f); redraw(); }} done={() => { leaveRank(c, f); redraw(); }} stay={canStay(c, f) ? () => { stay(c, f); play('battle'); redraw(); } : undefined} day={f.a && f.lane !== undefined ? [cap(laneName(f.a, f.lane)), f.a.mine[f.lane].nerve, f.a.foe[f.lane].nerve] : undefined} />}
      </div>
      {!pair && <Teach key={step} lessons={step === 'line' ? [] : fightHelp(c, f, !learning(c) && [0, 1, 2, 3, 4].some((i) => canJoin(c, f, i)))} turn={`${f.at} ${step} ${turn?.turn ?? 0}`} many={isFirst(c) && (step !== 'field' || !showsNext(c))} room={isFirst(c)} />}
      <Ask c={c} f={f} />
    </div>
  );
}

/** Whom each side has brought, kind by kind, and the bands that have won battles by themselves. */
function Muster2({ c, side, name, units, cls }: { c: Conquest; side: 0 | 1; name: string; units: Unit[]; cls: string }) {
  const rows = new Map<string, { n: number; vet: number; name: string }>(); for (const u of units) { const v = Math.min(2, u.vet), b = bandName(c, side, u), k = `${b}.${v}`, r = rows.get(k) ?? { n: 0, vet: v, name: b }; r.n++; rows.set(k, r); }
  const men = units.length ? Math.round(units.reduce((n, u) => n + u.men, 0) / units.length) : 100;
  return <div class={`ws-who ${cls}`}><b>{name}</b><ul>{[...rows.values()].sort((a, b) => b.vet - a.vet || b.n - a.n).map((r) => <li key={r.name + r.vet} class={r.vet ? 'old' : ''}>{(r.n > 1 || !/^The (?:victors|steadfast|survivors) of /.test(r.name)) && <><i>{r.n}</i> </>}{r.name}{r.vet > 0 && <em>, {r.vet > 1 ? VET[2] : 'won a battle'}</em>}</li>)}{men < 85 && <li class="thin">{men} men left of every hundred</li>}</ul></div>;
}
const hosts = (c: Conquest, f: FightState, names: { me?: unknown; him?: unknown; mineUnits: Unit[]; hisUnits: Unit[] }): [Host, Host] => ([[c.me, names.mineUnits, names.me], [other(c.me), names.hisUnits, names.him]] as const).map(([side, units, chief]): Host => { const s = sideOf(c, side), look = side === c.me ? s.look : foeOf(c, f).look; return { look, ...(s.folk && look === s.look ? { folk: s.folk } : {}), bands: units, man: (k, n) => manArt(c, side, k, n, look), ...(chief ? { chief: () => chiefArt(c, side) } : {}) }; }) as [Host, Host];

/** The field again, for a day whose evening is still to be used when the game is opened (R804): until then the page was words on bare paper. */
export function FieldAfter({ c, r }: { c: Conquest; r: Result }) {
  const m = useMemo(() => {
    const f = { kind: r.kind, at: r.at, from: r.at, mine: r.mine ?? -1, foe: r.foe, attack: true, used: [], hisUsed: [], p: 0.5 } as unknown as FightState, me = c.armies.find((a) => a.id === r.mine), him = c.armies.find((a) => a.id === r.foe), l = lookOf(c, f), w = war(c);
    const [us, them] = hosts(c, f, { me: me?.chief, him: him?.chief, mineUnits: me?.units ?? garrisonMen(2), hisUnits: him?.units ?? garrisonMen(2) }), sunk = r.sunk ?? 0;
    return { look: { ground: l.ground === 'walls' ? 'plain' : l.ground, foe: l.foe, age: w.age, year: w.year, winter: !!l.winter, ...(l.dry ? { dry: true } : {}) } as never, us: { ...us, left: r.men }, them: { ...them, left: r.his }, town: placeOf(c, r.at).name, ...(r.kind === 'sea' ? { sea: { ships: [c.ships[c.me], c.ships[other(c.me)]] as [number, number], lost: [r.won ? 0 : sunk, r.won ? sunk : 0] as [number, number] } } : {}), end: r.won ? 'won' as const : 'lost' as const };
  }, [r]);
  return <Muster m={m} />;
}

export { surname };
