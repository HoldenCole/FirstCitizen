import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { offerPatronage, patronCityMonthly } from '../src/engine/patronCity';

it('a well-ruled province takes you as patron; its petitions follow, and refusing breaks the tie', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 65, scenario: 'social' });
  s.player.inRome = true; s.pending = [];
  for (let k = 0; k < 50 && !s.pending.length; k++) offerPatronage(s, 'sicilia', 100_000);
  expect(s.pending).toEqual([]); // a plunderer gets no tablet
  for (let k = 0; k < 50 && !s.pending.length; k++) offerPatronage(s, 'sicilia', 0);
  expect(s.pending[0]?.eventId).toBe('patron_city');
  EVENTS.patron_city.options[0].effect(s, s.pending[0].ctx);
  expect(s.sflags.patronOf).toBe('sicilia');
  s.pending = [];
  for (let k = 0; k < 2000 && !s.pending.length; k++) { s.stats.monthsPlayed++; patronCityMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('patron_petition');
  EVENTS.patron_petition.options[2].effect(s, {});
  expect(s.sflags.patronOf).toBeUndefined();
});
