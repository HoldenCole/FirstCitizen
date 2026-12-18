import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';

it('a Republican schoolboy must recite the Twelve Tables', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 67, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 9;
  const ev = EVENTS.child_tables;
  expect(ev.weight!(s)).toBeGreaterThan(0);
  const l = pc.stats.learning;
  ev.options[0].effect(s, {});
  expect(pc.stats.learning).toBe(Math.min(25, l + 1));
  expect(ev.weight!(s)).toBe(0);
  delete s.flags.tablesSeen; s.year = 10;
  expect(ev.weight!(s)).toBe(0); // the custom had lapsed
});
