import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { libraryMonthly, vols } from '../src/engine/library';

it('the library grows from booksellers, raises learning at tiers, and can go to the people', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 324, scenario: 'social' });
  s.pending = []; s.player.money = 50_000;
  const p = s.people[s.playerId]; p.birthYear = s.year - 30;
  for (let k = 0; k < 3000 && !s.pending.length; k++) libraryMonthly(s);
  expect(s.pending[0]?.eventId).toBe('library_offer');
  const ctx = { name: 'x', vols: 600, cost: 1000 };
  const learn = p.stats.learning;
  EVENTS.library_offer.options[0].effect(s, ctx);
  expect(vols(s)).toBe(600);
  expect(p.stats.learning).toBe(learn + 1);
  s.flags.libraryVols = 900; s.year = 10;
  EVENTS.library_bequest.options[0].effect(s, {});
  expect(vols(s)).toBe(0);
  expect(s.flags.memoirHeirDig).toBe(4);
});

it("a boy reading in a great house library learns faster", async () => {
  const { libraryOdds } = await import('../src/engine/childhood');
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 332, scenario: 'social' });
  const base = libraryOdds(s);
  s.flags.libraryVols = 3000;
  expect(libraryOdds(s)).toBeGreaterThan(base);
});

it('a debtor can sell half his library', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 339, scenario: 'social' });
  s.flags.libraryVols = 1000; s.player.money = -5000;
  EVENTS.library_sale.options[0].effect(s, {});
  expect(vols(s)).toBe(500);
  expect(s.player.money).toBe(-1000);
});
