// Conquest: the other side (R731). He plays by the same rules and looks at the same map: he goes for what is undefended, sits
// down before walls that he cannot storm, comes home when his own seat is in danger, and does not fight at bad odds. The three
// levels differ in how well he judges, not in what he may do; the best of them shows you a march that he does not mean.
// The scripts that play your side for the tests think with the same head.
import { rand } from '../rng';
import type { Kind } from '../../data/conquest';
import { chanceFor, power, usable } from './proelium';
import { closeAsks } from './ask';
import { WANTED } from './boons';
import { daring, deeds, doDeed, fleetTurn, learns, pushOn, tastes, wary } from './mind';
import { dusk, sally, type Deed } from './orders';
import { stormOn, tollOf } from './seasons';
import { think } from './search';
import { buy, canGo, canLevy, canStorm, march, missing, musters, nextTurn, nightMarch, offered, oddsAt, oddsGoing, seatOf, storm, thirds, wake, whyNot, woo, wooChance, type Buy } from './rules';
import { isFirst, spendLittle, urge } from './first';
import { aidFor } from './line';
import { TWISTS } from './twists';
import { bentAt, bentDare, bentFight, rethink, wants as means } from './strategy';
import { look } from './sight';
import { comrades, reveille, theirs } from './legatus';
import { armiesOf, armyAt, dice, eats, fed, held, near, other, placeOf, sideOf, steps, type Army, type Conquest, type Level, type Strat, type Who } from './state';

const HEAD: Record<Level, { noise: number; dare: number; purse: number }> = { easy: { noise: 3.4, dare: 0.34, purse: 0.5 }, even: { noise: 0.8, dare: 0.45, purse: 1 }, hard: { noise: 0.25, dare: 0.5, purse: 1 } };
/** Turns without a stroke, after the first two, that make a general bolder, and no more than these (R745): a war in which he waits for the end is no war. */
const ITCH = 6;
const strength = (a: Army): number => a.units.reduce((n, u) => n + power(u), 0);
const valueOf = (c: Conquest, at: string, side: Who): number => { const p = placeOf(c, at); return p.rank === 'seat' && p.of !== side && !p.camp ? 7 : p.worth + (p.feeds === other(side) ? 2 : 0) + (p.gives ? WANTED[p.gives] : 0) + (TWISTS[c.war]?.worth?.(c, side, at) ?? 0) + bentAt(c, side, at); };
/** The worst that can fall on a place next turn, as a chance for the one who comes. */
function threat(c: Conquest, at: string, side: Who, me: Army | undefined): number {
  let p = !me && c.towns[at].owner === side && armyAt(c, at, other(side)) ? 0.95 : 0; // he stands before it now
  for (const n of near(c, at)) { const e = armyAt(c, n.to, other(side)); if (!e) continue; const t = c.towns[at], own = t.owner === side; p = Math.max(p, me ? chanceFor(c, e, me, own ? Math.min(2, t.garr) : 0, at, 'field', [], [], sally(c, other(side), at)) : own && t.garr ? chanceFor(c, e, undefined, t.garr, at, 'siege') : 1); }
  return p;
}
/** From 0 to 1: how much he has to lose by waiting (R789). A side that is behind loses the war on its last day, and it knows: past the middle of the war it comes, at worse odds than it
 *  would take otherwise and with less at its back. Until then whoever led by eight places could dig in and end his turns, and was given a triumph for it. */
