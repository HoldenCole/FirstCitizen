// The battle as it is played (R719): the general's field from a height, or the rank from the ground. The rules are the
// engine's (acies.ts, ordo.ts); this draws them, shows what the enemy is about to do and what each order is likely to cost,
// and takes the answers. Everything that can be done is a button: mouse, touch, keys and controller work the same ones.
import { isGreat } from '../engine/conquest/greats';
import { SignAsk } from './signAsk';
import { trySample } from './sample';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { GameState } from '../engine/types';
import { EVENTS } from '../engine/events';
import { rulerWords } from '../engine/rulerWords';
import { stageView, type StageView } from '../engine/stage';
import { cap, FRESH, giveOrder, laneName, ordersFor, ordersLeft, rideRisk, ROUND, seesPlan, tide, turnsBack, TUSKS, voiceAt, weight, type Acies, type Beat, type FoeAct, type Order, type Style } from '../engine/acies';
import { GIFT } from '../data/papilio';
import { aimMet, RIVAL_HP, chanceOf, deathOf, deeds, givesStep, hurtOf, type Deed, type Ordo, type RivalKind } from '../engine/ordo';
import { midTurn } from '../engine/ordo';
import { battleKind, beginPugna, begunPugna, deedPugna, endPugna, foregone, groundsNow, leavePost, movePugna, orderPugna, pugnaNow, pugnaOver, restOdds, settlePugna, signalPugna, singlePugna, type Pugna, type PugnaEnd } from '../engine/pugna';
import type { Ground } from '../data/warfare';
import { Modal } from './common';
import { Facts } from './factList';
import type { Fact } from './facts';
import { planOf, type Plan } from './fieldArt';
import { comeUp, legs, readLine, type Intent, type Pt, type Read } from './drawnOrder';
import { Ink, type Grab } from './ink';
import './war.css';
import { PRIZE, prizeAt } from './conquestGround';
import { called, FieldPicture, shortly, sceneOf, type Horizon, type Ranked } from './warField';
import { fieldLand } from './warLand';
import { before, useShow, type Before, moves } from './warPlay';
import { gone, useBed, useHeard } from './warSound';
import { Siege } from './siegeGame';
import { Sea } from './seaGame';
import { farShift, POSE, RANK, rankBack, rankFront, spot, STANDARD_AT, type Doing } from './rankArt';
import { lastBy, typing } from './keys';
import type { Went } from './howWent';
import { Mark, SumLine, useSum } from './readMark';
import { Counsel, spoken } from './askOfficers';
import { fieldAt, marks, TipLine, useTip } from './coach';
import type { Tip } from '../engine/conquest/school';
import { goalOf } from '../engine/conquest/school';
import { movedNow, playField, playSea, playWall, wentNow, type Teller } from '../engine/conquest/tale';
import { trying } from '../engine/conquest/worth';
import { play } from './sound';
import { store } from './store';
import { canMove, costs, FIGURES, whole as wholeLine } from '../engine/ductus';
import { goes, LOOKS, NAMES, readMove, Shape } from './lineMoves';
import { fewOrders } from '../engine/conquest/firstDay';
import { whole } from '../engine/conquest/read';
import { byOdds, howField, meansField, veil, veiled, orderField, sawField, seenField, sureField, temperLine, told, whyLine } from './foeSigns';
import { goodFor } from '../engine/signa';
import { Orders, Whom } from './orders';
import { fieldSlots, inPlace } from './orderSlots';
import { withMe } from './stageMe';
import { lastOf, steady, useNews } from './steady';
import { WAVERS } from '../engine/conquest/firstDay';
import { plays, type BattleKind } from './playing';
import { Duel } from './duel';
import { begunPost, ownPost } from './postField';

/** A battle that is over, until it is read. */
export interface FieldEnd extends PugnaEnd { game: GameState; art?: string; cls?: string }
/** Whether the window belongs to a battle: one to be played, one that settles itself, or the end of one. */
export function onField(s: GameState): boolean {
  if (store.fieldEnd && store.fieldEnd.game !== s) store.fieldEnd = undefined;
  if (store.fieldEnd) return true;
  return !s.gameOver && (!!battleKind(s) || foregone(s));
}

const pct = (p: number): string => `${Math.round(p * 100)}%`;
/** The sheet, laid so that what matters on it fills the window; the buttons over it are placed in its own measure. */
export function Board({ w, h, core, art, children, label }: { w: number; h: number; core: [number, number, number, number]; art: ComponentChildren; children: ComponentChildren; label: string }) {
  const box = useRef<HTMLDivElement>(null), [at, setAt] = useState({ k: 0, x: 0, y: 0 });
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const lay = () => { const k = Math.min(el.clientWidth / core[2], el.clientHeight / core[3]), fit = (view: number, full: number, mid: number) => (full <= view ? (view - full) / 2 : Math.min(0, Math.max(view - full, view / 2 - mid))); setAt({ k, x: fit(el.clientWidth, w * k, (core[0] + core[2] / 2) * k), y: fit(el.clientHeight, h * k, (core[1] + core[3] / 2) * k) }); };
    lay();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(lay); ro.observe(el); return () => ro.disconnect();
  }, [w, h, core.join()]);
  useLayoutEffect(() => { steady(box.current); });
  return <div class="fg-board" ref={box} role="group" aria-label={label}><div class="fg-sheet" style={{ width: `${w * at.k}px`, height: `${h * at.k}px`, left: `${at.x}px`, top: `${at.y}px`, '--k': String(at.k) }}>{at.k > 0 && <>{art}{children}</>}</div></div>;
}
export const place = (x: number, y: number, W: number, H: number) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });
export const useTall = (q = '(max-aspect-ratio: 1/1)'): boolean => { const [t, set] = useState(() => matchMedia(q).matches); useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []); return t; };

const FOE_DOES: Record<FoeAct, string> = { stand: '', press: 'coming on', charge: 'charging', feign: 'drawing back', shoot: 'shooting', flank: 'going round', rest: 'drawing back', beasts: 'elephants', close: 'closing in' };
const foeWord = (a: Acies, i: number): string => (!a.foe[i].up ? '' : !seesPlan(a, i) ? veil(a) : a.eye && a.plan[i].act === 'feign' ? 'a trick' : a.eye && a.plan[i].act === 'rest' ? 'out of breath' : FOE_DOES[a.plan[i].act]);
const WAY: Record<Style, string> = {
  punic: 'Hired men of six peoples, and good horse.', host: 'Big men, loud, and soon out of breath.', riders: 'All of them ride, and all of them shoot.', mailed: 'Man and horse in mail, and archers with them.',
  pikes: 'Long spears: strong ahead, slow to turn.', hillmen: 'Light men, who know every stone here.', romans: 'Men who have learned the same trade as yours.', slaves: 'Men with nowhere to run to.',
};
const SHORT5 = ['Horse', 'Left', 'Middle', 'Right', 'Horse'], SHORT3 = ['Left', 'Middle', 'Right'];
const myWord = (a: Acies, i: number): string => { const b = a.mine[i]; return !b.up ? 'broken' : b.nerve < WAVERS ? 'wavering' : b.tired > 62 ? 'spent' : b.tired > 36 ? 'tiring' : ''; };
const verbOf = (a: Acies, o: Order): string => o.act === 'move' ? NAMES[o.fig!] : o.act === 'recall' ? 'Call it back' : o.act === 'hold' ? 'Hold' : o.act === 'press' ? 'Press' : o.act === 'give' ? 'Give ground' : o.act === 'wheel' ? (Math.abs(o.to! - o.lane) > 1 ? 'Ride round' : o.to! < o.lane ? 'Wheel left' : 'Wheel right') : o.act === 'reserve' ? (a.mine[o.lane].up ? 'Send the reserve' : 'Fill the hole') : o.act === 'volley' ? 'Shoot' : o.act === 'loose' ? 'Loose the elephants' : o.act === 'scout' ? 'Send riders to look' : 'Ride there yourself';
/** how it stands, when nothing has broken */
const standing = (a: Acies, odds?: number): string => { if (odds !== undefined) return byOdds(odds); const t = tide(a); return t > 0.6 ? 'You have the better of it.' : t > 0.53 ? 'You are a little ahead.' : t >= 0.47 ? 'It is even.' : t >= 0.4 ? 'They are a little ahead.' : 'They have the better of it.'; };
const same = (x: Order, y: Order): boolean => x.lane === y.lane && x.act === y.act && x.to === y.to && x.fig === y.fig;

