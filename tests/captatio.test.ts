import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { captatioMonthly, GIFT } from '../src/engine/captatio';

it('a man in his prime hunts a legacy, and the will is read later', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 19, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.player.money = 50_000;
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 40;
  for (let i = 0; i < 3000 && !s.pending.length; i++) { s.stats.monthsPlayed++; captatioMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('captatio_offer');
  const sum = Number(s.pending[0].ctx.sum);
  resolveEvent(s, 0);
  expect(s.player.money).toBe(50_000 - GIFT);
  for (let i = 0; i < 30 && !s.pending.length; i++) { s.stats.monthsPlayed++; captatioMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('captatio_will');
  const before = s.player.money;
  resolveEvent(s, 0);
  expect([before + sum, before + 1_000]).toContain(s.player.money);
});

it('an old man is courted by the hunters himself', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 20, scenario: 'social' });
  s.pending = []; s.player.inRome = true;
  s.people[s.playerId].birthYear = s.year - 65;
  for (let i = 0; i < 3000 && !s.pending.length; i++) { s.stats.monthsPlayed++; captatioMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('captatores');
});
