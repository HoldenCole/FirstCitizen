// The buyers of the sixth check (R789): the account of a turn must agree with the chance beside it, the evening names the turn that decided the day, and a side that is behind does not
// wait for the end. What was said until then ("You read both signs well", beside a chance that had fallen by thirty) is gone, and so are its tests (r782).
import { describe, expect, it } from 'vitest';
import '../src/ui/conquest';
import type { Acies, Order } from '../src/engine/acies';
import { answerWell, GRIP, morning } from '../src/engine/conquest/ask';
import { plainOrders } from '../src/engine/conquest/augur';
import { fairFight, readings } from '../src/engine/conquest/drill';
import { act, foretell, handOver, hisStep, pressed, spendWell } from '../src/engine/conquest/foe';
import { dig } from '../src/engine/conquest/orders';
import { chanceNow, newConquest, openFight, settleFight } from '../src/engine/conquest/rules';
import { pack, unpack } from '../src/engine/conquest/save';
import { armiesOf, held, type Conquest, type Fight } from '../src/engine/conquest/state';
import { playField, taleOf, wentNow, type Teller } from '../src/engine/conquest/tale';
import { moreBy, sumOf, sumOfDay, workOn } from '../src/engine/conquest/worth';
import type { GameState } from '../src/engine/types';
import { sumParts } from '../src/ui/readMark';