/** "3 to 18%" */
const between = ([lo, hi]: [number, number]): string => (pct(lo) === pct(hi) ? pct(hi) : `${pct(lo).replace('%', '')} to ${pct(hi)}`);
/** What it is good for, and what it costs you for certain: what it will do to him hangs on what he does. */
function costOf(a: Acies, given: Order[], o: Order): { them: string; you: string } {
  if (o.act === 'move') return { them: '', you: 'one order every turn' };
  // what there is one of goes to one place: a second order takes it from the first, and says so before it does (R756)
  const there = ['reserve', 'ride', 'volley', 'loose', 'scout'].includes(o.act) ? given.find((x) => x.act === o.act && x.lane !== o.lane) : undefined;
  if (there) return { them: `here, and not at ${laneName(a, there.lane)}`, you: '' };
  if (o.act === 'wheel' && Math.abs(o.to! - o.lane) > 1) return { them: `their backs, ${a.mine.length === 5 ? ['far left', 'on the left', 'in the middle', 'on the right', 'far right'][o.to!] : ['on the left', 'in the middle', 'on the right'][o.to!]}`, you: `breath −${10 + ROUND.tire}` };
  const said = orderField(o); if (said) return { them: said[0], you: said[1] };
  if (o.act === 'reserve') return { them: `+${FRESH.str} men, +${FRESH.nerve} heart, ${a.turn >= a.of ? 'now' : 'once'}`, you: '' };
  if (o.act === 'ride') return { them: `heart +${Math.round(voiceAt(a, o.lane))}, hit ${between(rideRisk(a, given, o))}`, you: '' };
  if (o.act === 'volley') return { them: goodFor('field', 'volley')!, you: `${a.volleys} left` };
  if (o.act === 'loose') return { them: `they −${TUSKS.hurt}, turn back ${pct(turnsBack(a, o.lane))}`, you: '' };
  return { them: '', you: '' };
}

/** Enter gives the word from anywhere on the field, and from the body that is chosen too: the arrows leave the focus there. On another body it chooses that one. An order that was just clicked still has the focus: Enter then gives the word too, and does not take the order back. */
export const givesWord = (e: KeyboardEvent, pick: number): boolean => { if (e.key !== 'Enter') return false; const b = (e.target as HTMLElement | null)?.closest?.<HTMLElement>('button'); return !b || b.dataset.lane === String(pick) || (lastBy() === 'pointer' && !!b.matches?.('.fg-verb.on')); };
/** A body pressed. The controller's button on the one that is chosen goes on to its orders, or gives the word if some are given. */
export function pressed(i: number, pick: number, given: number, choose: (i: number) => void, sound: () => void): void {
  if (i !== pick || lastBy() !== 'pad') choose(i); else if (given) sound(); else document.querySelector<HTMLElement>('.fg-verb')?.focus({ preventScroll: true });
}
/** Why it is over, by the rule it is over by (engine/acies.ts settle): half the bodies have run, or there is too little heart in what is left; at dark the stronger line has it (R752). */
export function fieldEnd(a: Acies): string {
  const won = a.over === 'won', l = won ? a.foe : a.mine, ran = l.filter((b) => !b.up).length, most = Math.ceil(l.length / 2), other = won ? a.mine : a.foe, both = weight(other) < 15 * other.length || other.filter((b) => !b.up).length >= most;
  if (a.how !== 'broke') return won ? 'It grows dark, and yours is the stronger line.' : 'It grows dark, and theirs is the stronger line.';
  if (ran >= most) return `${cap(NUMBER[ran] ?? String(ran))} of ${won ? 'their' : 'your'} ${NUMBER[l.length] ?? l.length} bodies have run, and the rest follow.`;
  return both ? `Both lines are breaking, and ${won ? 'theirs' : 'yours'} breaks first.` : won ? 'The enemy has no heart left, and gives up the field.' : 'Your men have no heart left, and give up the field.';
}
const NUMBER = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
/** What a battle with a thing of its own says and shows (Conquest's great battles, ui/conquestBattles.tsx): the names of its places, its first
 *  line and its last, its order, what theirs are seen to do, and what is drawn under the men and over them. A life gives none of it. */
