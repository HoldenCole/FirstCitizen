import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { invidiaMonthly, eminence, TOWERING } from '../src/engine/invidia';
import { addBond, bonded } from '../src/engine/bonds';

it('a man who towers over the Senate draws honours, a cooling friend and a coalition', () => {
  const s = createNewGame({ praenomen: 'Gnaeus', nomen: 'Pompeius', background: 'nobilis', seed: 21, scenario: 'social' });
  s.pending = []; s.player.money = 100_000; s.player.inRome = true;
  const pc = s.people[s.playerId];
  pc.senator = true;
  const top = Math.max(...Object.values(s.people).filter((p) => p.alive && p.senator && p.familyId !== s.playerFamilyId).map((p) => p.dignitas));
  pc.dignitas = Math.max(400, top * 2);
  expect(eminence(s)).toBeGreaterThanOrEqual(TOWERING);
  const f = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.senator && p.familyId !== s.playerFamilyId)!;
  addBond(s, 'amicitia', f.id, 'friends since the toga'); f.opinion = 20;
  const seen = new Set<string>();
  for (let i = 0; i < 3000 && seen.size < 3; i++) { s.stats.monthsPlayed++; invidiaMonthly(s); const e = s.pending.shift(); if (e) seen.add(e.eventId); }
  expect([...seen].sort()).toEqual(['inv_coalition', 'inv_friend', 'inv_honours']);
  EVENTS.inv_friend.options[2].effect(s, { pid: f.id });
  expect(bonded(s, f.id, 'amicitia')).toBe(false);
  expect(s.player.bonds?.some((b) => b.pid === f.id && b.broken !== undefined)).toBe(false); // a lapse, not a breach
});

it('no envy for a man level with his peers, or under the Principate', () => {
  const s = createNewGame({ praenomen: 'Gnaeus', nomen: 'Pompeius', background: 'nobilis', seed: 22, scenario: 'nero' });
  s.pending = []; s.people[s.playerId].senator = true; s.people[s.playerId].dignitas = 5000;
  for (let i = 0; i < 2000; i++) { s.stats.monthsPlayed++; invidiaMonthly(s); }
  expect(s.pending.length).toBe(0);
});
