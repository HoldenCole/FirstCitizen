import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { octoberHorseMonthly, WINE } from '../src/engine/octoberHorse';

it('the October Horse comes in October, every few years; backing a side costs wine', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 43, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 30; s.player.inRome = true; s.player.money = 5000; s.pending = [];
  s.month = 8; octoberHorseMonthly(s); expect(s.pending).toEqual([]);
  s.month = 9; octoberHorseMonthly(s); expect(s.pending.map((p) => p.eventId)).toEqual(['october_horse']);
  s.pending = []; s.year += 1; octoberHorseMonthly(s); expect(s.pending).toEqual([]);
  EVENTS.october_horse.options[0].effect(s, {});
  expect(s.player.money).toBe(5000 - WINE);
  s.player.money = 0;
  expect(EVENTS.october_horse.options[1].blocked!(s, {})).toBeTruthy();
});