export interface OwnWords { /** practice (ui/practice.tsx): what stands in the foot when the turn is over, and on the button; and that only one order can be given */ after?: { next: string; note: ComponentChildren }; one?: true; /** two at one battle: what stands on the trumpet when the turn does not play yet */ horn?: string; names?: string[]; /** the body that is chosen first, because its order is there */ at?: number; line?: string; end?: string; /** a siege where nobody starves and nobody digs a ring: the corn and the days are not told */ bare?: boolean; /** why nothing can be told to a body, though it stands there */ none?: (i: number) => string | undefined; /** two bodies that cannot meet: nobody goes down there */ apart?: (i: number) => boolean; verb?: (act: string, lane: number) => string | undefined; cost?: (act: string, lane: number) => string | undefined; does?: (lane: number) => string | undefined; state?: (lane: number) => string | undefined; note?: () => [string, string][]; under?: (p: Plan) => string; /** what is drawn in place of `over` while the turn is fought: what the orders of that turn set going (R752) */ run?: (p: Plan, orders: readonly { act: string; lane?: number }[]) => string; over?: (p: Plan, given: readonly { act: string; lane?: number; at?: number }[]) => string }
/** what a battle of its own counts, beside the orders */
export const Notes = ({ own }: { own: OwnWords }) => { const l = own.note?.() ?? []; return l.length ? <div class="fg-me fg-notes">{l.map(([a, b]) => <span key={a}>{a} <b>{b}</b></span>)}</div> : null; };
/** what stands beside the line and can be sent somewhere by a line that is drawn from it */
function grabsOn(p: Plan, a: Acies, home: number): Grab[] {
  const lead = a.lead >= 0 && a.mine[a.lead].up, small = p.bw < 120, tusks = a.tusks ?? 0;
  return [...(a.reserve ? [['reserve', p.W / 2, p.ry + 6, p.bw * 0.9, p.bh] as Grab] : []), ['ride', lead ? p.cx(a.lead) + p.bw * 0.34 : home, lead ? p.my - a.mine[a.lead].pos * p.step + p.bh / 2 + 24 : p.ry + (p.W < 1600 ? 40 : 12), 70, 90],
    ...((a.volleys ?? 0) > 0 ? [['volley', p.W / 2 + p.bw * (small ? 1.9 : 1.42), p.ry + 14, 100, 70] as Grab] : []), ...(tusks > 0 ? [['loose', p.W / 2 - p.bw * 1.15, p.ry + 34, 90 + 50 * tusks, 90] as Grab] : [])];
}
/** The field, for a life and for Conquest: `send` carries the orders out. `down`: he may leave his horse for the front rank, once (ui/conquestFight.tsx). */
/** Another window lies over the battle: in a life the battle is in one itself, in Conquest it is not. */
export const covered = (me?: Element | null): boolean => (me ? [...document.querySelectorAll('.modal, .pr-over')].some((m) => !m.contains(me) && !!(me.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING)) : document.querySelectorAll('.modal, .pr-over').length > (document.querySelector('.fg-play')?.closest('.modal, .pr-over') ? 1 : 0));
export function Field({ a, look, send, done, down, far, bands, downs, own, him, lied, said, few, odds, open = told(), way = own?.line ?? WAY[a.style], went, moved, army, tips }: { /** in Practice: one good order after another, and why (coach.tsx) */ tips?: readonly Tip[];  /** the whole line can be moved with one word (R783) */ army?: boolean; /** what was done on both sides in the turn that is over (howWent.tsx) */ went?: Went; /** how far the chance went in the turn that is over */ moved?: string; a: Acies; /** his next move is shown (engine/conquest/first.ts showsNext) */ open?: boolean; /** the name of the man on the other side */ him?: string; /** he has shown what was not so, and was caught at it */ lied?: string; /** the line of the last turn, where it has a cause worth saying (engine/conquest/tale.ts) */ said?: string; /** the first battle of the first war: three orders, and what else there is something to do with (engine/conquest/firstDay.ts) */ few?: boolean; /** the chance that "Settle it" tells of */ odds?: number; look: Pugna['look']; /** what can be seen of him, where there is more to see than the way of his people */ way?: string; /** how often he may still go down today */ downs?: number; send: (o: Order[]) => void; done: () => void; down?: (lane: number) => void; /** the country round it, and a town on the horizon */ far?: Horizon; /** Conquest: the bands of both armies, as they stand */ bands?: [Ranked, Ranked]; own?: OwnWords }) {
  const sum = useSum(went);
  const tall = useTall(), p = useMemo(() => planOf(a.mine.length, tall), [a.mine.length, tall]);
  const [pick, setPick] = useState(own?.at ?? Math.floor(a.mine.length / 2)), [given, setGiven] = useState<Order[]>([]), [beat, setBeat] = useState<{ b: Beat; n: number } | undefined>(undefined), [plans, setPlans] = useState<Intent[]>([]), [list, setList] = useState(false);
  const show = useShow<Before>();
  useBed('field', look.us ?? 'romans', gone(a));
  useHeard(show, { close: () => ['march', 'call'], fight: () => (show.was?.plan.some((q) => q.act === 'shoot') || show.was?.orders.some((o) => o.act === 'volley') ? ['shoot', 'clash'] : ['clash']) }, look.us ?? 'romans', a.over);
  const left = ordersLeft(a, given), can = few ? fewOrders(a, pick) : ordersFor(a, pick), slots = fieldSlots(a, !!own?.verb, !!down, few), sees = (i: number) => seesPlan(a, i), home = p.W / 2 + (tall ? 120 : 170);
  const ways = (lane: number) => (few ? fewOrders(a, lane) : ordersFor(a, lane)), LINES = ['hold', 'press', 'give', 'wheel'];
  /** the orders of this turn; of a drawn line whose order is taken back, or given otherwise, nothing is left */
  const may = !!army && canMove(a), parts = wholeLine(a, given).filter((o) => o.lane >= 0), begun = given.find((o) => o.act === 'move'), back: Order = { lane: -1, act: 'recall' };
  const order = (l: Order[], drawn?: Intent) => { setGiven(l); setPlans([...plans.filter((q) => (q.now ? l.some((x) => same(x, q.now!)) : !l.some((x) => x.lane === q.lane && LINES.includes(x.act))) && q.lane !== drawn?.lane), ...(drawn ? [drawn] : [])]); play('click'); };
  /** an order that another one put out, or that he took back himself with a second press: it used to go without a word (R788) */
  const [undone, setUndone] = useState<string>();
  const tip = useTip(a.over ? undefined : tips, given, a.turn, left, setPick);
  const give = (o: Order) => { if (a.over) return; const l = given.some((x) => same(x, o)) ? given.filter((x) => !same(x, o)) : giveOrder(a, given, o); while (l.length && ordersLeft(a, l) < 0) l.shift(); const out = given.find((x) => !l.some((y) => same(x, y)) && (same(x, o) || x.lane !== o.lane || x.act === 'loose')); setUndone(out && `${own?.verb?.(out.act, out.lane) ?? verbOf(a, out)}${out.lane >= 0 ? `, ${laneName(a, out.lane)}` : ''}`); order(l); if (o.act === 'move') { setPlans([]); setList(false); } };
  const draw = ({ now, then }: Read, line: Pt[]) => { if (a.over || !now) return; if (now.act === 'move') { if (!given.some((x) => same(x, now))) give(now); return; } setPick(now.lane); const l = giveOrder(a, given, now), on = l.some((x) => same(x, now)); order(l, on && then.length ? { lane: now.lane, line, done: legs(p, a, now.lane, line)[0].end, now, steps: then } : undefined); };
  // a new turn: the next thing that each line says is ordered, and can be changed before the trumpet
  useEffect(() => { if (a.over) { setPlans([]); return; } if (!plans.length) return; const r = comeUp(a, plans, ways, ordersLeft(a, [])); setGiven(r.orders); setPlans(r.left); }, [a.turn, a.over]);
  const sound = () => { if (show.skip()) return; if (a.over) { done(); return; } const was = before(whole(a), parts); send(given); setGiven([]); setUndone(undefined); setList(false); setBeat({ b: a.last!, n: a.turn + (a.over ? 1 : 0) }); show.begin(was); if (!moves()) play(a.over ? (a.over === 'won' ? 'victory' : 'defeat') : 'battle'); };
  const act = useRef({ give, sound, can: inPlace(slots, can), pick, may, list }); act.current = { give, sound, can: inPlace(slots, can), pick, may, list };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || covered(box.current)) return;
      const c = act.current;
      if (c.may && /^m$/i.test(e.key)) { e.preventDefault(); setList((x) => !x); return; }
      if (c.list && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setList(false); return; }
      if (c.list && /^[1-9]$/.test(e.key)) { e.preventDefault(); c.give({ lane: -1, act: 'move', fig: FIGURES[Number(e.key) - 1] }); return; }
      if (/^[1-9]$/.test(e.key) && c.can[Number(e.key) - 1]) { e.preventDefault(); c.give(c.can[Number(e.key) - 1]!); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); const to = Math.max(0, Math.min(a.mine.length - 1, c.pick + (e.key === 'ArrowLeft' ? -1 : 1))); setPick(to); box.current?.querySelector<HTMLElement>(`[data-lane="${to}"]`)?.focus({ preventScroll: true }); } else if (givesWord(e, c.pick)) { e.preventDefault(); c.sound(); }
    };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [a]);
  const box = useRef<HTMLDivElement>(null), verb = (o: Order) => own?.verb?.(o.act, o.lane) ?? verbOf(a, o), low = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
  const y = (i: number, foe: boolean) => (foe ? p.fy + a.foe[i].pos * p.step : p.my - a.mine[i].pos * p.step);
  /** a click on one of theirs asks what he is about: it chooses the place before him, and never gives an order (R744) */
  const at = (i: number) => { if (i !== pick) play('click'); setPick(i); };
  const art = <FieldPicture p={p} a={a} look={look} given={parts} sees={sees} home={home} show={show} beat={beat} far={far} bands={bands} own={own} open={open} />;
  const /* he may come back to a battle that has begun, out of the front rank or after a reload */ says = (beat?.b ?? a.last)?.says ?? [], first = !beat && !a.last && said === undefined, names = own?.names ?? (a.mine.length === 3 ? SHORT3 : SHORT5.map((x, i) => (x === 'Horse' && a.mine[i].deep !== undefined && !a.mine[i].horse ? i ? 'Far right' : 'Far left' : x))), does = (i: number) => own?.does?.(i) ?? (open ? foeWord(a, i) || (few && a.foe[i].up && !a.over ? 'waiting' : '') : seenField(a, i)), how = (i: number) => (open || veiled(a, i) ? '' : howField(a, i)), state = (i: number) => own?.state?.(i) ?? myWord(a, i);
  const great = !a.over && !first && isGreat(said); // it is said over the picture, and nowhere else (R788)
  const stands = useNews(a.turn, standing(a, odds), odds !== undefined && !a.over && !first && said === undefined && !says.length);
  const hit = (i: number, foe: boolean) => ({ ...place(p.cx(i, foe), y(i, foe), p.W, p.H), width: `${(p.bw / p.W) * 100}%`, height: `${(p.bh / p.H) * 100}%` });
  return (
    <div class="fg-play" ref={box}>
      <Board w={p.W} h={p.H} core={p.core} art={art} label="The field">
        {a.foe.map((b, i) => <button class="fg-at" key={`f${i}`} style={{ ...hit(i, true), ...(tall && y(i, true) < 280 ? { '--low': 280 - y(i, true) } : {}) } /* his words stay on the page when his men have been driven to the top of it (R848) */} disabled={!b.up || !!a.over} onClick={() => at(i)} aria-label={`Theirs, against ${laneName(a, i)}: ${[does(i) || 'standing', how(i)].filter(Boolean).join(', ')}. Heart ${Math.round(b.nerve)}`}>
          <span class="fg-tag up">{b.up ? <><i class="fg-heart"><i style={{ width: `${b.nerve}%` }} /></i><b class={`does ${open || sureField(a, i) ? 'sure' : ''}`}>{does(i)}</b>{how(i) && <em> {how(i)}</em>}</> : <b>broken</b>}</span></button>)}
        {a.mine.map((b, i) => <button class={`fg-at ours ${pick === i ? 'on' : ''}`} key={`m${i}`} data-lane={i} data-men={bands && b.up && bands[0].lanes[i] > 0 ? called(bands[0].who[i]).map(([t]) => t).join(', ') : undefined} data-first={pick === i ? true : undefined} style={hit(i, false)} disabled={!!a.over} aria-pressed={pick === i} onClick={() => pressed(i, pick, given.length, setPick, sound)} aria-label={`${cap(laneName(a, i))}${b.who ? `, under ${b.who}` : ''}: heart ${Math.round(b.nerve)}, ${state(i) || 'steady'}`}>
          <span class="fg-tag"><i class="fg-heart"><i style={{ width: `${b.nerve}%` }} /></i><b>{names[i]}</b><Mark sum={sum} at={i} />{state(i) && <em> {state(i)}</em>}{b.who && !tall && <small>{b.who}</small>}{bands && b.up && bands[0].lanes[i] > 0 && <small class="fg-bands">{tall ? `${bands[0].lanes[i]} ${bands[0].lanes[i] === 1 ? 'band' : 'bands'}` : shortly(bands[0].who[i]).map(([t, old]) => (old ? <em>{t}</em> : t))}</small>}</span></button>)}
        {a.prize && !a.over && <span class={`fg-tag fg-prize ${a.prize.k === 'camp' ? 'above' : ''}`} /* it stands over the men of its own part, and used to swallow the press (R789b) */ onClick={() => at(a.prize!.lane)} data-tip={PRIZE[a.prize.k][1]} style={place(...prizeAt(p, a.prize), p.W, p.H)}><b>{PRIZE[a.prize.k][0]}</b></span>}
        {great && !show.now && <p class="fg-great" aria-live="polite" key={`g${a.turn}`} style={place(p.core[0] + p.core[2] / 2, p.my - (p.my - p.fy) * 0.46, p.W, p.H)}>{said}</p>}
        <Ink open={!!army && a.mine.length === 5} p={p} up={(i) => a.mine[i].up} over={!!a.over} grabs={grabsOn(p, a, home)} read={(from, line) => (army ? readMove(p, a, from, line, may) : undefined) ?? readLine(p, a, from, line, ways, !few && !own?.after && !own?.one && !own?.horn)} plans={plans} busy={!!show.now} high={!!a.prize} mid={(Math.min(...a.mine.map((_b, i) => y(i, false))) + Math.max(...a.foe.map((_b, i) => y(i, true)))) / 2} first={great || a.turn > 1 || few || own?.one || own?.after || (a.small && a.keen) ? '' : army && may ? 'Drag from your men, or draw across them all' : 'Drag from your men to draw an order'} start={(i) => { show.skip(); setPick(i); }} drawn={draw}
          words={(o: Order) => { const c = costOf(a, given, o).you; return <>{verb(o)}{c && <small> {c}</small>}</>; }} then={(o, r) => r.then.map((s, i) => <span key={i}>, then {low(verb({ lane: o.lane, act: s.act, ...(s.to === undefined ? {} : { to: s.to }) }))}</span>)} />
      </Board>
      <div class="fg-foot">
        <p class="fg-line" aria-live="polite">{a.over && !own?.after && !a.post && <b class="fg-won">{a.over === 'won' ? 'Victory.' : 'Defeat.'} </b>}{a.over ? own?.end ?? `${says.length && !/run|broken/.test(fieldEnd(a)) ? `${says[says.length - 1]}. ` : ''}${fieldEnd(a)}` : first ? a.post ? way : a.fate === 'lost' ? 'This day cannot be won. Bring your men off alive.' : <>{own?.one || a.mark || a.prize || a.rule ? '' : <b class="fg-goal">{goalOf(a)} </b>}{`${temperLine(a.mind, him)} ${way}`.trim()}</> : great ? '' : said ?? (says.length ? `${says.slice(0, 2).join('. ')}.` : stands)}{a.over && whyLine(a.mind) && <small class="fg-why"> {whyLine(a.mind)}</small>}{moved && !a.over && <small class="fg-reads"> {moved}</small>}{!a.over && <SumLine sum={sum} went={went} names={a.mine.map((_b, i) => laneName(a, i))} verb={own?.verb && ((act, at) => own.verb!(act as Order['act'], at))} />}</p>
        <div class="fg-verbs" role="group" aria-label={`Orders for ${laneName(a, pick)}`}>
          <TipLine on={!!tips && !a.over && !own?.one} tip={tip} say={tip ? verbOf(a, { lane: tip.at, act: tip.act, to: tip.to } as Order) : ''} place={fieldAt(a, tip)} horn="Sound the trumpet" />
          {own?.note && !a.over && <Notes own={own} />}{a.over && own?.after?.note}
          {list && may && <><div class="fg-whom"><b>The whole line</b><small> {costs(a) > 1 ? 'all your orders, every turn that it lasts' : 'one order, every turn that it lasts'}</small></div>{FIGURES.map((k, i) => { const o: Order = { lane: -1, act: 'move', fig: k }, on = given.some((x) => same(x, o)); return <button class={`fg-verb fg-fig ${on ? 'on' : ''}`} key={k} data-fig={k} aria-pressed={on} onClick={() => give(o)}><Shape k={k} /><span class="v"><kbd class="key">{i + 1}</kbd>{NAMES[k]}</span><span class="n">{LOOKS[k]}</span></button>; })}<button class="fg-line-all" onClick={() => setList(false)}><kbd class="key">M</kbd>Back to single orders</button></>}
          {!a.over && !(list && may) && <Whom name={cap(laneName(a, pick))} did={open ? '' : sawField(a, pick)} means={open ? '' : meansField(a, pick)} lied={lied} ask={<SignAsk k="field" sign={veiled(a, pick) ? undefined : a.mind?.sign[pick]} here={/elephants/.test(meansField(a, pick)) ? meansField(a, pick) : undefined} />} none={can.length ? undefined : own?.none?.(pick) ?? 'Nobody is left there, and there is no reserve.'} />}
          {!a.over && !(list && may) && <Orders slots={slots} can={can} tip={(o) => marks(tip, o)} on={(o) => given.some((x) => same(x, o))} give={give} say={(o) => { const c = costOf(a, given, o), said = own?.cost?.(o.act, o.lane); return { v: own?.verb?.(o.act, o.lane) ?? verbOf(a, o), n: said ?? c.them, you: said ? undefined : c.you }; }}
            down={down && a.mine[pick].up && a.foe[pick].up && !own?.apart?.(pick) ? { v: 'Down into the line', n: downs === undefined ? <>it costs an order, <i>once a day</i></> : <>fight there, <i>{downs} left</i></>, go: () => down(pick) } : undefined} />}
          {may && !list && <button class="fg-line-all" data-army="list" onClick={() => setList(true)}>{begun ? <Shape k={begun.fig!} /> : null}<kbd class="key">M</kbd>{begun ? NAMES[begun.fig!] : 'Move the whole line'}</button>}
          {a.man && !a.over && <button class="fg-line-all" data-army="back" aria-pressed={given.some((x) => same(x, back))} onClick={() => give(back)}><Shape k={a.man.k} /><span>{NAMES[a.man.k]}{goes(a) && <em>, {goes(a)}</em>}</span><u>{given.some((x) => same(x, back)) ? 'It is called back' : 'Call it back'}</u></button>}
        </div>
        <div class="fg-go">
          <button class="btn primary fg-trumpet" onClick={sound}>{a.over ? own?.after?.next ?? 'See what it cost' : own?.horn ?? 'Sound the trumpet'}</button>
          {!a.over && !own?.one && !own?.horn && <Counsel k="field" x={a} set={(l) => { order(l); setUndone(undefined); const o = l.find((q) => q.lane >= 0); if (o) setPick(o.lane); }} say={(o) => spoken(a, verb(o), o)} />}
          {!a.over && <span class="fg-left">{undone && <b class="fg-undone">Taken back: {undone}. </b>}{left > 0 ? `${left} order${left > 1 ? 's' : ''} left` : <>No orders left{given.length > 0 && <span class="fg-next">. One more undoes {own?.verb?.(given[0].act, given[0].lane) ?? verbOf(a, given[0])}{given[0].lane >= 0 && `, ${laneName(a, given[0].lane)}`}</span>}</>}{plans.length > 0 && !show.now && <span class="fg-then"> Next turn: {verbOf(a, { lane: plans[0].lane, ...plans[0].steps[0] } as Order).toLowerCase()}, {laneName(a, plans[0].lane)}</span>}</span>}
        </div>
      </div>
    </div>
  );
}

