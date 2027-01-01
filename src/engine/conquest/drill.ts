// Practice (R749): what a sign may mean is learnt by answering it. A problem is one body of the enemy with a sign over it, out of a
// battle that was really fought up to that hour: the same generals, the same plans, the same dice, and the first body that shows the
// sign is taken as it is. So a sign means here what it means in a war, as often, and is as often a lie. An order is given; then he
// does what he meant to do, by the rules of the field (acies.ts), the wall (obsidio.ts) and the sea (navalia.ts), and the order is
// weighed against it. Nothing here is a second table: the shares are signa.ts's, "what else there is to see" is asked of mens.ts.
// The front rank, where nobody has a sign, is drillRank.ts. Everything is drawn from the dice that are handed in.
import * as Field from '../acies';
import * as Wall from '../obsidio';
import * as Sea from '../navalia';
import type { Acies, FoeAct, FoePlan, Order } from '../acies';
import type { Move, Obsidio } from '../obsidio';
import type { Navalia, Signal } from '../navalia';
import { rashOrders } from '../acies';
import { rashMoves } from '../obsidio';
import { rashSignals } from '../navalia';
import { soundMoves, soundOrders, soundSignals, unknown } from '../consulta';
import { looks as onField, near as nearField, reading, TEMPERS, type Mind, type Temper, type Sign as FieldSign } from '../mens';
import { looks as onSea, type Sign as SeaSign } from '../mensMaris';
import { looks as onWall, type Sign as WallSign } from '../mensMuri';
import { rand } from '../rng';
import { fieldMeans, seaMeans, wallMeans, type Meaning } from '../signa';
import type { GameState } from '../types';
import { foretold } from './augur';
import { playField, playSea, playWall, type Teller, type Told } from './tale';

export type Dice = { rng: number };
/** the five things that can be practised; `out`: before a wall, `in`: behind it */
export type Subject = 'field' | 'out' | 'in' | 'sea' | 'rank';
export type Signed = Exclude<Subject, 'rank'>;
export const SUBJECTS: readonly Subject[] = ['field', 'out', 'rank', 'in', 'sea'];
type Any = Acies | Obsidio | Navalia;
export type Answer = Order | Move | Signal;
/** the signs that the other side can give, in the order in which they are easiest learnt */
export const SIGNS: { field: readonly FieldSign[]; out: readonly WallSign[]; in: readonly WallSign[]; sea: readonly SeaSign[] } = {
  field: ['still', 'close', 'gaps', 'stir', 'column', 'loose'], out: ['torches', 'gate', 'crowd', 'hammers', 'quiet'],
  in: ['ladders', 'timber', 'engines', 'earth', 'watch', 'quiet'], sea: ['oars', 'decks', 'quiet', 'smoke', 'swing'],
};
/** how many are asked in a row */
export const ROW: Record<Signed, number> = { field: 7, out: 6, in: 7, sea: 6 };

/** One question: a body of his (`at`), its sign, and so many days that may come of it, for him who weighs them without knowing. */
export interface Problem { k: Signed; x: Any; at: number; sign: string; days: Any[]; /** what the sign can mean here, all of it together one */ means: Meaning[]; /** what else was to be seen, and how much likelier it made each thing */ clues: { say: string; of: Record<string, number> }[] }

const whole = <T extends string>(l: Meaning<T>[]): Meaning<T>[] => { const sum = l.reduce((n, [, v]) => n + v, 0) || 1; return l.map(([a, v]): Meaning<T> => [a, v / sum]).sort((a, b) => b[1] - a[1]); };
export const meansOf = (k: Signed, x: Any, at: number): Meaning[] => whole((k === 'field' ? fieldMeans(x as Acies, at) : k === 'sea' ? seaMeans(x as Navalia, at) : wallMeans(x as Obsidio, at)) as Meaning[]);
/** The same in tenths, for a picture of ten: nobody who is named goes without one. */
export function tenths(l: readonly Meaning[], of = 10): [string, number][] {
  const raw = l.map(([a, v]) => ({ a, v: v * of, n: Math.max(1, Math.floor(v * of)) })); let left = of - raw.reduce((n, x) => n + x.n, 0);
  for (const x of [...raw].sort((p, q) => q.v - q.n - (p.v - p.n))) { if (left <= 0) break; x.n++; left--; } while (left < 0) { const x = [...raw].sort((p, q) => q.n - p.n)[0]; x.n--; left++; }
  if (left > 0 && raw[0]) raw[0].n += left; return raw.map((x) => [x.a, x.n]);
}
/** What he does at a place this turn. */
export function doing(k: Signed, x: Any, at: number): string {
  if (k === 'field') return (x as Acies).plan[at]?.act ?? 'stand'; if (k === 'sea') return (x as Navalia).plan.find((p) => p.lane === at && p.act !== 'reserve')?.act ?? 'stand';
  const l = (x as Obsidio).plan.filter((m) => m.at === at); return (l.find((m) => m.act !== 'shoot') ?? l[0])?.act ?? 'none';
}

