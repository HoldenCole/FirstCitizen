import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { creditCrisisMonthly, landCost } from '../src/engine/creditCrisis';
import { absMonth } from '../src/engine/courts';

it('the credit crisis of AD 33 comes once to a rich senator; buying land costs a share of his cash', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Cocceius', background: 'nobilis', seed: 27, scenario: 'nero' });
  s.year = 33; const pc = s.people[s.playerId]; pc.senator = true; s.player.money = 100000;
  let e;
  for (let k = 0; k < 500 && !e; k++) { s.pending = []; creditCrisisMonthly(s); e = s.pending.find((p) => p.eventId === 'credit_crisis'); }
  expect(e).toBeTruthy();
  const ev = EVENTS.credit_crisis;
  expect(ev.options[1].blocked?.(s, {})).toBeTruthy(); // nothing on loan
  const props = s.player.properties.length; const cost = landCost(s);
  ev.options[0].effect(s, {});
  expect(s.player.money).toBe(100000 - cost);
  expect(s.player.properties.length).toBe(props + 2);
  // Caesar's loan is collected on the day, not left to the ordinary creditors
  s.player.money = 50000;
  ev.options[2].effect(s, {});
  expect(s.player.debts ?? []).toHaveLength(0);
  const owe = s.flags.caesarLoan!; s.stats.monthsPlayed += 36; s.month = (s.month + 0) % 12;
  s.flags.caesarLoanDue = absMonth(s); s.pending = []; creditCrisisMonthly(s);
  expect(s.flags.caesarLoan).toBeUndefined();
  expect(s.player.money).toBe(50000 + owe - owe);
  s.pending = []; for (let k = 0; k < 500; k++) creditCrisisMonthly(s);
  expect(s.pending.length).toBe(0);
});
