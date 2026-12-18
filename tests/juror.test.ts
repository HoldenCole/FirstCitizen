import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { jurorMonthly } from '../src/engine/juror';

it('drawn for a jury, a senator is offered a purse; taking it pays and exposes him', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 20, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.player.money = 50_000;
  s.people[s.playerId].senator = true;
  for (let i = 0; i < 3000 && !s.pending.length; i++) { s.stats.monthsPlayed++; jurorMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('jury_duty');
  const risk = s.player.bribeRisk;
  resolveEvent(s, 0);
  expect(s.player.money).toBe(60_000);
  expect(s.player.bribeRisk).toBe(risk + 8);
});
