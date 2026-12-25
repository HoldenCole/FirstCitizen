// R770: what three buyers named in the fifth round of Conquest: a sea that was won for two silver, a "Settle it" that told what
// the player's own line was worth before a blow was struck, officers without a name, and a stratagem that could not be changed.
import { describe, expect, it } from 'vitest';
import '../src/ui/conquest';
import '../src/engine/conquest/modules';
import { openWar } from '../src/engine/conquest/begin';
import { newOrbis } from '../src/engine/conquest/orbis';
import { officer, standIn } from '../src/engine/conquest/proelium';
import { buy, canGo, chanceNow, evenly, march, newConquest, openFight, priceOf, weigh, whyNot } from '../src/engine/conquest/rules';
import { shapeLine } from '../src/engine/conquest/line';
import { armiesOf, near, type Conquest } from '../src/engine/conquest/state';
import { taleOf } from '../src/engine/conquest/tale';
import { whyLost } from '../src/ui/conquestAsk';

describe('the sea', () => {
  it('a squadron is dearer the further ahead he is, and never dearer for him who is behind', () => {
    const c = newConquest('sicily', 0, 'even', 5), b = { what: 'ships' } as const; c.ships = [4, 4]; const even = priceOf(c, b);
    c.ships = [6, 4]; expect(priceOf(c, b)).toBe(even + 2); c.ships = [2, 6]; expect(priceOf(c, b)).toBe(even);
  });
});
it('until the first blow, what can be settled is what the staff said of a common line', () => {
  let n = 0, differs = 0;
  for (let s = 0; s < 60 && n < 12; s++) {
    const c: Conquest = openWar('gaul', 0, 'even', 900 + s * 7); if (c.phase !== 'mine') continue;
    for (const a of armiesOf(c, 0)) for (const k of near(c, a.at)) if (!c.fight && canGo(c, a)) march(c, a, k.to);
    const f = c.fight; if (!f || f.kind !== 'field' || !f.line) continue;
    shapeLine(c, f, 'left'); const said = (weigh(c, f), evenly(c, f).p), own = f.p; openFight(c); if (!f.a) continue;
    expect(chanceNow(c)).toBeCloseTo(said, 6); if (Math.abs(own - said) > 0.005) differs++; n++;
  }
  expect(n).toBeGreaterThan(3); expect(differs).toBeGreaterThan(0);
});
it('another stratagem takes the place of the one he holds, at its full price; the same is not sold twice', () => {
  const c = newConquest('hannibal', 0, 'even', 3); c.silver = [40, 40]; expect(buy(c, 0, { what: 'strat', strat: 'omen' })).toBe(true); const left = c.silver[0], x = { what: 'strat', strat: 'fresh' } as const, p = priceOf(c, x);
  expect(whyNot(c, 0, { what: 'strat', strat: 'omen' })).toBeTruthy(); expect(whyNot(c, 0, x)).toBeUndefined(); expect(buy(c, 0, x)).toBe(true); expect(c.strat[0]).toBe('fresh'); expect(c.silver[0]).toBe(left - p);
});
it('whoever leads has a name, and no two of them the same', () => {
  const c = newConquest('hannibal', 0, 'even', 8); for (let i = 0; i < 4; i++) { const n = standIn(c, 0); expect(n).not.toMatch(/legate/i); expect(c.armies.some((a) => a.chief.name === n)).toBe(false); c.armies.push({ ...c.armies[0], id: 700 + i, chief: { name: n, health: 100 } }); }
  expect(officer('nobody', 3, [], 'A captain')).toBe('A captain'); expect(newOrbis('heirs', 0, 'even', 4).hosts.every((h) => !/legate/i.test(h.chief.name))).toBe(true);
});
it('a battle that was settled and lost gives its reason, and a storm thrown back is no "better of it"', () => {
  expect(whyLost({ p: 0.6, from: 0.5, l: [{ what: 'horse', pts: 9 }, { what: 'wall', pts: -14 }] }, 0.6)).toBe('Settled at 60%. What weighed most against you: the wall.');
  expect(whyLost({ p: 0.92, from: 0.5, l: [{ what: 'wall', pts: -3 }] }, 0.92)).toBe('Settled at 92%: 8 such days in a hundred go wrong.');
  const t = (ill: string[]) => ({ told: [{ t: 1, a: 0.6, b: 0.6, well: [], ill }, { t: 2, a: 0.6, b: 0.62, well: [], ill: [] }] }) as never;
  expect(taleOf(t([]), true, 0.6, undefined, undefined, true)).toContain('the better of it'); expect(taleOf(t(['your men climbed the gate, and were thrown back']), true, 0.6, undefined, undefined, true) ?? '').not.toContain('the better of it');
});
