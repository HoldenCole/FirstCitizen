import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { rebateMonthly, BET, PAYOUT } from '../src/engine/rebate';

it('the rebate motion comes once; a bet on it resolves a year later', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 25, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.senator = true; pc.birthYear = s.year - 40; s.player.inRome = true; s.player.money = 20000;
  let e;
  for (let k = 0; k < 5000 && !e; k++) { s.pending = []; rebateMonthly(s); e = s.pending.find((p) => p.eventId === 'asian_rebate'); }
  expect(e).toBeTruthy();
  EVENTS.asian_rebate.options[2].effect(s, e!.ctx);
  expect(s.player.money).toBe(20000 - BET);
  s.pending = [];
  s.stats.monthsPlayed += 12; rebateMonthly(s);
  expect([20000 - BET, 20000 - BET + PAYOUT]).toContain(s.player.money);
  expect(s.flags.rebateBetDue).toBeUndefined();
  s.pending = []; for (let k = 0; k < 2000; k++) rebateMonthly(s);
  expect(s.pending.length).toBe(0);
});
