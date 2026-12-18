import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { eclipseMonthly, WAIT_COST } from '../src/engine/eclipse';

const setup = (seed: number) => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Sulpicius', background: 'nobilis', seed, scenario: 'social' });
  s.people[s.playerId].birthYear = s.year - 40; s.pending = [];
  s.world.wars = [{ id: 'we', name: 'the Macedonians', province: 'italia', enemyStrength: 70, startedYear: s.year, progress: 0, severity: 2 }];
  s.player.command = { province: 'italia', legions: 2, loyalty: 60, untilYear: s.year + 1, extorted: 0, war: 'we' } as unknown as typeof s.player.command;
  return s;
};

it('an eclipse comes once to a general, and each answer moves the war', () => {
  const s = setup(70);
  for (let k = 0; k < 1000 && !s.pending.length; k++) eclipseMonthly(s);
  expect(s.pending[0]?.eventId).toBe('eclipse');
  s.pending = []; eclipseMonthly(s); expect(s.pending.length).toBe(0);
  EVENTS.eclipse.options[2].effect(s, {});
  expect(s.world.wars[0].progress).toBe(WAIT_COST);
  const t = setup(71); EVENTS.eclipse.options[0].effect(t, {});
  expect(t.world.wars[0].progress).not.toBe(0);
  expect(EVENTS.eclipse.valid!(setup(72), {})).toBe(true);
});
