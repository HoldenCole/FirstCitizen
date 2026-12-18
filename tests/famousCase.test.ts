import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';

it('a famous case: naming the great man costs his house whatever the verdict', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 7, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.flags.casesWon = 3;
  s.people[s.playerId].birthYear = s.year - 30;
  expect(EVENTS.famous_case.weight!(s)).toBeGreaterThan(0);
  const c = EVENTS.famous_case.ctx!(s)!;
  const before = s.families[String(c.great)].relation;
  s.pending = [{ eventId: 'famous_case', ctx: c }];
  resolveEvent(s, 0);
  expect(s.families[String(c.great)].relation).toBe(before - 15);
});
