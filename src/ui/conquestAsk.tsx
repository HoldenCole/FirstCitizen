// "What is this?" (R733): every number and picture of Conquest can be asked. Rest the pointer on it, press it long, or press ? (Y
// on a controller, or the sign at the head of the page) and then point: the answer says what it is and what it is made of. A
// chance is answered with a balance: what speaks for you in one pan, what speaks for him in the other, each drawn as large as its
// share, which is the code's own (engine/conquest/why.ts). The answers hang on the parts of the screens by their names, so that
// the screens need not know of them.
import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'preact/hooks';
import * as Field from '../engine/acies';
import * as Sea from '../engine/navalia';
import type { Obsidio } from '../engine/obsidio';
import { chanceNow, evenly, seatOf, toWin, type Buy } from '../engine/conquest/rules';
import { whyAt, whyBuy, whyFight, whyPlan, whyWoo, type Reason, type Why } from '../engine/conquest/why';
import { seatCounts } from '../engine/conquest/ownFirsts';
import { showsNext } from '../engine/conquest/first';
import { reachOf } from '../engine/conquest/read';
import { goodFor, reasonOf } from '../engine/signa';
import { meansField, meansSea, meansWall } from './foeSigns';
import { slotOf } from './orderSlots';
import { lay, standing } from './handPlace';
import { seenAt } from '../engine/conquest/sight';
import { twistOf } from '../engine/conquest/twists';
import { held, income, near, other, placeOf, upkeep, worthOf, type Army, type Conquest, type Fight } from '../engine/conquest/state';
import { chiefArt, manArt, townArt } from './conquestArt';
import { pct, surname, TRICKS } from './conquestKit';
import { typing } from './keys';
import { DOES, isFigure } from './lineMoves';
import { PracticePage } from './practice';
import type { Subject } from '../engine/conquest/drill';
import './conquestLearn.css';

export interface Answer { head: string; /** a second line, if there is something to add */ more?: string; why?: Why }
interface Of { /** in a lesson: there is no door to the lessons */ plain?: true; c: Conquest; a?: Army; aim?: string; f?: Fight; /** a great battle has no war round it: the chance, as its page has it */ now?: number; /** another page than a war's has answers of its own (ui/orbisAsk.ts) */ own?: Table }
export type Table = [string, (el: HTMLElement, o: Of) => Answer | undefined][];
const up = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);
const bands = (n: number): string => `${n} ${n === 1 ? 'band' : 'bands'}`, r = Math.round;
const oddsLine = (w: Why, at: string): string => { const x = w.l[0]; return !x || Math.abs(x.pts) < 1 ? `${at}: nothing tips it either way` : `${at}: ${NAME[x.what]} ${['ranks', 'lands', 'ships', 'crews', 'light', 'beasts', 'proved', 'fame', 'line'].includes(x.what) ? 'weigh' : 'weighs'} most, ${x.pts > 0 ? 'for you' : 'for them'}`; };

