import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { promisesMonthly, PROMISE_VOTES } from '../src/engine/promises';

it('a promise on the canvass wins votes, and the winner is made to pay or break it', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 4, scenario: 'social' });
  s.player.candidacy = { office: 'aedile', year: s.year, effort: 0, spent: 0, endorsements: [] };
  let e;
  for (let k = 0; k < 500 && !e; k++) { s.pending = []; s.stats.monthsPlayed += 1; promisesMonthly(s); e = s.pending.find((p) => p.eventId === 'promise_ask'); }
  expect(e).toBeTruthy();
  EVENTS.promise_ask.options[0].effect(s, e!.ctx);
  expect(s.flags.promiseVotes).toBe(PROMISE_VOTES);
  expect(s.sflags.promises).toContain(String(e!.ctx.k));
  // won: they come to collect
  s.people[s.playerId].offices.push({ office: 'aedile', year: s.year + 1 });
  s.player.candidacy = undefined; s.pending = [];
  let due;
  for (let k = 0; k < 200 && !due; k++) { s.pending = []; promisesMonthly(s); due = s.pending.find((p) => p.eventId === 'promise_due'); }
  expect(due).toBeTruthy();
  EVENTS.promise_due.options[2].effect(s, due!.ctx);
  expect(s.flags.promisesBroken).toBe(1);
  expect(s.sflags.promises).toBeUndefined();
});

it('a lost election lets the promises lapse', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 4, scenario: 'social' });
  s.sflags.promises = JSON.stringify([{ k: 'road', y: s.year, o: 'aedile' }]);
  s.pending = []; promisesMonthly(s);
  expect(s.sflags.promises).toBeUndefined();
  expect(s.pending.length).toBe(0);
});

it('a candidacy brings two petitioners at most, whatever you answer', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 4, scenario: 'social' });
  s.player.candidacy = { office: 'aedile', year: s.year, effort: 0, spent: 0, endorsements: [] };
  let asks = 0;
  for (let k = 0; k < 2000; k++) { s.pending = []; s.stats.monthsPlayed += 1; promisesMonthly(s); const e = s.pending.find((p) => p.eventId === 'promise_ask'); if (e) { asks++; EVENTS.promise_ask.options[1].effect(s, e.ctx); } }
  expect(asks).toBe(2);
});

it('a man elected but not yet in office still owes his promises', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 4, scenario: 'social' });
  s.sflags.promises = JSON.stringify([{ k: 'road', y: s.year, o: 'aedile' }]);
  s.electedNext = { aedile: [s.playerId] };
  let got = false;
  for (let k = 0; k < 100 && !got; k++) { s.pending = []; promisesMonthly(s); got = s.pending.some((p) => p.eventId === "promise_due"); }
  expect(s.pending.some((p) => p.eventId === 'promise_due')).toBe(true);
});
