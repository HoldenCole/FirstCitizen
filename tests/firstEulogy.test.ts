import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';

it('a boy is put up to give the funeral speech for a woman of his house', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Octavius', background: 'nobilis', seed: 63, scenario: 'social' });
  s.people[s.playerId].birthYear = s.year - 11;
  for (const p of Object.values(s.people)) if (!p.alive) p.deathYear = s.year - 30;
  const ev = EVENTS.child_eulogy;
  expect(ev.weight!(s)).toBe(0);
  const w = Object.values(s.people).find((p) => p.alive && p.gender === 'f' && p.familyId === s.playerFamilyId && p.id !== s.playerId)!;
  w.alive = false; w.deathYear = s.year;
  expect(ev.weight!(s)).toBeGreaterThan(0);
  expect(ev.text(s, {})).toContain('Rostra');
  ev.options[2].effect(s, {});
  expect(ev.weight!(s)).toBe(0);
});
