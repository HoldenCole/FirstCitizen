import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { invectiveMonthly } from '../src/engine/invective';
import { headOf } from '../src/engine/rivalState';

it('a rival attacks you in the Senate; letters you hold ruin his plan', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 19, scenario: 'social' });
  s.pending = []; s.player.inRome = true;
  s.people[s.playerId].senator = true;
  const f = Object.values(s.families).find((x) => !x.isPlayer && headOf(s, x)?.senator)!;
  f.relation = -40;
  s.rivals = [{ famId: f.id, plan: 'coalition', progress: 60, since: s.year, memory: [], tags: [] }];
  for (let i = 0; i < 3000 && !s.pending.length; i++) { s.stats.monthsPlayed++; invectiveMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('rival_invective');
  s.sflags.dirtOn = f.id;
  const d = headOf(s, f)!.dignitas;
  resolveEvent(s, 1);
  expect(s.rivals![0].progress).toBe(0);
  expect(headOf(s, f)!.dignitas).toBe(Math.max(0, d - 15));
  expect(s.sflags.dirtOn).toBeUndefined();
});
