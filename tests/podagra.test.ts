import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { podagraMonthly, ABSTAIN_MONTHS } from '../src/engine/podagra';

it('gout comes to a rich old man; abstinence clears it in a year', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 349, scenario: 'social' });
  s.pending = []; s.player.money = 50_000;
  s.people[s.playerId].birthYear = s.year - 60;
  for (let k = 0; k < 5000 && !s.pending.length; k++) podagraMonthly(s);
  expect(s.pending[0]?.eventId).toBe('podagra');
  EVENTS.podagra.options[0].effect(s, {}); s.pending = [];
  s.stats.monthsPlayed += ABSTAIN_MONTHS;
  podagraMonthly(s);
  expect(s.flags.gout).toBe(3);
  expect(s.flags.goutUntil).toBeUndefined();
});
