// The mind of the other general (R743). At dawn he draws a plan, by who he is, by what both armies have, and by what he has heard of
// you; then come the dice. Nobody is told what it is. Every turn he looks again: a plan that fails is dropped sooner or later, a hole
// is gone for, orders given twice are waited for. What a man on a hill can see of it is a sign: ranks that close up, gaps, dust. A
// sign fits two or three things, and a cunning man makes false ones (tests/r743.test.ts).
//
// This file holds what field, siege and sea have in common, and the field; mensMuri.ts is the wall and mensMaris.ts the sea. The
// plan of a turn is made before your orders and without them: neither of you knows the other's.
import type { Acies, Act, FoeAct, FoePlan, Order, Style } from './acies';
import { clamp, rand } from './rng';
import type { GameState } from './types';

export type Dice = { rng: number };
/** who he is, in a word */
export type Temper = 'bold' | 'careful' | 'cunning' | 'stubborn';
export const TEMPERS: readonly Temper[] = ['bold', 'careful', 'cunning', 'stubborn'];
/** What is known of a commander's ways: how often in a turn he gives an order at a place (`p3`: he presses on the right), over the
 *  battles of a war or of a life, the last ones counting most. */
export interface Ways { n: number; k: Record<string, number> }
export interface Mind {
  t: Temper; /** how well he reads you: 0.6 is a fair general, over 1 he makes more of it than there is a right to */ w: number; /** how often a sign of his is meant to be seen */ lie: number;
  plan: string; /** where the plan falls */ at: number; /** the turn on which it began, and how it stood then */ on: number; from: number;
  /** what he has tried and given up */ was: string[];
  /** what he has heard of you, and what he has seen of you today */ ways?: Ways; saw: Record<string, number>; same?: { key: string; n: number };
  /** what each part of his line did, turn by turn */ hist: string[][];
  /** what can be seen of each part now, from where you stand; and where the dust is */ sign: string[]; dust?: number;
  /** where your riders are, and until when; and what they have told you */ look?: { at: number; until: number }; hear?: string;
  /** where the elephants stand */ tusk?: number; /** they stand before the whole of the foot (Zama) */ wide?: boolean;
  /** why he did what he did, told when it is over */ why?: string; whyAt?: number;
}
/** What is known of him beforehand by the one who sets up the battle. */
export interface Wits { t?: Temper; w?: number; lie?: number; /** what is left of his false signs for whoever has fought much (usus.ts) */ clear?: number; ways?: Ways; /** the plan that his line was drawn up for */ plan?: string; at?: number }

// —— dice, and what weighs them ——
export type Bag<T extends string = string> = Partial<Record<T, number>>;
export function pick<T extends string>(s: Dice, l: Bag<T>): T | undefined {
  const all = (Object.entries(l) as [T, number][]).filter(([, w]) => w > 0), sum = all.reduce((n, [, w]) => n + w, 0); if (!all.length) return undefined;
  let r = rand(s as GameState) * sum; for (const [t, w] of all) { r -= w; if (r <= 0) return t; }
  return all[all.length - 1][0];
}
/** Nobody does one thing nearly always: the likeliest gets so much of the whole and no more. */
export const MOST = 0.41;
export function capped<T extends string>(l: Bag<T>, most = MOST): Bag<T> {
  const out = { ...l }, keys = (Object.keys(out) as T[]).filter((x) => out[x]! > 0); if (keys.length < 3) return out;
  const top = keys.sort((x, y) => out[y]! - out[x]!)[0], rest = keys.reduce((n, x) => n + (x === top ? 0 : out[x]!), 0);
  out[top] = Math.min(out[top]!, rest * most / (1 - most)); return out;
}
export const shares = <T extends string>(l: Bag<T>): Bag<T> => { const sum = (Object.values(l) as number[]).reduce((n, w) => n + Math.max(0, w), 0) || 1; return Object.fromEntries(Object.entries(l).map(([x, w]) => [x, Math.max(0, w as number) / sum])) as Bag<T>; };
/** A battle more: the last ones count most. */
export function learn(w: Ways | undefined, k: Record<string, number>): Ways {
  const had = w ?? { n: 0, k: {} }, n = Math.min(had.n + 1, 6), out: Record<string, number> = {};
  for (const x of new Set([...Object.keys(had.k), ...Object.keys(k)])) { const v = Math.round(((had.k[x] ?? 0) + ((k[x] ?? 0) - (had.k[x] ?? 0)) / n) * 100) / 100; if (v) out[x] = v; }
  return { n: had.n + 1, k: out };
}
/** How often a turn you do it, as he sees it: today, and by what he has heard. */
export const rate = (m: Mind, key: string, turns: number): number => { const h = m.ways ? m.ways.n / (m.ways.n + 2) : 0, today = turns / (turns + 5), a = (m.saw[key] ?? 0) / Math.max(1, turns), b = m.ways?.k[key] ?? 0; return clamp(1 - (1 - today * a) * (1 - h * b * (1 - 0.5 * today)), 0, 1); };

