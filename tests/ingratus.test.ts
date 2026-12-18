import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { ingratusMonthly } from '../src/engine/ingratus';

it('an ungrateful freedman may be banished, or after Claudius re-enslaved', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 320, scenario: 'social' });
  s.pending = []; s.people[s.playerId].birthYear = s.year - 30;
  s.player.household = [{ id: 'x1', name: 'Hermes', role: 'vilicus', skill: 5, loyalty: 20, freed: true, since: s.year } as unknown as NonNullable<typeof s.player.household>[number]];
  for (let k = 0; k < 2000 && !s.pending.length; k++) ingratusMonthly(s);
  expect(s.pending[0]?.eventId).toBe('ingratus');
  const ctx = s.pending[0].ctx;
  s.year = 50; EVENTS.ingratus.options[0].effect(s, ctx);
  expect(s.player.household![0].freed).toBe(false);
  s.player.household![0].freed = true; s.year = -50;
  EVENTS.ingratus.options[0].effect(s, ctx);
  expect(s.player.household!.length).toBe(0);
});
