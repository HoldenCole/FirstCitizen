import { it, expect } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';

// Bots take the first option whose `blocked` is empty and never look at `hidden`, so an option that can be hidden
// must also be blockable, or a bot will choose what the player was never shown.
it('every option that can be hidden can also be blocked', () => {
  const bad: string[] = [];
  for (const ev of Object.values(EVENTS)) ev.options.forEach((o, i) => { if (o.hidden && !o.blocked) bad.push(`${ev.id}[${i}] ${o.label}`); });
  expect(bad).toEqual([]);
});