const TEMPER: Record<string, Partial<Record<Temper, number>>> = {
  envelop: { cunning: 1.6, stubborn: 0.7 }, wings: { bold: 1.3 }, heavy: { careful: 1.2, stubborn: 1.3 }, through: { bold: 1.6, stubborn: 1.5, careful: 0.6, cunning: 0.7 }, wait: { careful: 1.9, stubborn: 1.5, bold: 0.35 },
  flight: { cunning: 1.7, stubborn: 0.5, bold: 0.8 }, rush: { bold: 1.6, careful: 0.35, cunning: 0.6 }, hidden: { cunning: 1.5, careful: 1.5, bold: 0.7 }, shoot: { careful: 1.3, bold: 0.7 }, horse: { bold: 1.4, careful: 0.8 }, ditch: { careful: 1.3, stubborn: 1.3 },
};
export const suits = (t: Temper, plan: string): number => TEMPER[plan]?.[t] ?? 1;
/** How ready he is to give up a plan that fails, and to change for no reason that anybody can see. */
export const TURNS: Record<Temper, { fail: number; whim: number }> = { bold: { fail: 0.35, whim: 0.1 }, careful: { fail: 0.45, whim: 0.06 }, cunning: { fail: 0.55, whim: 0.17 }, stubborn: { fail: 0.12, whim: 0.03 } };
const LIES: Record<Temper, number> = { bold: 0.05, careful: 0.08, cunning: 0.22, stubborn: 0.04 };
export function mindOf(s: Dice, u: Wits | undefined, by: Bag<Temper>): Mind {
  const t = u?.t ?? pick(s, by) ?? 'bold';
  return { t, w: u?.w ?? 0.6, lie: clamp(LIES[t] + (u?.lie ?? 0.04), 0, 0.5) * (u?.clear ?? 1), plan: u?.plan ?? '', at: u?.at ?? -1, on: 1, from: 0.5, was: [], ...(u?.ways ? { ways: u.ways } : {}), saw: {}, hist: [], sign: [] };
}
/** He gives up a plan that fails: said in one of four ways, so that it is not the same line after every battle (R765). */
export const GAVE_UP: readonly string[] = ['His first plan was failing, and he had another.', 'He saw it go wrong, and tried something else.', 'His plan was not working, so he gave it up.', 'He lost faith in his own plan, and changed it.'];
export const gaveUp = (turn: number, x: number): string => GAVE_UP[(turn + Math.abs(Math.round(x))) % GAVE_UP.length];
export const says = (m: Mind, turn: number, why: string, first = false): void => { if (!m.why || !first) { m.why = why; m.whyAt = turn; } };

// —— the field ——
export type Scheme = 'envelop' | 'wings' | 'heavy' | 'through' | 'wait' | 'flight' | 'rush' | 'hidden' | 'shoot' | 'horse' | 'ditch';
/** What each people has been known to try. */
export const LIKES: Record<Style, Bag<Scheme>> = {
  punic: { envelop: 3, heavy: 2, flight: 1.6, wings: 1.6, hidden: 1.6, horse: 1.6, wait: 0.8 }, host: { rush: 3, through: 2, wings: 1.7, flight: 1.5, heavy: 1.4, hidden: 0.8 },
  riders: { shoot: 3, flight: 2.6, horse: 1.9, envelop: 1.4, wait: 1 }, mailed: { shoot: 2.4, through: 2.2, horse: 1.8, wings: 1.5, wait: 1.2, flight: 1 },
  pikes: { through: 2.2, wings: 1.8, heavy: 2.2, wait: 1.8, horse: 1.6, hidden: 1 }, hillmen: { flight: 2.6, rush: 2, hidden: 1.7, shoot: 1.4, wings: 1.3, wait: 1 },
  romans: { heavy: 2.2, through: 1.8, wait: 1.8, wings: 1.8, hidden: 1.6, horse: 1.2, envelop: 0.8 }, slaves: { rush: 2.6, through: 2, wings: 1.8, heavy: 1.5, flight: 1.2, horse: 0.8 },
};
export const BY: Record<Style, Bag<Temper>> = { punic: { cunning: 4, bold: 2, careful: 2, stubborn: 1 }, host: { bold: 5, stubborn: 2, cunning: 2 }, riders: { cunning: 4, careful: 2, bold: 2 }, mailed: { bold: 3, stubborn: 2, careful: 2, cunning: 1 }, pikes: { careful: 3, stubborn: 3, bold: 2, cunning: 1 }, hillmen: { cunning: 4, bold: 3, stubborn: 2 }, romans: { bold: 2, careful: 3, stubborn: 3, cunning: 1 }, slaves: { bold: 5, cunning: 3, stubborn: 2 } };
/** how long a plan is good for */
const RUNS: Record<Scheme, number> = { envelop: 5, wings: 5, heavy: 5, through: 4, wait: 5, flight: 4, rush: 3, hidden: 5, shoot: 5, horse: 5, ditch: 9 };

