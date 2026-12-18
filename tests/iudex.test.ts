import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { iudexMonthly } from '../src/engine/iudex';

it('a senator sits as single judge, at most once in six years', () => {
  const s = createNewGame({ praenomen: 'Aulus', nomen: 'Gellius', background: 'nobilis', seed: 200, scenario: 'social' });
  s.pending = []; s.player.inRome = true; const pc = s.people[s.playerId]; pc.senator = true; pc.birthYear = s.year - 35;
  for (let k = 0; k < 5000 && !s.pending.length; k++) iudexMonthly(s);
  expect(s.pending[0]?.eventId).toBe('iudex');
  const ctx = s.pending[0].ctx; s.pending = [];
  iudexMonthly(s); expect(s.pending.length).toBe(0);
  expect(EVENTS.iudex.text(s, ctx)).toMatch(/iudex/);
  EVENTS.iudex.options[0].effect(s, ctx);
});
