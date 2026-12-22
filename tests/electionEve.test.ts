import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { electionEveMonthly } from '../src/engine/electionEve';
import { winChance } from '../src/engine/elections';
import { ELECTION_MONTH } from '../src/data/offices';

it('the night before the vote offers a last choice with its odds, and walking the Campus helps', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Marius', background: 'novus', seed: 41, scenario: 'social' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 31;
  s.pending = [];
  s.player.inRome = true; s.player.clients = 80; s.player.money = 100_000;
  s.player.candidacy = { office: 'quaestor', year: s.year, effort: 2, spent: 0, endorsements: [] };
  s.month = ELECTION_MONTH - 1;
  while (winChance(s, 'quaestor') < 0.4) pc.dignitas += 5; // a race still open: what would not move the chance is not sold (R545)
  electionEveMonthly(s);
  expect(s.pending[0]?.eventId).toBe('election_eve');
  const before = winChance(s, 'quaestor');
  resolveEvent(s, 2);
  expect(s.player.candidacy!.effort).toBe(8);
  expect(winChance(s, 'quaestor')).toBeGreaterThanOrEqual(before);
  electionEveMonthly(s);
  expect(s.pending.map((e) => e.eventId)).toEqual(['polling_day']); // once a year; polling day follows the eve
  resolveEvent(s, 0);
  expect(s.player.candidacy!.effort).toBe(s.flags.prerogFor ? 11 : 5); // the prerogative century's omen, ±3
  expect(s.flags.omenYear).toBe(s.year);
});
