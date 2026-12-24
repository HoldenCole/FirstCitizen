// Men of sense who play it without knowing what the other means to do (R743): they look at the signs, think of the few things that he
// may be about, and give the orders that are good against most of them. The balance is weighed with them, and the tests ask how much
// looking is worth. They have no dice of their own, and nothing of the war's is moved by asking them.
import { giveOrder, ordersFor, ordersLeft, seesPlan, worth, type Acies, type FoeAct, type FoePlan, type Order } from './acies';
import { forget as forgetField, near, pick, reading, type Dice } from './mens';
import { rand } from './rng';
import * as Muri from './mensMuri';
import * as Maris from './mensMaris';
import * as Wall from './obsidio';
import * as Sea from './navalia';
import type { Move, Obsidio } from './obsidio';
import type { Navalia, Signal } from './navalia';

/** So many days that may come of it, spread evenly over what each body may do. */
export function mayBe(a: Acies, looks = true, n = 10): FoePlan[][] {
  const m = a.mind; if (!m) return [a.plan];
  const l = reading(a, m, looks ? (i) => seesPlan(a, i) || near(a, i) : undefined).lanes.map((x) => (Object.entries(x) as [FoeAct, number][]).sort((p, q) => (p[0] < q[0] ? -1 : 1))), c = (a.mine.length - 1) / 2;
  return Array.from({ length: n }, (_, k) => l.map((w, i): FoePlan => {
    let u = ((k + 0.5) / n + i * 0.381966 + a.turn * 0.17) % 1, act: FoeAct = w[0]?.[0] ?? 'stand'; for (const [x, v] of w) { act = x; u -= v; if (u <= 0) break; }
    return { act, ...(act === 'flank' ? { to: i < c ? i + 1 : i - 1 } : act === 'close' ? { to: [i - 1, i + 1].find((j) => a.mine[j]?.up && a.mine[j].pos >= 1) ?? i } : {}) };
  }));
}
/** `looks`: he reads the signs; `scouts`: he sends riders where he is not sure, if the turn can spare an order. */
export function soundOrders(a: Acies, o: { looks?: boolean; scouts?: boolean; n?: number } = {}): Order[] {
  const days = mayBe(a, o.looks ?? true, o.n), views = days.map((plan) => ({ ...a, plan })), value = (l: readonly Order[]) => views.reduce((n, v) => n + worth(v, l), 0) / views.length;
  const all = a.mine.flatMap((_b, i) => ordersFor(a, i)).filter((x) => x.act !== 'scout'), none = value([]), one = all.map((x) => [value([x]), x] as const).sort((x, y) => y[0] - x[0]), top = one.slice(0, 8);
  let best: Order[] = [], v = none;
  for (const [w, x] of top) if (w > v + 1e-9) { v = w; best = [x]; }
  const single = v;
  if (ordersLeft(a, [{ lane: 0, act: 'hold' }]) > 0) top.forEach(([, x], i) => { for (const [, y] of top.slice(i + 1)) { const two = giveOrder(a, [x], y); if (two.length < 2) continue; const w = value(two); if (w > v + 1e-9) { v = w; best = two; } } });
  if (o.scouts && a.mind && !a.mind.look && a.turn < a.of - 1 && ordersLeft(a, [{ lane: 0, act: 'hold' }]) > 0 && v - single < 5) {
    const c = Math.floor((a.mine.length - 1) / 2), lane = [c, c - 1, c + 1].find((i) => ordersFor(a, i).some((x) => x.act === 'scout')); if (lane !== undefined) { const b = best.length > 1 ? top.filter(([w]) => w > none).slice(0, 1).map(([, x]) => x) : best; return giveOrder(a, b, { lane, act: 'scout' }); }
  }
  return best;
}

