import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { earthquakeMonthly, DAMAGE, GIFT } from '../src/engine/earthquake';

it('an earthquake cracks every property, at most once in 25 years', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Curtius', background: 'nobilis', seed: 80, scenario: 'social' });
  s.pending = [];
  s.player.properties = [{ id: 'p1', type: 'insula', name: 'Insula', condition: 80, boughtYear: s.year }];
  for (let k = 0; k < 5000 && !s.pending.length; k++) earthquakeMonthly(s);
  expect(s.pending[0]?.eventId).toBe('earthquake');
  s.pending = []; for (let k = 0; k < 2000; k++) earthquakeMonthly(s); expect(s.pending.length).toBe(0);
  s.player.money = 10000; const m = s.player.money;
  EVENTS.earthquake.options[0].effect(s, {});
  expect(s.player.properties[0].condition).toBe(80 - DAMAGE);
  expect(s.player.money).toBe(m - GIFT);
});