const mounted = (a: Acies): boolean => a.style === 'riders' || a.style === 'mailed';
export const ends = (a: Acies, i: number): boolean => (mounted(a) ? a.foe.length > 3 && (i === 0 || i === a.foe.length - 1) : !!a.foe[i].horse);
const inner = (a: Acies, i: number): number => (i < (a.mine.length - 1) / 2 ? i + 1 : i - 1);
const mid = (a: Acies): number => Math.floor((a.mine.length - 1) / 2);
const might = (l: Acies['mine'], k: (i: number) => boolean): number => l.reduce((n, b, i) => n + (k(i) && b.up ? b.q * b.str * b.nerve / 1e4 : 0), 0);
const arrows = (a: Acies): boolean => mounted(a) || (a.shots ?? 0) > 0;

/** What a turn of a plan would have a body do, before he looks at you: more to a thing the likelier it is. */
export function wish(a: Acies, plan: Scheme, at: number, i: number): Bag<FoeAct> {
  const b = a.foe[i], ride = ends(a, i), c = mid(a), into = inner(a, i), deep = [i - 1, i + 1].filter((j) => a.mine[j]?.up && a.mine[j].pos >= 1), last = a.turn >= a.of - 1;
  if (!b.up) return { stand: 1 };
  if (!a.mine[i].up) return ride && a.mine[into]?.up ? { flank: 5, stand: 0.6 } : b.tired > 25 ? { rest: 3, stand: 1 } : { stand: 1 };
  let w: Bag<FoeAct> = { stand: 2 }; const near = i === at || i === (at === 0 || at === a.mine.length - 1 ? inner(a, at) : at), far = Math.abs(i - at) >= 2;
  switch (plan) {
    case 'envelop': w = ride ? { flank: a.turn >= 2 ? 3.4 : 1, press: 1, stand: 1.4 } : i === c ? { feign: 4, stand: 1.6, rest: 0.8, press: 0.6 } : { press: 2, stand: 2, feign: 0.4 }; break;
    case 'wings': w = ride ? { press: 2.4, flank: 2.2, stand: 1, charge: 0.8 } : i === c ? { stand: 4, rest: 1.2, feign: 0.5, press: 0.4 } : { charge: 2, press: 3, stand: 1.2 }; break;
    case 'heavy': w = ride ? (far ? { stand: 3.4, rest: 0.6, press: 0.4 } : { flank: 3, press: 1.8, stand: 0.8 }) : near ? { charge: 2.6, press: 3, stand: 0.8 } : far ? { stand: 3.6, rest: 1.6, feign: 1 } : { press: 1.2, stand: 3, rest: 0.4 }; break;
    case 'through': w = ride ? { stand: 2.6, flank: 1, press: 0.7 } : i === at ? { charge: 3.4, press: 3, stand: 0.7 } : { stand: 3, press: 1.4, rest: 0.6 }; break;
    case 'wait': w = ride ? { stand: 3.4, flank: 0.6, rest: 0.8 } : a.mine[i].tired > 38 ? { press: 3, charge: 1.6, stand: 1.4 } : { stand: 4, rest: 1.6, feign: 0.5, press: 0.4 }; break;
    case 'flight': w = ride ? { flank: 1.8, stand: 2, feign: 0.8 } : i === at || (a.turn >= 2 && i === (at + a.turn) % 3 + 1) ? { feign: 4.4, stand: 0.8, rest: 0.8, press: 0.4 } : { stand: 2.2, press: 1.5, feign: 0.7, charge: 0.4 }; break;
    case 'rush': w = ride ? { press: 2, flank: 1.6, charge: 1, stand: 1 } : { charge: 3, press: 2.2, stand: 1 }; break;
    case 'hidden': w = ride ? { stand: 2.6, flank: 1, press: 0.6 } : i === (a.second ?? at) ? { press: 2.4, charge: 1.6, stand: 1.6 } : { stand: 3, press: 1, feign: 0.8, rest: 0.6 }; break;
    case 'shoot': w = ride ? { stand: 1.6, flank: 1.2, feign: 0.8 } : { shoot: 4.2, stand: 1.2, feign: 1.3, rest: 0.6 }; break;
    case 'horse': w = ride ? (a.turn >= 3 ? { flank: 2.6, press: 2, charge: 1, stand: 0.6 } : { press: 3, charge: 2.6, stand: 0.8 }) : { stand: 3.4, press: 1, rest: 0.8, feign: 0.3 }; break;
    case 'ditch': w = ride ? { stand: 2.6, flank: 0.9 } : a.mine[i].tired > 52 ? { press: 2, stand: 1.6 } : { stand: 3.2, rest: 1.8, press: 0.2 }; break;
  }
  if (mounted(a) && !ride) { // they who all ride come to shoot, and go away again
    w.shoot = (w.shoot ?? 0) + (plan === 'through' && i === at ? 0.4 : 1.6); if (w.press) { w.charge = (w.charge ?? 0) + w.press * 0.45; w.press *= 0.35; } w.feign = (w.feign ?? 0) + 0.5; w.stand = (w.stand ?? 0) * 0.45;
  } else if (arrows(a) && !ride) w.shoot = (w.shoot ?? 0) + 0.7;
  if (!arrows(a)) delete w.shoot;
  if (deep.length && !ride && plan !== 'ditch' && plan !== 'shoot') w.close = plan === 'flight' || plan === 'envelop' ? 6 : 1.5;
  if (elephantsAt(a, i)) w.beasts = a.turn <= 3 ? 3 : 6;
  if (mounted(a) && !ride && b.tired > 14 && b.tired <= 62) w.rest = (w.rest ?? 0) + 1.2; // they who all ride let their horses blow, out of reach
  if (ride && !a.mine[into]?.up) delete w.flank;
  const t = b.tired, k = (x: FoeAct, v: number) => { if (w[x]) w[x]! *= v; };
  if (t > 62) { w.rest = (w.rest ?? 0) + (last ? 0.6 : 5); k('charge', 0.08); k('press', 0.16); k('flank', 0.25); } else if (t > 40) { w.rest = (w.rest ?? 0) + 0.9; k('charge', 0.5); }
  if (t < 14) k('rest', 0.35);
  if (last) { k('rest', 0.3); k('feign', 0.4); k('press', 1.6); k('charge', 1.6); }
  return w;
}
/** What each thing he can do is worth to him against each thing that you can do, over what it is worth against all of them. */
const TELLS: Record<FoeAct, Record<Act, number>> = {
  stand: { stand: 0, hold: 1, press: -4, give: 4, wheel: -2 }, press: { stand: 2, hold: -5, press: 0, give: 5, wheel: 5 }, charge: { stand: 5, hold: -8, press: 6, give: -10, wheel: 10 },
  feign: { stand: -2, hold: -3, press: 13, give: 0, wheel: 0 }, shoot: { stand: 0, hold: 5, press: 0, give: 4, wheel: -2 }, rest: { stand: 0, hold: 5, press: -10, give: 4, wheel: -2 },
  flank: { stand: 0, hold: -1, press: -7, give: 6, wheel: 7 }, beasts: { stand: 2, hold: 4, press: 1, give: -9, wheel: 2 }, close: { stand: 1, hold: 1, press: 6, give: -8, wheel: 0 },
};
const ACTS: readonly Act[] = ['hold', 'press', 'give', 'wheel'];
/** What he thinks that you will do at a place. */
export function thinks(a: Acies, m: Mind, i: number): Record<Act, number> {
  const turns = a.turn - 1, out = { stand: 1, hold: 0.24, press: 0.26, give: 0.06, wheel: 0.08 } as Record<Act, number>;
  for (const x of ACTS) out[x] = Math.max(out[x] * 0.5, rate(m, `${x[0]}${i}`, turns));
  if (m.same && m.same.n >= 2) for (const x of ACTS) out[x] = m.same.key.includes(`${x[0]}${i} `) ? 0.85 : out[x] * 0.4;
  out.stand = Math.max(0.12, 1 - ACTS.reduce((n, x) => n + out[x], 0)); const sum = out.stand + ACTS.reduce((n, x) => n + out[x], 0); for (const x of [...ACTS, 'stand' as Act]) out[x] /= sum;
  return out;
}
/** how much he makes of it: more, the more battles of yours he has heard about */
const HEED = 0.5, heed = (m: Mind): number => HEED * (m.w + 1.1 * Math.min(1, m.w * 1.3) * (m.ways ? m.ways.n / (m.ways.n + 3) : 0));
export function mean(a: Acies, m: Mind, i: number, w = wish(a, m.plan as Scheme, m.at, i)): Bag<FoeAct> {
  const you = a.mine[i].up ? thinks(a, m, i) : undefined, out: Bag<FoeAct> = {}, hole = a.mine[i].up && (a.mine[i].nerve < 38 || a.mine[i].tired > 62) ? 1 + 1.6 * m.w : 1;
  for (const [x, v] of Object.entries(w) as [FoeAct, number][]) out[x] = v * (you ? Math.exp(heed(m) * (Object.keys(you) as Act[]).reduce((n, y) => n + you[y] * TELLS[x][y], 0)) : 1) * (x === 'press' || x === 'charge' ? hole : 1);
  return out;
}

