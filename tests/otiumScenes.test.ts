import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { otiumScenesMonthly } from '../src/engine/otiumScenes';

it('retirement brings scenes, and answering the Senate ends it', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 337, scenario: 'social' });
  s.pending = [];
  otiumScenesMonthly(s);
  expect(s.pending.length).toBe(0);
  s.flags.otium = 1;
  for (let k = 0; k < 3000 && !s.pending.length; k++) otiumScenesMonthly(s);
  expect(s.pending[0]?.eventId).toMatch(/^otium_/);
  EVENTS.otium_called.options[0].effect(s, {});
  expect(s.flags.otium).toBeUndefined();
});
