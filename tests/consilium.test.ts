import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { consiliumMonthly } from '../src/engine/consilium';

it("a consular is called to the Princeps' council, at most once in ten years", () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 190, scenario: 'social' });
  s.pending = []; s.era = 'principate'; s.year = 105; s.player.inRome = true;
  const pc = s.people[s.playerId]; pc.senator = true;
  const pr = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId)!; s.princepsId = pr.id;
  for (let k = 0; k < 2000; k++) consiliumMonthly(s); expect(s.pending.length).toBe(0);
  pc.offices.push({ office: 'consul', year: 100 });
  for (let k = 0; k < 5000 && !s.pending.length; k++) consiliumMonthly(s);
  expect(s.pending[0]?.eventId).toBe('consilium');
  s.pending = []; consiliumMonthly(s); expect(s.pending.length).toBe(0);
  const o = pr.opinion; EVENTS.consilium.options[0].effect(s, {});
  expect(pr.opinion).toBeGreaterThanOrEqual(Math.min(100, o));
});
