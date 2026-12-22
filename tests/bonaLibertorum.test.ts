import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { bonaLibertorumMonthly, claim } from '../src/engine/bonaLibertorum';

it('a freedman dies; the patron\'s claim follows the law of the day', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 339, scenario: 'social' });
  s.pending = []; s.player.money = 1000;
  s.player.household = [{ id: 'fx1', name: 'Gaius Plinius Eros', role: 'scriba', skill: 6, loyalty: 80, freed: true, since: s.year * 12 + s.month - 400 }];
  s.stats.monthsPlayed = 400;
  for (let k = 0; k < 3000 && !s.pending.length; k++) bonaLibertorumMonthly(s);
  const ev = s.pending[0];
  expect(ev?.eventId).toBe('freedman_estate');
  expect(s.player.household.length).toBe(0);
  s.year = -50; expect(claim(s, 1, 11000)).toBe(0); expect(claim(s, 0, 11000)).toBe(5500);
  s.year = 20; expect(claim(s, 2, 11000)).toBe(5500); expect(claim(s, 3, 11000)).toBe(0);
  EVENTS.freedman_estate.options[1].effect(s, ev.ctx);
  expect(s.player.money).toBe(1000 + Math.round(Number(ev.ctx.estate) / 4));
});