export const pressed = (c: Conquest, side: Who): number => { if (side === c.me || c.level === 'easy' || isFirst(c) || TWISTS[c.war]?.last) return 0; const gap = (held(c, other(side)).length - held(c, side).length) / Object.keys(c.towns).length; return Math.min(1, Math.max(0, gap * 2.5)) * Math.min(1, Math.max(0, (c.turn / c.of - 0.4) / 0.25)); };
/** He was beaten there not long ago, and does not run at the same field again and again (R805): three days in a row against one man at one town were one day told three times. */
const SORE = 5;
export const sore = (c: Conquest, a: Army, to: string): boolean => a.side !== c.me && a.beaten?.at === to && c.turn - a.beaten.on <= 3;
export interface Choice { to?: string; storm?: true; /** something else than a march (orders.ts) */ deed?: Deed; v: number; p?: number }
/** Everything an army can do now, with what it is worth to him. */
export function choices(c: Conquest, a: Army, lvl: Level, plain = false): Choice[] {
  const side = a.side, he = other(side), need = pressed(c, side), f = fed(c, side), itch = lvl === 'easy' || isFirst(c) ? 0 : Math.min(ITCH, Math.max(0, c.turn - (c.stirred?.[side] ?? 0) - 2)), late = c.turn > c.of * 0.6 && held(c, side).length <= held(c, he).length ? 0.1 : 0, h = { ...HEAD[lvl], dare: HEAD[lvl].dare - late + daring(c, a) + bentDare(c, side) - Math.max(itch * 0.02, need * 0.12) }, here = c.towns[a.at], out: Choice[] = [], S = strength(a), mySeat = Object.keys(c.towns).find((k) => placeOf(c, k).rank === 'seat' && placeOf(c, k).of === side && !placeOf(c, k).camp)!;
  // where the war is to be won from here: worth against the way to it
  /** a town of his own with an enemy before its walls: what it is worth to come to its help, and more when it is nearly over */
  const relief = (k: string): number => (c.towns[k].owner === side && armyAt(c, k, he) ? (k === mySeat ? 13 : placeOf(c, k).worth * 1.3 + 1) * (c.towns[k].garr <= 2 ? 1.25 : 1) * (lvl === 'easy' ? 0.5 : 1) : 0);
  const pull = (from: string): number => { const d = steps(c, from); let best = -9; for (const k of Object.keys(c.towns)) { const help = relief(k); if (c.towns[k].owner === side && !help && !(k === mySeat && threat(c, k, side, undefined) > 0.4)) continue; const e = armyAt(c, k, he); let v = (help || (k === mySeat ? 8 : c.towns[k].owner === 2 ? valueOf(c, k, side) * 0.5 : valueOf(c, k, side))) - (d[k] ?? 9) * 1.5; if (e) v -= Math.max(0, strength(e) - S) * 1.2 - (TWISTS[c.war]?.prey?.(c, side, e) ?? 0); if (armyAt(c, k, side) && armyAt(c, k, side) !== a) v -= 3; best = Math.max(best, v); } return best * 0.55; };
  const stake = TWISTS[c.war]?.stake?.(c, a) ?? 0;
  const danger = (at: string): number => { const p = threat(c, at, side, a); return p > 0.5 ? (p - 0.5) * (2 + S * 0.7 + stake * 2) * (at === a.at ? 1 : 1 - Math.max(itch * 0.12, need * 0.6)) : 0; };
  const guard = (at: string, there: boolean): number => { if (c.towns[at].owner !== side) return 0; const p = threat(c, at, side, there ? a : undefined); return p * (at === mySeat ? 7 : placeOf(c, at).worth * 1.3 + 0.5); };
  const home = (guard(a.at, false) - guard(a.at, true)) * (1 - need * 0.45);
  const sick = missing(a) / 100;
  // stay
  const sits = here.owner !== side && here.garr > 0;
  out.push({ v: -need * 2.5 + pull(a.at) + home - danger(a.at) - (eats(c, a, a.at, f) ? 0 : 3) + (sits ? valueOf(c, a.at, side) * (here.garr <= 1 ? 1.4 : here.garr === 2 ? 1 : 0.7) + 1.5 : 0) + (canLevy(c, a) ? Math.min(2.5, sick * 1.1 + (a.units.length < 5 ? 1.2 : 0)) : 0) });
  if (canStorm(c, a)) { const used = strat(c, side, 'siege', true), p = chanceFor(c, a, undefined, here.garr, a.at, 'siege', used, [], 0, aidFor(c, a, a.at, 'siege')); out.push({ storm: true, p, v: p >= h.dare ? pull(a.at) + home * 0.6 + p * valueOf(c, a.at, side) * 1.7 - (1 - p) * S * 0.5 * (1 - need * 0.6) + 1.5 : -20 }); }
  for (const { to, way } of canGo(c, a)) {
    const val = valueOf(c, to, side), at = pull(to);
    let v = -home * 0.95, p: number | undefined;
    if (way === 'move') v += at - danger(to) + guard(to, false) - guard(to, true);
    else if (way === 'take') v += at + val * 1.6 + 1.2 - danger(to);
    else if (way === 'sit') { const g = c.towns[to].garr, q = chanceFor(c, a, undefined, g, to, 'siege', strat(c, side, 'siege', true), [], 0, aidFor(c, a, to, 'siege')); v += (c.towns[to].owner === 2 ? 0.45 : 1) * val * (q > h.dare ? 1.5 * q : 1 / g + 0.25) + at * 0.6 - danger(to) - (S < g ? 3 : 0); }
    else { p = oddsAt(c, a, to, strat(c, side, 'field', true))!; const e = armyAt(c, to, he), help = relief(to), dare = h.dare - (help && lvl !== 'easy' ? (to === mySeat ? (c.towns[to].garr <= 2 ? 0.24 : 0.14) : 0.05) : 0), third = !e && c.towns[to].owner === 2, prize = way === 'sea' ? val * 0.8 + (TWISTS[c.war]?.prize ?? 0) : (e ? strength(e) * 0.75 + 1.5 + bentFight(c, side) + help + (TWISTS[c.war]?.prey?.(c, side, e) ?? 0) : 0) + (placeOf(c, to).rank === 'open' && c.towns[to].owner !== side ? val * 1.2 : 0.6); v += p >= dare ? p * prize * (third ? 0.5 : 1) - (1 - p) * (S * 0.55 + 0.5 + stake) * (1 - need * 0.6) + at * 0.6 - danger(to) * 0.4 : -20 + p * 10; }
    if (!eatsAt(c, a, to, f)) v -= 2.6;
    v -= tollOf(c, a, to) * S * 1.6 + stormOn(c, a.at, to) * (S * 0.3 + 2) + (way === 'field' || way === 'sea' ? 0 : wary(c, a, to, lvl) * S * 0.5);
    if (way === 'field' && sore(c, a, to) && to !== mySeat) v -= SORE * (1 - need * 0.6);
    out.push({ to, v, ...(p !== undefined ? { p } : {}) });
  }
  if (!plain) out.push(...deeds(c, a, lvl, { stay: out[0].v, S, seat: mySeat, danger, threat: (at, me) => threat(c, at, side, me), value: (at) => valueOf(c, at, side), guess: (e) => guess(c, e) }));
  for (const x of out) x.v += urge(c, a, x.to) + ((itch || need) && (x.storm || x.deed === 'raid' || (x.to && !x.deed && c.towns[x.to].owner !== side)) ? Math.max(itch * 0.9, x.deed === 'raid' ? 0 : need * 5) : 0);
  return out;
}
/** Where an army of the other side is likely to go: neither knows, and each puts himself in the other's place. */
let seen: { c: Conquest; key: string; to: Map<number, string | undefined> } | undefined;
function guess(c: Conquest, e: Army): string | undefined {
  const key = `${c.seed} ${c.turn} ${c.armies.map((x) => x.at + x.units.length).join()}`; if (!seen || seen.c !== c || seen.key !== key) seen = { c, key, to: new Map() };
  if (!seen.to.has(e.id)) { const was = e.steps, s = e.struck, bent = c.bent; e.steps = 1; delete e.struck; delete c.bent; const b = choices(c, e, 'even', true).sort((x, y) => y.v - x.v)[0]; e.steps = was; if (s) e.struck = s; if (bent) c.bent = bent; seen.to.set(e.id, b?.to); }
  return seen.to.get(e.id);
}
const eatsAt = (c: Conquest, a: Army, to: string, f: Set<string>): boolean => f.has(to) || near(c, to).some((n) => f.has(n.to) && !(n.sea && TWISTS[c.war]?.cut?.(c, a.side))) || eats(c, a, to, f);
const strat = (c: Conquest, side: Who, kind: 'field' | 'siege', attack: boolean): Strat[] => { const s = c.strat[side]; return usable(s, kind, attack) ? [s!] : []; };
export function choose(c: Conquest, a: Army, lvl: Level, keep?: string): Choice {
  const s = dice(c), n = HEAD[lvl].noise; let best: Choice = { v: -1e9 };
  for (const x of choices(c, a, lvl)) { const v = x.v + (rand(s) - 0.5) * n + (keep && x.to === keep ? 0.6 : 0); if (v > best.v) best = { ...x, v }; }
  return best;
}

