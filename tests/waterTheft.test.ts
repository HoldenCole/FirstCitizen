import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { waterTheftMonthly, GRANT } from '../src/engine/waterTheft';

it('a stolen water pipe comes to light under the curators, for a man with a building in Rome', () => {
  const s = createNewGame({ praenomen: 'Sextus', nomen: 'Julius', background: 'nobilis', seed: 160, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.year = 97; s.player.money = 20_000; s.player.properties = [];
  for (let k = 0; k < 2000; k++) waterTheftMonthly(s); expect(s.pending.length).toBe(0);
  s.player.properties = [{ id: 'b1', type: 'baths', name: 'Baths', condition: 90, boughtYear: s.year }];
  for (let k = 0; k < 3000 && !s.pending.length; k++) waterTheftMonthly(s);
  expect(s.pending[0]?.eventId).toBe('water_theft');
  EVENTS.water_theft.options[1].effect(s, {});
  expect(s.player.money).toBe(20_000 - GRANT);
  expect(EVENTS.water_theft.options[2].blocked!(s, { rid: '' })).toBeTruthy();
});