const place = (o: Of, k: string): Answer => { const x = placeSays(o, k), { c } = o, s = k === seatOf(c, other(c.me)), m = k === seatOf(c, c.me); const mine = s ? seatCounts(c, c.me) : undefined, his = m ? seatCounts(c, other(c.me)) : undefined; return mine && c.towns[k].owner !== c.me ? { ...x, more: mine === 'alone' ? 'The wreath is his seat: take it, and you win.' : `The wreath is his seat: with it and ${toWin(c)} places you win.` } : his === 'alone' ? { ...x, more: 'The wreath is your seat. Lose it, and the war is lost.' } : his ? { ...x, more: 'The wreath is your seat. Do not lose it.' } : x; };
const placeSays = (o: Of, k: string): Answer => {
  const { c, a } = o, p = placeOf(c, k), t = c.towns[k], he = seenAt(c, k), plan = c.plan.find((x) => x.to === k), w = a && a.at !== k && near(c, a.at).some((x) => x.to === k) ? whyAt(c, a, k) ?? (t.owner !== c.me && t.garr > 0 ? whyAt(c, { ...a, at: k }, k) : undefined) : a?.at === k && t.owner !== c.me ? whyAt(c, a, k) : undefined;
  if (w) return { head: oddsLine(w, he ? `Against ${surname(he.chief.name)}` : t.garr && p.rank !== 'open' ? 'Over its walls' : `Against ${p.folk ?? p.name}`), why: w };
  const q = plan && whyPlan(c, plan); if (q) return { head: oddsLine(q, `If ${surname(c.armies.find((x) => x.id === plan.army)!.chief.name)} comes`), why: q };
  return { head: `${p.name}: ${p.worth} silver every two turns to whoever holds it`, more: p.rank === 'open' ? 'No walls. It falls to whoever marches in.' : `${bands(t.garr)} on its walls. Each turn of hunger takes one.` };
};
const bodyWords = (b: Field.Body): string => `${b.tired >= 5 ? `Tired ${r(b.tired)}: it strikes ${r(b.tired / 2)}% weaker. ` : ''}${b.str < 96 ? `${r(b.str)} men in a hundred stand.` : 'Its ranks are full.'}`;
const nth = (el: Element, q: string): number => [...(el.closest('.fg-board')?.querySelectorAll(q) ?? [])].indexOf(el);
/** What each part of a screen answers, the finer parts first. */
/** the figures beside a siege, a fight at sea and the front rank, in the words that stand before them (R756: each its own, and none by default) */
export const FIGURES: readonly [RegExp, Answer][] = [
  [/army/, { head: '100 is a full army. Some are larger. At 35 they break', more: 'At no heart it goes home, however many are left.' }], [/heart/i, { head: 'At no heart the siege is over' }],
  [/corn/i, { head: 'When the corn is gone, hearts fall each turn' }], [/^You must go/, { head: 'After this you must march away, and the town holds' }], [/^Help comes/, { head: 'Hold until then, and the town is saved' }],
  [/^Wind/, { head: 'Fire flies with the wind, and burns you against it' }], [/hulls/, { head: 'Hulls, men and oars, each of 100', more: 'Few oars make them slow, and easy to ram.' }],
  [/Breath/, { head: 'Without breath you miss. Shield up brings it back' }], [/Shield/, { head: 'A split shield stops fewer blows' }], [/Health/, { head: 'Below 35 a wound may kill you' }],
  [/^The line/, { head: 'Two steps forward, and their line breaks' }], [/theirs/, { head: 'The heart of your men there, and of theirs' }],
];
/** what the words of a sign say that they would do: they were never told apart (R780). Two at the most, as they stand in the line. */
export const DOING: readonly [string, string][] = [
  ['come on', 'Come on: a steady push, and they tire a little'], ['charge', 'Charge: much harder, once, and it leaves them spent'],
  ['close in', 'Close in: from the sides, on whoever went too far forward'], ['draw you on', 'Draw you on: they fall back, and strike whoever follows'],
  ['ride round you', 'Ride round you: they leave your front, and come at your side'], ['send the elephants', 'The elephants shake whoever stands close; open ranks let them through'],
];
export const doing = (line: string): Answer | undefined => { const l = DOING.filter(([w]) => line.includes(w)).sort((a, b) => line.indexOf(a[0]) - line.indexOf(b[0])); return l.length ? { head: l[0][1], ...(l[1] ? { more: `${l[1][1]}.` } : {}) } : undefined; };
/** the leaf by a name, after a turn (ui/readMark.tsx) */
const leafSays = (e: Element): Answer => (e.classList.contains('good') ? { head: 'A green leaf: last turn your order there raised your chance' } : e.classList.contains('yet') ? { head: 'An empty leaf: last turn your order there changed little' } : { head: 'A red leaf: last turn your order there cost you' });
const figureSays = (k: string | undefined): Answer | undefined => (k && isFigure(k) ? { head: DOES[k][0], more: DOES[k][1] } : undefined);
const TABLE: Table = [
  ['.fg-fig', (e) => figureSays(e.dataset.fig)],
  ['.fg-line-all', (e, { f }) => (e.dataset.army === 'back' ? figureSays(f?.a?.man?.k) : { head: 'Every body does its part, turn after turn, for one order', more: 'Draw the shape across your men, or choose it here. They may see it.' })],
  ['.fg-mark', (e) => leafSays(e)],
  ['.fg-reads', () => ({ head: 'What moved your chance: your orders, luck, and what they did anyhow', more: 'The turn is played again, with your orders and without.' })],
  ['.fg-means', (e, { f }) => (f?.a ? doing(e.textContent ?? '') : undefined)],
  ['.fg-whom > small', (e) => (/dust/.test(e.textContent ?? '') ? { head: 'Dust: fresh men behind them, or only boys with branches' } : undefined)],
  ['.cq-odds', (_e, { c, f }) => { if (!f) return undefined; const w = whyFight(c, f.a || showsNext(c) ? f : evenly(c, f)); return { head: oddsLine(w, 'Your chance'), why: w }; }],
  ['.fg-quick:not([data-back])', (_e, { c, f, now }) => (c.two?.duel ? { head: 'One throw of the dice, if you both will', more: 'The number on it is your chance.' } : f ? { head: `The staff said ${pct(f.p)} before it began, and ${pct(now ?? chanceNow(c))} now`, more: (now ?? chanceNow(c)) >= 0.95 ? 'From the third turn on, such a day can be ended as won.' : 'Settle it, and that is the chance you take.' } : undefined)],
  ['.fg-turns', (_e, { f }) => ({ head: f?.kind === 'siege' ? (f.attack ? 'When the rounds are gone, you must march away' : 'Hold until the rounds are gone, and help is there') : 'It ends when half the bodies of a side have run. After the last turn the stronger line holds' })],
  ['.cq-threat', (_e, { c, a, aim }) => { const at = aim ?? a?.at, h = at ? reachOf(c, at) : undefined, p = c.plan.find((x) => x.to === at) ?? (at && h ? { army: h.id, to: at } : undefined), w = p && whyPlan(c, p); return w ? { head: oddsLine(w, 'If he comes'), why: w } : { head: 'Bread comes only through towns of yours that touch' }; }],
  ['.cq-buy', (e, { c, a }) => { const b = e.dataset.buy ? JSON.parse(e.dataset.buy) as Buy : undefined, x = b && a && whyBuy(c, a, b); return x && pct(x.to.p) !== pct(x.from.p) ? { head: `Against ${x.who}: ${pct(x.to.p)} with this, ${pct(x.from.p)} now`, why: x.to } : b?.what === 'band' ? { head: { foot: 'Foot is the middle of the line: two thirds of the weight', guard: 'Picked foot: a third better than the levy', horse: 'Horse is the wings: one third of the weight', light: 'One volley in each battle', beasts: 'One charge in each battle, and they may turn' }[b.kind] } : b?.what === 'ships' ? { head: 'Each ship more than his is 11 in a hundred at sea' } : undefined; }],
  ['.cq-date', (_e, { c }) => ({ head: twistOf(c)?.goal ? `${c.of - c.turn} turns are left` : `${c.of - c.turn} turns are left. After the last, more places wins` })],
  ['.cq-stands', (_e, { c }) => { const t = twistOf(c); return t && { head: t.say.replace(/\.$/, '') }; }],
  ['.cq-bar', (_e, { c }) => ({ head: `Your part, his, and the mark that you must reach: ${toWin(c)}` })],
  ['.cq-top .cq-count', (e, { c }) => { const he = other(c.me), i = [...e.parentElement!.querySelectorAll('.cq-count')].indexOf(e), own = twistOf(c)?.goal?.(c, c.me); return i === 0 && own ? { head: own, more: `You hold ${held(c, c.me).length} places, he holds ${held(c, he).length}.` } : i === 0 ? { head: `${toWin(c)} places win it, if ${placeOf(c, seatOf(c, he)).name} is one`, more: `You hold ${held(c, c.me).length}, he holds ${held(c, he).length}.` } : i === 1 ? { head: `Each turn 3, and half of what your ${held(c, c.me).length} towns are worth`, more: purse(c) } : { head: 'Whoever has more ships lands where he likes', more: 'The other must fight for each landing.' }; }],
  ['.cq-roster > span', () => undefined],
  ['.cq-men', () => ({ head: 'How many men in a hundred are left in this band' })],
  ['.fg-verb', (e, o) => {
    const t = e.textContent ?? '', { c, a, aim, f } = o, fa = f?.a, to = e.dataset.act, kind = fa ? 'field' : f?.kind === 'sea' ? 'sea' : 'siege';
    // an order: what its own button says it is good against, and why (engine/signa.ts); in the first battle, whose arrows are shown, what it will do
    if (to && f && !f.o && (fa || f.x)) {
      const lane = Number(document.querySelector('.fg-at.ours.on')?.getAttribute('data-lane') ?? -1), ord = fa && lane >= 0 && !fa.over ? Field.ordersFor(fa, lane).find((x) => slotOf(x) === e.dataset.slot) : undefined;
      if (fa && ord && showsNext(c) && !['ride', 'reserve', 'scout', 'own'].includes(to)) { const x = Field.clash(fa, [ord], fa.eye), y = Field.foresee(fa, [], ord), tire = r(x.tiredMine[lane]); return { head: `They lose ${y.foe} heart by it, and you lose ${y.mine}`, more: tire > 0 ? `It tires them by ${tire}.` : tire < 0 ? `They get back ${-tire} of their breath.` : undefined }; }
      const why = reasonOf(kind, to), said = goodFor(kind, to) ?? e.querySelector('.n')?.textContent ?? ''; return { head: up(said || why || ''), more: said && why ? `${why}.` : undefined };
    }
    if (f?.o) return { head: 'The number is the chance that it comes off' };
    if (/Win them over/.test(t) && aim) { const w = whyWoo(c); return { head: `${placeOf(c, aim).folk ?? 'They'}: anybody has 40 in a hundred, and then this`, why: w }; }
    if (/Give battle|March to its walls|Fight at sea/.test(t) && a && aim) return place(o, aim);
    if (/Storm the walls/.test(t) && a) { const w = whyAt(c, a, a.at, c.strat[c.me] === 'gate' ? ['gate'] : []); return w && { head: oddsLine(w, 'Over the wall'), why: w }; }
    if (/^Use /.test(t) && f) { const s = c.strat[c.me]; return s && { head: `${TRICKS[s][0]}: ${TRICKS[s][1]}` }; }
    if (/ettle it/.test(t) && c.two?.duel) return { head: 'One throw of the dice, if you both will', more: 'The number on it is your chance.' };
    if (/Settle it/.test(t) && f) return { head: `One throw of the dice, at ${pct(f.p)}` };
    if (/Fight it yourself/.test(t)) return { head: 'Fought well, a battle beats the odds of the staff' };
    if (/Fall back/.test(t)) return { head: 'You keep every man, and he has the ground' };
    if (/Levy/.test(t)) return { head: 'Men, officers, ships and tricks, for silver' };
    return undefined;
  }],
  ['.fg-at', (e, o) => { const { f } = o;
    const ours = e.classList.contains('ours'), i = ours ? Number(e.dataset.lane) : nth(e, '.fg-at:not(.ours)'), fa = f?.a, x = f?.x as (Obsidio | Sea.Navalia) | undefined;
    const means = ours || !f || showsNext(o.c) ? '' : fa ? meansField(fa, i) : x && 'posts' in x ? '' : x ? meansSea(x as Sea.Navalia, i) : '';
    if (means) { const b = (fa ? fa.foe : (x as Sea.Navalia).foe)[i]; return { head: means.replace(/\.$/, ''), more: 'nerve' in b ? `Heart ${b.up ? Math.max(1, r(b.nerve)) : r(b.nerve)} of 100.${b.tired >= 5 ? ` Tired ${r(b.tired)}.` : ''}` : `Hulls ${r(b.hull)}, men ${r(b.men)}, oars ${r(b.oars)}, each of 100.` }; }
    if (fa) { const b = (ours ? fa.mine : fa.foe)[i]; return b && (b.up ? { head: `Heart ${b.up ? Math.max(1, r(b.nerve)) : r(b.nerve)} of 100. At none, they run`, more: `${bodyWords(b)}${ours && e.dataset.men ? ` ${up(e.dataset.men)}.` : ''}${ours ? ' Drag from them to draw an order.' : ''}` } : { head: 'They have run. Whoever faces them is free' }); }
    if (x && 'posts' in x) { const p = x.posts[i], drag = x.side === 'out' ? ' Drag up to the wall, short of it, or along the town.' : ' Drag out from the wall, or along it.'; const m = showsNext(o.c) ? '' : meansWall(x, i), wall = `The wall ${r(p.wall)} of 100, open at 25. ${Math.min(100, r(p.men))} of 100 men stand on it`; return p && (m ? { head: m.replace(/\.$/, ''), more: `${wall}.${drag}` } : { head: wall, ...(drag ? { more: drag.trim() } : {}) }); }
    if (x && 'wind' in x) { const b = (ours ? x.mine : x.foe)[i]; return b && { head: `Hulls ${r(b.hull)}, men ${r(b.men)}, oars ${r(b.oars)}, each of 100`, more: `${b.kind === 'heavy' ? 'Heavy ships: slow, and strong when they board.' : 'Light ships: quick, and weak when they are boarded.'}${ours ? ' Drag from them to draw a signal.' : ''}` }; }
    return undefined;
  }],
  ['.fg-me > span', (e) => { const t = e.textContent ?? ''; return FIGURES.find(([q]) => q.test(t))?.[1]; }],
  ['.cq-chief', (_e, { a }) => (a ? { head: `${a.chief.name}: at no health he is dead`, more: `He has ${r(a.chief.health)} of 100.` } : undefined)],
  ['.cq-about .cq-fig, .cq-band', () => ({ head: 'A band: about a legion\'s tenth part, or a tribe' })],
  ['.cq-at', (e, o) => (e.dataset.place && !e.closest('.cq-quiet') ? place(o, e.dataset.place) : undefined)],
];
const ALL = TABLE.map(([q]) => q).join(', '), allOf = (o: Of): string => (o.own ? o.own.map(([q]) => q).join(', ') : ALL);
/** the finest part under the pointer that has an answer */
function ask(from: Element | null, o: Of): { el: HTMLElement; say: Answer } | undefined {
  const all = allOf(o); for (let el = from?.closest<HTMLElement>(all); el; el = el.parentElement?.closest<HTMLElement>(all)) { if (el.closest('[data-tip]')) return undefined; for (const [q, f] of o.own ?? TABLE) if (el.matches(q)) { const say = f(el, o); if (say) return { el, say }; } }
  return undefined;
}

