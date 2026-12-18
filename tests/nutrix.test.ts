import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';

it('the nurse: a Greek nurse makes a speaker, the mother a healthy child', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 57, scenario: 'social' });
  const k = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.familyId === s.playerFamilyId)!;
  k.motherId = undefined;
  expect(EVENTS.birth_nurse.options[0].blocked!(s, { childId: k.id })).toBeTruthy();
  s.player.money = 5000; const o = k.stats.oratory;
  EVENTS.birth_nurse.options[1].effect(s, { childId: k.id });
  expect(k.stats.oratory).toBe(Math.min(25, o + 1));
  expect(s.player.money).toBe(3500);
});
