import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { damnatioMonthly } from '../src/engine/damnatio';

it("the Senate erases a dead Princeps' name in his year, and a senator must choose", () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 280, scenario: 'social' });
  s.pending = []; s.era = 'principate'; s.year = 95; s.people[s.playerId].senator = true;
  const pr = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && !p.cognomen?.includes('Domitian'))!; s.princepsId = pr.id;
  for (let k = 0; k < 200; k++) damnatioMonthly(s); expect(s.pending.length).toBe(0);
  s.year = 96;
  for (let k = 0; k < 200 && !s.pending.length; k++) damnatioMonthly(s);
  expect(s.pending[0]?.eventId).toBe('damnatio');
  const o = pr.opinion; EVENTS.damnatio.options[1].effect(s, s.pending[0].ctx);
  expect(pr.opinion).toBeGreaterThanOrEqual(Math.min(100, o));
});