const flips: (() => void)[] = [];
/** The sign at the head of a page. */
/** What the figure beside his silver is made of (R754): it stood for the next turn, and was explained by this one's. */
export function purse(c: Conquest): string {
  const all = income(c, c.me, c.turn + 1), pay = upkeep(c, c.me), towns = 3 + Math.floor(worthOf(c, c.me) / 2), rest = all + pay - towns;
  return `They are worth ${worthOf(c, c.me)}: that makes ${towns}.${rest > 0 ? ` ${rest} more from mines, harvest or sea.` : rest < 0 ? ` ${-rest} less: some do not pay.` : ''}${pay ? ` ${pay} is pay for more bands than you began with.` : ''}`;
}
export const AskKey = () => <button class="linkish cq-sign" aria-keyshortcuts="?" onClick={() => flips[flips.length - 1]?.()}>What is this?</button>;

/** the lesson that belongs to what is on the screen (R749) */
const lessonOf = (f?: Fight): Subject | undefined => (!f ? undefined : f.o ? 'rank' : f.a ? 'field' : !f.x ? undefined : 'posts' in (f.x as object) ? (f.x as Obsidio).side : 'sea');
export function Ask(o: Of) {
  const [drill, setDrill] = useState<{ k?: Subject; table?: boolean } | undefined>();
  const [open, setOpen] = useState<{ el: HTMLElement; say: Answer } | undefined>(), [mode, setMode] = useState(false), [, tick] = useReducer((n: number) => n + 1, 0), box = useRef<HTMLDivElement>(null);
  const live = useRef({ o, mode, open }); live.current = { o, mode, open };
  const flip = () => { const on = !live.current.mode; setMode(on); if (!on) setOpen(undefined); else { const el = document.activeElement?.matches('.cq-sign') ? null : document.activeElement; setOpen(ask(el, live.current.o)); } };
  useEffect(() => { flips.push(flip); return () => { flips.splice(flips.indexOf(flip), 1); }; }, []); // a lesson that lies over a battle has its own
  useEffect(() => {
    let t = 0, held = false, finger = false; /* a press brings another page under the pointer, and a finger leaves one where it was: nobody rests it there to ask. Only when it has moved again */ const clear = () => { clearTimeout(t); t = 0; };
    const over = (e: PointerEvent) => { if (e.pointerType === 'touch' || finger) return; const el = e.target as Element; if (box.current?.contains(el)) return; clear(); const x = ask(el, live.current.o); if (!x) { if (!live.current.mode) setOpen(undefined); return; } if (live.current.open && live.current.open.el !== x.el) setOpen(undefined); t = window.setTimeout(() => setOpen(ask(el, live.current.o)), live.current.mode ? 60 : x.say.why ? 420 : 800); };
    const down = (e: PointerEvent) => { clear(); held = false; finger = true; if (live.current.mode) return; setOpen(undefined); if (e.pointerType === 'touch') t = window.setTimeout(() => { const x = ask(e.target as Element, live.current.o); if (x) { held = true; setOpen(x); } }, 480); };
    const move = (e: PointerEvent) => { if (e.pointerType !== 'touch' && Math.hypot(e.movementX, e.movementY) > 1) finger = false; if (e.pointerType === 'touch' && Math.hypot(e.movementX, e.movementY) > 6) clear(); };
    const up = () => { if (!live.current.mode) clear(); };
    // while he is asking, a press asks and does nothing else
    const click = (e: MouseEvent) => { const el = e.target as Element; if (held) { held = false; e.preventDefault(); e.stopPropagation(); return; } if (!live.current.mode || el.closest('.cq-sign, .cq-ask, .cq-asking .linkish')) return; e.preventDefault(); e.stopPropagation(); const x = ask(el, live.current.o); if (x) setOpen(x); else { setMode(false); setOpen(undefined); /* a link to another page is no thing to ask about: the press goes there (R754) */ const go = el.closest<HTMLElement>('button.linkish'); if (go) setTimeout(() => go.click()); } };
    const key = (e: KeyboardEvent) => { if (typing(e)) return; if (e.key === '?') { e.preventDefault(); e.stopPropagation(); flip(); } else if (e.key === 'Escape' && (live.current.mode || live.current.open)) { e.preventDefault(); e.stopPropagation(); setMode(false); setOpen(undefined); } };
    const focus = (e: FocusEvent) => { if (live.current.mode) setOpen(ask(e.target as Element, live.current.o)); };
    const menu = (e: Event) => { if (held || t) e.preventDefault(); };
    const l: [string, EventListener][] = [['pointerover', over as EventListener], ['pointerdown', down as EventListener], ['pointermove', move as EventListener], ['pointerup', up], ['pointercancel', up], ['click', click as EventListener], ['keydown', key as EventListener], ['focusin', focus as EventListener], ['contextmenu', menu]];
    if (drill) return; for (const [k, f] of l) document.addEventListener(k, f, true); return () => { clear(); for (const [k, f] of l) document.removeEventListener(k, f, true); };
  }, [drill]);
  // while asking, the figures at the head of the page can be reached by the arrows too
  useEffect(() => {
    document.documentElement.toggleAttribute('data-asking', mode); if (!mode) return;
    const l = [...document.querySelectorAll<HTMLElement>(allOf(live.current.o))].filter((x) => !x.matches('button') && !x.closest('button')); for (const x of l) x.tabIndex = 0;
    return () => { document.documentElement.removeAttribute('data-asking'); for (const x of l) x.removeAttribute('tabindex'); };
  }, [mode]);
  useEffect(() => {
    if (!open) return; const el = box.current; if (!el) return;
    if (!open.el.isConnected) { setOpen(undefined); return; }
    const q = open.el.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, town = open.el.matches('.cq-at, .fg-at, .orb-at'), g = town ? 30 : 10, above = q.top - h - g, below = q.bottom + g;
    const y = above >= 6 ? above : below + h <= innerHeight - 6 ? below : Math.max(6, innerHeight - h - 6), side = above < 6 && below + h > innerHeight - 6;
    el.style.left = `${Math.max(6, Math.min(innerWidth - w - 6, side ? (q.left > innerWidth / 2 ? q.left - w - 14 : q.right + 14) : q.left + q.width / 2 - w / 2))}px`; el.style.top = `${y}px`; el.style.visibility = 'visible';
  }, [open]);
  // the first word of it covers nothing that one could want to point at: it stands where there is room, as near to the foot of the map as it can (R744)
  const first = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const el = first.current; if (!mode || open || !el) return; const page = [...document.querySelectorAll('.modal')].pop() ?? document, field = (page.querySelector('.cq-map, .orb-map, .fg-board, .cq-shop') ?? document.body).getBoundingClientRect();
    const sizes = [Math.min(480, innerWidth - 16), 300, 230, 170].filter((w, i, l) => w <= l[0] && l.indexOf(w) === i).map((w) => { el.style.width = `${w}px`; return { w, h: el.offsetHeight }; }), at = lay({ x: field.left + field.width / 2 - 20, y: field.bottom - 30, w: 40, h: 20 }, sizes, standing(page, el), { w: innerWidth, h: innerHeight });
    el.style.width = `${at.say.w}px`; el.style.left = `${at.say.x}px`; el.style.top = `${at.say.y}px`; el.style.visibility = 'visible';
  });
  useEffect(() => { if (!mode) return; const f = () => tick(0); addEventListener('resize', f); return () => removeEventListener('resize', f); }, [mode]);
  return <>
    {mode && !open && <p class="cq-asking" ref={first} role="status">Point at anything: it tells you what it is. Press ? to stop.{!o.plain && lessonOf(o.f) && <><br /><button class="linkish" onClick={() => { setMode(false); setDrill({ k: lessonOf(o.f) }); }}>Practise this</button><button class="linkish" onClick={() => { setMode(false); setDrill({ k: lessonOf(o.f), table: true }); }}>All signs</button></>}</p>}
    {drill && <PracticePage over first={drill.k} table={drill.table} back={() => setDrill(undefined)} />}
    {open && <div class="cq-ask" ref={box} role="tooltip" key={open.say.head} style={{ visibility: 'hidden' }}><p>{open.say.head}.{open.say.more && <small> {open.say.more}</small>}</p>{open.say.why && <Balance c={o.c} w={open.say.why} />}</div>}
  </>;
}