/** dice of their own, the same for the same day */
const own = (turn: number, x: number): Dice => ({ rng: (turn * 104729 + Math.round(x * 97) * 7919 + 17) | 0 });
/** Of so many days that may come, those that fit what is seen, the likelier the oftener. */
function fitting<T>(days: T[], fit: (d: T) => number, n: number, from = 0.5): T[] { const w = days.map(fit), sum = w.reduce((x, y) => x + y, 0) || 1, out: T[] = []; let k = 0, at = w[0] / sum; for (let i = 0; i < n; i++) { while (at < (i + from) / n && k < days.length - 1) at += w[++k] / sum; out.push(days[k]); } return out; }
const sieges = (s: Dice, o: Obsidio, n: number, looks: boolean, of: number): Move[][] => { const m = o.mind; if (!m) return [o.plan]; const lean = Muri.leaning(o, m.t); return fitting(Array.from({ length: n }, () => Wall.planBy(s, o, (pick(s, lean) ?? 'fast') as Muri.OutPlan, Math.min(2, Math.floor(pickLane(s, 3))), Math.max(1, o.turn - 2))), (d) => (looks ? Muri.fits(o, m, d) : 1), of, of === 1 ? rand(s as never) : 0.5); };
const seas = (s: Dice, v: Navalia, n: number, looks: boolean, of: number): Signal[][] => { const m = v.mind; if (!m) return [v.plan]; const lean = Maris.leaning(v, m.t); return fitting(Array.from({ length: n }, () => Sea.planBy(s, v, (pick(s, lean) ?? 'ram') as Maris.Plan, Math.floor(pickLane(s, 5))).filter((x) => x.act !== 'stand')), (d) => (looks ? Maris.fits(v, m, d) : 1), of, of === 1 ? rand(s as never) : 0.5); };
const pickLane = (s: Dice, n: number): number => Number(pick(s, Object.fromEntries(Array.from({ length: n }, (_, i) => [i, 1]))));
function choose<T extends { act: string }>(all: T[], value: (l: readonly T[]) => number, add: (l: readonly T[], x: T) => T[]): { best: T[]; v: number; single: number; one: [number, T][] } {
  const one = all.map((x) => [value([x]), x] as [number, T]).sort((x, y) => y[0] - x[0]), top = one.slice(0, 8); let best: T[] = [], v = value([]);
  if (top[0]?.[0] > v) { v = top[0][0]; best = [top[0][1]]; } const single = v; top.forEach(([, x], i) => { for (const [, y] of top.slice(i + 1)) { const two = add([x], y); if (two.length < 2) continue; const w = value(two); if (w > v + 1e-9) { v = w; best = two; } } });
  return { best, v, single, one };
}
/** Who takes his time over it (`n` above the common 7) thinks of three times as many things that the signs may stand for. */
const days = (n?: number): number => ((n ?? 7) > 7 ? 90 : 28);
export function soundMoves(o: Obsidio, u: { looks?: boolean; scouts?: boolean; n?: number } = {}): Move[] {
  const views = sieges(own(o.turn, o.in.heart + o.out.men + o.posts[0].men), o, days(u.n), u.looks ?? true, u.n ?? 7).map((plan) => ({ ...o, plan }));
  const all = [0, 1, 2].flatMap((i) => Wall.movesFor(o, i)).filter((x, i, l) => x.act !== 'scout' && l.findIndex((y) => Wall.same(x, y)) === i), r = choose(all, (l) => views.reduce((n, v) => n + Wall.worth(v, l), 0) / views.length, Wall.giveMove);
  if (u.scouts && o.mind && !o.mind.look && r.v - r.single < 4) return Wall.giveMove(r.one.length ? [r.one[0][1]] : [], { at: -1, act: 'scout' });
  return r.best;
}
export function soundSignals(v: Navalia, u: { looks?: boolean; scouts?: boolean; n?: number } = {}): Signal[] {
  const views = seas(own(v.turn, v.mine[2].hull + v.foe[1].men + v.foe[3].hull), v, days(u.n), u.looks ?? true, u.n ?? 7).map((plan) => ({ ...v, plan }));
  const all = v.mine.flatMap((_b, i) => Sea.signalsFor(v, i)).filter((x) => x.act !== 'scout'), r = choose(all, (l) => views.reduce((n, w) => n + Sea.worth(w, l), 0) / views.length, Sea.giveSignal);
  if (u.scouts && v.mind && !v.mind.look && r.v - r.single < 5) { const o = [2, 1, 3].flatMap((i) => Sea.signalsFor(v, i)).find((x) => x.act === 'scout'); if (o) return Sea.giveSignal(r.one.length ? [r.one[0][1]] : [], o); }
  return r.best;
}
/** The same day, for somebody who does not know the plan: one of those that it may be. */
export function unknown<T extends Acies | Obsidio | Navalia>(kind: 'field' | 'siege' | 'sea', s: Dice, x: T): T {
  if (!x.mind) return x;
  if (kind === 'field') return forgetField(s, x as Acies, (i) => seesPlan(x as Acies, i)) as T;
  if (kind === 'siege') { const o = x as Obsidio, m = o.mind!, plan = pick(s, Muri.leaning(o, m.t)) ?? 'fast'; return { ...o, plan: sieges(s, o, 6, true, 1)[0], mind: { ...m, saw: { ...m.saw }, was: [...m.was], plan } } as unknown as T; }
  const n = x as Navalia, m = n.mind!, plan = pick(s, Maris.leaning(n, m.t)) ?? 'ram'; return { ...n, plan: seas(s, n, 6, true, 1)[0], mind: { ...m, saw: { ...m.saw }, was: [...m.was], plan } } as unknown as T;
}
