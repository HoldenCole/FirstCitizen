import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { callers, morningCrowdMonthly } from '../src/engine/morningCrowd';

it('the crowded morning pools callers from the systems you built and charges the ones left waiting', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Cornelius', background: 'nobilis', seed: 325, scenario: 'social' });
  s.pending = []; s.year = -80; s.player.inRome = true; s.people[s.playerId].birthYear = -115;
  s.player.household = [{ id: 'x1', name: 'Hermes', role: 'vilicus', skill: 5, loyalty: 50, freed: true, since: s.year } as unknown as NonNullable<typeof s.player.household>[number]];
  s.sflags.hospes = 'Dion'; s.sflags.hospesAt = 'Rhodes'; s.flags.hospesBond = 2; s.flags.tribeFavor = 5;
  expect(callers(s)).toEqual(['client', 'tribe', 'freed', 'hospes']);
  for (let k = 0; k < 3000 && !s.pending.length; k++) morningCrowdMonthly(s);
  expect(s.pending[0]?.eventId).toBe('morning_crowd');
  const ctx = { keys: 'tribe,freed,hospes' };
  expect(String(s.pending[0].ctx.keys).split(',').length).toBe(3);
  EVENTS.morning_crowd.options[0].effect(s, ctx);
  expect(s.flags.tribeFavor).toBe(6);
  expect(s.player.household![0].loyalty).toBe(46);
  EVENTS.morning_crowd.options[3].effect(s, ctx);
  expect(s.flags.hospesBond).toBe(3);
  expect(EVENTS.morning_crowd.options[2].labelFn!(s, ctx)).toContain('Rhodes');
});
