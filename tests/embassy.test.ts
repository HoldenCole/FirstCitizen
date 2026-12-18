import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { embassyMonthly } from '../src/engine/embassy';

it('an old consular is sent to a king; negotiating is certain and costs health', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Popillius', background: 'nobilis', seed: 22, scenario: 'social' });
  s.pending = []; s.player.inRome = true;
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 60;
  pc.offices.push({ office: 'consul', year: s.year - 10 } as never);
  for (let i = 0; i < 3000 && !s.pending.length; i++) { s.stats.monthsPlayed++; embassyMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('elder_embassy');
  const inf = s.player.influence;
  resolveEvent(s, 1);
  expect(s.player.influence).toBe(inf + 5);
});

it('a young man is never sent', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Popillius', background: 'nobilis', seed: 23, scenario: 'social' });
  s.pending = []; s.player.inRome = true;
  for (let i = 0; i < 2000; i++) { s.stats.monthsPlayed++; embassyMonthly(s); }
  expect(s.pending.length).toBe(0);
});
