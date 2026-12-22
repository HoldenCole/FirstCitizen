import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { electionEveMonthly, senateStake, CALLS_INFLUENCE } from '../src/engine/electionEve';
import { winChance } from '../src/engine/elections';
import { ELECTION_MONTH } from '../src/data/offices';

it('a candidate who barely canvassed and loses the first century keeps a real chance, not NaN', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Marius', background: 'novus', seed: 7, scenario: 'social' });
  s.people[s.playerId].birthYear = s.year - 31;
  s.pending = [];
  s.player.inRome = true;
  s.player.candidacy = { office: 'quaestor', year: s.year, effort: 1, spent: 0, endorsements: [] };
  // a seat he may win: at no chance at all the day is one line, not a scene
  for (let d = 0; d <= 4000 && winChance(s, 'quaestor') < 0.2; d += 5) s.people[s.playerId].dignitas = d;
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
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 37;
  s.pending = [];
  s.player.inRome = true; s.player.influence = 40; s.player.popularity = 60;
  s.player.candidacy = { office: 'aedile', year: s.year, effort: 2, spent: 50_000, endorsements: ['a', 'b', 'c', 'd'] };
  // a contested seat (a race already settled is one line in the annals, not a scene: tests/qa25history.test.ts)
  for (let d = 0; d <= 50_000 && !senateStake(s, 'aedile'); d += 25) pc.dignitas = d;
  expect(senateStake(s, 'aedile')).not.toBe('');
  s.month = ELECTION_MONTH - 1;
  electionEveMonthly(s);
  expect(s.pending.map((e) => e.eventId)).toEqual(['senate_eve']);
  const before = winChance(s, 'aedile');
  resolveEvent(s, 1); // the round of the consulars
  expect(s.player.influence).toBe(40 - CALLS_INFLUENCE);
  expect(s.player.candidacy!.effort).toBe(8);
  expect(winChance(s, 'aedile')).toBeGreaterThanOrEqual(before);
});
