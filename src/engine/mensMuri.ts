// The mind of the man on the other side of a wall (R743): what engine/mens.ts is for the field. He has a plan that nobody is told; what
// is carried up, dug, wound or lit can be seen, and fits more than one thing.
import { capped, mindOf, pick, rate, shares, suits, TURNS, says, type Bag, type Dice, type Mind, type Temper, type Wits } from './mens';
import type { InAct, Move, Obsidio, OutAct, Way } from './obsidio';
import { clamp, rand } from './rng';
import type { GameState } from './types';

export type OutPlan = 'ladders' | 'rams' | 'towers' | 'mine' | 'starve' | 'false' | 'night';
export type InPlan = 'sally' | 'burn' | 'dig' | 'fast' | 'time' | 'lure';
type Plan = OutPlan | InPlan;
const LIKES: Record<Way, Bag<Plan>> = {
  romans: { towers: 2.2, rams: 2, starve: 2, mine: 1.4, false: 1.1, night: 0.8 }, host: { ladders: 3, rams: 1.7, night: 1.6, false: 1.5, starve: 0.9, towers: 0.3 }, punic: { mine: 2.6, rams: 1.7, false: 1.6, towers: 1.4, night: 1.1, starve: 1 },
  bold: { sally: 3, burn: 2.2, lure: 1.5, fast: 1.1, dig: 0.8, time: 0.6 }, stubborn: { fast: 3, time: 2.2, burn: 1.4, dig: 1.1, sally: 0.9 }, cunning: { lure: 2.4, burn: 2.1, dig: 2, sally: 1.6, time: 1.1, fast: 0.8 }, many: { fast: 2.5, sally: 2.2, burn: 1.6, lure: 1.1, dig: 0.7, time: 0.4 },
};
const BY: Record<Way, Bag<Temper>> = { romans: { careful: 3, stubborn: 3, bold: 2, cunning: 1 }, host: { bold: 4, cunning: 2, stubborn: 1 }, punic: { cunning: 4, careful: 2, bold: 1 }, bold: { bold: 1 }, stubborn: { stubborn: 1 }, cunning: { cunning: 1 }, many: { bold: 2, stubborn: 2, careful: 2, cunning: 1 } };
/** How much more, or less, he does of each thing with a plan. */
const MORE: Record<Plan, Partial<Record<OutAct | InAct, number>>> = {
  ladders: { storm: 2.6, shoot: 1.6, ram: 0.7, tower: 0.3, mine: 0.1, ring: 0.4 }, rams: { ram: 2.4, guard: 1.3, tower: 0.6, mine: 0.3 }, towers: { tower: 2.6, shoot: 1.3, guard: 1.3, ram: 0.8, mine: 0.4 }, mine: { mine: 3, guard: 1.2, ram: 0.6, tower: 0.5, ring: 1.3 },
  starve: { ring: 3, guard: 1.6, shoot: 1.4, ram: 0.6, tower: 0.6, mine: 0.6, storm: 0.6 }, false: { shoot: 1.7, ram: 1.2 }, night: { ring: 1.6, guard: 1.3, shoot: 0.4 },
  sally: { sally: 2.3, fire: 0.8, mend: 0.7 }, burn: { fire: 2.3, sally: 0.9, counter: 1.2 }, dig: { counter: 2.6, mend: 1.4, fire: 0.9, sally: 0.7 }, fast: { man: 1.9, mend: 1.8, sally: 0.35, fire: 0.8 }, time: { ration: 7, mend: 1.7, man: 1.4, sally: 0.3 }, lure: { man: 0.7, sally: 1.7 },
};
export function weigh(o: Obsidio, m: Move, plan: Plan, at: number, on: number): number {
  let k = MORE[plan][m.act] ?? 1;
  if (plan === 'ladders' && m.act === 'storm' && o.turn - on <= 2) k *= 2.2;
  if (plan === 'false') k *= m.at === at ? (m.act === 'storm' ? 3 : m.act === 'shoot' ? 0.5 : m.act === 'ram' ? 0.5 : 1) : m.act === 'storm' ? 0.5 : 1;
  if (plan === 'night' && m.at === at) k *= m.act === 'storm' ? (o.turn - on >= 2 ? 5 : 0.4) : 0.6;
  if (plan === 'lure') k *= m.at === at ? (m.act === 'man' || m.act === 'mend' ? 0.3 : 1) : 1.3;
  return k;
}
const CODE: Record<OutAct | InAct, string> = { storm: 't', shoot: 'h', guard: 'g', ram: 'r', tower: 'w', mine: 'm', ring: 'i', herald: 'e', sally: 's', fire: 'f', counter: 'c', mend: 'n', man: 'a', ration: 'o', treat: 'p', scout: 'y', own: 'z' };
/** What he does is worth more, or less, where you do this at the same place. */
const TELLS: Partial<Record<OutAct | InAct, Partial<Record<OutAct | InAct, number>>>> = {
  sally: { guard: -10, shoot: 1, ram: 2, tower: 2, mine: 2, storm: 1 }, fire: { shoot: -6, guard: -3, ram: 2, tower: 3 }, counter: { guard: -5, mine: 4 }, man: { storm: 6, herald: -1 }, mend: { shoot: -4, storm: -2, ram: 3 },
  storm: { man: -8, mend: 3, sally: 2, fire: 2, ration: 3 }, guard: { sally: 9, fire: 3, counter: 4, man: -2 }, shoot: { fire: 6, mend: 4, sally: -2 }, ram: { fire: -4, sally: -4, man: 1 }, tower: { fire: -5, sally: -3, man: 1 }, mine: { counter: -6, man: 1 },
};
export function answers(o: Obsidio, m: Mind, x: Move): number {
  const t = TELLS[x.act]; if (!t || x.at < 0) return 1; let v = 0;
  for (const [y, w] of Object.entries(t) as [OutAct, number][]) { const h = m.ways ? m.ways.n / (m.ways.n + 2) * 0.5 * (m.ways.k[CODE[y]] ?? 0) : 0; v += w * Math.max(rate(m, `${CODE[y]}${x.at}`, o.turn - 1), h, m.same && m.same.n >= 2 && m.same.key.includes(`${CODE[y]}${x.at} `) ? 0.8 : 0); }
  return Math.exp(0.3 * (m.w + (m.ways ? m.w * m.ways.n / (m.ways.n + 3) : 0)) * v);
}
export function leaning(o: Obsidio, t: Temper, m?: Mind): Bag<Plan> {
  const out: Bag<Plan> = {}, k = m?.ways?.k, sure = m?.ways ? Math.min(1, m.w) * m.ways.n / (m.ways.n + 1.5) : 0;
  for (const [x, v] of Object.entries(LIKES[o.way]) as [Plan, number][]) {
    let w = v * (o.way in FIXED ? 1 : suits(t, x));
    if (x === 'mine' && o.site !== 'plain') w = 0; if (x === 'starve' && o.food > o.of - o.turn) w *= 0.4; if (x === 'dig' && o.site !== 'plain') w = 0;
    if (k) { if (x === 'sally' || x === 'lure') w *= 1 + sure * 1.6 * clamp(0.5 - (k.g ?? 0), 0, 0.5) * 2; if (x === 'fast') w *= 1 + sure * 2 * (k.t ?? 0); if (x === 'burn') w *= 1 + sure * 1.5 * ((k.r ?? 0) + (k.w ?? 0)); if (x === 'dig') w *= 1 + sure * 4 * (k.m ?? 0); if (x === 'time') w *= 1 + sure * 1.5 * (k.i ?? 0); if (x === 'mine') w *= 1 + sure * 2 * clamp(0.4 - (k.c ?? 0), 0, 0.4); if (x === 'ladders') w *= 1 + sure * clamp(0.6 - (k.a ?? 0), 0, 0.6) * 2; if (x === 'rams' || x === 'towers') w *= 1 + sure * clamp(0.5 - (k.f ?? 0), 0, 0.5) * 1.4; }
    if (m?.was.includes(x)) w *= 0.25;
    out[x] = w;
  }
  return capped(out);
}
const FIXED = { bold: 1, stubborn: 1, cunning: 1 };
const HEARD: Partial<Record<Plan, [string, number, string]>> = { fast: ['t', 0.35, 'He had heard that you storm, and do not wait.'], dig: ['m', 0.12, 'He had heard that you dig.'], burn: ['r', 0.2, 'He had heard of your rams, and had pitch ready.'], time: ['i', 0.12, 'He had heard that you starve men out.'] };
export function dawn(s: Dice, o: Obsidio, u?: Wits): Mind { const m = mindOf(s, u, BY[o.way]); o.mind = m; begin(s, o, m, m.plan as Plan || pick(s, leaning(o, m.t, m)) || 'fast', u?.at); const h = HEARD[m.plan as Plan]; if (h && (m.ways?.k[h[0]] ?? 0) > h[1]) says(m, 1, h[2]); return m; }
function begin(s: Dice, o: Obsidio, m: Mind, x: Plan, at?: number): void { m.plan = x; m.at = at ?? Number(pick(s, Object.fromEntries(o.posts.map((p, i) => [i, 40 / Math.max(20, p.men) + (100 - p.wall) / 80])))); m.on = o.turn; m.from = -1; }
/** `now`: how it stands for him, 0 to 1 */
export function think(s: Dice, o: Obsidio, m: Mind, now: number): void {
  if (m.from < 0) m.from = now;
  const old = o.turn - m.on, t = TURNS[m.t], d = () => rand(s as GameState), fails = old >= 2 && now < m.from - 0.07, whim = d() < t.whim * 0.8;
  if (!(fails && d() < t.fail) && !(old >= 5 && d() < 0.4) && !whim) return;
  m.was = [...m.was.filter((y) => y !== m.plan), m.plan]; begin(s, o, m, pick(s, leaning(o, m.t, m)) ?? 'fast'); m.from = now;
  if (fails) says(m, o.turn, 'His first plan was failing, and he had another.', true);
}

