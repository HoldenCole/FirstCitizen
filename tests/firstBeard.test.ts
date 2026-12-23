import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { firstBeardMonthly, FEAST } from '../src/engine/firstBeard';

it("a son's first beard is shaved once, between 21 and 24", () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Octavius', background: 'nobilis', seed: 95, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.player.money = 10000;
  const son = Object.values(s.people).find((p) => p.id !== s.playerId && p.gender === 'm')!;
  son.alive = true; son.exiled = false; son.fatherId = s.playerId; son.birthYear = s.year - 22; son.spouseId = undefined; son.childrenIds = []; // a bachelor: a husband has long been shaved
  for (let k = 0; k < 1000 && !s.pending.length; k++) firstBeardMonthly(s);
  expect(s.pending[0]?.eventId).toBe('first_beard');
  const ctx = s.pending[0].ctx; s.pending = [];
  for (let k = 0; k < 500; k++) firstBeardMonthly(s); expect(s.pending.length).toBe(0);
  const o = son.opinion; EVENTS.first_beard.options[1].effect(s, ctx);
  expect(s.player.money).toBe(10000 - FEAST);
  expect(son.opinion).toBeGreaterThan(o);
});
