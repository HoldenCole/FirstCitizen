import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { streetWarMonthly, BEATS } from '../src/engine/streetWar';

it('the street war: a named gang leader, rounds of choices, and a reckoning on the Via Appia', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 6, scenario: 'social' });
  s.year = -60;
  const pc = s.people[s.playerId]; pc.senator = true; pc.birthYear = s.year - 40; s.player.inRome = true;
  const foe = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  foe.opinion = -50;
  for (let k = 0; k < 5000 && !s.flags.gangWarSeen; k++) { s.pending = []; streetWarMonthly(s); }
  expect(s.sflags.gangLead).toBeTruthy();
  s.player.money = 1_000_000;
  let beats = 0; let bov;
  for (let k = 0; k < 100 && !bov; k++) {
    s.pending = []; s.stats.monthsPlayed += 1; streetWarMonthly(s);
    const b = s.pending.find((p) => p.eventId === 'street_beat');
    if (b) { beats++; const t1 = EVENTS.street_beat.text(s, b.ctx); expect(EVENTS.street_beat.text(s, b.ctx)).toBe(t1); EVENTS.street_beat.options[0].effect(s, b.ctx); }
    bov = s.pending.find((p) => p.eventId === 'street_bovillae');
  }
  expect(beats).toBe(BEATS);
  expect(bov).toBeTruthy();
  EVENTS.street_bovillae.options[0].effect(s, bov!.ctx);
  expect(s.sflags.gangLead).toBeUndefined();
  expect(s.player.trial?.charge).toBe('vis');
});