export const DEED: Record<Deed, (o: Ordo) => string> = {
  shield: () => 'Shield up', shove: () => 'Shove them back', left: (o) => `Cover ${o.left.name}`, right: (o) => `Cover ${o.right.name}`, foe0: () => 'Strike', foe1: () => 'Strike', foe2: () => 'Strike',
  gap: (o) => (o.wall ? o.war?.open === 'gate' ? 'In at the gate' : o.war?.open ? 'Over the stones' : 'Over the wall' : o.war?.deck ? 'Over their rail' : 'Into the gap'), standard: () => 'Take up the standard', drag: (o) => `Drag ${o.left.hp <= 0 ? o.left.name : o.right.name} out`, lead: () => 'Lead them in', back: () => 'Fall back',
};
/** a man is called by what can be seen of him: the big one is drawn so, the others are known by where they stand (R744) */
export const STANDING = ['the far one', 'the middle one', 'the near one'];
const KIND_TIP = { plain: undefined, brute: 'He takes two blows, and shields hardly stop him.', feint: 'When he opens his guard it may be a trick.', wolf: 'He goes for whoever is hurt, and is easier to hit while he does.' } as const;
const RIVAL: Record<RivalKind, [string, string]> = { champion: ['the champion', 'Three blows, fewer when he is open. Kill him, and they all see it.'], bearer: ['the bearer', 'Two blows, and their standard is yours.'], captain: ['their captain', 'Two blows, and nobody gives them orders.'], lancer: ['the lancer', 'Three blows, and he hits hard.'], elephant: ['the elephant', 'It cannot be pushed. Three blows turn it on its own men.'] };
/** what he did, in so many words, before what came of it (R881) */
const DID = (o: Ordo, d: Deed): string => (d.startsWith('foe') ? `You strike at ${STANDING[Number(d[3])]}.` : d === 'shield' ? 'You keep behind your shield.' : d === 'left' || d === 'right' ? `You cover ${o[d].name}.` : d === 'gap' ? 'You go for the gap.' : d === 'lead' ? 'You lead them in.' : '');
const DOING = (o: Ordo, d: Deed): string => (d.startsWith('foe') ? 'You strike' : d === 'shield' ? 'You, shield up' : d === 'left' || d === 'right' ? `You cover ${o[d].name}` : d === 'drag' ? `You drag ${o.left.hp <= 0 ? o.left.name : o.right.name}` : d === 'shove' ? 'You shove' : d === 'standard' ? 'You take the standard' : d === 'back' ? 'You fall back' : 'You go in');
const HOLDS = 1100;
/** how many wounds he can still take, over his head (R884): of those he had when he was whole */
const Life = ({ n, of, foe }: { n: number; of: number; foe?: boolean }) => <u class={`fg-life ${foe ? 'foe' : ''}`}>{Array.from({ length: of }, (_, i) => <s key={i} class={i < n ? 'has' : ''} />)}</u>;
const lives = (f: Ordo['foes'][number]): number => (f.rival ? RIVAL_HP[f.rival] : 2);
export const AIM = { hold: 'give no ground', break: 'break them, or end two steps on', home: 'no man of yours falls' } as const;
/** What can be done in the rank, each on its own key (R744); and on a phone each on its own spot, from the bottom up: what comes seldom stands on top, and moves nothing. */
const DEEDS: Deed[] = ['shield', 'shove', 'left', 'right', 'foe0', 'foe1', 'foe2', 'gap', 'standard', 'drag', 'lead', 'back'];
const UNDER: Deed[][] = [['gap', 'lead'], ['standard', 'drag'], ['foe0', 'foe1'], ['foe2', 'shove'], ['left', 'right'], ['shield', 'back']];
function where(o: Ordo, d: Deed): [number, number] {
  const low = (q: { x: number; y: number; k: number }, dy = 0): [number, number] => [q.x, q.y - 40 * q.k + dy];
  switch (d) {
    case 'shield': { const q = spot(o, 'me'); return [q.x + 14, q.y + 34]; }
    case 'left': case 'right': { const q = spot(o, d); return [q.x - 48 * q.k, q.y - 46 * q.k]; }
    case 'foe0': case 'foe1': case 'foe2': { const q = spot(o, Number(d[3])); return [q.x + 50 * q.k, q.y - 46 * q.k]; }
    case 'gap': { const i = o.foes.findIndex((f) => f.hp <= 0), q = spot(o, i < 0 ? 1 : i); return low(q, 6); }
    case 'standard': return [STANDARD_AT.x + 10, STANDARD_AT.y - 164];
    case 'drag': return low(spot(o, o.left.hp <= 0 ? 'left' : 'right'), 20);
    case 'shove': { const q = spot(o, 'me'); return [q.x + 14, q.y + 76]; }
    case 'lead': return [800 + o.line * 16, 214];
    default: return [560, 598];
  }
}
export function Rank({ o, v, send, done, stay, day, after, tip, open = told() }: { /** Practice: one good deed now, in words, and why */ tip?: { act: Deed; say: string; line: string }; o: Ordo; /** practice: what stands in the foot when it is over, and on the button */ after?: OwnWords['after']; /** whom they will strike is shown (settings, and the first battle of the first war) */ open?: boolean; v?: StageView; send: (d: Deed) => void; done: () => void; /** Conquest: he may stand there again when the second line is called */ stay?: () => void; /** how the part of the line where he stands is doing, his heart and theirs */ day?: [string, number, number] }) {
  const [, turn] = useState(0), tall = useTall('(max-aspect-ratio: 1/1), (max-height: 520px)'), box = useRef<HTMLDivElement>(null); // on a narrow screen, or a low one, what can be done stands under the picture
  const back = useMemo(() => (v ? rankBack(v, 'rk', o.war?.deck ? 'deck' : o.war?.open) : ''), [o]);
  const list = o.over ? [] : deeds(o); useBed('rank', 'romans', gone(o));
  const keys = o.over ? [] : DEEDS.slice(0, 9).map((d) => (list.includes(d) ? d : undefined));
  /** for a moment the picture holds what he did, before it shows how they stand now */
  const [beat, setBeat] = useState<{ was: Ordo; now: Doing }>(), wait = useRef<ReturnType<typeof setTimeout>>(undefined), did = useRef<{ o: Ordo; t: string }>(undefined); useEffect(() => () => clearTimeout(wait.current), []); useEffect(() => { clearTimeout(wait.current); setBeat(undefined); }, [o]);
  const act = (d: Deed) => { if (o.over) return; const was = JSON.parse(JSON.stringify(o)) as Ordo, n0 = Number(d[3]); did.current = { o, t: DID(o, d) }; send(d); const blows = o.blows; for (const i of o.felled ?? []) was.foes[i].hp = 0; /* who was killed lies there at once */ setBeat({ was, now: { d, ok: d.startsWith('foe') ? blows.some((b) => b.on === n0 && b.hit) : true, blows } }); clearTimeout(wait.current); wait.current = setTimeout(() => setBeat(undefined), HOLDS); play(o.over ? (o.over === 'dead' ? 'death' : 'battle') : o.blows.some((b) => b.on === 'me' && b.hit) ? 'bad' : 'click'); turn((n) => n + 1); };
  const ref = useRef({ act, list: keys, done }); ref.current = { act, list: keys, done };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.repeat || covered(box.current)) return;
      const c = ref.current, d = /^[1-9]$/.test(e.key) ? c.list[Number(e.key) - 1] : undefined;
      if (d) { e.preventDefault(); c.act(d); } else if (e.key === 'Enter' && o.over && !(e.target as HTMLElement | null)?.closest?.('button')) { e.preventDefault(); c.done(); }
    };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [o]);
  if (!v) return null;
  const art = <><div class="fg-back" style={{ '--far': `${farShift(o.tide + (o.turn - 1) * o.tide * 0.12)}px` }} dangerouslySetInnerHTML={{ __html: back }} /><div class="fg-front" key={`${o.turn}${o.over ?? ''}${beat ? beat.now.d : ''}`} dangerouslySetInnerHTML={{ __html: beat ? rankFront(v, beat.was, 'rk', open, beat.now) : rankFront(v, o, 'rk', open) }} /></>;
  const button = (d: Deed) => { const k = DEEDS.indexOf(d);
    const p = chanceOf(o, d), h = hurtOf(o, d, open), x = deathOf(o, d, open), foe = d.startsWith('foe'), i = Number(d[3]), bare = foe && o.foes[i].look === 'open';
    const f = foe ? o.foes[i] : undefined, step = givesStep(o, d);
    const name = f ? `Strike ${f.rival ? o.rival?.name ?? RIVAL[f.rival][0] : f.kind === 'brute' && o.foes.filter((x) => x.hp > 0 && x.kind === 'brute' && !x.rival).length === 1 ? 'the big one' : STANDING[i]}` : DEED[d](o), state = f && bare ? f.lure === 1 ? 'a trick' : f.lure ? 'open, or a trick' : 'he is open' : '';
    return (
      <button class={`${tall ? 'fg-verb' : `fg-deed at-${foe ? 'foe' : d}`} ${tip?.act === d && !beat ? 'tip' : ''}`} key={d} data-first={d === 'shield' ? true : undefined} style={tall ? undefined : place(...where(o, d), RANK.W, RANK.H)} data-act={d} data-tip={f?.rival ? RIVAL[f.rival][1] : f?.kind && KIND_TIP[f.kind]} onClick={() => act(d)}>
        <span class="v">{k < 9 && <kbd class="key">{k + 1}</kbd>}{name}{state && !tall && `: ${state}`}{p < 1 && <b> {pct(p)}</b>}</span>
        {d === 'back' && day && midTurn(o) && <span class="n">it has cost you an order</span>}
        {d !== 'back' && <span class="n">{state && tall && `${state}; `}{h < 0.005 ? 'nobody strikes at you' : `you are hit ${pct(h)}`}{x >= 0.005 ? `, killed ${pct(x)}` : ''}{step ? `; the line gives ${step >= 1 ? 'a step' : pct(step)}` : ''}</span>}
      </button>);
  };
  const health = Math.max(0, Math.round(o.health - o.hurt));
  /** who is who: he is called You, and the two beside him by their names; and while it is done, what he does and how it goes with each */
  const shown = beat?.was ?? o, went = (on: 'me' | 'left' | 'right'): string => { const l = (beat?.now.blows ?? []).filter((b) => b.on === on); return l.some((b) => b.hit) ? (on !== 'me' && o[on].name === shown[on].name && o[on].hp <= 0 ? 'down' : 'hit') : l.length ? 'blow stopped' : ''; };
  const names = <>{(['left', 'right', 'me'] as const).filter((k) => k === 'me' ? o.over !== 'dead' || beat : shown[k].hp > 0 && beat?.now.d !== k).map((k) => { const q0 = spot(shown, k), st = k === 'me' && beat ? POSE(beat.was, beat.now.d) : undefined, /* it goes with him, and with his head */ q = st ? { k: q0.k, x: st.x + st.lean * 2 * q0.k, y: st.y } : q0, on = went(k); return <b key={k} class={`fg-who ${k === 'me' ? 'you' : ''}`} style={place(q.x - (k === 'me' ? 0 : 6) * q.k, q.y - 126 * q.k, RANK.W, RANK.H)}>{k === 'me' ? (beat ? DOING(beat.was, beat.now.d) : 'You') : shown[k].name}{on && <i class={on === 'hit' || on === 'down' ? 'bad' : ''}>{on === 'hit' && k === 'me' ? 'and are hit' : on}</i>}{k === 'me' ? <u class="fg-life" aria-label={`Your health: ${health} of 100`}><s style={{ width: `${health}%` }} /></u> : <Life n={beat && o[k].name === shown[k].name ? o[k].hp : shown[k].hp} of={2} />}</b>; })}
    {shown.foes.map((f, i) => { const gone = beat && o.felled?.includes(i); if (gone || f.hp <= 0 || o.over === 'broke' && !beat) return null; const q = spot(shown, i), tall1 = f.rival === 'elephant' ? 1.5 : f.rival ? 1.2 : f.kind === 'brute' ? 1.17 : 1, hurt = beat?.now.blows.some((b) => b.on === i && b.hit), n = hurt && o.foes[i].hp > 0 && o.foes[i].hp < f.hp ? o.foes[i].hp : f.hp; return <b key={`f${i}`} class="fg-who them" aria-label={`${STANDING[i]}: ${n} of ${lives(f)} wounds left`} style={place(q.x + (f.rival === 'elephant' ? 62 : f.look === 'raise' ? -14 : f.look === 'open' ? 20 : 0) * q.k, q.y - 122 * q.k * tall1, RANK.W, RANK.H)}><Life n={n} of={lives(f)} foe /></b>; })}
    {beat && !beat.now.d.startsWith('foe') && o.felled?.map((i) => { const q = spot(beat.was, i); return <b class="fg-who" key={`k${i}`} style={place(q.x + 24, q.y - 40 * q.k, RANK.W, RANK.H)}><i class="good">killed</i></b>; })}
    {beat?.now.d.startsWith('foe') && (() => { const i = Number(beat.now.d[3]), dead = o.felled?.includes(i), q = spot(beat.was, i); return <b class="fg-who" style={place(q.x + 24, q.y - (dead ? 40 : 66) * q.k, RANK.W, RANK.H)}><i class={beat.now.ok ? 'good' : ''}>{dead ? 'you killed him' : beat.now.ok ? 'you wounded him' : 'into his shield'}</i></b>; })()}</>;
  return (
    <div class="fg-play fg-rank" ref={box} data-beat={beat ? 'yes' : undefined}>
      <Board w={RANK.W} h={RANK.H} core={RANK.core} art={art} label="Your place in the line">
        {names}{!tall && list.map(button)}
      </Board>
      <div class="fg-foot">
        <p class="fg-line" aria-live="polite">{did.current?.o === o && did.current.t ? `${did.current.t} ` : ''}{o.says.length ? lastOf(o.says.slice(-3), tall ? 96 : 124) : o.turn > 1 ? 'Nobody is hit.' : `You are the one in the red ring. Each turn you do one thing. ${open ? 'The red marks show whom they are about to strike.' : 'A dotted line goes to each man he may strike.'}`}{o.press && !o.over ? <b> {o.says.some((x) => x.startsWith('They lean on the rank')) ? 'They lean on it again.' : 'They lean on the rank.'}</b> : null}{tip && !o.over && !beat && <span class="fg-tip" role="status"><b>Do this now: {tip.say}.</b> {tip.line}.</span>}</p>
        {tall && !o.over && <div class="fg-verbs" role="group" aria-label="What you can do">{UNDER.map((l) => (o.war || l.some((d) => list.includes(d)) || l.includes('back')) && l.map((d) => (list.includes(d) ? button(d) : <span class="fg-gap" key={d} aria-hidden="true" />)))}</div>}
        <div class="fg-me">
          {o.aim && !o.war && <span>Your task <b class={o.over ? (aimMet(o) ? '' : 'bad') : ''}>{AIM[o.aim]}{o.over ? (aimMet(o) ? ': done' : ': not done') : ''}</b></span>}
          {(['left', 'right'] as const).map((k) => o[k].gift && o[k].hp > 0 && <span key={k}>{cap(k)} <b>{o[k].name}</b> {GIFT[o[k].gift!].line}</span>)}
          <span>Health <b class={health < 35 ? 'bad' : ''}>{health}</b></span><span>Shield <b>{['gone', 'split', 'cracked', 'whole'][o.shield]}</b></span><span>Breath <b class={o.breath ? '' : 'bad'}>{['none', 'short', 'good', 'full'][o.breath]}</b></span>
          <span>Killed <b>{o.kills}</b></span>{o.saved > 0 && <span>Saved <b>{o.saved}</b></span>}
          {day && <span>{day[0]} <b class={day[1] < day[2] ? 'bad' : ''}>{Math.round(day[1])}</b>, theirs <b>{Math.round(day[2])}</b></span>}
          <span>The line <b>{o.line > 0 ? `${o.line} forward` : o.line < 0 ? `${-o.line} back` : 'where it stood'}</b></span>
        </div>
        {o.over && after?.note}
        <div class="fg-go">{o.over ? <><button class="btn primary fg-trumpet" data-first onClick={done}>{stay ? 'Back to your horse' : after?.next ?? 'See what came of it'}</button>{stay && <button class="linkish fg-stay" onClick={stay}>Stay in the line</button>}</> : null}</div>
      </div>
    </div>
  );
}

