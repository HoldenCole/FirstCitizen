import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { caecusMonthly } from '../src/engine/caecus';

it('an old man may go blind, once, and every answer leaves him Blind', () => {
  const s = createNewGame({ praenomen: 'Appius', nomen: 'Claudius', background: 'patrician', seed: 120, scenario: 'social' });
  s.pending = []; s.people[s.playerId].birthYear = s.year - 70;
  for (let k = 0; k < 10000 && !s.pending.length; k++) caecusMonthly(s);
  expect(s.pending[0]?.eventId).toBe('caecus');
  s.pending = []; caecusMonthly(s); expect(s.pending.length).toBe(0);
  EVENTS.caecus.options[2].effect(s, {});
  expect(s.people[s.playerId].traits).toContain('blind');
});
