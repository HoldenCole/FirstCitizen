import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { proscriptionSaleMonthly, PRICE } from '../src/engine/proscriptionSale';

it("the goods of the proscribed are sold only in Sulla's and the triumvirs' years", () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Licinius', background: 'nobilis', seed: 270, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.player.money = 50_000; s.year = -90;
  for (let k = 0; k < 500; k++) proscriptionSaleMonthly(s); expect(s.pending.length).toBe(0);
  s.year = -82;
  for (let k = 0; k < 500 && !s.pending.length; k++) proscriptionSaleMonthly(s);
  expect(s.pending[0]?.eventId).toBe('proscription_sale');
  const ctx = s.pending[0].ctx; const n = s.player.properties.length;
  EVENTS.proscription_sale.options[0].effect(s, ctx);
  expect(s.player.money).toBe(50_000 - PRICE);
  expect(s.player.properties.length).toBe(n + 1);
});