/** What he does with his silver. */
export function spendWell(c: Conquest, side: Who, lvl: Level): void {
  if (spendLittle(c, side)) return;
  const s = dice(c), h = HEAD[lvl], put = (b: Buy, a?: Army): boolean => !whyNot(c, side, b, a) && buy(c, side, b, a);
  const count = (a: Army, k: Kind) => a.units.filter((u) => u.k === k).length, u = sideOf(c, side).units, armies = armiesOf(c, side).sort((x, y) => Number(!!y.chief.general) - Number(!!x.chief.general));
  if (!armies.length || (armies.length < 2 && c.silver[side] >= 9)) { const seat = musters(c, side).sort((x, y) => threat(c, y, side, undefined) - threat(c, x, side, undefined) || placeOf(c, y).worth - placeOf(c, x).worth)[0]; if (seat) put({ what: 'army', at: seat }); }
  if (means(c, side, 'folk')) court(c, side, lvl);
  const own = TWISTS[c.war]?.think; if (own && (lvl !== 'easy' || rand(s) < 0.5)) own(c, side);
  for (let k = 0; k < 9 && c.silver[side] >= 2; k++) {
    if (rand(s) > h.purse) break; // the easy one forgets that he has it
    const wants: { b: Buy; a?: Army; v: number }[] = [];
    for (const a of armiesOf(c, side)) {
      const gone = missing(a);
      if (gone >= 60) wants.push({ b: { what: 'fill' }, a, v: 3.2 + gone / 90 });
      const n = a.units.length, room = 8 - n;
      if (room > 0) {
        const foot = count(a, 'foot') + count(a, 'guard');
        if (u.guard) wants.push({ b: { what: 'band', kind: 'guard' }, a, v: foot < 5 ? 3 : 1.6 });
        wants.push({ b: { what: 'band', kind: 'foot' }, a, v: foot < 3 ? 3.6 : foot < 5 ? 2.7 : 1.2 }, { b: { what: 'band', kind: 'horse' }, a, v: count(a, 'horse') < 1 ? 3.1 : count(a, 'horse') < 2 ? 2.2 : 0.8 });
        if (u.light) wants.push({ b: { what: 'band', kind: 'light' }, a, v: count(a, 'light') < 1 ? 2.6 : count(a, 'light') < 2 ? 1.7 : 0.4 });
        if (u.beasts) wants.push({ b: { what: 'band', kind: 'beasts' }, a, v: count(a, 'beasts') < 1 ? 2.4 : 0.9 });
      }
      if (n >= 6 && u.guard) wants.push({ b: { what: 'pick' }, a, v: 1.9 });
      if (!a.aide && n >= 5) for (const o of offered(c, side).slice(0, 1)) wants.push({ b: { what: 'aide', name: o.name }, a, v: 2.1 });
    }
    if (!c.strat[side] && c.turn > 1) for (const [st, v] of [['fresh', 1.7], ['omen', 1.5], ['ambush', 1.9], ['gate', armiesOf(c, side).some((a) => c.towns[a.at].owner !== side) ? 2.4 : 0.9]] as [Strat, number][]) wants.push({ b: { what: 'strat', strat: st }, v: lvl === 'easy' ? v - 1 : v });
    if (c.ships[side] < c.ships[other(side)] + (TWISTS[c.war]?.lead ?? 0) && sea(c, side)) wants.push({ b: { what: 'ships' }, v: c.ships[side] < c.ships[other(side)] ? TWISTS[c.war]?.fleet ?? 1.9 : 1.9 });
    if (armiesOf(c, side).length < 4 && armiesOf(c, side).every((a) => a.units.length >= 6)) { const m = musters(c, side)[0]; if (m) wants.push({ b: { what: 'army', at: m }, v: 2.3 }); }
    tastes(c, side, wants);
    const best = wants.map((w) => ({ ...w, v: w.v + (rand(s) - 0.5) * h.noise })).sort((x, y) => y.v - x.v)[0];
    if (!best || best.v < 1) break;
    if (!put(best.b, best.a)) { if (whyNot(c, side, best.b, best.a) === 'Not enough silver' && best.v > 2.5) break; const cheap = wants.sort((x, y) => y.v - x.v).find((w) => w.v > 1.4 && !whyNot(c, side, w.b, w.a)); if (!cheap || !put(cheap.b, cheap.a)) break; }
  }
  court(c, side, lvl);
}
/** An embassy to a people of neither side: whoever wants them sends it before he buys anything. */
function court(c: Conquest, side: Who, lvl: Level): void {
  const s = dice(c);
  if (!c.sent[side] && lvl !== 'easy' && c.silver[side] >= 5) { const t = thirds(c).filter((k) => !armyAt(c, k) && c.lean?.[k] !== other(side)); if (t.length && wooChance(c, side) > 0.38 && rand(s) < (means(c, side, 'folk') ? 0.85 : 0.3)) woo(c, side, t[Math.floor(rand(s) * t.length)]); }
}
const sea = (c: Conquest, side: Who): boolean => armiesOf(c, side).some((a) => near(c, a.at).some((n) => n.sea));