/** Which plans he has a mind to, with what is on the field and what he has heard. What everybody can see is in it when `m` is left out. */
export function leaning(a: Acies, t: Temper, m?: Mind): Bag<Scheme> {
  const out: Bag<Scheme> = {}, horse = might(a.foe, (i) => ends(a, i)) / Math.max(0.05, might(a.mine, (i) => !!a.mine[i].horse)), all = a.mine.length > 3, dug = a.design?.d === 'ditch';
  for (const [x, v] of Object.entries(LIKES[a.style]) as [Scheme, number][]) {
    let w = v * suits(t, x);
    if (!mounted(a) && all && (x === 'horse' || x === 'envelop')) w *= clamp(horse, 0.35, 1.7);
    if (x === 'horse' && !all) w = 0; if (x === 'hidden' && !a.foeReserve) w *= 0.3;
    if ((x === 'rush' || x === 'through') && !a.reserve) w *= 1.25; if (x === 'shoot' && !arrows(a)) w *= 0.15;
    if (m) w *= 1 + (heard(a, m, x)[0] - 1) * Math.min(1, m.w * 1.3);
    if (m?.was.includes(x)) w *= 0.25;
    out[x] = w;
  }
  if (dug) out.ditch = 4;
  return capped(out);
}
const SIDE = ['the left', 'the middle', 'the right'];
/** What he has heard of you, as it bears upon a plan: how much more he likes it, where it should fall, and what is said of it afterwards. */
function heard(a: Acies, m: Mind, x: Scheme): [number, number?, string?] {
  const h = m.ways; if (!h || h.n < 1) return [1]; const sure = h.n / (h.n + 1.5), n = a.mine.length, c = mid(a);
  const go = Array.from({ length: n }, (_, i) => (h.k[`p${i}`] ?? 0) + (h.k[`w${i}`] ?? 0)), at = (l: number[]) => l.reduce((q, i) => q + (go[i] ?? 0), 0), left = at(n > 3 ? [0, 1] : [0]), right = at(n > 3 ? [3, 4] : [2]), middle = go[c], all = left + right + middle;
  const hold = Array.from({ length: n }, (_, i) => h.k[`h${i}`] ?? 0).reduce((q, v) => q + v, 0), wing = right > left ? 2 : 0, one = Math.max(left, right), lean = clamp((one - Math.min(left, right)) * 1.6, 0, 1), side = n > 3 ? (wing ? 3 : 1) : wing;
  const up = (v: number, where?: number, why?: string): [number, number?, string?] => [1 + sure * v, where, why], strike = `He had heard that you strike with ${SIDE[wing]}.`;
  switch (x) {
    case 'flight': return middle > one && middle > 0.35 ? up(2.2 * middle, c, 'He had heard that you go straight for the middle.') : all > 0.7 ? up(2.4 * Math.min(1, all / 1.6), lean > 0.3 ? side : c, lean > 0.3 ? strike : 'He had heard that you follow whoever runs.') : [1];
    case 'envelop': return middle > 0.35 ? up(3 * middle, undefined, 'He had heard that you go straight for the middle.') : [1];
    case 'hidden': return lean > 0.3 ? up(1.6 * lean, side, strike) : (h.k.r ?? 0) > 0.5 ? up(1, undefined, 'He had heard that you send your reserve in early.') : [1];
    case 'heavy': return lean > 0.3 ? up(1.5 * lean, n > 3 ? (wing ? 0 : 4) : wing ? 0 : 2, strike) : hold > 1.1 ? up(0.6) : [1];
    case 'shoot': return hold > 0.9 ? up(1.6 * Math.min(1, hold / 1.6), undefined, 'He had heard that you stand and wait.') : [1];
    case 'wait': return all > 1.1 ? up(1.1, undefined, 'He had heard that you come on in the first hour.') : hold > 1 ? [1 - 0.5 * sure] : [1];
    case 'through': return hold > 1.1 ? [1 - 0.3 * sure] : [1];
    default: return [1];
  }
}
const place = (s: Dice, a: Acies, m: Mind, x: Scheme): number => {
  const n = a.mine.length, c = mid(a), thin = (l: number[]): number => { const w = Object.fromEntries(l.map((i) => [i, a.mine[i].up ? 1 + 3 * Math.max(0, 1 - a.mine[i].q * a.mine[i].nerve / 70) : 2])); return Number(pick(s, w)); };
  const hint = heard(a, m, x)[1]; if (hint !== undefined && rand(s as GameState) < 0.3 + 0.5 * Math.min(1, m.w)) return hint;
  return x === 'heavy' ? thin(n > 3 ? [0, 4] : [0, 2]) : x === 'through' || x === 'hidden' ? thin(n > 3 ? [1, 2, 3] : [0, 1, 2]) : x === 'flight' ? (n > 3 ? 1 : 0) + Math.floor(rand(s as GameState) * 3) : c;
};
const DESIGNED: Record<string, Scheme> = { envelop: 'envelop', oblique: 'heavy', wedge: 'through', feign: 'flight', ditch: 'ditch', rush: 'rush', harass: 'shoot' };
/** The plan of the day, drawn before anybody is up. */
export function dawn(s: Dice, a: Acies, u?: Wits): Mind {
  const m = mindOf(s, u, BY[a.style]), d = a.design && a.design.d !== 'line' ? DESIGNED[a.design.d] : undefined;
  if (a.beasts) m.tusk = 1 + Math.floor(rand(s as GameState) * Math.max(1, a.foe.length - 2)); if (a.beasts && a.foe.length <= 3) m.tusk = Math.floor(rand(s as GameState) * a.foe.length);
  a.mind = m; begin(s, a, m, m.plan as Scheme || d || pick(s, leaning(a, m.t, m)) || 'wait', u?.at ?? (d ? a.design!.at : undefined));
  if (!m.ways || d) return m; const x = heard(a, m, m.plan as Scheme); if (x[2] && x[0] > 1.3) says(m, 1, x[2]);
  return m;
}
function begin(s: Dice, a: Acies, m: Mind, x: Scheme, at?: number): void { m.plan = x; m.at = at ?? place(s, a, m, x); m.on = a.turn; m.from = 1 - level(a); }
const level = (a: Acies): number => { const w = (l: Acies['mine'], r: boolean) => l.reduce((n, b) => n + (b.up ? b.nerve * (0.4 + 0.6 * b.str / 100) : 0), 0) + (r ? 28 : 0), x = w(a.mine, a.reserve), y = w(a.foe, a.foeReserve); return clamp(0.5 + (x - y) / (x + y + 60), 0, 1); };
/** He looks at how it goes, and may think again. */
export function think(s: Dice, a: Acies, m: Mind): void {
  if (m.plan === 'ditch') { if (level(a) < 0.62 || rand(s as GameState) > 0.3) return; }
  const now = 1 - level(a), x = m.plan as Scheme, old = a.turn - m.on, t = TURNS[m.t], fails = old >= 1 && now < m.from - 0.05, over = old >= RUNS[x], whim = rand(s as GameState) < t.whim;
  if (!(fails && rand(s as GameState) < t.fail) && !(over && rand(s as GameState) < 0.6) && !whim) return;
  m.was = [...m.was.filter((y) => y !== x), x]; begin(s, a, m, pick(s, leaning(a, m.t, m)) ?? 'wait');
  if (fails) says(m, a.turn, gaveUp(a.turn, a.foe[0].str + a.mine[1].nerve), true); else if (whim && a.turn > 2) says(m, a.turn, 'Their general changed his mind, and never told his officers why.', true);
}
/** One turn of it. The second line and the elephants are his too. */
export function turnOf(s: Dice, a: Acies, m: Mind): FoePlan[] {
  const wide = Array.from({ length: a.foe.length }, (_, i) => i).filter((i) => !ends(a, i));
  if (a.foeReserve && a.second === undefined && !(a.prize?.k === 'ford' && a.prize.by === 'mine')) {
    const worst = [...wide].sort((x, y) => (a.foe[x].up ? a.foe[x].nerve : 5) - (a.foe[y].up ? a.foe[y].nerve : 5))[0], bad = !a.foe[worst].up || a.foe[worst].nerve < 40, r = rand(s as GameState);
    if (m.plan === 'hidden' ? a.turn >= 2 && r < 0.55 : bad ? r < 0.7 : a.turn >= a.of - 2 ? r < 0.7 : a.turn >= 3 && r < 0.3) a.second = m.plan === 'hidden' && !bad ? [...wide].sort((x, y) => (a.mine[x].up ? a.mine[x].nerve * a.mine[x].q : 0) - (a.mine[y].up ? a.mine[y].nerve * a.mine[y].q : 0))[0] : worst;
  }
  const plan = a.foe.map((_b, i): FoePlan => { const act = pick(s, mean(a, m, i)) ?? 'stand'; const deep = [i - 1, i + 1].filter((j) => a.mine[j]?.up && a.mine[j].pos >= 1); return { act, ...(act === 'flank' ? { to: inner(a, i) } : act === 'close' ? { to: deep[0] } : {}) }; });
  if (a.shots !== undefined && !mounted(a)) { let left = a.shots; for (const p of plan) if (p.act === 'shoot') { if (left > 0) left--; else p.act = 'stand'; } a.shots = left; }
  return plan;
}

