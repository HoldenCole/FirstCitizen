import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { compitaliaMonthly, clubsBanned } from '../src/engine/compitalia';

it('the Compitalia comes each January; in a street war the club can be won from the gang', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 34, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 30; s.player.inRome = true; delete s.sflags.ward; s.month = 0; s.player.money = 5000; s.pending = [];
  compitaliaMonthly(s);
  expect(s.pending.some((p) => p.eventId === 'compitalia')).toBe(true);
  s.pending = []; compitaliaMonthly(s); expect(s.pending.length).toBe(0); // once a year
  s.sflags.gangLead = 'Sextus the Butcher'; s.flags.gangFoe = 3;
  expect(EVENTS.compitalia.text(s, {})).toContain('Sextus the Butcher');
  EVENTS.compitalia.options[1].effect(s, {});
  expect(s.flags.gangFoe).toBe(2);
  s.year = -62; expect(clubsBanned(s)).toBe(true);
});
