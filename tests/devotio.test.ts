import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { devotioMonthly, SOLDIER_TURN } from '../src/engine/devotio';

const setup = (seed: number) => {
  const s = createNewGame({ praenomen: 'Publius', nomen: 'Decius', background: 'nobilis', seed, scenario: 'social' });
  s.people[s.playerId].birthYear = s.year - 40; s.pending = [];
  s.world.wars = [{ id: 'wd', name: 'the Samnites', province: 'italia', enemyStrength: 70, startedYear: s.year, progress: -50, severity: 2 }];
  s.player.command = { province: 'italia', legions: 2, loyalty: 60, untilYear: s.year + 1, extorted: 0, war: 'wd' } as unknown as typeof s.player.command;
  return s;
};

it('a losing general may devote a soldier, or himself, to turn the battle', () => {
  const s = setup(60);
  for (let k = 0; k < 500 && !s.pending.length; k++) devotioMonthly(s);
  expect(s.pending[0]?.eventId).toBe('devotio');
  EVENTS.devotio.options[0].effect(s, {});
  expect(s.world.wars[0].progress).toBe(-50 + SOLDIER_TURN);
  // self-devotion: the man dies (usually), and the house goes on or ends; it never throws
  for (let seed = 61; seed < 66; seed++) {
    const t = setup(seed); const id = t.playerId;
    EVENTS.devotio.options[1].effect(t, {});
    expect(t.world.wars[0].progress).toBeGreaterThan(-50);
    expect(t.people[id].alive === false || t.player.houseHistory.some((h) => h.includes('and lived'))).toBe(true);
  }
});
