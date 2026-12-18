import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { fideicommissumMonthly, ESTATE } from '../src/engine/fideicommissum';

it('a friend leaves you his estate in trust for his daughter', () => {
  const s = createNewGame({ praenomen: 'Sextus', nomen: 'Peducaeus', background: 'novus', seed: 59, scenario: 'social' });
  s.people[s.playerId].birthYear = s.year - 45; s.pending = [];
  for (let k = 0; k < 5000 && !s.pending.length; k++) { delete s.flags.trustAt; fideicommissumMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('fideicommissum');
  expect(EVENTS.fideicommissum.text(s, s.pending[0].ctx)).toContain(String(s.pending[0].ctx.friend));
  const m0 = s.player.money;
  EVENTS.fideicommissum.options[2].effect(s, {});
  expect(s.player.money).toBe(m0 + ESTATE);
});
