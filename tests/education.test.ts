import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { performAction } from '../src/engine/actions';
import { courseBlocked, speechBonus, studied } from '../src/engine/education';
import { player } from '../src/engine/util';

it('the rich start with grammar, the poor with at most letters', () => {
  const rich = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 2 });
  expect(rich.player.diplomas).toEqual(['letters', 'grammar']);
  const poor = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'plebs', seed: 2 });
  expect(poor.player.diplomas!.includes('grammar')).toBe(false);
});

it('a course is climbed rung by rung, and finishing it lasts', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 2 });
  s.player.money = 100_000;
  s.pending = [];
  expect(courseBlocked(s, 'rhodes')).toMatch(/Rhetoric/);
  expect(performAction(s, 'enrol_course', 'rhetoric')).toMatch(/enrol/);
  const orat = player(s).stats.oratory;
  for (let m = 0; m < 12; m++) { s.player.actionsLeft = 3; expect(performAction(s, 'attend_course')).not.toMatch(/undefined/); }
  expect(studied(s, 'rhetoric')).toBe(true);
  expect(s.player.schooling).toBeUndefined();
  expect(player(s).stats.oratory).toBe(Math.min(25, orat + 1));
  expect(speechBonus(s)).toBeCloseTo(0.03);
  expect(courseBlocked(s, 'philosophy_stoa')).toBeNull();
  performAction(s, 'enrol_course', 'philosophy_stoa');
  for (let m = 0; m < 10; m++) { s.player.actionsLeft = 3; performAction(s, 'attend_course'); }
  expect(player(s).traits).toContain('stoic');
  expect(courseBlocked(s, 'philosophy_garden')).toMatch(/school of philosophy/);
});
