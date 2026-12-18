import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { hospitiumMonthly } from '../src/engine/hospitium';

it('hospitium is sworn, brings a guest, a refuge in exile, and can be broken', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 300, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.people[s.playerId].birthYear = s.year - 35; s.player.money = 10_000;
  for (let k = 0; k < 5000 && !s.pending.length; k++) hospitiumMonthly(s);
  expect(s.pending[0]?.eventId).toBe('hospitium_offer');
  EVENTS.hospitium_offer.options[0].effect(s, s.pending[0].ctx); s.pending = [];
  expect(s.sflags.hospes).toBeTruthy();
  s.flags.hospesVisitAt = -999; s.stats.monthsPlayed = 100;
  for (let k = 0; k < 2000 && !s.pending.length; k++) hospitiumMonthly(s);
  expect(s.pending[0]?.eventId).toBe('hospitium_visit');
  EVENTS.hospitium_visit.options[0].effect(s, {}); s.pending = [];
  expect(s.flags.hospesBond).toBe(3);
  s.people[s.playerId].exiled = true; s.people[s.playerId].exiledUntil = s.year + 5;
  hospitiumMonthly(s); expect(s.pending[0]?.eventId).toBe('hospitium_refuge');
  s.pending = []; hospitiumMonthly(s); expect(s.pending.length).toBe(0);
  EVENTS.hospitium_visit.options[2].effect(s, {});
  expect(s.sflags.hospes).toBeUndefined();
});