// —— what can be seen ——
/** Ranks that close up, standards on the move, gaps in the line, men who stand easy; and for horse, a column, a line, loose reins. */
export type Sign = 'close' | 'stir' | 'gaps' | 'still' | 'column' | 'loose';
const SEEN: Record<FoeAct, Bag<Sign>> = {
  charge: { close: 0.8, stir: 0.18, still: 0.02 }, press: { close: 0.32, stir: 0.62, still: 0.06 }, close: { close: 0.4, stir: 0.35, still: 0.25 }, beasts: { stir: 0.6, gaps: 0.4 },
  shoot: { gaps: 0.8, stir: 0.12, still: 0.08 }, feign: { gaps: 0.68, still: 0.22, stir: 0.1 }, rest: { still: 0.76, gaps: 0.24 }, stand: { still: 0.8, stir: 0.1, close: 0.05, gaps: 0.05 }, flank: { column: 0.8, loose: 0.2 },
};
const RIDES: Bag<FoeAct> = { charge: 1, press: 1, stand: 1, rest: 1, feign: 1, shoot: 1 };
const RIDDEN: Record<string, Bag<Sign>> = { charge: { close: 0.6, column: 0.4 }, press: { close: 0.5, column: 0.4, loose: 0.1 }, stand: { loose: 0.68, close: 0.2, column: 0.12 }, rest: { loose: 0.9, close: 0.1 }, feign: { loose: 0.55, column: 0.45 }, shoot: { loose: 0.6, column: 0.4 }, close: { column: 0.6, close: 0.4 }, beasts: { close: 1 } };
/** how a thing that he means to do looks from outside; from near by there is less doubt about it */
export function looks(a: Acies, i: number, x: FoeAct, near = false): Bag<Sign> { const l = shares(ends(a, i) && x in RIDES ? RIDDEN[x] : SEEN[x]); if (!near) return l; const out: Bag<Sign> = {}; for (const [k, v] of Object.entries(l) as [Sign, number][]) out[k] = v ** 3; return shares(out); }
/** whether you, or riders of yours, are close enough to be sure of what you see */
export const near = (a: Acies, i: number): boolean => !!a.mind?.look && a.mind.look.until >= a.turn && Math.abs(a.mind.look.at - i) <= 1 || (a.lead >= 0 && a.lead === i);
export function show(s: Dice, a: Acies, m: Mind): void {
  m.sign = a.foe.map((b, i) => { if (!b.up) return ''; const lie = !near(a, i) && rand(s as GameState) < m.lie * (a.eye ? 0.6 : 1), act = lie ? pick(s, a.plan[i].act === 'charge' || a.plan[i].act === 'press' || a.plan[i].act === 'flank' ? { stand: 1, rest: 1, feign: 0.6 } : { charge: 1, press: 1 })! : a.plan[i].act; return pick(s, looks(a, i, act, near(a, i))) ?? 'still'; });
  const real = a.second !== undefined && a.foeReserve && rand(s as GameState) < 0.85 ? a.second : undefined, fake = real === undefined && rand(s as GameState) < 0.06 + m.lie * 0.5 ? Math.floor(rand(s as GameState) * a.foe.length) : undefined;
  if (real === undefined && fake === undefined) delete m.dust; else m.dust = real ?? fake;
}
/** What your riders have seen: one true thing about him as he stands, and never what he means to do. */
export function report(a: Acies, m: Mind, name: (i: number) => string): string {
  const i = m.look!.at, e = a.foe[i];
  if (m.dust !== undefined && !(a.foeReserve && a.second === m.dust)) return `The dust behind ${name(m.dust)} is boys with branches`;
  if (a.foeReserve && a.second !== undefined) return 'Their second line has left its place';
  if (e.up && e.tired > 45) return `Those against ${name(i)} are leaning on their shields`;
  if (e.up && m.sign[i] === 'gaps' && e.tired < 25) return `Those against ${name(i)} leave gaps, and yet they are fresh`; // men who rest are tired; men who lure are not
  if (m.plan === 'heavy' || m.plan === 'through') return `He himself has ridden behind those against ${name(ends(a, m.at) ? inner(a, m.at) : m.at)}`;
  if (m.plan === 'hidden' || (m.plan === 'wait' && a.foeReserve)) return 'He has kept good men behind his line';
  if (m.plan === 'envelop' || m.plan === 'horse') return 'His horse has had water, and tight girths';
  if (m.plan === 'flight' || m.plan === 'shoot') return 'The road behind him has been kept clear';
  return e.tired < 15 ? `Those against ${name(i)} are fresh` : 'His men have eaten, and stand in their ranks';
}
/** What you did is written down: he was looking. */
export function noted(a: Acies, m: Mind, orders: readonly Order[]): void {
  const keys = orders.filter((o) => ACTS.includes(o.act as Act)).map((o) => `${o.act[0]}${o.lane}`); for (const k of keys) m.saw[k] = (m.saw[k] ?? 0) + 1;
  if (orders.some((o) => o.act === 'reserve') && a.turn <= 3) m.saw.r = 1;
  if (a.man?.on === a.turn) m.saw[`m${a.man.k.replace(/\d/, '')}`] = 1; // a move of the whole line is remembered whole (R783)
  if (orders.some((o) => o.act === 'press' && a.plan[o.lane]?.act === 'feign')) m.saw.f = (m.saw.f ?? 0) + 1;
  const key = [...keys].sort().map((k) => `${k} `).join(''); m.same = key && m.same?.key === key ? { key, n: m.same.n + 1 } : { key, n: 1 }; if (m.same.n === 2 && m.w >= 0.5) says(m, a.turn, 'You gave the same orders twice, and their general saw it.', true);
  m.hist = [...m.hist, a.plan.map((p) => p.act)].slice(-9);
}
/** What this day has shown of you, for those who come after him. */
export const shown = (m: Mind, turns: number): Record<string, number> => Object.fromEntries(Object.entries(m.saw).map(([k, v]) => [k, k === 'r' || /^m[a-z]/.test(k) ? v : Math.round((v / Math.max(1, turns)) * 100) / 100]));

