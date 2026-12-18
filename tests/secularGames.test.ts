import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { secularGamesMonthly } from '../src/engine/secularGames';

it('the Secular Games come only in their years, once', () => {
  const s = createNewGame({ praenomen: 'Quintus', nomen: 'Horatius', background: 'nobilis', seed: 140, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.month = 5; s.year = 46;
  for (let k = 0; k < 200; k++) secularGamesMonthly(s); expect(s.pending.length).toBe(0);
  s.year = 47; s.people[s.playerId].birthYear = 10;
  for (let k = 0; k < 200 && !s.pending.length; k++) secularGamesMonthly(s);
  expect(s.pending[0]?.eventId).toBe('secular_games');
  s.pending = []; secularGamesMonthly(s); expect(s.pending.length).toBe(0);
  const ev = EVENTS.secular_games;
  expect(ev.options[0].blocked!(s, {})).toBeTruthy();
  expect(ev.options[3].effect(s, {})).toMatch(/Stress/i);
});
