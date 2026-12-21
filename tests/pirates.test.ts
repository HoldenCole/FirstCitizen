import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { ask } from '../src/engine/pirates';
import { peregrinatioMonthly } from '../src/engine/peregrinatio';
import { takenAtSea } from '../src/engine/praedones';

it('a student sailing for Rhodes is taken, boasts, pays, hunts them down and keeps his word', () => {
  let s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 51, scenario: 'social' });
  let found = false;
  for (let seed = 51; seed < 160 && !found; seed++) {
    s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed, scenario: 'social' });
    s.year = -75; s.month = 3; // Caesar's year off Pharmacussa
    s.pending = []; s.player.money = 400_000;
    s.player.schooling = { course: 'rhodes', months: 1 };
    peregrinatioMonthly(s); // the crossing: one throw (R509), in one of two tellings
    const ev = s.pending.find((e) => e.eventId === 'pirates_taken');
    found = !!ev;
    if (ev) expect(takenAtSea(s)).toBe(true); // queued, it is the life's capture
    // once in a life, whether or not they came
    s.pending = [];
    peregrinatioMonthly(s);
    expect(s.pending.some((e) => e.eventId === 'pirates_taken' || e.eventId === 'pereg_pirates')).toBe(false);
    if (ev) s.pending = [ev];
  }
  expect(found).toBe(true);
  const sum = Number(s.pending[0].ctx.sum);
  expect(sum).toBe(ask(s));
  resolveEvent(s, 0); // "ask for more"
  expect(s.pending[0].eventId).toBe('pirates_ransom');
  expect(Number(s.pending[0].ctx.sum)).toBe(Math.round(sum * 2.5));
  const m = s.player.money;
  resolveEvent(s, 0); // pay
  expect(s.player.money).toBe(m - Math.round(sum * 2.5));
  expect(s.pending[0].eventId).toBe('pirates_freed');
  // after the law of Gabinius the seas are clear
  for (let seed = 1; seed <= 50; seed++) {
    const t = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed, scenario: 'nero' });
    t.pending = []; t.player.schooling = { course: 'rhodes', months: 1 };
    peregrinatioMonthly(t);
    expect(t.pending.some((e) => e.eventId === 'pirates_taken' || e.eventId === 'pereg_pirates')).toBe(false);
  }
  expect(EVENTS.pirates_caught.options.length).toBe(3);
});