/** The choice of ground: the same field, empty. */
function Grounds({ s, pick }: { s: GameState; pick: (g?: Ground) => void }) {
  const list = groundsNow(s), p = planOf(5, false), view = stageView(s, s.pending[0])?.look;
  const LAND = { plain: ['open', 'open', 'open', 'open', 'open'], hills: ['open', 'rise', 'open', 'crag', 'open'], river: ['ford', 'ford', 'ford', 'ford', 'wood'], forest: ['wood', 'wood', 'open', 'wood', 'wood'] } as const;
  useEffect(() => { const key = (e: KeyboardEvent) => { const g = /^[1-9]$/.test(e.key) && !typing(e) && document.querySelectorAll('.modal').length < 2 ? list[Number(e.key) - 1] : undefined; if (g) { e.preventDefault(); pick(g.id); } }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, []);
  return (
    <div class="fg-grounds"><p class="fg-line">Where will you meet them?</p><div class="fg-lands">
      {list.map((g, i) => <button class="fg-land" key={g.id} data-first={i === 0 ? true : undefined} onClick={() => pick(g.id)}>
        <svg viewBox={`${p.core[0]} 60 ${p.core[2]} 560`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: fieldLand(p, LAND[g.id], sceneOf({ ground: g.id, foe: view?.foe ?? 'tribes', year: s.year, ...(view?.winter ? { winter: true } : {}), ...(view?.dry ? { dry: true } : {}) })).back }} />
        <span class="v"><kbd class="key">{i + 1}</kbd>{g.name}</span><span class="n">your chance {pct(g.p)}</span></button>)}
    </div></div>
  );
}

