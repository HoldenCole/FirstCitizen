import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { contioMonthly } from '../src/engine/contio';

it('a senator is called to the Rostra in the Republic, never under the emperors', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 343, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.people[s.playerId].senator = true;
  for (let k = 0; k < 3000 && !s.pending.length; k++) contioMonthly(s);
  expect(s.pending[0]?.eventId).toBe('contio_called');
  const before = s.player.standing.optimates;
  EVENTS.contio_called.options[0].effect(s, {});
  expect(s.player.standing.optimates).toBe(before - 3);
  s.pending = []; s.year = 50; delete s.flags.contioAt;
  for (let k = 0; k < 500; k++) contioMonthly(s);
  expect(s.pending.length).toBe(0);
});
