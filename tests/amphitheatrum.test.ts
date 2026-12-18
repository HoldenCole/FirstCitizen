import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { amphitheatrumMonthly, SPONSOR } from '../src/engine/amphitheatrum';

it('the amphitheatre opens in AD 80 and a senator can give a day', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 359, scenario: 'social' });
  s.pending = []; s.year = 80; s.month = 6; s.player.inRome = true; s.player.money = 20_000;
  s.people[s.playerId].senator = true;
  amphitheatrumMonthly(s);
  expect(s.pending[0]?.eventId).toBe('amphitheatrum');
  EVENTS.amphitheatrum.options[1].effect(s, {});
  expect(s.player.money).toBe(20_000 - SPONSOR);
  s.pending = []; amphitheatrumMonthly(s);
  expect(s.pending.length).toBe(0);
});
