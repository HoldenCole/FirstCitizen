// R777: the end of a war. Two armies storm a seat together, a gate that was bought opens on the day, and peace is asked of a victor.
import { describe, expect, it } from 'vitest';
import { WARS } from '../src/data/conquest';
import { morning } from '../src/engine/conquest/ask';
import { giver } from '../src/engine/conquest/boons';
import { besideSay, helper } from '../src/engine/conquest/line';
import '../src/engine/conquest/modules';
import { canStorm, march, newConquest, oddsAt, seatOf, settleFight, toWin } from '../src/engine/conquest/rules';
import { unpack } from '../src/engine/conquest/save';
import { armiesOf, near, other, placeOf, type Army, type Conquest, type Unit } from '../src/engine/conquest/state';

const men = (n: number, vet = 0): Unit[] => Array.from({ length: n }, () => ({ k: 'foot', men: 100, vet }));
/** two armies of mine, the first before the seat of the other side and the second next to it */
function before(id: (typeof WARS)[number]['id'], me: 0 | 1, k = 1): { c: Conquest; a: Army; b: Army; seat: string } | undefined {
  const c = newConquest(id, me, 'even', k), seat = seatOf(c, other(me)), l = armiesOf(c, me), road = near(c, seat).find((n) => !n.sea); if (l.length < 2 || !road) return undefined;
  const [a, b] = l; c.armies = [a, b]; a.at = seat; b.at = road.to; c.towns[road.to].owner = me; a.units = men(6); b.units = men(6); c.towns[seat].garr = 4; return { c, a, b, seat };
}
describe('two armies before a seat', () => {
  it('are better than one, on either side, and are told of in a dozen words', () => {
    let n = 0, up = 0; for (const w of WARS) for (const me of [0, 1] as const) { const x = before(w.id, me); if (!x) continue; const { c, a, b, seat } = x; expect(helper(c, me, seat, a.id)).toBe(b); const two = oddsAt(c, a, seat)!; const say = besideSay(c, a, seat, false)!; expect(say).toMatch(/ stands beside it, and helps\.$/); expect(say.split(' ').length).toBeLessThanOrEqual(12);
      b.struck = true; const one = oddsAt(c, a, seat)!; delete b.struck; expect(two).toBeGreaterThan(one); up += two - one; n++; b.at = Object.keys(c.towns).find((q) => q !== seat && !near(c, seat).some((r) => r.to === q))!; expect(besideSay(c, a, seat, false)).toBe('A second army of yours beside it would help.'); }
    expect(n).toBeGreaterThan(8); expect(up / n).toBeGreaterThan(0.05); expect(up / n).toBeLessThan(0.25);
  });
});
describe('a gate that was bought', () => {
  it('opens on the day that he has beaten the army which lay before it', () => {
    // a seat has too many gates for it: this is any other town of his with walls
    let seen = 0; for (const w of WARS) for (const me of [0, 1] as const) for (let k = 0; k < 6; k++) {
      const c = newConquest(w.id, me, 'even', k * 7 + 1), he = other(me), a = armiesOf(c, me)[0], v = armiesOf(c, he)[0]; if (!a || !v) continue;
      const pair = Object.keys(c.towns).filter((q) => c.towns[q].garr > 0 && placeOf(c, q).rank === 'walls').flatMap((q) => near(c, q).filter((r) => !r.sea).map((r) => [q, r.to] as const))[k]; if (!pair) continue; const [town, from] = pair;
      c.armies = [a, v]; c.phase = 'mine'; a.at = from; a.steps = 1; a.units = men(8, 2); c.towns[from].owner = me; v.at = town; v.units = men(1); c.towns[town].owner = he; c.towns[town].garr = 3; c.strat[me] = 'gate';
      if (!march(c, a, town) || c.fight?.kind !== 'field') continue; const r = settleFight(c, 0.98); if (!r?.won || c.phase !== 'mine' || a.at !== town || !a.camped) continue;
      expect(canStorm(c, a)).toBe(true); if (!giver(c, me, 'engineers')) /* who storm on the day without it */ { delete c.strat[me]; expect(canStorm(c, a)).toBe(false); seen++; } }
    expect(seen).toBeGreaterThan(12);
  });
});
describe('peace', () => {
  it('is asked of him who has just won, and not of him who has just been beaten', () => {
    let asked = 0; for (let k = 0; k < 30; k++) { const make = (fresh?: number): Conquest => { const c = newConquest('sicily', 0, 'even', k); c.turn = 14; c.heard = ['rally']; const l = Object.keys(c.towns), seat = seatOf(c, 1); for (const q of l) c.towns[q].owner = q === seat ? 1 : 0; for (const q of l.filter((y) => y !== seat).slice(0, Math.max(0, l.length - toWin(c)))) c.towns[q].owner = 1; for (const x of armiesOf(c, 0)) x.units = men(8, 1); for (const x of armiesOf(c, 1)) x.units = men(2); if (fresh !== undefined) c.fresh = fresh; morning(c); return c; };
      const has = (c: Conquest): boolean => !!c.asks?.some((q) => q.id === 'peace'); expect(has(make())).toBe(false); expect(has(make(9))).toBe(false); const c = make(13); if (has(c)) asked++; expect(unpack(JSON.stringify(c))?.fresh).toBe(13); }
    expect(asked).toBeGreaterThan(20);
  });
});