// —— what a man of sense makes of it, who does not know ——
interface Reading { plans: Bag<Scheme>; lanes: Bag<FoeAct>[] }
const spots = (a: Acies, x: Scheme): number[] => { const all = a.mine.map((_b, i) => i), n = all.length; return x === 'heavy' ? [0, n - 1] : x === 'through' || x === 'hidden' || x === 'flight' ? (n > 3 ? [1, 2, 3] : all) : [mid(a)]; };
/** What he may be about, by who he is, by what he did in the last turns and by all that can be seen of his line together; and what each
 *  body of his may do next, by that and by its own sign. */
/** Is there a line of elephants in front of this part of his? */
export const elephantsAt = (a: Acies, i: number): boolean => !!a.beasts && !!a.mind && (a.mind.tusk === i || (!!a.mind.wide && i > 0 && i < a.foe.length - 1));
export function reading(a: Acies, m: Mind, sees?: (i: number) => boolean): Reading {
  const lean = shares(leaning(a, m.t)), plans: Bag<Scheme> = {}, lanes = a.foe.map((): Bag<FoeAct> => ({})), past = sees ? m.hist.slice(-2) : [];
  const told = a.foe.map((_b, i) => { const s = sees?.(i) ? (m.sign[i] as Sign | '') : ''; if (!s) return undefined; const by: Bag<FoeAct> = {}, close = near(a, i), doubt = close ? 0.01 : 0.02 + m.lie * 0.25; return (y: FoeAct) => (by[y] ??= (looks(a, i, y, close)[s] ?? 0) * (1 - (close ? 0 : m.lie)) + doubt); });
  for (const [x, v] of Object.entries(lean) as [Scheme, number][]) { if (v <= 0) continue; const l = spots(a, x); for (const at of l) {
    let w = v / l.length; const by = a.foe.map((_b, i) => { const p = shares(wish(a, x, at, i)); for (const h of past) w *= 0.3 + (p[h[i] as FoeAct] ?? 0); const f = told[i]; if (!f) return p; let sum = 0; for (const y of Object.keys(p) as FoeAct[]) { p[y]! *= f(y); sum += p[y]!; } w *= sum; for (const y of Object.keys(p) as FoeAct[]) p[y]! /= sum || 1; return p; });
    plans[x] = (plans[x] ?? 0) + w; by.forEach((p, i) => { for (const [y, q] of Object.entries(p) as [FoeAct, number][]) lanes[i][y] = (lanes[i][y] ?? 0) + q * w; });
  } }
  return { plans: shares(plans), lanes: lanes.map(shares) };
}
/** A day on which he may do any of the things that can be expected of him: for those who weigh it without knowing (conquest/augur.ts). */
export function forget(s: Dice, a: Acies, seen: (i: number) => boolean = () => true): Acies {
  const m = a.mind; if (!m) return a; const g = reading(a, m, (i) => seen(i) || near(a, i)), l = a.foe.map((b, i): FoePlan => { const act = b.up ? pick(s, g.lanes[i]) ?? 'stand' : 'stand', deep = [i - 1, i + 1].filter((j) => a.mine[j]?.up && a.mine[j].pos >= 1); return { act, ...(act === 'flank' ? { to: inner(a, i) } : act === 'close' ? { to: deep[0] ?? i } : {}) }; });
  const x = pick(s, g.plans) ?? 'wait', out: Acies = { ...a, plan: l, mind: { ...m, saw: { ...m.saw }, was: [...m.was], plan: x, at: 2 } }; if (a.foeReserve) delete out.second; out.mind!.at = place(s, out, { ...m, ways: undefined }, x); return out;
}
