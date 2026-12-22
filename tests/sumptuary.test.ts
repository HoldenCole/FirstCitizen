import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { sumptuaryMonthly, BRIBE } from '../src/engine/sumptuary';

it("Caesar's lictors come to a rich man's dinner, and only under the law", () => {
  const s = createNewGame({ praenomen: 'Lucius', nomen: 'Licinius', background: 'nobilis', seed: 150, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.player.money = 50_000; s.year = -60; s.laws = [];
  for (let k = 0; k < 500; k++) sumptuaryMonthly(s); expect(s.pending.length).toBe(0);
  s.year = -45;
  for (let k = 0; k < 500; k++) sumptuaryMonthly(s); expect(s.pending.length).toBe(0); // R536: no dictator Caesar, no law of his
  const c = Object.values(s.people).find((p) => p.gender === 'm' && p.id !== s.playerId)!; c.hist = 'caesar'; s.sflags.dictator = c.id;
  for (let k = 0; k < 2000 && !s.pending.length; k++) sumptuaryMonthly(s);
  expect(s.pending[0]?.eventId).toBe('sumptuary_lictor');
  const m = s.player.money; EVENTS.sumptuary_lictor.options[1].effect(s, {});
  expect(s.player.money).toBe(m - BRIBE);
});
