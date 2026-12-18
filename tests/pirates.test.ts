import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { piratesMonthly, ask } from '../src/engine/pirates';

it('a student sailing for Rhodes is taken, boasts, pays, hunts them down and keeps his word', () => {
  let s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 51, scenario: 'social' });
  let found = false;
  for (let seed = 51; seed < 120 && !found; seed++) {
    s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed, scenario: 'social' });
    s.pending = []; s.player.money = 400_000;
    s.player.schooling = { course: 'rhodes', months: 0 };
    piratesMonthly(s);
    found = s.pending[0]?.eventId === 'pirates_taken';
    expect(s.flags.piratesSeen).toBe(1); // once in a life, whether or not they came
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
  const t = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 5, scenario: 'nero' });
  t.pending = []; t.player.schooling = { course: 'rhodes', months: 0 };
  for (let i = 0; i < 50; i++) { delete t.flags.piratesSeen; piratesMonthly(t); }
  expect(t.pending.length).toBe(0);
  expect(EVENTS.pirates_caught.options.length).toBe(3);
});