// —— drawing one ——
const one = <T>(s: Dice, l: readonly T[]): T => l[Math.floor(rand(s as GameState) * l.length)];
const STYLES = ['punic', 'host', 'pikes', 'romans', 'hillmen', 'punic', 'host', 'riders', 'mailed', 'slaves'] as const, WAYS = ['bold', 'stubborn', 'cunning', 'many'] as const, BESIEGERS = ['romans', 'host', 'punic'] as const, FLEETS = ['tall', 'raiders', 'rowers', 'romans'] as const;
/** Three bodies out of a line of five: what stands there, and what it means to do, stays as it is. */
export function threeOf(a: Acies, from: number): Acies {
  const cut = <T>(l: readonly T[]): T[] => l.slice(from, from + 3), move = (i: number | undefined) => (i === undefined ? undefined : i - from), m = a.mind!;
  const mind: Mind = { ...m, at: m.at - from, sign: cut(m.sign), hist: m.hist.map(cut), ...(m.tusk !== undefined ? { tusk: m.tusk - from } : {}), saw: {}, was: [...m.was] }; delete mind.why; delete mind.look;
  if (m.dust !== undefined && m.dust >= from && m.dust < from + 3) mind.dust = m.dust - from; else delete mind.dust;
  const out: Acies = { ...a, mine: cut(a.mine).map((b) => ({ ...b })), foe: cut(a.foe).map((b) => ({ ...b })), land: cut(a.land), plan: cut(a.plan).map((p): FoePlan => { const to = move(p.to); return { act: p.act, ...(to !== undefined && to >= 0 && to < 3 ? { to } : {}) }; }), done: { ...a.done }, seen: [], lead: -1, small: true, reserve: false, foeReserve: false, mind, names: cut(LINE) };
  delete out.second; delete out.volleys; delete out.shots; if (a.shots) out.shots = a.shots; delete out.last; return out;
}
const LINE = ['your left horse', 'your left', 'your middle', 'your right', 'your right horse'];
/** Only the place that is asked about can be given an order: the rest of the line looks on. */
const ASKED = 'drill';
const lone = (o: { mark?: Record<string, number> }): number => o.mark?.at ?? 0;
Field.OWN[ASKED] = { orders: (a, lane, l) => (lane === lone(a) ? l.filter((o) => o.act === 'hold' || o.act === 'press' || o.act === 'give' || (o.act === 'wheel' && a.mind?.sign.length !== 3)) : []) };
Wall.OWN[ASKED] = { moves: (o, at, side, l) => (side !== o.side ? l : at === lone(o) ? l.filter((m) => m.at === at && !['ram', 'tower', 'mine'].includes(m.act)) : []) };
Sea.OWN[ASKED] = { signals: (n, lane, l) => (lane === lone(n) ? l.filter((x) => x.act !== 'reserve' && x.act !== 'scout' && x.act !== 'round') : []) };

/** what can be answered there */
export const answers = (p: Pick<Problem, 'k' | 'x' | 'at'>): Answer[] => (p.k === 'field' ? Field.ordersFor(p.x as Acies, p.at) : p.k === 'sea' ? Sea.signalsFor(p.x as Navalia, p.at) : Wall.movesFor(p.x as Obsidio, p.at));
const worthOf = (k: Signed, x: Any, l: readonly Answer[]): number => (k === 'field' ? Field.worth(x as Acies, l as Order[]) : k === 'sea' ? Sea.worth(x as Navalia, l as Signal[]) : Wall.worth(x as Obsidio, l as Move[]));

/** What the words beside a sign tell of it: how a body stands, what it did last turn, who the general is. Asked of the reading that every
 *  man of sense makes: how much likelier is each thing with this to be seen than without it? */
function cluesOf(a: Acies, i: number): Problem['clues'] {
  const m = a.mind!, sees = (): boolean => true, read = (b: Acies, n: Mind) => reading(b, n, sees).lanes[i] as Record<string, number>, now = read(a, m), out: Problem['clues'] = [], b = a.foe[i];
  const than = (say: string, other: Record<string, number>): void => { out.push({ say, of: Object.fromEntries(Object.entries(now).map(([x, v]) => [x, v / Math.max(0.02, other[x] ?? 0)])) }); };
  const as = (tired: number): Acies => ({ ...a, foe: a.foe.map((q, k) => (k === i ? { ...q, tired } : q)) });
  if (b.tired > 36) than(b.tired > 62 ? 'They were spent' : 'They were tired', read(as(16), m)); else if (a.turn > 1 && b.tired < 8) than('They were fresh', read(as(44), m));
  const last = m.hist[m.hist.length - 1]?.[i]; if (last) than(BEFORE[last as FoeAct] ?? 'They had stood', read(a, { ...m, hist: [] }));
  const rest = TEMPERS.filter((t) => t !== m.t).map((t) => read(a, { ...m, t })), mean: Record<string, number> = {}; for (const x of Object.keys(now)) mean[x] = rest.reduce((n, r) => n + (r[x] ?? 0), 0) / rest.length; than(`A ${m.t} general`, mean);
  return out;
}
const BEFORE: Partial<Record<FoeAct, string>> = { stand: 'They had stood', press: 'They had come on', charge: 'They had just charged', feign: 'They had drawn back', shoot: 'They had been shooting', rest: 'They had rested', flank: 'They had ridden round' };

