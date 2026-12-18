import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { britanniaMonthly, LOAN, RATE } from '../src/engine/britannia';

it('lend to the Britons in the 50s AD; Boudica takes it if you did not call it in', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 361, scenario: 'social' });
  s.pending = []; s.year = 55; s.month = 3; s.player.money = 100_000;
  s.people[s.playerId].birthYear = 20;
  for (let k = 0; k < 3000 && !s.pending.length; k++) britanniaMonthly(s);
  expect(s.pending.shift()?.eventId).toBe('brit_offer');
  EVENTS.brit_offer.options[0].effect(s, {});
  s.year = 56; s.month = 0; const m = s.player.money;
  britanniaMonthly(s);
  expect(s.player.money).toBe(m + LOAN * RATE);
  s.year = 59; s.month = 7; britanniaMonthly(s);
  expect(s.pending.shift()?.eventId).toBe('brit_call');
  EVENTS.brit_call.options[1].effect(s, {});
  s.year = 60; s.month = 5; britanniaMonthly(s);
  expect(s.pending.shift()?.eventId).toBe('brit_revolt');
  EVENTS.brit_revolt.options[0].effect(s, {});
  expect(s.flags.britLoan).toBeUndefined();
});
