import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { lateDead } from '../src/engine/lemuria';

it('a boy wakes on the night of the Lemuria; the ghost option needs a recent death', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 42, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 9; s.month = 4;
  const ev = EVENTS.child_lemuria;
  expect(ev.weight!(s)).toBeGreaterThan(0);
  s.month = 5; expect(ev.weight!(s)).toBe(0); s.month = 4;
  for (const p of Object.values(s.people)) if (!p.alive) p.deathYear = s.year - 20;
  expect(lateDead(s)).toBeUndefined();
  expect(ev.options[2].blocked!(s, {})).toBeTruthy();
  const kin = Object.values(s.people).find((p) => p.alive && p.familyId === s.playerFamilyId && p.id !== s.playerId)!;
  kin.alive = false; kin.deathYear = s.year;
  expect(lateDead(s)?.id).toBe(kin.id);
  expect(ev.text(s, {})).toContain('ghost');
  expect(ev.options[2].blocked!(s, {})).toBeNull();
  ev.options[2].effect(s, {});
  expect(pc.traits).toContain('brave');
  expect(ev.weight!(s)).toBe(0);
});
