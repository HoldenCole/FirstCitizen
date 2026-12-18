import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { creditCrisisMonthly, LAND_LOSS } from '../src/engine/creditCrisis';

it('the credit crisis of AD 33 comes once to a rich senator; buying land costs a share of his cash', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Cocceius', background: 'nobilis', seed: 27, scenario: 'nero' });
  s.year = 33; const pc = s.people[s.playerId]; pc.senator = true; s.player.money = 100000;
  let e;
  for (let k = 0; k < 500 && !e; k++) { s.pending = []; creditCrisisMonthly(s); e = s.pending.find((p) => p.eventId === 'credit_crisis'); }
  expect(e).toBeTruthy();
  const ev = EVENTS.credit_crisis;
  expect(ev.options[1].blocked?.(s, {})).toBeTruthy(); // nothing on loan
  ev.options[0].effect(s, {});
  expect(s.player.money).toBe(100000 - 100000 * LAND_LOSS);
  s.pending = []; for (let k = 0; k < 500; k++) creditCrisisMonthly(s);
  expect(s.pending.length).toBe(0);
});
