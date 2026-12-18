import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { seaLoanMonthly, STAKE, RETURN } from '../src/engine/seaLoan';

it('a share in fifty ships: storm news after three months, the return after six', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Porcius', background: 'novus', seed: 35, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 40; s.player.money = 50000;
  let e;
  for (let k = 0; k < 3000 && !e; k++) { s.pending = []; delete s.flags.seaLoanAt; seaLoanMonthly(s); e = s.pending.find((p) => p.eventId === 'sea_loan'); }
  expect(e).toBeTruthy();
  EVENTS.sea_loan.options[0].effect(s, {});
  expect(s.player.money).toBe(50000 - STAKE);
  const seen: string[] = [];
  for (let m = 0; m < 7; m++) { s.stats.monthsPlayed++; s.pending = []; seaLoanMonthly(s); seen.push(...s.pending.map((p) => p.eventId)); }
  expect(seen).toContain('sea_overdue');
  expect(s.flags.seaLoanDue).toBeUndefined();
  expect([50000 - STAKE, 50000 - STAKE + RETURN]).toContain(s.player.money);
});
