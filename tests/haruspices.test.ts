import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';

it("an enemy turns the soothsayers' answer on your house; each answer has a cost", () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 260, scenario: 'social' });
  const r = Object.values(s.people).find((p) => p.alive && !p.exiled && p.id !== s.playerId && p.gender === 'm')!;
  const ev = EVENTS.haruspices;
  expect(ev.valid!(s, { rid: r.id })).toBe(true);
  const o = r.opinion; ev.options[1].effect(s, { rid: r.id });
  expect(r.opinion).toBe(Math.max(-100, o - 15));
  s.player.money = 100; expect(ev.options[2].blocked!(s, {})).toBeTruthy();
});