/** His turn begins. */
export function handOver(c: Conquest): void {
  if (c.phase !== 'mine' || c.fight) return;
  if (c.column) { comrades(c); if ((c.phase as string) === 'over') return; }
  closeAsks(c); if ((c.phase as string) === 'over') return; dusk(c, c.me);
  const side = other(c.me); c.phase = 'his'; wake(c, side); if ((c.phase as string) === 'over') return;
  rethink(c, side); spendWell(c, side, c.level); c.queue = armiesOf(c, side).map((a) => a.id); learns(c); fleetTurn(c, side, c.level);
}
/** How often an order stands. The best of them have the quickest riders. */
const STANDS: Record<Level, number> = { easy: 0.9, even: 0.6, hard: 0.2 };
/** What an army has before it: who stands where it is and where it is to go, and next to either. */
const markOf = (c: Conquest, a: Army, to: string): string => [a.at, ...near(c, a.at).map((n) => n.to), to, ...near(c, to).map((n) => n.to)].map((k) => c.armies.filter((x) => x.at === k && x.side !== a.side).map((x) => `${k}${x.units.length}`).join()).join('|') + a.units.length;
/** One step of one of his armies. False when he has done, and the turn is yours again. */
export function hisStep(c: Conquest): boolean {
  if (c.phase !== 'his' || c.fight) return false;
  const a = c.armies.find((x) => x.id === c.queue[0]);
  if (!a) { c.queue.shift(); if (c.queue.length) return hisStep(c); dusk(c, other(c.me)); nextTurn(c); if ((c.phase as string) === 'mine') { reveille(c); foretell(c); } return false; }
  // the easy one is slow: now and then an army of his does nothing with its turn
  const o = c.plan.find((p) => p.army === a.id), slow = c.level === 'easy' && a.at !== seatOf(c, a.side) && rand(dice(c)) < 0.18;
  // the order was written before you moved. If nothing has changed round him it stands, whatever you have done farther off
  const old = !slow && !!o?.to && o.mark === markOf(c, a, o.to) && c.towns[seatOf(c, a.side)].owner === a.side && !armyAt(c, seatOf(c, a.side), c.me) && (isFirst(c) || rand(dice(c)) < STANDS[c.level]);
  const moved = !slow && (old && o.to !== a.at && !o.raid ? march(c, a, o.to) : act(c, a, c.level, o?.to));
  theirs(c); if (!moved || a.steps <= 0) c.queue.shift();
  look(c);
  return true;
}
/** One thing done with an army, by either side's head. False if it stays where it is. */
export function act(c: Conquest, a: Army, lvl: Level, keep?: string): boolean {
  const x = lvl === 'hard' && a.side !== c.me ? think(c, a, keep) : choose(c, a, lvl, keep);
  if (x.storm) return storm(c, a) && false;
  if (x.deed) return doDeed(c, a, x.deed, x.to) && x.deed === 'split' && a.steps > 0;
  if (!x.to) return false;
  if (!march(c, a, x.to)) return false;
  if (!c.fight && c.phase !== 'over' && c.armies.includes(a) && canStorm(c, a)) { const y = choose(c, a, lvl); if (y.storm) storm(c, a); return false; }
  if (!c.fight && lvl !== 'easy' && a.steps === 0 && !a.struck && c.strat[a.side] === 'night') nightMarch(c, a);
  if (!c.fight && lvl !== 'easy' && a.steps === 0) pushOn(c, a, () => choices(c, a, lvl));
  return true;
}
/** His orders for the next turn, as things stand now. They are not shown: only the lesson, and whoever asks for it in the settings, sees them. */
export function foretell(c: Conquest): void {
  const he = other(c.me); c.plan = [];
  const rng = c.rng; c.rng = (c.rng ^ (c.turn * 7919 + 77)) | 0; // looking does not move the die
  for (const a of armiesOf(c, he)) {
    const was = a.steps, str = a.struck; a.steps = 1; delete a.struck;
    const l = choices(c, a, c.level).filter((x) => x.deed !== 'watch' && x.deed !== 'split' && x.deed !== 'join').map((x) => ({ ...x, v: x.v + (rand(dice(c)) - 0.5) * (isFirst(c) ? 0 : HEAD[c.level].noise) })).sort((x, y) => y.v - x.v), x = l[0];
    a.steps = was; if (str) a.struck = str;
    if (x.to || x.storm) c.plan.push({ army: a.id, to: x.to ?? a.at, ...(x.deed === 'raid' ? { raid: true as const } : {}), ...(x.p !== undefined ? { p: 1 - (x.to && x.to !== a.at && tollOf(c, a, x.to) ? oddsGoing(c, a, x.to, strat(c, he, 'field', true)) ?? x.p : x.p) } : {}), mark: markOf(c, a, x.to ?? a.at) });
  }
  c.rng = rng;
}
/** A hand that plays your side without looking: the measure of everything else. */
export function rashTurn(c: Conquest, side: Who): void {
  const s = dice(c), u = sideOf(c, side).units, kinds = Object.keys(u) as Kind[];
  for (let k = 0; k < 3; k++) { const l = armiesOf(c, side), a = l[Math.floor(rand(s) * l.length)]; if (a) buy(c, side, { what: 'band', kind: kinds[Math.floor(rand(s) * kinds.length)] }, a); }
  if (!armiesOf(c, side).length) { const m = musters(c, side)[0]; if (m) buy(c, side, { what: 'army', at: m }); }
}
