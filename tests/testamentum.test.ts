import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { testamentumMonthly } from '../src/engine/testamentum';

it('an old man decides whom his will frees; Augustus caps it', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 68, scenario: 'social' });
  s.people[s.playerId].birthYear = s.year - 65; s.pending = [];
  for (let k = 0; k < 2000 && !s.pending.length; k++) testamentumMonthly(s);
  expect(s.pending[0]?.eventId).toBe('testamentum');
  const c0 = s.player.clients;
  EVENTS.testamentum.options[0].effect(s, {});
  expect(s.player.clients).toBe(c0 + 12);
  s.year = 5;
  expect(EVENTS.testamentum.options[0].labelFn!(s, {})).toContain('law allows');
});
