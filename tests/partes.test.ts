import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { partesMonthly, partes, LOTS } from '../src/engine/partes';

it('shares in a tax company: bought, paid each January, halved in 88 BC, sold', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 353, scenario: 'social' });
  s.pending = []; s.player.money = 50_000; s.year = -95; s.month = 3;
  s.people[s.playerId].birthYear = s.year - 35; s.people[s.playerId].senator = true;
  for (let k = 0; k < 5000 && !s.pending.length; k++) partesMonthly(s);
  expect(s.pending[0]?.eventId).toBe('partes_offer');
  EVENTS.partes_offer.options[1].effect(s, {}); s.pending = [];
  expect(partes(s)).toBe(LOTS[1]);
  s.year = -88; s.month = 0; delete s.flags.partesYear;
  partesMonthly(s);
  expect(partes(s)).toBe(LOTS[1] / 2);
  const m = s.player.money;
  ACTIONS.find((a) => a.id === 'sell_partes')!.run(s);
  expect(s.player.money).toBe(m + LOTS[1] / 2);
  expect(partes(s)).toBe(0);
});
