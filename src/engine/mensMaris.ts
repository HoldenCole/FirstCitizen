// The mind of the other admiral (R743): what engine/mens.ts is for the field. Oars that quicken, men who crowd the decks, a ship that
// swings: each of them fits more than one thing.
import { gaveUp, capped, mindOf, pick, rate, shares, suits, TURNS, says, type Bag, type Dice, type Mind, type Temper, type Wits } from './mens';
import type { Navalia, ShipAct, Signal, Way } from './navalia';
import { rand } from './rng';
import type { GameState } from './types';

export type Plan = 'ram' | 'oars' | 'decks' | 'round' | 'burn' | 'draw' | 'knot';
const LIKES: Record<Way, Bag<Plan>> = { tall: { decks: 3, burn: 2, ram: 1.7, knot: 1.8, draw: 1, round: 0.8 }, raiders: { oars: 2.6, round: 2.2, burn: 2, draw: 2, ram: 1.3, decks: 0.8 }, rowers: { ram: 2.6, oars: 2.4, round: 2, draw: 1.3, knot: 1, decks: 0.8 }, romans: { decks: 2.6, ram: 2.2, round: 1.5, knot: 1.4, oars: 1.2, burn: 1, draw: 0.5 } };
const BY: Record<Way, Bag<Temper>> = { tall: { stubborn: 3, careful: 3, bold: 1, cunning: 1 }, raiders: { cunning: 4, bold: 2, careful: 1 }, rowers: { bold: 3, cunning: 3, careful: 1 }, romans: { bold: 3, stubborn: 3, careful: 2, cunning: 1 } };
const MORE: Record<Plan, Bag<ShipAct>> = {
  ram: { ram: 2.6, shear: 0.8, board: 0.5, round: 0.8, back: 0.6 }, oars: { shear: 2.8, ram: 1.1, board: 0.35, round: 0.9 }, decks: { board: 2.8, fire: 1.1, ram: 0.6, shear: 0.4, round: 0.4 }, round: { round: 3, shear: 1.1, ram: 0.8, board: 0.4 },
  burn: { fire: 4, back: 1.3, shear: 0.8 }, draw: { back: 4.5, shear: 0.9, ram: 0.5, board: 0.4 }, knot: { stand: 2.6, back: 1.5, board: 1.1, ram: 0.6, round: 0.3 },
};
/** One signal of his, as the plan has it: more to a thing the likelier it is. */
export function weigh(n: Navalia, x: Signal, plan: Plan, at: number): number { let k = MORE[plan][x.act as ShipAct] ?? 1; if (x.lane === at || x.to === at) k *= 1.7; if (plan === 'draw' && n.mine[x.lane].pos >= 1) k *= x.act === 'ram' || x.act === 'round' ? 5 : x.act === 'back' ? 0.3 : 1; return k; }
const CODE: Partial<Record<Signal['act'], string>> = { ram: 'a', shear: 's', board: 'b', fire: 'f', back: 'k', round: 'o', cut: 'c' };
const TELLS: Partial<Record<ShipAct, Bag<ShipAct>>> = {
  ram: { shear: 7, round: 7, fire: 3, board: 3, back: -9 }, shear: { ram: -6, back: -4, board: 3, fire: 2, round: 2 }, board: { back: -7, shear: -2, ram: 1, round: -2 }, fire: { ram: 1, back: -4, board: 2 }, back: { ram: 8, shear: 6, board: 5, fire: 3, round: 0 }, round: { ram: -8, back: 3, board: 2, shear: 1 }, stand: { ram: 0, shear: -3 },
};
export function answers(n: Navalia, m: Mind, x: Signal): number {
  const t = TELLS[x.act as ShipAct]; if (!t || !n.mine[x.lane].up) return 1; let v = 0; const turns = n.turn - 1;
  for (const [y, w] of Object.entries(t) as [ShipAct, number][]) v += w * (m.same && m.same.n >= 2 ? (m.same.key.includes(`${CODE[y]}${x.lane} `) ? 0.85 : 0.3 * rate(m, `${CODE[y]}${x.lane}`, turns)) : rate(m, `${CODE[y]}${x.lane}`, turns));
  return Math.exp(0.3 * (m.w + (m.ways ? m.w * m.ways.n / (m.ways.n + 3) : 0)) * v);
}
export function leaning(n: Navalia, t: Temper, m?: Mind): Bag<Plan> {
  const out: Bag<Plan> = {}, sure = m?.ways ? Math.min(1, m.w) * m.ways.n / (m.ways.n + 1.5) : 0, all = (c: string) => [0, 1, 2, 3, 4].reduce((q, i) => q + (m?.ways?.k[`${c}${i}`] ?? 0), 0);
  for (const [x, v] of Object.entries(LIKES[n.way]) as [Plan, number][]) { let w = v * suits(t, x); if (x === 'burn' && n.foePots < 1) w = 0; if (x === 'knot' && !n.foeReserve) w *= 0.5; if (sure) { if (x === 'draw') w *= 1 + sure * all('a') * 1.4; if (x === 'ram') w *= 1 + sure * (all('s') + all('o')); if (x === 'round') w *= 1 + sure * all('b') * 0.8; if (x === 'oars') w *= 1 + sure * all('b') * 0.8; } if (m?.was.includes(x)) w *= 0.25; out[x] = w; }
  return capped(out);
}
export function dawn(s: Dice, n: Navalia, u?: Wits): Mind { const m = mindOf(s, u, BY[n.way]); n.mind = m; begin(s, n, m, m.plan as Plan || pick(s, leaning(n, m.t, m)) || 'ram', u?.at); if (m.ways && m.ways.n >= 1 && m.plan === 'draw') says(m, 1, 'He had heard that you go straight for the ram.'); return m; }
function begin(s: Dice, n: Navalia, m: Mind, x: Plan, at?: number): void { m.plan = x; m.at = at ?? Number(pick(s, Object.fromEntries(n.mine.map((b, i) => [i, b.up ? 1 + (100 - b.hull) / 30 + (b.kind === 'heavy' && x === 'oars' ? 1 : 0) : 0.2])))); m.on = n.turn; m.from = -1; }
export function think(s: Dice, n: Navalia, m: Mind, now: number): void {
  if (m.from < 0) m.from = now; const t = TURNS[m.t], d = () => rand(s as GameState), old = n.turn - m.on, fails = old >= 1 && now < m.from - 0.05, whim = d() < t.whim; if (!(fails && d() < t.fail) && !(old >= 4 && d() < 0.4) && !whim) return;
  m.was = [...m.was.filter((y) => y !== m.plan), m.plan]; begin(s, n, m, pick(s, leaning(n, m.t, m)) ?? 'ram'); m.from = now; if (fails) says(m, n.turn, gaveUp(n.turn, n.mine[1].hull + n.foe[0].men), true);
}
export type Sign = 'oars' | 'decks' | 'smoke' | 'swing' | 'quiet';
const SEEN: Partial<Record<ShipAct, Bag<Sign>>> = { ram: { oars: 0.76, swing: 0.12, quiet: 0.12 }, shear: { oars: 0.7, swing: 0.24, quiet: 0.06 }, board: { decks: 0.68, oars: 0.12, quiet: 0.07, smoke: 0.13 }, fire: { smoke: 0.7, decks: 0.3 }, back: { swing: 0.5, quiet: 0.34, smoke: 0.16 }, round: { swing: 0.72, oars: 0.28 }, cut: { swing: 0.6, quiet: 0.4 }, stand: { quiet: 0.84, decks: 0.06, oars: 0.05, smoke: 0.02, swing: 0.03 } };
export const near = (n: Navalia, i: number): boolean => !!n.mind?.look && n.mind.look.until >= n.turn && Math.abs(n.mind.look.at - i) <= 2;
const act = (plan: readonly Signal[], i: number): ShipAct => (plan.find((x) => x.lane === i)?.act ?? 'stand') as ShipAct;
export function looks(x: ShipAct, close = false): Bag<Sign> { const l = shares(SEEN[x] ?? SEEN.stand!); return close ? shares(Object.fromEntries(Object.entries(l).map(([k, v]) => [k, v! ** 3])) as Bag<Sign>) : l; }
export function show(s: Dice, n: Navalia, m: Mind): void { m.sign = n.foe.map((b, i) => { if (!b.up || n.locked[i]) return ''; const real = act(n.plan, i), lie = !near(n, i) && rand(s as GameState) < m.lie * (n.eye ? 0.6 : 1); return pick(s, looks(!lie ? real : real === 'stand' ? pick(s, { ram: 1, board: 1, fire: n.foePots > 0 ? 0.6 : 0 } as Bag<ShipAct>)! : 'stand', near(n, i))) ?? 'quiet'; }).map((x) => (x === 'smoke' && n.foePots <= 0 ? 'quiet' : x)); }
export const fits = (n: Navalia, m: Mind, plan: readonly Signal[]): number => m.sign.reduce((v, sign, i) => { if (!sign) return v; const c = near(n, i); return v * ((looks(act(plan, i), c)[sign as Sign] ?? 0) * (1 - (c ? 0 : m.lie)) + (c ? 0.01 : 0.02 + m.lie * 0.2)); }, 1);
export function report(n: Navalia, m: Mind, name: (i: number) => string): string { const i = m.look!.at, e = n.foe[i]; if (e.up && e.oars < 60) return `Half the benches are empty, against ${name(i)}`; if (n.foeReserve) return n.second !== undefined ? 'Their second line has begun to row' : 'Their second line lies still, behind the middle'; return m.plan === 'burn' ? 'They have wet hides over their rails' : m.plan === 'draw' || m.plan === 'round' ? 'They leave wide water between their ships' : m.plan === 'decks' ? 'They have taken their masts down, and ride low' : e.up && e.men < 60 ? `Few men are left on their decks, against ${name(i)}` : 'Their rowers are fresh, and have been fed'; }
export function noted(n: Navalia, m: Mind, l: readonly Signal[]): void { const keys = l.filter((x) => CODE[x.act]).map((x) => `${CODE[x.act]}${x.lane}`); for (const k of keys) m.saw[k] = (m.saw[k] ?? 0) + 1; const key = [...keys].sort().map((k) => `${k} `).join(''); m.same = key && m.same?.key === key ? { key, n: m.same.n + 1 } : { key, n: 1 }; m.hist = [...m.hist, n.plan.map((x) => `${x.act}${x.lane}`)].slice(-9); if (m.same.n === 2 && m.w >= 0.5) says(m, n.turn, 'You made the same signals twice, and he saw it.', true); }
/** What this fight has shown of you: how often a turn you gave a signal at a place. */
export const shown = (m: Mind, turns: number): Record<string, number> => Object.fromEntries(Object.entries(m.saw).map(([k, v]) => [k, Math.round((v / Math.max(1, turns)) * 100) / 100]));
