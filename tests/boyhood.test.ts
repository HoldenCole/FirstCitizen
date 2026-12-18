import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { boyhoodMonthly } from '../src/engine/boyhood';

it('a boyhood friend comes back once as a man, and keeping the oath costs money', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 16, scenario: 'social' });
  s.pending = []; s.player.money = 100_000;
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 35;
  const f = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  s.player.friends = [f.id];
  for (let i = 0; i < 3000 && !s.pending.length; i++) { s.stats.monthsPlayed++; boyhoodMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('oath_ruin');
  const op = f.opinion;
  resolveEvent(s, 0);
  expect(f.opinion).toBeGreaterThan(op);
  expect(s.player.money).toBe(92_000);
  for (let i = 0; i < 200; i++) { s.stats.monthsPlayed++; boyhoodMonthly(s); }
  expect(s.pending.length).toBe(0); // once per friend
});
