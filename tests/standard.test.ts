import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { standardMonthly, HURL_TURN, LOST } from '../src/engine/standard';

const setup = (seed: number) => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Furius', background: 'nobilis', seed, scenario: 'social' });
  s.pending = [];
  s.world.wars = [{ id: 'ws', name: 'the Volsci', province: 'italia', enemyStrength: 70, startedYear: s.year, progress: 0, severity: 2 }];
  s.player.command = { province: 'italia', legions: 2, loyalty: 60, untilYear: s.year + 1, extorted: 0, war: 'ws' } as unknown as typeof s.player.command;
  return s;
};

it('a commander may hurl the standard into the enemy, and it goes one way or the other', () => {
  const s = setup(100);
  for (let k = 0; k < 1000 && !s.pending.length; k++) standardMonthly(s);
  expect(s.pending[0]?.eventId).toBe('standard_hurled');
  s.pending = []; standardMonthly(s); expect(s.pending.length).toBe(0);
  for (let seed = 101; seed < 106; seed++) {
    const t = setup(seed); EVENTS.standard_hurled.options[0].effect(t, {});
    expect([HURL_TURN, LOST]).toContain(t.world.wars[0].progress);
  }
});
