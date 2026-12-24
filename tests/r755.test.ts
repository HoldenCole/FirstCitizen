// Orders drawn on the field (R755): what a line says, that it can never say more than the keys, what is left of it for the turns
// that follow, and the ride round behind the line.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { clash, giveOrder, inReach, newAcies, ordersFor, ordersLeft, takeTurn, wiseOrders, type Acies, type Order } from '../src/engine/acies';
import { mirror, shown, turned } from '../src/engine/conquest/duoField';
import type { GameState } from '../src/engine/types';
import { comeUp, legs, readLine, type Intent, type Pt } from '../src/ui/drawnOrder';
import { planOf } from '../src/ui/fieldArt';
import { inPlace, fieldSlots } from '../src/ui/orderSlots';

const dice = (n: number) => ({ rng: n }) as unknown as GameState;
const field = (n = 1): Acies => { const a = newAcies(dice(n), { p: 0.5, style: 'romans', ground: 'plain', mind: { t: 'careful' } }); a.reserve = true; a.volleys = 2; a.tusks = 1; return a; };
/** a stroke through these places, a hand's width at a time */
const stroke = (...l: Pt[]): Pt[] => l.flatMap((q, i) => (i ? Array.from({ length: 20 }, (_, k) => ({ x: l[i - 1].x + ((q.x - l[i - 1].x) * (k + 1)) / 20, y: l[i - 1].y + ((q.y - l[i - 1].y) * (k + 1)) / 20 })) : [q]));

for (const tall of [false, true]) describe(`a line, ${tall ? 'on a phone' : 'on a wide page'}`, () => {
  const p = planOf(5, tall), a = field(), can = (i: number) => ordersFor(a, i), M = (i: number, dx = 0, dy = 0): Pt => ({ x: p.cx(i) + dx, y: p.my + dy }), F = (i: number, dx = 0, dy = 0): Pt => ({ x: p.cx(i, true) + dx, y: p.fy + dy });
  const says = (i: number, ...l: Pt[]) => legs(p, a, i, stroke(M(i), ...l)).map((s) => s.act + (s.to ?? ''));
  it('says what it looks like', () => {
    for (const i of [0, 1, 2, 3, 4]) {
      expect(says(i, F(i)), 'into them').toEqual(['press']); expect(says(i, M(i, 0, -p.bh)), 'towards them').toEqual(['press']);
      expect(says(i, M(i, 0, p.bh)), 'back').toEqual(['give']); expect(says(i, M(i, p.bw * 0.6, 4)), 'along the front').toEqual(['hold']);
      for (const to of [i - 1, i + 1]) if (a.foe[to]) { expect(says(i, F(to)), 'into the next').toEqual([`wheel${to}`]); expect(says(i, { x: (M(i).x * 2 + F(to).x) / 3, y: M(i).y - (p.my - p.fy) / 3 }), 'towards the next').toEqual([`wheel${to}`]); }
      expect(says(i, M(i, 0, p.bh), F(i))).toEqual(['give', 'press']); expect(says(i, F(i), M(i, 0, p.bh))).toEqual(['press', 'give']); expect(says(i, F(i, 0, -p.bh * 1.4))).toEqual(['press', 'press']);
    }
    expect(says(1, F(1), F(2))).toEqual(['press', 'wheel2']); expect(says(2, M(2, 4, 3))).toEqual([]); expect(says(0, { x: p.cx(0) - p.bw * 2, y: p.sy })).not.toContain('wheel1');
  });
  it('means what the hand came to at last, where a line speaks of one turn only', () => {
    const one = (...l: Pt[]) => readLine(p, a, { k: 'body', lane: 2 }, stroke(M(2), ...l), can, false);
    expect(one(M(2, 0, p.bh), F(2))).toEqual({ now: { lane: 2, act: 'press' }, then: [] }); expect(one(F(2), F(3)).now).toMatchObject({ act: 'wheel', to: 3 });
  });
  it('never gives an order that the keys do not give, and never speaks of more than three turns', () => {
    const s = dice(5); let r = 7; const die = () => (r = (r * 48271) % 2147483647) / 2147483647, b = field(3); let n = 0;
    while (!b.over) {
      for (let k = 0; k < 160; k++) {
        const lane = Math.floor(die() * 5), l = stroke({ x: p.cx(lane), y: p.my }, ...Array.from({ length: 1 + Math.floor(die() * 4) }, () => ({ x: die() * p.W, y: die() * p.H }))), from = die() < 0.7 ? { k: 'body' as const, lane } : { k: (['reserve', 'ride', 'volley', 'loose'] as const)[Math.floor(die() * 4)] };
        const q = readLine(p, b, from, l, (i) => ordersFor(b, i), true); expect(q.then.length).toBeLessThan(3); if (!q.now) { expect(q.then).toEqual([]); continue; }
        n++; expect(ordersFor(b, q.now.lane)).toContainEqual(q.now); for (const x of q.then) expect(x.end).toBeLessThan(l.length);
      }
      takeTurn(s, b, wiseOrders(b));
    }
    expect(n).toBeGreaterThan(150);
  });
  it('sends the men behind the line, the slingers and the general where it ends', () => {
    const z = { x: p.W / 2, y: p.ry }; for (const i of [0, 1, 2, 3, 4]) { expect(readLine(p, a, { k: 'reserve' }, stroke(z, M(i, 0, p.bh * 0.4)), can, true).now).toEqual({ lane: i, act: 'reserve' }); expect(readLine(p, a, { k: 'volley' }, stroke(z, F(i)), can, true).now).toEqual({ lane: i, act: 'volley' }); }
    expect(readLine(p, a, { k: 'ride' }, stroke(z, M(1)), can, true).now).toEqual({ lane: 1, act: 'ride' }); expect(readLine(p, a, { k: 'ride' }, stroke(z, { x: z.x + 9, y: z.y }), can, true).now).toBeUndefined();
  });
});

