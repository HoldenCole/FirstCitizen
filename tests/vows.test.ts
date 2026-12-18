import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { oweVow, vowsMonthly } from '../src/engine/vows';

function setup() {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 14, scenario: 'social' });
  s.pending = []; s.player.money = 50_000;
  const kid = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId)!;
  oweVow(s, 10_000, 'Aesculapius', kid.id);
  return { s, kid };
}
const month = (s: ReturnType<typeof setup>['s'], n: number) => { for (let i = 0; i < n && !s.pending.length; i++) { s.stats.monthsPlayed++; vowsMonthly(s); } };

it('a vow falls due a year later, and paying it clears it', () => {
  const { s } = setup();
  month(s, 11);
  expect(s.pending.length).toBe(0);
  month(s, 2);
  expect(s.pending[0]?.eventId).toBe('vow_falls_due');
  resolveEvent(s, 0);
  expect(s.player.money).toBe(40_000);
  expect(s.flags.vowDebt).toBeUndefined();
});

it('a broken vow brings a sign to the house, and defying it strikes the one who was spared', () => {
  const { s, kid } = setup();
  month(s, 13);
  resolveEvent(s, 2);
  expect(JSON.parse(JSON.stringify(s)).flags.prodigyAt).toBeGreaterThan(0);
  month(s, 12);
  expect(s.pending[0]?.eventId).toBe('house_prodigy');
  const h = kid.health;
  resolveEvent(s, 1);
  expect(kid.health).toBe(Math.max(1, h - 30));
});
