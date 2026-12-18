import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { floodMonthly, SOAK } from '../src/engine/flood';

it('the Tiber floods in winter, soaks the low ground, and may be blamed on an enemy', () => {
  const s = createNewGame({ praenomen: 'Aulus', nomen: 'Gabinius', background: 'nobilis', seed: 130, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.month = 1;
  s.player.properties = [{ id: 'h1', type: 'horrea', name: 'Warehouses', condition: 90, boughtYear: s.year }, { id: 'f1', type: 'farm', name: 'Farm', condition: 90, boughtYear: s.year }];
  for (let k = 0; k < 3000 && !s.pending.length; k++) floodMonthly(s);
  expect(s.pending[0]?.eventId).toBe('tiber_flood');
  const ctx = s.pending[0].ctx; s.pending = [];
  floodMonthly(s); expect(s.pending.length).toBe(0);
  EVENTS.tiber_flood.options[3].effect(s, ctx);
  expect(s.player.properties[0].condition).toBe(90 - SOAK);
  expect(s.player.properties[1].condition).toBe(90);
  expect(EVENTS.tiber_flood.options[1].blocked!(s, { rid: '' })).toBeTruthy();
});
