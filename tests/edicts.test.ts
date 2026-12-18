import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { edictsMonthly } from '../src/engine/edicts';
import { isCitizen } from '../src/engine/citizenState';

it('AD 212 makes a provincial a citizen; AD 301 fixes prices', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 357, scenario: 'social' });
  s.pending = []; s.year = 212; s.flags.peregrinus = 1; s.player.money = 10_000;
  edictsMonthly(s);
  expect(s.pending[0]?.eventId).toBe('edict_caracalla');
  EVENTS.edict_caracalla.options[1].effect(s, {});
  expect(isCitizen(s)).toBe(true);
  s.pending = []; s.year = 301; s.month = 11;
  if (!s.player.properties.some((p) => p.type === 'farm')) s.player.properties.push({ id: 'prT', type: 'farm', name: '', condition: 80, boughtYear: 290 });
  edictsMonthly(s);
  expect(s.pending[0]?.eventId).toBe('edict_prices');
  EVENTS.edict_prices.options[0].effect(s, {});
  expect(s.player.money).toBe(9000);
});
