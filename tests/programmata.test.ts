import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { programmataMonthly, PAINT } from '../src/engine/programmata';

it('a candidate is smeared in red paint, once a canvass, and the answer moves votes', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Cerrinius', background: 'nobilis', seed: 220, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.player.money = 5000;
  s.player.candidacy = { office: 'aedile', year: s.year } as unknown as typeof s.player.candidacy;
  for (let k = 0; k < 1000 && !s.pending.length; k++) programmataMonthly(s);
  expect(s.pending[0]?.eventId).toBe('programmata');
  s.pending = []; programmataMonthly(s); expect(s.pending.length).toBe(0);
  EVENTS.programmata.options[0].effect(s, {});
  expect(s.player.money).toBe(5000 - PAINT);
  expect(s.flags.paintVotes).toBe(2);
});
