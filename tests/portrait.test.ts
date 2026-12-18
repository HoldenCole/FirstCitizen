import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { portraitMonthly, FEE } from '../src/engine/portrait';

it('an old man sits once for his bust, and the bust is remembered', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Porcius', background: 'nobilis', seed: 210, scenario: 'social' });
  s.pending = []; s.player.money = 10_000; s.people[s.playerId].birthYear = s.year - 60;
  for (let k = 0; k < 3000 && !s.pending.length; k++) portraitMonthly(s);
  expect(s.pending[0]?.eventId).toBe('portrait');
  s.pending = []; portraitMonthly(s); expect(s.pending.length).toBe(0);
  EVENTS.portrait.options[0].effect(s, {});
  expect(s.player.money).toBe(10_000 - FEE);
  expect(s.sflags.portrait).toMatch(/wrinkle/);
});