const alone = <T extends { mind?: Mind }>(x: T, at: number): T => ({ ...x, rule: ASKED, mark: { at }, mind: { ...x.mind!, sign: x.mind!.sign.map((t, i) => (i === at ? t : '')) } });
/** One try: a battle is begun and fought for some turns; is there a body with that sign, where an order can be given? */
function draw(s: Dice, k: Signed, sign: string, want?: string): Problem | undefined {
  const turns = Math.floor(rand(s as GameState) * 5), p = 0.4 + rand(s as GameState) * 0.25, seed = (): Dice => ({ rng: Math.floor(rand(s as GameState) * 2 ** 31) });
  if (k === 'field') {
    const a = Field.newAcies(s as GameState, { p, style: one(s, STYLES), ground: one(s, ['plain', 'plain', 'hills'] as const) });
    for (let t = 0; t < turns && !a.over; t++) Field.takeTurn(s as GameState, a, rand(s as GameState) < 0.5 ? rashOrders(s as GameState, a) : soundOrders(a, { n: 4 }));
    if (a.over) return undefined; const wing = sign === 'column' || sign === 'loose', all = a.style === 'riders' || a.style === 'mailed', ok = (wing ? [0, 4] : [1, 2, 3]).filter((i) => a.mind!.sign[i] === sign && a.mine[i].up && a.foe[i].up && (!wing || !all)); if (!ok.length) return undefined;
    const i = one(s, ok), from = Math.max(0, Math.min(2, i - 1)), x = threeOf(a, from), at = i - from, d = seed(); if (!x.mine.every((b) => b.up) || !x.foe.every((b) => b.up) || !fits(k, alone(x, at), at, want)) return undefined;
    const days = Array.from({ length: 24 }, () => { const y = unknown('field', d, a).plan; return alone({ ...x, plan: threeOf({ ...a, plan: y }, from).plan }, at); });
    return { k, x: alone(x, at), at, sign, days, means: meansOf(k, x, at), clues: cluesOf(a, i) };
  }
  if (k === 'sea') {
    const n = Sea.newNavalia(s, { p, way: one(s, FLEETS), wind: one(s, ['ours', 'theirs', 'still', 'still'] as const) }), at = 2;
    for (let t = 0; t < turns && !n.over; t++) Sea.takeTurn(s, n, rand(s as GameState) < 0.6 ? rashSignals(s, n) : soundSignals(n, { n: 3 }));
    if (n.over || n.mind!.sign[at] !== sign || !n.mine[at].up || n.locked[at] || !fits(k, alone(n, at), at, want)) return undefined; const d = seed();
    return { k, x: alone(n, at), at, sign, days: Array.from({ length: 24 }, () => alone({ ...n, plan: unknown('sea', d, n).plan }, at)), means: meansOf(k, n, at), clues: [] };
  }
  const early = k === 'in' && (sign === 'earth' || sign === 'timber'); // they build in the first days, and hardly ever later: the wall is an old one then
  const thin = k === 'out' && rand(s as GameState) < 0.45; // an open wall with few men on it: then it is time to climb, and to shoot is to wait
  const o = Wall.newObsidio(s, k === 'out' ? { p, side: 'out', way: one(s, WAYS), site: one(s, ['plain', 'plain', 'harbour'] as const), ...(thin ? { wall: 12 + rand(s as GameState) * 30, foeMen: 22 + rand(s as GameState) * 32 } : { wall: 50 + rand(s as GameState) * 50, foeMen: 50 + rand(s as GameState) * 50 }) } : { p, side: 'in', way: one(s, BESIEGERS), site: 'plain', ...(early ? { wall: 60 + rand(s as GameState) * 24 } : {}) }), at = 1, more = k === 'out' ? 1 : 0;
  for (let t = 0; t < (early ? turns % 2 : turns + more) && !o.over; t++) Wall.takeTurn(s, o, k === 'out' && t === 0 ? [{ at, act: one(s, ['ram', 'ram', 'tower', 'mine'] as const) }, { at, act: 'guard' }].filter((m) => m.act !== 'mine' || o.site === 'plain') as Move[] : rand(s as GameState) < 0.6 ? rashMoves(s, o) : soundMoves(o, { n: 3 }));
  if (o.over || o.mind!.sign[at] !== sign || !fits(k, alone(o, at), at, want)) return undefined; const d = seed();
  return { k, x: alone(o, at), at, sign, days: Array.from({ length: 24 }, () => alone({ ...o, plan: unknown('siege', d, o).plan }, at)), means: meansOf(k, o, at), clues: [] };
}
export function problem(s: Dice, k: Signed, sign: string): Problem { for (let i = 0; i < 4000; i++) { const p = draw(s, k, sign); if (p && answers(p).length > 2) return p; } throw new Error(`no ${sign} in ${k}`); }
/** A row of them: every sign at least once, the first an easy one, no sign twice running, and never the same row again. */
export function rowOf(s: Dice, k: Signed): string[] {
  const all = [...SIGNS[k]] as string[], out = [...all]; while (out.length < ROW[k]) { const l = all.filter((x) => out.filter((y) => y === x).length < 2 && x !== all[0]); out.push(one(s, l)); }
  for (let i = out.length - 1; i > 1; i--) { const j = 1 + Math.floor(rand(s as GameState) * i); [out[i], out[j]] = [out[j], out[i]]; }
  for (let i = 1; i < out.length; i++) if (out[i] === out[i - 1]) { const j = out.findIndex((x, q) => q > 0 && x !== out[i] && out[q - 1] !== out[i] && out[q + 1] !== out[i] && q !== i && (out[i + 1] ?? '') !== x && out[i - 1] !== x); if (j > 0) [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

// —— weighing an answer ——
/** what each answer is worth on such a day, the best first */
const scale = (p: Pick<Problem, 'k' | 'x' | 'at'>, x: Any): [Answer, number][] => answers(p).map((o): [Answer, number] => [o, worthOf(p.k, x, [o])]).sort((a, b) => b[1] - a[1]);
/** An answer is good if it is the best there was, or so near to it that nobody would quarrel. */
const NEAR = 0.2;
/** ...before a town more is asked: arrows are never quite wrong there, and whoever shot at every sign would have learned nothing */
const CLOSE = 0.1, near = (k: Signed): number => (k === 'out' ? CLOSE : NEAR);
const good = (l: readonly [Answer, number][], v: number, near = NEAR): boolean => { const top = l[0][1], low = l[l.length - 1][1]; return top - v <= Math.max(1.5, (top - low) * near); };
/** What the buttons say of the orders (signa.ts, GOOD: "good if they come on"), as deeds. Whoever goes by the game's own words is not told
 *  that he misread, as long as the thing was half as good as the best: whether to stand or to go to meet men who come on is a near thing. */
export const SAID: Record<Signed, Record<string, readonly string[]>> = { field: { hold: ['press'], press: ['stand', 'rest'], give: ['charge'] }, out: { guard: ['sally', 'counter'], shoot: ['fire', 'mend'] }, in: { man: ['storm'], counter: ['mine'] }, sea: { ram: ['round'], shear: ['stand', 'board'], back: ['ram'] } };
/** ...and the other half of it: "good if nobody shoots" is no good reading where they shoot, unless nothing better was to be had (R751) */
export const NOT: Partial<Record<Signed, Record<string, string>>> = { in: { sally: 'guard', fire: 'shoot', mend: 'shoot' } };
const unsaid = (k: Signed, o: Answer, act: string): boolean => NOT[k]?.[o.act] === act;
const HALF = 0.5, said = (k: Signed, o: Answer, act: string): boolean => !!SAID[k][o.act]?.includes(act);
const passes = (k: Signed, l: readonly [Answer, number][], given: readonly Answer[], v: number, act: string): boolean => (good(l, v, near(k)) && (given.length !== 1 || !unsaid(k, given[0], act) || !l.some(([o, x]) => !unsaid(k, o, act) && good(l, x, HALF)))) || (given.length === 1 && said(k, given[0], act) && good(l, v, HALF));
/** the order to name to him who gave a worse one: what the words commend against this, if it will do, else the best */
const named = (k: Signed, l: readonly [Answer, number][], act: string): Answer => (l.find(([o, v]) => said(k, o, act) && good(l, v, HALF)) ?? l.find(([o, v]) => !unsaid(k, o, act) && good(l, v, HALF)) ?? l[0])[0];
const passesOn = (p: Problem, x: Any, given: readonly Answer[]): boolean => passes(p.k, scale(p, x), given, worthOf(p.k, x, given), doing(p.k, x, p.at));
export const isGood = (p: Problem, given: readonly Answer[]): boolean => passesOn(p, p.x, given);
/** What a man of sense does, who sees what the player sees and no more: the answer that is good on most of the days that may come, and
 *  of two such the one that is worth more. */
export function advice(p: Problem): Answer {
  const sum = new Map<string, { o: Answer; n: number; v: number }>(); for (const d of p.days) { const l = scale(p, d), act = doing(p.k, d, p.at), span = l[0][1] - l[l.length - 1][1] || 1; for (const [o, v] of l) { const x = sum.get(o.act) ?? { o, n: 0, v: 0 }; if (passes(p.k, l, [o], v, act)) x.n++; x.v += (v - l[0][1]) / span; sum.set(o.act, x); } }
  return [...sum.values()].sort((a, b) => b.n + b.v * 0.5 - (a.n + a.v * 0.5))[0].o;
}
export const bestNow = (p: Problem): Answer => named(p.k, scale(p, p.x), doing(p.k, p.x, p.at));

/** The next of a row. One order is not the right one all the time, or he learns to give that and to read nothing: `past` are the best
 *  answers of those before it, and one that was right twice already waits, as long as another can be found. */
export function nextProblem(s: Dice, k: Signed, sign: string, past: readonly string[], tries = 7): Problem {
  let p = problem(s, k, sign); const again = (left: number, want?: string): Problem | undefined => { while (left-- > 0) { const q = draw(s, k, sign, want); if (q && answers(q).length > 2) return q; } return undefined; }; // never so long that he waits for it
  for (let i = 1; i < tries; i++) { const a = advice(p).act; if (a !== past[past.length - 1] && past.filter((x) => x === a).length < 2) break; const q = again(40); if (!q) break; p = q; }
  if (plain(p)) return p; const act = doing(k, p.x, p.at); // another of the same, so that no sign means more or less than it does
  return again(100, act) ?? p;
}
/** asked before the dear part of a try is done: is this the deed that is wanted, and an example of it? */
const fits = (k: Signed, x: Any, at: number, want?: string): boolean => want === undefined || (doing(k, x, at) === want && plain({ k, x, at }));
/** Is it an example of what the buttons say? Men so tired that they cannot do even that are a lesson for later. */
const plain = (p: Pick<Problem, 'k' | 'x' | 'at'>): boolean => { const l = scale(p, p.x), act = doing(p.k, p.x, p.at), o = l.filter(([x]) => said(p.k, x, act)); return !o.length || o.some(([, v]) => good(l, v, HALF)); };

// —— the turn, and what is said of it ——
/** what he did, when it is over; `none`: nothing at that place of the wall */
const DID: Record<Signed, Record<string, string>> = {
  field: { stand: 'they only stood', press: 'they came on', charge: 'they charged', feign: 'they drew you on', shoot: 'they shot', flank: 'they went round you', rest: 'they rested', beasts: 'they sent the elephants', close: 'they closed in' },
  out: { none: 'they did nothing here', sally: 'they came out', fire: 'they threw fire', counter: 'they dug to your mine', mend: 'they mended the wall', man: 'they sent men here', ration: 'they did nothing here', treat: 'they did nothing here' },
  in: { none: 'they did nothing here', guard: 'they stood guard', storm: 'they came with ladders', shoot: 'they shot', ram: 'they brought up a ram', tower: 'they built a tower', mine: 'they dug a mine' },
  sea: { stand: 'they lay still', ram: 'they rammed', shear: 'they went for your oars', board: 'they boarded', fire: 'they threw fire', back: 'they backed away', round: 'they came round', cut: 'they cut loose' },
};
export const didWords = (k: Signed, act: string): string => DID[k][act] ?? 'they did nothing here';
export interface Outcome { /** it was the best there was, or as good */ good: boolean; /** it was not, and yet the likeliest thing to be right */ fair: boolean; /** it was, and yet it seldom is against this sign: that is luck and not reading */ luck?: Answer; act: string; /** the sign was one that this never shows */ lied: boolean; /** what he was about, and what gave it away */ truth: string; /** what came of the order */ came: string; better?: Answer }
const shows = (p: Problem, act: string): boolean => (((p.k === 'field' ? onField(p.x as Acies, p.at, act as FoeAct, nearField(p.x as Acies, p.at)) : p.k === 'sea' ? onSea(act as Sea.ShipAct) : onWall(p.x as Obsidio, act === 'none' ? undefined : act as Move['act'])) as Record<string, number>)[p.sign] ?? 0) > 0;
/** right against fewer than one in three of the things that a sign can mean */
const SELDOM = 0.33;
const LIFT = 1.3, up = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1), words = (t: string): number => t.split(/\s+/).length;
/** What gave it away: the thing beside the sign that made this so much likelier than it is without it. Nothing did: then it is said whether it was the common thing or the rarer one. */
export function truthOf(p: Problem, act: string, lied: boolean): string {
  const did = didWords(p.k, act), top = [...p.clues].sort((a, b) => (b.of[act] ?? 0) - (a.of[act] ?? 0))[0]; if (lied || !p.means.some(([a]) => a === act)) return `It was a show: ${did}.`;
  if (top && (top.of[act] ?? 0) >= LIFT) return `${top.say === BEFORE[act as FoeAct] ? 'Twice running' : top.say}: ${did}.`;
  const v = p.means.find(([a]) => a === act)?.[1] ?? 0, first = p.means[0]?.[0] === act; return first ? `As it mostly is: ${did}.` : v < 0.2 ? `The rare thing this time: ${did}.` : `This time ${did}.`;
}
/** ...and where nothing of it is worth a saying, what it cost the two of you. */
function tallyOf(p: Problem, none: boolean, best: boolean): string {
  const r = Math.round, [mine, his] = p.k === 'field' ? [(p.x as Acies).last!.mine[p.at], (p.x as Acies).last!.foe[p.at]] : p.k === 'sea' ? [(p.x as Navalia).last!.mine[p.at], (p.x as Navalia).last!.foe[p.at]] : p.k === 'out' ? [(p.x as Obsidio).last!.army, (p.x as Obsidio).last!.posts[p.at]] : [(p.x as Obsidio).last!.posts[p.at], (p.x as Obsidio).last!.army];
  const a = Math.max(0, r(mine)), b = Math.max(0, r(his)); if (!a && !b) return 'Nobody lost a man by it.'; if (best && a > b) return `It cost you ${a}. No order did much better.`; return `${none ? 'You gave no order, and lost' : 'You lost'} ${a || 'nothing'}, and they ${b || 'nothing'}.`;
}
/** What the tale of a turn says of one place; "your right" is not "your right horse". */
export const sayingOf = (t: Told | undefined, place: string): string | undefined => [...(t?.well ?? []), ...(t?.ill ?? [])].find((q) => q.includes(place) && !(q.includes(`${place} horse`) && !place.endsWith('horse')))?.replace(/, though nobody came$/, ', for little');
/** He gives his orders, and both sides move. The day ends with the turn: `over` says whether the sign was well read. */
export function answer(s: Dice, p: Problem, given: readonly Answer[]): Outcome {
  const act = doing(p.k, p.x, p.at), ok = isGood(p, given), best = good(scale(p, p.x), worthOf(p.k, p.x, given), near(p.k)), wise = advice(p), better = bestNow(p), lied = !shows(p, act), t: Teller = {}, g = s as GameState, even = (): number => 0.5;
  const place = p.k === 'field' ? Field.laneName(p.x as Acies, p.at) : p.k === 'sea' ? Sea.laneName(p.x as Navalia, p.at).replace(/^the /, 'your ') : Wall.nameOf(p.x as Obsidio, p.at);
  const none = given.length === 0, fair = !ok && given.some((o) => o.act === wise.act || o.act === bestFor(p.k, p.sign).act /* what "All signs" names is never a misreading */), luck = ok && !given.some((o) => o.act === wise.act) && p.days.filter((d) => passesOn(p, d, given)).length < p.days.length * SELDOM;
  if (p.k === 'field') playField(t, g, p.x as Acies, [...given] as Order[], even); else if (p.k === 'sea') playSea(t, g, p.x as Navalia, [...given] as Signal[], even); else playWall(t, g, p.x as Obsidio, [...given, ...(given.length === 1 ? [{ at: -1, act: 'own' as const }] : [])] as Move[], even); // the officers add nothing of their own here
  const line = sayingOf(t.told?.[0], place), came = line ? `${up(line)}.` : tallyOf(p, none, best);
  p.x.over = ok ? 'won' : 'lost'; if (p.x.mind) { delete p.x.mind.why; delete p.x.mind.dust; if (p.x.mind.sign) p.x.mind.sign = p.x.mind.sign.map((_q, i) => (i === p.at ? p.sign : '')); /* the sign that was asked stays over them, not tomorrow's */ } if (p.x.last) p.x.last.says = [];
  return { good: ok, fair, act, lied, truth: truthOf(p, act, lied), came, ...(luck ? { luck: wise } : {}), ...(ok ? {} : { better }) };
}
/** how many words a line has, for those who set them */
export const wordsIn = words;

// —— one whole fight ——
const led = (a: Acies): Acies => { a.own = Field.OWN_SENSE; a.keen = true; return a; }, staffed = <T extends Obsidio | Navalia>(x: T): T => { x.own = 1; return x; };
/** A small one with the ordinary rules, a new enemy each time. `large`: the whole line, or a stronger town. */
export function smallFight(s: Dice, k: Signed, large = false): Any {
  const p = large ? 0.66 : 0.86;
  // his first battle is one that a man wins who does what the signs call for, and his officers mind the places that he does not (R880)
  if (k === 'field') return led(Field.newAcies(s as GameState, { p: large ? 0.84 : 0.78, style: one(s, STYLES), ground: one(s, ['plain', 'hills', 'river', 'forest'] as const), voice: 14, ...(large ? {} : { small: true }) }));
  if (k === 'sea') { const n = Sea.newNavalia(s, { p: large ? p : 0.9, way: one(s, FLEETS), wind: one(s, ['ours', 'theirs', 'still'] as const) }); if (!large) n.of = 6; return staffed(n); }
  return staffed(k === 'out' ? Wall.newObsidio(s, { p, side: 'out', way: one(s, WAYS), site: one(s, ['plain', 'plain', 'rock', 'harbour'] as const), food: large ? 6 : 4, of: large ? 10 : 7, ...(large ? {} : { wall: 80, foeMen: 85 }) }) : Wall.newObsidio(s, { p: large ? 0.55 : 0.66, side: 'in', way: one(s, BESIEGERS), site: one(s, ['plain', 'rock'] as const), food: large ? 6 : 7, of: large ? 9 : 6 }));
}
/** ...and one that can be won and can be lost: neither a gift nor a grave for him who is still learning. */
export function fairFight(s: Dice, k: Signed, large = false): Any {
  const want = k === 'field' || large ? 0.75 : 0.86; let best = smallFight(s, k, large), off = 9; for (let i = 0; i < 8 && off > 0.14; i++) { const x = i ? smallFight(s, k, large) : best, d = Math.abs(foretold(k === 'field' ? 'field' : k === 'sea' ? 'sea' : 'siege', x, 16) - want); if (d < off) { off = d; best = x; } } return best;
}
/** What one turn of it had to read: each place where he gave an order against a sign, and whether it was well read. Asked before the turn is played. */
export interface Reading1 { at: number; sign: string; act: string; good: boolean; /** ...and nothing was worth much more */ best?: true; /** it is what the table of signs names, and this time it was not that: nobody misread anything (R769) */ usual?: true; /** the order that was worth most there, if his was not as good */ better?: string }
export function readings(k: Signed, x: Any, given: readonly Answer[]): Reading1[] {
  const out: Reading1[] = []; for (const o of given) {
    const at = 'lane' in o ? o.lane : (o as Move).at, sign = at >= 0 ? x.mind?.sign[at] : ''; if (!sign || out.some((r) => r.at === at) || ['reserve', 'ride', 'scout', 'own', 'treat', 'ration', 'herald', 'ring', 'volley', 'loose'].includes(o.act)) continue;
    const rest = given.filter((q) => ('lane' in q ? q.lane : (q as Move).at) !== at), mine = given.filter((q) => !rest.includes(q)), all = (k === 'field' ? Field.ordersFor(x as Acies, at) : k === 'sea' ? Sea.signalsFor(x as Navalia, at) : Wall.movesFor(x as Obsidio, at).filter((m) => m.at === at)).filter((q) => !['reserve', 'ride', 'scout', 'own', 'volley', 'loose', 'ring', 'herald'].includes(q.act)) as Answer[];
    const l = all.map((q): [Answer, number] => [q, worthOf(k, x, [...rest, q])]).sort((a, b) => b[1] - a[1]); if (l.length < 2) continue; const act = doing(k, x, at), v = worthOf(k, x, [...rest, ...mine]), ok = passes(k, l, mine, v, act); out.push({ at, sign, act, good: ok, ...(ok && good(l, v, near(k)) ? { best: true as const } : {}), ...(ok ? {} : { better: named(k, l, act).act, ...(mine.length === 1 && mine[0].act === usualFor(k, sign) ? { usual: true as const } : {}) }) });
  }
  return out;
}
const usuals = new Map<string, string>();
/** what the table of signs names, which is asked for every turn and never changes */
export function usualFor(k: Signed, sign: string): string { const key = `${k}.${sign}`; let a = usuals.get(key); if (a === undefined) { a = (SIGNS[k] as readonly string[]).includes(sign) ? bestFor(k, sign).act : ''; usuals.set(key, a); } return a; }

/** One place in the turn that is over (R769): what they did there, what he had ordered, and the order that would have been worth much
 *  more. Of the places without an order as well, for it is mostly these that lose a day. Nothing of it is about the next turn. */
export type Row = [at: number, act: string, mine: string, better: string];
const ASIDE = ['reserve', 'ride', 'scout', 'own', 'volley', 'loose', 'ring', 'herald', 'treat', 'ration'];
export function rowsOf(k: Signed, x: Any, given: readonly Answer[]): Row[] {
  const out: Row[] = [], n = k === 'field' ? (x as Acies).foe.length : k === 'sea' ? (x as Navalia).foe.length : (x as Obsidio).posts.length, placeOf = (q: Answer): number => ('lane' in q ? q.lane : (q as Move).at);
  for (let at = 0; at < n; at++) {
    if ((k === 'field' || k === 'sea') && !((x as Acies).foe[at].up && (x as Acies).mine[at].up)) continue; if (k === 'sea' && (x as Navalia).locked[at]) continue;
    const rest = given.filter((q) => placeOf(q) !== at), mine = given.filter((q) => placeOf(q) === at), act = doing(k, x, at); if (act === 'none' && !mine.length) continue;
    const all = ((k === 'field' ? Field.ordersFor(x as Acies, at) : k === 'sea' ? Sea.signalsFor(x as Navalia, at) : Wall.movesFor(x as Obsidio, at).filter((m) => m.at === at)) as Answer[]).filter((q) => !ASIDE.includes(q.act));
    const l = all.map((q): [Answer, number] => [q, worthOf(k, x, [...rest, q])]).sort((a, b) => b[1] - a[1]); let better = '';
    if (l.length > 1 && !mine.some((q) => ASIDE.includes(q.act))) { const v = worthOf(k, x, given), o = named(k, l, act), w = l.find(([q]) => q === o)![1]; if (!(mine.length ? passes(k, l, mine, v, act) : false) && w - v > Math.max(2, (l[0][1] - l[l.length - 1][1]) * near(k)) && !mine.some((q) => q.act === o.act)) better = o.act; }
    out.push([at, act, mine.map((q) => q.act).join('+'), better]);
  }
  return out;
}

// —— the table of signs ——
/** how many of his signs are a show: by such a general, on the whole */
export const showsOf = (t: Temper): number => Field.newAcies({ rng: 1 } as GameState, { p: 0.5, style: 'punic', ground: 'plain', mind: { t } }).mind!.lie;
/** ...in words: one in so many, by a cunning man, and by the others */
export const showsLine = (): string => { const rest = TEMPERS.filter((t) => t !== 'cunning'), n = (v: number): string => ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][Math.round(1 / v)] ?? String(Math.round(1 / v)); return `A cunning general: one sign in ${n(showsOf('cunning'))} is a show. The others: one in ${n(rest.reduce((k, t) => k + showsOf(t), 0) / rest.length)}.`; };
/** Bodies that stand there to be looked at, each with the sign that is wanted over it. */
export function specimen(k: Signed, signs: readonly string[], way: number = 2): Any {
  const s: Dice = { rng: 1749 };
  if (k === 'field') { const a = threeOf(Field.newAcies(s as GameState, { p: 0.5, style: 'punic', ground: 'plain', mind: { t: 'careful' } }), 1); a.turn = 2; a.foe.forEach((b, i) => { b.tired = 16; if (signs[i] === 'column' || signs[i] === 'loose') b.horse = true; else delete b.horse; }); a.mind!.sign = [...signs]; delete a.mind!.dust; return a; }
  if (k === 'sea') { const n = Sea.newNavalia(s, { p: 0.5, way: FLEETS[way], wind: 'still', shallows: false }); n.mind!.sign = [...signs]; return n; }
  const o = Wall.newObsidio(s, { p: 0.5, side: k, way: k === 'out' ? 'stubborn' : 'romans', wall: 90 }); if (k === 'out') o.posts.forEach((x, i) => { x.work = { kind: signs[i] === 'hammers' ? 'mine' : 'ram', done: 1, hp: 100 }; }); else { o.turn = 2; o.posts.forEach((x, i) => { if (['quiet', 'engines'].includes(signs[i])) x.work = { kind: 'ram', done: 1, hp: 100 }; }); } o.mind!.sign = [...signs]; return o;
}
/** What is good against a sign on the whole: worth most over all the things that it can mean. */
export function bestFor(k: Signed, sign: string): Answer {
  const at = k === 'sea' ? 2 : 1, sum = new Map<string, [Answer, number]>();
  // at sea it hangs much on whose ships they are: it is asked of all of them
  for (const way of k === 'sea' ? [0, 1, 2, 3] : [2]) { for (const [o, v] of against(k, sign, at, way)) { const was = sum.get(o.act); sum.set(o.act, [o, (was?.[1] ?? 0) + v]); } }
  return named(k, [...sum.values()].sort((a, b) => b[1] - a[1]), meansOf(k, specimen(k, Array.from({ length: k === 'sea' ? 5 : 3 }, () => sign)), at)[0][0]);
}
function against(k: Signed, sign: string, at: number, way: number): [Answer, number][] {
  const x = specimen(k, (k === 'sea' ? [0, 1, 2, 3, 4] : [0, 1, 2]).map((i) => (i === at ? sign : '')), way), one = alone(x, at), l = meansOf(k, x, at);
  const day = (act: string): Any => (k === 'field' ? { ...one, plan: (x as Acies).foe.map((_b, i): FoePlan => (i === at ? { act: act as FoeAct, ...(act === 'flank' || act === 'close' ? { to: at + 1 } : {}) } : { act: 'stand' })) } : k === 'sea' ? { ...one, plan: act === 'stand' ? [] : [{ lane: at, act, ...(act === 'round' ? { to: at + 1 } : {}) }] } : { ...one, plan: act === 'none' ? [] : [{ at, act }] }) as Any;
  const all = (k === 'field' ? Field.ordersFor(one as Acies, at) : k === 'sea' ? Sea.signalsFor(one as Navalia, at) : Wall.movesFor(one as Obsidio, at)) as Answer[]; return all.map((o): [Answer, number] => [o, l.reduce((n, [act, v]) => n + v * worthOf(k, day(act), [o]), 0)]);
}
