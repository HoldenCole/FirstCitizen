import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { supremiMonthly, HEIR_DIG } from '../src/engine/supremi';

it('an old man failing gets his last days, once', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 367, scenario: 'social' });
  s.pending = [];
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 70; pc.health = 20;
  for (let k = 0; k < 500 && !s.pending.length; k++) supremiMonthly(s);
  expect(s.pending[0]?.eventId).toBe('last_days');
  EVENTS.last_days.options[2].effect(s, {});
  expect(s.flags.memoirHeirDig).toBe(HEIR_DIG);
  s.pending = []; for (let k = 0; k < 500; k++) supremiMonthly(s);
  expect(s.pending.length).toBe(0);
});
