import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { robigaliaMonthly, rustLoss, burnCost } from '../src/engine/robigalia';

it('rust in the wheat comes only to a man with farms, in April; burning costs a third', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 48, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 40; s.month = 3; s.pending = [];
  s.player.properties = [];
  for (let k = 0; k < 200; k++) robigaliaMonthly(s);
  expect(s.pending).toEqual([]);
  s.player.properties = [{ type: 'farm' }, { type: 'farm' }] as typeof s.player.properties;
  expect(rustLoss(s)).toBe(3000); expect(burnCost(s)).toBe(1000);
  for (let k = 0; k < 200 && !s.pending.length; k++) robigaliaMonthly(s);
  expect(s.pending[0]?.eventId).toBe('robigalia');
  s.player.money = 5000;
  EVENTS.robigalia.options[2].effect(s, {});
  expect(s.player.money).toBe(4000);
  expect(EVENTS.robigalia.options[1].blocked!(s, {})).toBeTruthy();
});
