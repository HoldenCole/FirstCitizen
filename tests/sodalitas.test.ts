import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { sodalitasMonthly, VOTES, PRICE } from '../src/engine/sodalitas';

it('a club offers a tribe\'s votes; paying adds them to the count', () => {
  const s = createNewGame({ praenomen: 'Gnaeus', nomen: 'Plancius', background: 'novus', seed: 66, scenario: 'social' });
  s.player.inRome = true; s.pending = []; s.player.money = 20000;
  s.player.candidacy = { office: 'aedile', year: s.year } as typeof s.player.candidacy;
  for (let k = 0; k < 500 && !s.pending.length; k++) { delete s.flags.sodalSeen; sodalitasMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('sodalitas');
  EVENTS.sodalitas.options[0].effect(s, s.pending[0].ctx);
  expect(s.flags.sodalVotes).toBe(VOTES);
  expect(s.player.money).toBe(20000 - PRICE);
});