/** A battle that was left to the staff and lost has its reason too: what weighed most against him, or that it was the dice (R769). */
export const whyLost = (w: Why, p: number): string => { const x = p < 0.75 ? w.l.filter((q) => q.pts <= -2).sort((a, b) => a.pts - b.pts)[0] : undefined, at = `Settled at ${pct(p)}`; return x ? `${at}. What weighed most against you: ${['foot', 'horse', 'light', 'beasts', 'proved', 'ships', 'crews', 'lands', 'fame'].includes(x.what) ? `their ${NAME[x.what].replace(/^the /, '')}` : NAME[x.what]}.` : p >= 0.5 ? `${at}: ${r((1 - p) * 100)} such days in a hundred go wrong.` : `${at}: the day was his from the start.`; };
/** ...and the second of them, with what stood best for him: two lines, and no more (R778). */
export const alsoLost = (w: Why, p: number): string | undefined => {
  if (p >= 0.75) return undefined; const bad = w.l.filter((q) => q.pts <= -2).sort((a, b) => a.pts - b.pts)[1], good = w.l.filter((q) => q.pts >= 2).sort((a, b) => b.pts - a.pts)[0];
  return bad || good ? [bad && `Next came ${bad.what === 'wrong' ? NAME.wrong : NAME[bad.what].replace(/^the leader$/, 'their leader')}.`, good && `Best for you: ${good.what === 'ranks' || good.what === 'hunger' ? `their ${NAME[good.what]}` : NAME[good.what].replace(/^the leader$/, 'your leader')}.`].filter(Boolean).join(' ') : undefined;
};
const NAME: Record<Reason['what'], string> = { foot: 'foot', horse: 'horse', light: 'volleys', beasts: 'elephants', ranks: 'thin ranks', proved: 'old hands', officer: 'the leader', hunger: 'hunger', wall: 'the wall', trick: 'a trick', ships: 'ships', lands: 'lands', fame: 'battles won', wrong: 'your attack on others', crews: 'the crews', line: 'the two lines', road: 'help nearby', sharp: 'a hard enemy', usus: 'what you have learned', post: 'rest and works' };
const ink = 'stroke="var(--ink)" stroke-linejoin="round" stroke-linecap="round"';
/** What a share is drawn as: sixty units tall, its feet on 0,0. */
function shareArt(c: Conquest, x: Reason): string {
  const side = x.pts > 0 ? c.me : other(c.me), k = (n: number, s: string, y = 0) => `<g transform="translate(0 ${y}) scale(${n})">${s}</g>`;
  switch (x.what) {
    case 'foot': return k(0.55, manArt(c, side, 'foot')); case 'proved': return k(0.55, manArt(c, side, 'guard')); case 'horse': return k(0.44, manArt(c, side, 'horse')); case 'light': return k(0.55, manArt(c, side, 'light')); case 'beasts': return k(0.42, manArt(c, side, 'beasts')); case 'officer': return k(0.42, chiefArt(c, side));
    case 'wall': return k(1.35, townArt('walls', side === c.me ? 'mine' : 'his', 3)); case 'lands': return k(1.35, townArt('open', side === c.me ? 'mine' : 'his', 0));
    case 'line': case 'sharp': case 'usus': return k(0.55, manArt(c, side, 'foot')); case 'road': return k(0.44, manArt(c, side, 'horse'));
    // stakes of a camp
    case 'post': return [-20, -7, 7, 20].map((q, i) => `<path d="M${q - 5} 0V-${32 + (i % 2) * 5}L${q} -${42 + (i % 2) * 5}L${q + 5} -${32 + (i % 2) * 5}V0Z" fill="var(--cq-${side === c.me ? 'mine' : 'his'})" ${ink} stroke-width="2"/>`).join('') + `<path d="M-28 -16H28" ${ink} stroke-width="3"/>`;
    case 'crews': case 'ships': return `<path d="M-30 -12C-24 -3 -14 0 0 0H16C24 0 29 -6 31 -16L24 -12H-22Z" fill="var(--cq-roof)" ${ink} stroke-width="2"/><path d="M0 -12V-52" ${ink} stroke-width="2.4"/><path d="M-15 -48H15C18 -38 18 -30 13 -22H-13C-18 -30 -18 -38 -15 -48Z" fill="var(--cq-${side === c.me ? 'mine' : 'his'})" ${ink} stroke-width="2"/>`;
    // men who are not there: a shield on the ground
    case 'ranks': return `<g transform="rotate(-14)"><ellipse cx="0" cy="-9" rx="23" ry="11" fill="var(--cq-${side === c.me ? 'his' : 'mine'})" ${ink} stroke-width="2"/><ellipse cx="0" cy="-10" rx="6" ry="3.200" fill="var(--cq-paper)" ${ink} stroke-width="1.6"/></g><path d="M-26 -2L28 -30" ${ink} stroke-width="2.6"/>`;
    // an empty sack
    case 'hunger': return `<path d="M-15 0C-22 -12 -18 -24 -8 -29L-13 -39H13L8 -29C18 -24 22 -12 15 0Z" fill="var(--cq-wall)" ${ink} stroke-width="2"/><path d="M-9 -29H9M-7 -14C-2 -8 3 -8 8 -15M-3 -22L-6 -17" ${ink} stroke-width="1.6" fill="none"/>`;
    // a die
    case 'trick': return `<path d="M-15 -8V-31L2 -39L17 -30V-8L1 0Z" fill="var(--cq-paper)" ${ink} stroke-width="2"/><path d="M-15 -31L1 -23L17 -30M1 -23V0" fill="none" ${ink} stroke-width="1.800"/><circle cx="-7" cy="-17" r="2.300"/><circle cx="6" cy="-19" r="2"/><circle cx="12" cy="-10" r="2"/><circle cx="1" cy="-31" r="2"/>`;
    default: return `<g fill="none" ${ink} stroke-width="2"><path d="M0 -4C-20 -8 -24 -30 -14 -44M0 -4C20 -8 24 -30 14 -44"/>${[-1, 1].map((d) => [[13, -10], [19, -20], [20, -31], [16, -41]].map(([a, b]) => `<path d="M${d * a} ${b}q${d * 8} -2 ${d * 7} -10q${-d * 8} 1 ${-d * 7} 10Z" fill="var(--cq-${x.pts > 0 ? 'mine' : 'his'})"/>`).join('')).join('')}</g>`;
  }
}
/** in which line each name stands, so that no two of them touch: the first that has room for it */
export const labelRows = (l: readonly { x: number; w: number }[]): number[] => { const at: { row: number; x: number; w: number }[] = []; return l.map((q) => { let row = 0; while (at.some((o) => o.row === row && Math.abs(o.x - q.x) < (o.w + q.w) / 2 + 6)) row++; at.push({ row, ...q }); return row; }); };
/** The balance: its beam leans as the chance does. Shares too small to be seen are in the last of each pan. */
export function Balance({ c, w }: { c: Conquest; w: Why }) {
  const tilt = Math.max(-13, Math.min(13, (0.5 - w.p) * 34)), arm = 118, X = 210, Y = 30, rad = (tilt * Math.PI) / 180, end = (d: 1 | -1) => ({ x: X + d * arm * Math.cos(rad), y: Y + d * arm * Math.sin(rad) });
  let foot = 214; const big = w.l.filter((x) => Math.abs(x.pts) >= 1.5), pan = (d: 1 | -1) => {
    const all = big.filter((x) => (d === -1 ? x.pts > 0 : x.pts < 0)).slice(0, 4), e = end(d), n = all.length, step = n > 3 ? 44 : 50, half = Math.max(44, (n * step) / 2 + 6), top = e.y + 98;
    const men = all.map((x, i) => { const px = e.x + (i - (n - 1) / 2) * step, k = Math.max(0.45, Math.min(1.12, Math.sqrt(Math.abs(x.pts) / 22))); return `<g transform="translate(${px} ${top}) scale(${k})">${shareArt(c, x)}</g><text x="${px}" y="${top + 19}" class="n">${x.pts > 0 ? '+' : '−'}${Math.max(1, r(Math.abs(x.pts)))}</text>`; }).join('');
    const names = all.map((x) => `${NAME[x.what].replace(/^(the|a) /, '')}${x.mine !== undefined && x.what !== 'fame' ? ` ${d === -1 ? x.mine : x.his}:${d === -1 ? x.his : x.mine}` : ''}`), spots = names.map((t, i) => { const w = t.length * 7.2; return { x: Math.max(w / 2 + 2, Math.min(418 - w / 2, e.x + (i - (n - 1) / 2) * step)), w }; }), rows = labelRows(spots);
    foot = Math.max(foot, top + 46 + 15 * Math.max(0, ...rows)); const say = names.map((t, i) => `<text x="${spots[i].x}" y="${top + 35 + rows[i] * 15}">${t}</text>`).join('');
    return `<path d="M${e.x} ${e.y}L${e.x - half} ${top}M${e.x} ${e.y}L${e.x + half} ${top}" ${ink} stroke-width="1.2" fill="none" opacity=".7"/>${men}<path d="M${e.x - half - 6} ${top}H${e.x + half + 6}C${e.x + half} ${top + 9} ${e.x - half} ${top + 9} ${e.x - half - 6} ${top}Z" fill="var(--cq-road)" ${ink} stroke-width="1.6"/>`.replace(men, '') + men.replace(/y="[\d.]+" class="n"/g, `y="${top + 23}" class="n"`) + say.replace(/y="([\d.]+)"/g, (_m, y: string) => `y="${Number(y) + 5}"`);
  };
  const a = end(-1), b = end(1), pans = pan(-1) + pan(1);
  return <div class="cq-why"><svg viewBox={`0 0 420 ${Math.ceil(foot)}`} role="img" aria-label={big.map((x) => `${NAME[x.what]} ${x.pts > 0 ? 'plus' : 'minus'} ${r(Math.abs(x.pts))}`).join(', ')} dangerouslySetInnerHTML={{ __html: `<path d="M${X} ${Y - 14}V196M${X - 26} 204H${X + 26}L${X} 188Z" fill="var(--cq-road)" ${ink} stroke-width="2.4"/>${pans}<path d="M${a.x} ${a.y}L${X} ${Y - 5}L${b.x} ${b.y}L${X} ${Y + 5}Z" fill="var(--cq-road)" ${ink} stroke-width="1.8"/><circle cx="${X}" cy="${Y}" r="4.500" fill="var(--cq-paper)" ${ink} stroke-width="1.8"/>` }} /><p><span>for you</span><b>{pct(w.p)}</b><span>for them</span></p></div>;
}
