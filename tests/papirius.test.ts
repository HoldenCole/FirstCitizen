import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';

it('a ward of eleven whose guardian is a senator can be taken into the Senate and keep its secret', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 26, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 11;
  const g = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.id !== s.playerId)!;
  s.sflags.ward = s.playerId; s.sflags.guardian = g.id;
  const mom = Object.values(s.people).find((p) => p.alive && p.gender === 'f')!; pc.motherId = mom.id;
  const ev = EVENTS.child_papirius;
  expect((ev.weight as (s: unknown) => number)(s)).toBeGreaterThan(0);
  const before = g.opinion;
  expect(typeof ev.options[0].effect(s, {})).toBe('string');
  expect(g.opinion).toBeGreaterThan(before);
  expect((ev.weight as (s: unknown) => number)(s)).toBe(0);
});
