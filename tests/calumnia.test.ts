import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { buyOff } from '../src/engine/calumnia';

it('an acquitted man charges his accuser with calumny; an apology softens him', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 58, scenario: 'social' });
  const o = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.familyId !== s.playerFamilyId)!;
  o.opinion = -50; s.people[s.playerId].dignitas = 100;
  EVENTS.calumnia.options[2].effect(s, { oid: o.id });
  expect(o.opinion).toBeGreaterThan(-50);
  expect(s.people[s.playerId].dignitas).toBe(94);
  s.player.money = 100000;
  expect(buyOff(s)).toBe(8000);
});
