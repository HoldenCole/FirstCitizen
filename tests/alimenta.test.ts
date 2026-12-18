import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { alimentaMonthly, capital, interest } from '../src/engine/alimenta';

it("Trajan's alimenta lends against the land, and the lien is paid every January", () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Ulpius', background: 'nobilis', seed: 170, scenario: 'social' });
  s.pending = []; s.era = 'principate'; s.year = 110; s.month = 5; s.player.money = 1000;
  s.player.properties = [{ id: 'v1', type: 'vineyard', name: 'Vines', condition: 90, boughtYear: s.year }];
  for (let k = 0; k < 3000 && !s.pending.length; k++) alimentaMonthly(s);
  expect(s.pending[0]?.eventId).toBe('alimenta');
  const c = capital(s); expect(c).toBe(4000);
  EVENTS.alimenta.options[0].effect(s, {});
  expect(s.player.money).toBe(1000 + c);
  s.pending = []; s.month = 0; alimentaMonthly(s); alimentaMonthly(s);
  expect(s.player.money).toBe(1000 + c - interest(c));
});