/** the scene of the ground is only the beginning of the battle now */
const titled = (t: string): string => t.replace(/: (?:the Ground|the Deployment|the Line)$/i, '');
const factsOf = (e: PugnaEnd): Fact[] => e.counts.map((c) => ({ label: c.label, value: c.value, cls: c.up === undefined ? undefined : c.up ? 'up' as const : 'down' as const }));
const WORD = { won: 'Victory', lost: 'Defeat', over: 'It is over' } as const;
/** what came of it in one line, for a small fight that is not worth a window */
export function inOneLine(e: PugnaEnd): string {
  const f = factsOf(e).map((x) => `${x.label}${x.value ? ` ${x.value}` : ''}`);
  return `${e.head ?? (e.won === 'won' ? 'Won' : e.won === 'lost' ? 'Lost' : 'Settled')}${f.length ? `: ${f.slice(0, 5).join(', ')}` : ''}.`;
}
export function FieldWindow({ s }: { s: GameState }) {
  const end = store.fieldEnd, pe = end ? undefined : s.pending[0], kind = pe && battleKind(s, pe), sort: BattleKind | undefined = kind && (kind === 'legions' || kind === 'cohorts' || kind === 'post' ? 'field' : kind === 'single' ? 'ranks' : kind), quick = !!pe && (foregone(s) || (!!sort && !plays(sort) && !store.sample && !pugnaNow(s)));
  const settle = (line: boolean) => { const e = store.toldHere(s, () => settlePugna(s)); if (e) { if (line) store.afterwards(rulerWords(s, e.title), inOneLine(e)); else { store.fieldEnd = { ...e, game: s }; play(e.won === 'lost' ? 'defeat' : 'victory'); } } store.commit(); };
  useEffect(() => { if (quick) settle(foregone(s)); }, [pe]);
  const ask = pe && !quick && groundsNow(s).length > 1, g = pe && !quick && !ask ? beginPugna(s) : undefined;
  useEffect(() => { if (pe && !quick) play('battle'); }, [pe]);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { top.current?.closest<HTMLElement>('.modal')?.focus({ preventScroll: true }); }, [pe, !!end]);
  const leave = () => { store.fieldEnd = undefined; if (store.sample) store.setGame(undefined); else store.emit(); };
  useEffect(() => { if (!end) return; const key = (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.repeat && !(e.target as HTMLElement | null)?.closest?.('button') && document.querySelectorAll('.modal').length < 2) { e.preventDefault(); leave(); } }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key); }, [end]);
  if (quick || (!end && !pe)) return null;
  if (end) {
    return <Modal size="stage"><div class={`${end.cls ?? 'fg'} fg-over`} ref={top} data-end={end.won}>{end.art && <div class="fg-last" aria-hidden="true" dangerouslySetInnerHTML={{ __html: end.art }} />}<h2>{end.head ?? WORD[end.won]}</h2><p class="fg-title">{titled(rulerWords(s, end.title))}</p>{end.told && <p class="fg-told">{rulerWords(s, end.told)}</p>}<div class="fg-facts"><Facts facts={factsOf(end)} /></div><button class="btn primary" data-first onClick={leave}>{store.sample ? 'Back to the title' : 'Continue'}</button>{store.sample && <button class="btn" onClick={() => trySample(store.sample!)}>Once more</button>}</div></Modal>;
  }
  /** the field as it was left stays over what it cost */
  const done = () => { const art = [...(top.current?.querySelectorAll('.fg-svg, .fg-back svg, .fg-front svg') ?? [])].map((x) => x.outerHTML).join(''), cls = top.current?.className, e = store.toldHere(s, () => endPugna(s)); if (e) store.fieldEnd = { ...e, game: s, art, cls }; store.commit(); };
  /** how the day went, turn by turn, as Practice and Conquest tell it (R880); it is not kept with the save */
  const tell = useRef<{ key: string; f: Teller; turn: number; p: number }>({ key: '', f: {}, turn: 0, p: 0 }).current, day = g ? `${g.ev}${g.on}` : ''; if (tell.key !== day) { tell.key = day; tell.f = {}; tell.turn = 0; }
  const fought = g && !g.post && g.kind !== 'post' ? g.a ?? g.b ?? g.n : undefined;
  const chance = (): number => { const x = fought!; if (x.over) return x.over === 'won' ? 1 : 0; if (trying()) return restOdds(s) ?? g!.p ?? 0.5; if (tell.turn !== x.turn) { tell.turn = x.turn; tell.p = restOdds(s) ?? g!.p ?? 0.5; } return tell.p; };
  const told1 = fought && !(fought as Acies).fate ? { odds: chance(), went: wentNow(tell.f, fought), moved: movedNow(tell.f, fought) } : {};
  const a = g?.a, o = g?.o, turn = a ?? o ?? g?.b ?? g?.n ?? g?.d, look = stageView(s, pe!), rest = g && !pugnaOver(g) ? restOdds(s) : undefined;
  return (
    <Modal size="stage">
      <div class={`fg fg-on-${g?.look.ground ?? 'plain'} foe-${g?.look.foe ?? look?.look.foe ?? 'tribes'} ${look?.look.winter ? 'fg-winter' : ''} ${look?.look.dry || look?.look.ground === 'desert' ? 'fg-dry' : ''}`} ref={top}>
        <div class="fg-head">
          <h2>{titled(rulerWords(s, EVENTS[pe!.eventId].title(s, pe!.ctx)))}</h2><span class="fg-place">{look?.place}</span>
          {turn && <span class="fg-turns" aria-label={`${g?.b ? 'Round' : 'Turn'} ${turn.turn} of ${turn.of}`}>{Array.from({ length: turn.of }, (_, i) => <i class={i + 1 < turn.turn ? 'past' : i + 1 === turn.turn ? 'on' : ''} key={i} />)}<span>{g && pugnaOver(g) ? '' : turn.turn === turn.of ? `last ${g?.b ? 'round' : 'turn'}` : `${g?.b ? 'round' : 'turn'} ${turn.turn} of ${turn.of}`}</span></span>}
          {!(g && pugnaOver(g)) && <button class="linkish fg-quick" onClick={() => { if (g?.kind === 'post' && !begunPost(g)) { leavePost(s); store.commit(); } else settle(false); }}>{g && (g.post || g.kind === 'post') && begunPost(g) ? 'Leave the rest' : g?.kind === 'post' ? 'Go back to the answers' : rest === undefined ? (begunPugna(s) ? 'Leave the rest' : 'Settle it quickly') : `Settle it, ${pct(rest)}`}</button>}
        </div>
        {ask ? <Grounds s={s} pick={(q) => { beginPugna(s, q); store.commit(); }} /> : g?.a ? <Field key={g.ev + g.on} a={g.a} look={g.look} own={ownPost(g)} {...told1} send={(l) => { if (fought) playField(tell.f, s, g.a!, l, chance, () => orderPugna(s, l)); else orderPugna(s, l); store.commit(); }} done={done} /> : g?.d ? <Duel d={g.d} v={look!} send={(m) => { singlePugna(s, m); store.commit(); }} end={<button class="btn primary" data-first onClick={done}>What it came to</button>} /> : g?.n ? <Sea n={g.n} {...told1} turn={(q) => { playSea(tell.f, s, g.n!, q, chance, () => signalPugna(s, q)); store.commit(); }} done={done} /> : g?.b ? <Siege o={g.b} look={g.look} {...told1} turn={(m) => { playWall(tell.f, s, g.b!, m, chance, () => movePugna(s, m)); store.commit(); }} done={done} /> : g?.o ? <Rank o={g.o} v={look && withMe(s, g.kind === 'post' ? { ...look, look: { ...look.look, ground: g.look.ground } } : look)} send={(d) => { deedPugna(s, d); store.commit(); }} done={done} /> : null}
      </div>
    </Modal>
  );
}
