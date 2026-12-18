import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { insulaMonthly, salePrice } from '../src/engine/insula';

it('a cracking tenement: sell it to Crassus, or risk the collapse', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Licinius', background: 'nobilis', seed: 51, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 40; s.pending = [];
  s.player.properties = [];
  for (let k = 0; k < 500; k++) insulaMonthly(s);
  expect(s.pending).toEqual([]);
  s.player.properties = [{ type: 'insula' }] as typeof s.player.properties;
  for (let k = 0; k < 2000 && !s.pending.length; k++) insulaMonthly(s);
  expect(s.pending[0]?.eventId).toBe('insula_cracks');
  const m0 = s.player.money;
  EVENTS.insula_cracks.options[2].effect(s, {});
  expect(s.player.money).toBe(m0 + salePrice());
  expect(s.player.properties.length).toBe(0);
  expect(EVENTS.insula_cracks.valid!(s, {})).toBe(false);
});
