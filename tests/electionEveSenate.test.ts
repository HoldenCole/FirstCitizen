import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { electionEveMonthly, CALLS_INFLUENCE } from '../src/engine/electionEve';
import { winChance } from '../src/engine/elections';
import { ELECTION_MONTH } from '../src/data/offices';

it('a candidate who barely canvassed and loses the first century keeps a real chance, not NaN', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Marius', background: 'novus', seed: 7, scenario: 'social' });
  s.people[s.playerId].birthYear = s.year - 31;
  s.pending = [];
  s.player.inRome = true;
  s.player.candidacy = { office: 'quaestor', year: s.year, effort: 1, spent: 0, endorsements: [] };
  s.month = ELECTION_MONTH - 1;
  electionEveMonthly(s);
  s.flags.prerogFor = 0; // the first century votes against him: the omen takes 3 off his effort
  resolveEvent(s, 0); // sleep through the eve
  expect(s.pending[0]?.eventId).toBe('polling_day');
  resolveEvent(s, 0); // let the voting run
  expect(s.player.candidacy!.effort).toBe(0);
  const p = winChance(s, 'quaestor');
  expect(Number.isFinite(p)).toBe(true);
  expect(p).toBeGreaterThanOrEqual(0);
});

it('after AD 14 the Senate chooses: the eve is spent at the consulars\' doors, with no polling day', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'novus', seed: 9, scenario: 'trajan' });
  s.people[s.playerId].birthYear = s.year - 31;
  s.pending = [];
  s.player.inRome = true; s.player.influence = 40;
  s.player.candidacy = { office: 'quaestor', year: s.year, effort: 2, spent: 0, endorsements: [] };
  s.month = ELECTION_MONTH - 1;
  electionEveMonthly(s);
  expect(s.pending.map((e) => e.eventId)).toEqual(['senate_eve']);
  const before = winChance(s, 'quaestor');
  resolveEvent(s, 1); // the round of the consulars
  expect(s.player.influence).toBe(40 - CALLS_INFLUENCE);
  expect(s.player.candidacy!.effort).toBe(8);
  expect(winChance(s, 'quaestor')).toBeGreaterThanOrEqual(before);
});
