import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { performAction } from '../src/engine/actions';
import { attendBlocked, courseBlocked, speechBonus, studied } from '../src/engine/education';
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
  for (let m = 0; m < 12; m++) { s.player.actionsLeft = 3; s.stats.monthsPlayed++; expect(performAction(s, 'attend_course')).not.toMatch(/undefined/); }
  expect(studied(s, 'rhetoric')).toBe(true);
  expect(s.player.schooling).toBeUndefined();
  expect(player(s).stats.oratory).toBe(Math.min(25, orat + 1));
  expect(speechBonus(s)).toBeCloseTo(0.03);
  expect(courseBlocked(s, 'philosophy_stoa')).toBeNull();
  performAction(s, 'enrol_course', 'philosophy_stoa');
  for (let m = 0; m < 10; m++) { s.player.actionsLeft = 3; s.stats.monthsPlayed++; performAction(s, 'attend_course'); }
  expect(player(s).traits).toContain('stoic');
  expect(courseBlocked(s, 'philosophy_garden')).toMatch(/school of philosophy/);
});

it('a month of a course takes a month of the calendar: one attendance a month', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 2 });
  s.player.money = 100_000;
  s.pending = [];
  performAction(s, 'enrol_course', 'rhetoric');
  s.player.actionsLeft = 3;
  expect(performAction(s, 'attend_course')).toMatch(/Month 1 of/);
  const money = s.player.money;
  expect(attendBlocked(s)).toMatch(/this month's lessons/);
  expect(performAction(s, 'attend_course')).toMatch(/this month's lessons/);
  expect(s.player.schooling!.months).toBe(1);
  expect(s.player.money).toBe(money); // no fee for the lesson not given
  expect(s.player.actionsLeft).toBe(2);
  s.stats.monthsPlayed++;
  expect(attendBlocked(s)).toBeNull();
  expect(performAction(s, 'attend_course')).toMatch(/Month 2 of/);
});

it('a daughter the house cannot school is named, though she has no praenomen', async () => {
  const { makePerson } = await import('../src/engine/newgame');
  const { schoolingMonthly } = await import('../src/engine/education');
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'plebs', seed: 2 });
  s.player.money = 0; s.month = 0;
  makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 8, nomen: 'Vibia', faction: 'moderates' });
  const lines: string[] = [];
  schoolingMonthly(s, lines);
  expect(lines.some((l) => l.startsWith('You cannot pay Vibia\'s teachers'))).toBe(true);
  expect(lines.some((l) => l.includes('pay \'s'))).toBe(false);
});

it('a son climbs the ladder at the house\'s expense, and an heir keeps his schooling', async () => {
  const { makePerson } = await import('../src/engine/newgame');
  const { schoolingMonthly, inheritSchooling } = await import('../src/engine/education');
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 2 });
  s.pending = [];
  s.player.money = 1_000_000;
  const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 7, nomen: 'Vibius', praenomen: 'Lucius', faction: 'moderates' });
  son.schoolPlan = 'law';
  const lines: string[] = [];
  let fees = 0;
  for (let m = 0; m < 12 * 12; m++) {
    fees += schoolingMonthly(s, lines);
    s.month = (s.month + 1) % 12; if (s.month === 0) s.year += 1; // the son ages with the calendar
  }
  expect(fees).toBeGreaterThan(0);
  for (const d of ['letters', 'grammar', 'rhetoric']) expect(son.diplomas).toContain(d);
  expect(son.diplomas!.includes('law') || son.studying?.course === 'law').toBe(true);
  inheritSchooling(s, son);
  expect(s.player.diplomas).toContain('rhetoric');
  expect(son.diplomas).toBeUndefined();
});

it('a house that cannot pay keeps its children at home', async () => {
  const { makePerson } = await import('../src/engine/newgame');
  const { schoolingMonthly } = await import('../src/engine/education');
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'plebs', seed: 2 });
  s.player.money = 0;
  const girl = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 8, nomen: 'Vibia', praenomen: 'Vibia', faction: 'moderates' });
  for (let m = 0; m < 12; m++) expect(schoolingMonthly(s, [])).toBe(0);
  expect(girl.studying?.months ?? 0).toBe(0);
});