const begun = (i: number): Conquest => { const c = newConquest(i % 2 ? 'scipio' : 'hannibal', 0, 'even', i * 31 + 7), a = armiesOf(c, 0)[0]; c.fight = { at: a.at, from: a.at, kind: 'field', attack: false, mine: a.id, foe: armiesOf(c, 1)[0].id, p: 0.5, used: [], hisUsed: [] } as unknown as Fight; openFight(c); return c; };
describe('the account of a turn', () => {
  it('adds up, gives an order that answered the sign its due on a turn that went ill, and moves no dice', () => {
    let good = 0, goodSum = 0, bad = 0, badSum = 0, ill = 0;
    for (let i = 0; i < 9; i++) {
      const c = begun(i), z = begun(i), f = c.fight!, x = f.a!, s = c as unknown as GameState;
      while (!x.over) {
        const l = plainOrders(x), r = readings('field', x, l), same = JSON.parse(JSON.stringify(l)) as Order[]; playField(z.fight!, z as unknown as GameState, z.fight!.a!, same, () => chanceNow(z)); playField(f, s, x, l, () => chanceNow(c)); if (x.over) break;
        const w = sumOf(f, true)!, t = f.told![f.told!.length - 1]; expect(w.orders + w.luck + w.rest).toBe(t.b - t.a); expect(w.each.reduce((p, [, n]) => p + n, 0)).toBe(w.orders); expect(w.each.map(([at]) => at)).toEqual(l.map((o) => o.lane)); expect((sumParts(w) ?? []).length).toBeLessThanOrEqual(3);
        expect(JSON.stringify(x)).toBe(JSON.stringify(z.fight!.a)); expect(c.rng).toBe(z.rng); // the war that was never asked goes on in the same way
        if (r.length && r.every((q) => q.good)) { good++; goodSum += w.orders; if (t.b < t.a && w.orders > 0) ill++; } else if (r.length && r.every((q) => !q.good)) { bad++; badSum += w.orders; }
      }
    }
    expect(good).toBeGreaterThan(8); expect(bad).toBeGreaterThan(3); expect(goodSum / good).toBeGreaterThan(badSum / bad + 3); expect(goodSum / good).toBeGreaterThan(4); expect(ill).toBeGreaterThan(0);
  }, 120_000);
  it('says what another order would have done, only from what was there to give; and after a reload the three figures are left', () => {
    const c = begun(3), f = c.fight!, x = f.a!, l = plainOrders(x); playField(f, c as unknown as GameState, x, l, () => chanceNow(c)); const w = sumOf(f, true)!, went = wentNow(f, x)!; expect(went.of).toBe(f); const now = JSON.stringify(c);
    let asked = 0; for (const [at, , , better] of went.l) if (better) { const n = moreBy(f, at, better); if (n !== undefined) { asked++; expect(Math.abs(n)).toBeLessThan(100); expect(moreBy(f, at, better)).toBe(n); } } expect(asked).toBeGreaterThan(0); expect(moreBy(f, 0, 'nothing')).toBeUndefined(); expect(JSON.stringify(c)).toBe(now);
    const d = unpack(pack(c))!, e = sumOf(d.fight!)!; expect([e.orders, e.luck, e.rest]).toEqual([w.orders, w.luck, w.rest]); expect(e.each).toEqual([]); expect(sumOfDay(d.fight!)).toEqual({ orders: w.orders, luck: w.luck, rest: w.rest }); expect(workOn(d.fight!)).toBe(true);
  }, 60_000);
  it('is not lost by whoever is quicker than the reckoning, and says so when no order was given', () => {
    const c = begun(5), f = c.fight!, x = f.a!, s = c as unknown as GameState; for (let i = 0; i < 2 && !x.over; i++) playField(f, s, x, i ? [] : plainOrders(x), () => chanceNow(c)); expect(f.told![0].sum).toHaveLength(3); if (x.over) return; const w = sumOf(f, true)!; expect(w.none).toBe(true); expect(w.orders).toBe(0); expect(sumOfDay(f)).toBeDefined();
  }, 60_000);
  it('is the same in Practice', () => { const g = { rng: 5 } as unknown as GameState, x = fairFight(g, 'field', true) as Acies, t: Teller = {}; playField(t, g, x, plainOrders(x), () => 0.5); const w = sumOf(t, true)!; expect([w.orders, w.rest, w.luck]).toEqual([0, 0, 0]); });
});
describe('the evening', () => {
  const day = (l: [number, number, string?][], sum?: [number, number, number]): Teller => ({ told: l.map(([a, b, ill], i) => ({ t: i + 1, a, b, ...(ill ? { ill: [ill] } : {}), ...(sum ? { sum } : {}) })) });
  it('names the turn that decided the day, and not a small thing of another', () => {
    expect(taleOf(day([[60, 54, 'your right horse was pushed back, without an order'], [54, 23], [23, 10]]), false, 0.6)).toBe('Turn 2 cost you most: 54% before, 23% after.');
    expect(taleOf(day([[54, 23], [23, 10]], [2, -25, -8]), false, 0.54)).toBe('Turn 1 cost you most: 54% before, 23% after, mostly luck.');
    expect(taleOf(day([[60, 40, 'your left was pushed back'], [40, 10]]), false, 0.6)).toBe('Turn 1 cost you most: your left was pushed back.'); // the last turn of a lost day counts for half
  });
  it('gives a storm that ended it its due', () => { expect(taleOf({ told: [{ t: 1, a: 90, b: 96 }, { t: 2, a: 96, b: 100, well: ['your men were over the left wall'] }] }, true, 0.9, undefined, undefined, true)).toBe('Round 2 won it: your men were over the left wall.'); });
});
describe('a side that is behind', () => {
  it('is pressed as the war runs out, and not before, nor the easy one, nor you', () => {
    const c = newConquest('sicily', 0, 'even', 4), k = Object.keys(c.towns); k.forEach((q, i) => { c.towns[q].owner = i < 11 ? 0 : 1; }); c.turn = 5; expect(pressed(c, 1)).toBe(0); c.turn = c.of - 4; expect(pressed(c, 1)).toBeGreaterThan(0.8); expect(pressed(c, 0)).toBe(0); c.level = 'easy'; expect(pressed(c, 1)).toBe(0);
  });
  it('comes for whoever digs in and ends his turns', () => {
    let turns = 0, came = 0;
    for (let k = 1; k <= 7; k++) for (const me of [0, 1] as const) {
      const c = newConquest('sicily', me, 'even', k * 131 + me); foretell(c); let on = false; const he = me ? 0 : 1, done = () => { while (c.fight) settleFight(c); };
      for (let t = 0; t < 30 && c.phase !== 'over'; t++) {
        answerWell(c); if ((c.phase as string) === 'over') break; if (c.turn > c.of * 0.5 && held(c, me).length - held(c, he).length >= 3) on = true; spendWell(c, me, 'even');
        if (on) { turns++; for (const a of armiesOf(c, me)) dig(c, a); } else for (const a of [...armiesOf(c, me)]) for (let j = 0; j < 3 && c.phase === 'mine' && c.armies.includes(a); j++) { const did = act(c, a, 'even'); done(); if (!did || a.steps <= 0) break; }
        if ((c.phase as string) === 'over') break; handOver(c); for (let j = 0; j < 60 && c.phase === 'his'; j++) { hisStep(c); if (on && c.fight) came++; done(); }
      }
    }
    expect(turns).toBeGreaterThan(30); expect(came / turns).toBeGreaterThan(0.45); // it was 0.23
  }, 120_000);
  it('asks for peace at eleven places to three', () => {
    const c = newConquest('sicily', 0, 'even', 4), k = Object.keys(c.towns); k.forEach((q, i) => { c.towns[q].owner = i < 11 ? 0 : i < 14 ? 1 : 2; }); const h = armiesOf(c, 1); h.forEach((a) => { a.units = a.units.slice(0, 2); }); c.turn = 14; let asked = false; for (let i = 0; i < GRIP + 1 && !asked; i++) { c.asks = []; c.turn++; morning(c); asked = !!c.asks?.some((q) => q.id === 'peace'); } expect(asked).toBe(true);
  });
});