// —— what can be seen from the other side ——
export type Sign = 'ladders' | 'timber' | 'earth' | 'engines' | 'watch' | 'torches' | 'gate' | 'hammers' | 'crowd' | 'quiet';
const SEEN: Partial<Record<OutAct | InAct | 'none', Bag<Sign>>> = {
  storm: { ladders: 0.76, engines: 0.12, quiet: 0.12 }, shoot: { engines: 0.76, ladders: 0.16, quiet: 0.08 }, ram: { timber: 0.8, earth: 0.1, quiet: 0.1 }, tower: { timber: 0.8, earth: 0.12, quiet: 0.08 }, mine: { earth: 0.62, quiet: 0.38 }, guard: { watch: 0.76, quiet: 0.24 },
  sally: { gate: 0.6, torches: 0.28, quiet: 0.12 }, fire: { torches: 0.74, crowd: 0.14, quiet: 0.12 }, counter: { hammers: 0.56, quiet: 0.44 }, mend: { hammers: 0.82, quiet: 0.18 }, man: { crowd: 0.66, gate: 0.24, quiet: 0.1 },
};
const NONE: Record<'out' | 'in', Bag<Sign>> = { out: { quiet: 0.82, watch: 0.07, ladders: 0.04, engines: 0.07 }, in: { quiet: 0.82, torches: 0.06, gate: 0.06, crowd: 0.06 } };
export const near = (o: Obsidio, i: number): boolean => !!o.mind?.look && o.mind.look.until >= o.turn && (o.mind.look.at < 0 || Math.abs(o.mind.look.at - i) <= 0);
/** the thing at a place that would be seen first */
const first = (plan: readonly Move[], i: number): Move | undefined => plan.find((m) => m.at === i && m.act !== 'shoot') ?? plan.find((m) => m.at === i);
export function looks(o: Obsidio, act: Move['act'] | undefined, close = false): Bag<Sign> { const l = shares((act && SEEN[act]) ?? NONE[o.side === 'out' ? 'in' : 'out']); if (!close) return l; return shares(Object.fromEntries(Object.entries(l).map(([k, v]) => [k, v! ** 3])) as Bag<Sign>); }
export function show(s: Dice, o: Obsidio, m: Mind): void {
  const his = o.side === 'out' ? 'in' : 'out';
  m.sign = o.posts.map((_p, i) => { const real = first(o.plan, i)?.act, lie = !near(o, i) && rand(s as GameState) < m.lie * (o.eye ? 0.6 : 1), act = !lie ? real : real && real !== 'guard' && real !== 'man' ? undefined : his === 'out' ? pick(s, { storm: 1, shoot: 1 } as Bag<OutAct>) : pick(s, { sally: 1, fire: 1 } as Bag<InAct>); return pick(s, looks(o, act, near(o, i))) ?? 'quiet'; });
}
/** How well a plan of a turn fits what can be seen: for a man who weighs them. */
export const fits = (o: Obsidio, m: Mind, plan: readonly Move[]): number => m.sign.reduce((n, sign, i) => { const c = near(o, i); return n * ((looks(o, first(plan, i)?.act, c)[sign as Sign] ?? 0) * (1 - (c ? 0 : m.lie)) + (c ? 0.01 : 0.02 + m.lie * 0.2)); }, 1);
/** One true thing about him. */
export function report(o: Obsidio, m: Mind): string {
  if (o.side === 'out') { if (o.food < 2.5) return 'They are killing the mules for meat'; if (o.in.heart < 45) return 'There are quarrels in the streets about opening the gate'; const i = o.posts.reduce((x, p, k) => (p.men < o.posts[x].men ? k : x), 0); return m.plan === 'sally' || m.plan === 'lure' ? 'There are fresh hinges on the small doors' : m.plan === 'burn' ? 'They are boiling pitch behind the wall' : m.plan === 'time' ? 'They are counting sacks, and measuring the days' : o.posts[i].men < 90 ? `The fewest men stand at ${['the left wall', 'the gate', 'the right wall'][i]}` : 'They have carried every stone in the town to the wall'; }
  if (o.out.heart < 45) return 'They are sick of it over there, and say so'; return m.plan === 'mine' || m.plan === 'starve' ? 'They are carrying spades, and nobody says what for' : m.plan === 'ladders' || m.plan === 'night' || m.plan === 'false' ? 'They have measured the wall by night, with a rope' : 'They are felling every tree for ten miles';
}
export function noted(o: Obsidio, m: Mind, moves: readonly Move[]): void {
  const keys = moves.map((x) => `${CODE[x.act]}${x.at < 0 ? '' : x.at}`); for (const k of keys) { m.saw[k] = (m.saw[k] ?? 0) + 1; }
  const key = [...keys].sort().map((k) => `${k} `).join(''); m.same = key && m.same?.key === key ? { key, n: m.same.n + 1 } : { key, n: 1 }; m.hist = [...m.hist, o.plan.map((x) => `${x.act}${x.at}`)].slice(-12);
}
/** What this siege has shown of you: how much of your orders went to each thing. */
export function shown(o: Obsidio, m: Mind): Record<string, number> { const out: Record<string, number> = {}, all = Math.max(1, o.turn); for (const [k, v] of Object.entries(m.saw)) out[k[0]] = Math.round(((out[k[0]] ?? 0) + v / all) * 100) / 100; return out; }
