import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { operaeMonthly, operaeSum } from '../src/engine/operae';
import { caduca, inheritShare } from '../src/engine/iusLiberorum';

it("the freedmen's days come every few years in March and pay or bind", () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 321, scenario: 'social' });
  s.pending = []; s.month = 0; s.people[s.playerId].birthYear = s.year - 30;
  s.player.household = [{ id: 'x1', name: 'Hermes', role: 'vilicus', skill: 5, loyalty: 50, freed: true, since: s.year } as unknown as NonNullable<typeof s.player.household>[number]];
  for (let k = 0; k < 200 && !s.pending.length; k++) { delete s.flags.operaeYear; operaeMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('operae');
  const m = s.player.money;
  EVENTS.operae.options[0].effect(s, s.pending[0].ctx);
  expect(s.player.money).toBe(m + operaeSum(s));
  expect(s.player.household![0].loyalty).toBe(45);
  EVENTS.operae.options[2].effect(s, s.pending[0].ctx);
  expect(s.player.household![0].loyalty).toBe(55);
  expect(EVENTS.operae.options[1].blocked!(s, {})).toBeTruthy();
});

it('the lex Papia shears legacies to the childless', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 322, scenario: 'social' });
  const p = s.people[s.playerId];
  p.childrenIds = [];
  s.year = -20; expect(inheritShare(s)).toBe(1);
  s.year = 20; p.birthYear = s.year - 40;
  p.spouseId = undefined; expect(caduca(s, 10_000).kept).toBe(0);
  p.spouseId = 'someone'; expect(caduca(s, 10_000).kept).toBe(5_000);
  p.birthYear = s.year - 65; expect(inheritShare(s)).toBe(1);
});

it('asks once how he wants them, and then it goes on so without a scene (R894)', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 321, scenario: 'social' });
  s.pending = []; s.month = 0; s.people[s.playerId].birthYear = s.year - 30;
  s.player.household = [{ id: 'x1', name: 'Hermes', role: 'vilicus', skill: 5, loyalty: 50, freed: true, since: s.year } as unknown as NonNullable<typeof s.player.household>[number]];
  for (let k = 0; k < 200 && !s.pending.length; k++) { delete s.flags.operaeYear; operaeMonthly(s); }
  EVENTS.operae.options[0].effect(s, s.pending[0].ctx); s.pending = []; s.year += 3;
  const m = s.player.money, at = s.year; for (let k = 0; k < 200 && s.player.money === m; k++) { s.flags.operaeYear = at - 3; operaeMonthly(s); }
  expect(s.pending).toEqual([]); expect(s.player.money).toBe(m + operaeSum(s)); expect(s.log[s.log.length - 1].text).toMatch(/as you have had them before/);
  s.year += 10; for (let k = 0; k < 200 && !s.pending.length; k++) { delete s.flags.operaeYear; operaeMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('operae');
});
