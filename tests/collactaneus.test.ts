import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { collactaneusMonthly, foster, LOAN } from '../src/engine/collactaneus';

it('the foster-brother: kept, freed at the toga, and his savings when you are ruined', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 333, scenario: 'social' });
  s.pending = [];
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 6;
  for (let k = 0; k < 3000 && !s.pending.length; k++) collactaneusMonthly(s);
  expect(s.pending[0]?.eventId).toBe('foster_brother');
  EVENTS.foster_brother.options[0].effect(s, {}); s.pending = [];
  pc.birthYear = s.year - 16;
  collactaneusMonthly(s);
  expect(s.pending[0]?.eventId).toBe('foster_freedom');
  EVENTS.foster_freedom.options[0].effect(s, {}); s.pending = [];
  expect(foster(s)?.freed).toBe(true);
  pc.birthYear = s.year - 30; s.player.money = -500;
  for (let k = 0; k < 3000 && !s.pending.length; k++) collactaneusMonthly(s);
  expect(s.pending[0]?.eventId).toBe('foster_savings');
  EVENTS.foster_savings.options[0].effect(s, {});
  expect(s.player.money).toBe(-500 + LOAN);
});
