import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { antoninePlagueMonthly } from '../src/engine/antoninePlague';

it('the Antonine plague reaches Rome in its years, and leaving is always possible', () => {
  const s = createNewGame({ praenomen: 'Claudius', nomen: 'Galenus', background: 'nobilis', seed: 290, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.year = 160;
  for (let k = 0; k < 300; k++) antoninePlagueMonthly(s); expect(s.pending.length).toBe(0);
  s.year = 166;
  for (let k = 0; k < 300 && !s.pending.length; k++) antoninePlagueMonthly(s);
  expect(s.pending[0]?.eventId).toBe('antonine_plague');
  s.pending = []; s.year = 167; antoninePlagueMonthly(s); expect(s.pending.length).toBe(0);
  s.player.money = 0; expect(EVENTS.antonine_plague.options[0].blocked!(s, {})).toBeTruthy();
  expect(EVENTS.antonine_plague.options[2].effect(s, {})).toMatch(/Popularity/i);
});
