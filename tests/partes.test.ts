import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { partesMonthly, partes, DIVIDEND, LOTS } from '../src/engine/partes';
import { randInt } from '../src/engine/rng';
import type { GameState } from '../src/engine/types';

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

it('a year that pays nothing says the company broke even, with no "+0 denarii"', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 353, scenario: 'social' });
  s.pending = []; s.year = -95; s.month = 0; s.flags.partes = LOTS[1]; delete s.flags.partesYear;
  // a state of the dice whose first throw is a year of 0%
  for (let k = 1; k < 10_000; k++) if (randInt({ rng: k } as GameState, DIVIDEND.min, DIVIDEND.max) === 0) { s.rng = k; break; }
  const money = s.player.money;
  partesMonthly(s);
  const line = s.log.map((e) => e.text).find((t) => t.startsWith('Your company'));
  expect(line).toMatch(/breaks even/);
  expect(line).not.toMatch(/\+0/);
  expect(s.player.money).toBe(money);
});