describe('the rest of a line', () => {
  const intent = (lane: number, ...acts: [Intent['steps'][number]['act'], number?][]): Intent => ({ lane, line: [], done: 0, steps: acts.map(([act, to], i) => ({ act, end: i + 1, ...(to === undefined ? {} : { to }) })) });
  it('comes up turn by turn, waits when there is no order left, and ends when it cannot be done', () => {
    const a = field(), can = (i: number) => ordersFor(a, i), one = comeUp(a, [intent(1, ['press'], ['wheel', 2]), intent(3, ['hold']), intent(4, ['give'])], can, ordersLeft(a, []));
    expect(one.orders).toEqual([{ lane: 1, act: 'press' }, { lane: 3, act: 'hold' }]); expect(one.left.map((q) => [q.lane, q.steps.map((s) => s.act), q.now?.act])).toEqual([[1, ['wheel'], 'press'], [4, ['give'], undefined]]);
    a.foe[2].up = false; const two = comeUp(a, one.left, can, 2); expect(two.orders).toEqual([{ lane: 4, act: 'give' }]); expect(two.lost.map((q) => q.lane)).toEqual([1]);
    a.mine[4].up = false; expect(comeUp(a, [intent(4, ['hold'])], can, 2).orders).toEqual([]);
    let given: Order[] = []; for (const o of one.orders) given = giveOrder(a, given, o); expect(given).toEqual(one.orders);
  });
});

describe('the ride round behind the line', () => {
  const free = (): Acies => { const a = field(); a.sweep = true; a.mine[0].horse = true; a.foe[0].up = false; return a; };
  it('is for horse alone whose own opponents have run, and only where Conquest allows it', () => {
    const a = free(), far = (x: Acies, i: number) => ordersFor(x, i).filter((o) => o.act === 'wheel' && Math.abs(o.to! - i) > 1).map((o) => o.to);
    expect(far(a, 0)).toEqual([2, 3, 4]); expect(far(a, 1)).toEqual([]); a.foe[3].up = false; expect(far(a, 0)).toEqual([2, 4]);
    const b = free(); b.foe[0].up = true; expect(far(b, 0)).toEqual([]); const c = free(); delete c.mine[0].horse; expect(far(c, 0)).toEqual([]); const d = free(); delete d.sweep; expect(far(d, 0)).toEqual([]); expect(inReach(d, 0, 2)).toBe(false);
  });
  it('strikes less hard than the turn next door, costs more breath, and an order that cannot be given does nothing', () => {
    const a = free(), none = clash(a, [], true), next = clash(a, [{ lane: 0, act: 'wheel', to: 1 }], true), far = clash(a, [{ lane: 0, act: 'wheel', to: 2 }], true); a.foe[2] = { ...a.foe[1] };
    const did = (x: typeof far, i: number) => x.foe[i] - none.foe[i]; expect(did(far, 2)).toBeGreaterThan(4); expect(did(far, 2)).toBeLessThan(did(next, 1) * 1.05); expect(far.tiredMine[0]).toBeGreaterThan(next.tiredMine[0]);
    delete a.sweep; expect(clash(a, [{ lane: 0, act: 'wheel', to: 2 }], true).foe).toEqual(clash(a, [], true).foe);
  });
  it('has a key of its own on a wing, and the wheel keeps its own', () => {
    const a = free(), slots = fieldSlots(a, false, false), on = inPlace(slots, ordersFor(a, 0)); expect(on[slots.indexOf('wheel<')]).toEqual({ lane: 0, act: 'wheel', to: 2 }); expect(on[slots.indexOf('wheel>')]).toEqual({ lane: 0, act: 'wheel', to: 1 }); expect(on.length).toBe(slots.length);
  });
  it('is the same thing for the second player', () => {
    const a = free(); a.mine[4].up = false; a.foe[4].horse = true; const b = mirror(a, { lead: -1, seen: [], voice: 9, hits: 0 }); expect(b.sweep).toBe(true); expect(ordersFor(b, 0).some((o) => o.act === 'wheel' && o.to === 2)).toBe(true);
    expect(shown(a, turned([{ lane: 0, act: 'wheel', to: 2 }], 5))[4]).toEqual({ act: 'flank', to: 2 });
  });
});
