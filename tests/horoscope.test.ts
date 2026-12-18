import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { horoscopeMonthly } from '../src/engine/horoscope';
import { reigningPrinceps } from '../src/engine/court';

it('a son\'s chart promising the world is kept; under a Caesar an informer finds it', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 61, scenario: 'nero' });
  s.pending = [];
  const pc = s.people[s.playerId];
  const boy = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 1, nomen: pc.nomen, fatherId: pc.id });
  for (let i = 0; i < 2000 && !s.pending.length; i++) horoscopeMonthly(s);
  expect(s.pending[0]?.eventId).toBe('horoscope_cast');
  const d = boy.dignitas;
  resolveEvent(s, 0);
  expect(boy.dignitas).toBe(d + 10);
  expect(s.sflags.horoscopeOf).toBe(boy.id);
  s.month = 6;
  for (let i = 0; i < 500 && !s.pending.length; i++) horoscopeMonthly(s);
  expect(s.pending[0]?.eventId).toBe('horoscope_found');
  const pr = reigningPrinceps(s)!; const op = pr.opinion;
  resolveEvent(s, 1); // take it to Caesar and laugh
  expect(pr.opinion).toBe(Math.max(-100, op - 5));
  expect(s.sflags.horoscopeOf).toBeUndefined();
  expect(EVENTS.horoscope_found.options.length).toBe(3);
});
