import { it, expect } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { performAction } from '../src/engine/actions';
import { callingPay, callingRank, improveProperty, price, propertyFactor } from '../src/engine/commerce';
import { player } from '../src/engine/util';

const fresh = (seed = 4) => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'novus', seed });
  s.pending = [];
  return s;
};

it('prices wander but stay within bounds', () => {
  const s = fresh();
  for (let m = 0; m < 240; m++) { s.pending = []; endMonth(s); for (const c of ['grain', 'wine', 'oil'] as const) { expect(price(s, c)).toBeGreaterThanOrEqual(50); expect(price(s, c)).toBeLessThanOrEqual(200); } }
});

it('a calling pays, rises in rank, and a senator hands a trade to a freedman', () => {
  const s = fresh();
  player(s).stats.stewardship = 10;
  const text = performAction(s, 'take_calling', 'negotiator');
  expect(text).toMatch(/Merchant/);
  expect(callingPay(s)).toBeGreaterThan(0);
  for (let m = 0; m < 36; m++) { s.pending = []; s.player.inRome = true; endMonth(s); }
  expect(callingRank(s.player.calling!.xp)).toBeGreaterThanOrEqual(2);
  const pay = callingPay(s);
  player(s).senator = true;
  expect(callingPay(s)).toBeLessThan(pay);
});

it('a venture comes home or is lost, and improvements raise income', () => {
  const s = fresh();
  s.month = 4;
  s.player.money = 100_000;
  expect(performAction(s, 'finance_venture', 'grain_sicily')).toMatch(/Sicilian grain/);
  expect(s.player.ventures).toHaveLength(1);
  for (let m = 0; m < 4; m++) { s.pending = []; endMonth(s); }
  expect(s.player.ventures ?? []).toHaveLength(0);
  expect(s.log.some((l) => /Sicilian grain: .*denarii \(staked|Your venture is lost/.test(l.text))).toBe(true);
  const pr = s.player.properties[0];
  const f = propertyFactor(s, pr);
  s.player.money = 1_000_000;
  improveProperty(s, pr.id);
  expect(propertyFactor(s, pr)).toBeCloseTo(f * (4 / 3), 5);
});

it('no ship sails in winter', () => {
  const s = fresh();
  s.month = 0;
  s.player.money = 100_000;
  expect(performAction(s, 'finance_venture', 'wine_gaul')).toMatch(/closed for winter|blocked|not/i);
});
