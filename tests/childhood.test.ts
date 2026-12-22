import { it, expect } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { ACTIONS, actionBlocked, actionShown, canBuyProperty, declareCandidacy, performAction } from '../src/engine/actions';
import { guardianOf, isWard, wardMonthly } from '../src/engine/childState';
import { playmates } from '../src/engine/childhood';
import { resolveEvent, pickRandomEvent } from '../src/engine/events';
import { visibleDecisions } from '../src/engine/decisions';
import { playerDies } from '../src/engine/family';
import { age, player } from '../src/engine/util';

const boy = (seed = 3, startAge = 7) => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, startAge });
  return s;
};

it('a boy of seven starts as a ward, with a guardian and a boyhood intro', () => {
  const s = boy();
  expect(age(s, player(s))).toBe(7);
  expect(isWard(s)).toBe(true);
  expect(guardianOf(s)).toBeDefined();
  expect(s.pending[0].eventId).toBe('intro_child');
  expect(s.player.diplomas).toEqual([]);
  // the heir and the soldiers always begin at sixteen
  const h = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'heir', seed: 3, startAge: 7 });
  expect(age(h, player(h))).toBe(16);
  expect(isWard(h)).toBe(false);
});

it('a ward may only do what a boy can do', () => {
  const s = boy();
  s.pending = [];
  const shown = ACTIONS.filter((a) => actionShown(s, a)).map((a) => a.id);
  expect(shown).toContain('child_play');
  expect(shown).not.toContain('canvass');
  const speech = ACTIONS.find((a) => a.id === 'befriend')!;
  expect(actionBlocked(s, speech)).toMatch(/toga of manhood/);
  expect(canBuyProperty(s, 'farm')).toMatch(/guardian/);
  expect(declareCandidacy(s, 'quaestor')).toMatch(/toga of manhood/);
  expect(visibleDecisions(s).every((d) => d.gate?.paths?.includes('child'))).toBe(true);
  expect(performAction(s, 'enrol_course', 'letters')).toMatch(/enrol/i);
  expect(performAction(s, 'enrol_course', 'grammar')).not.toMatch(/enrol/i);
  // random events: only boyhood scenes and the things that happen to anyone
  for (let i = 0; i < 40; i++) {
    const e = pickRandomEvent(s);
    if (e) expect(e.eventId.startsWith('child_') || ['omen', 'plague', 'fever', 'fire_insula', 'treasure'].includes(e.eventId)).toBe(true);
  }
});

it('play makes friends for life', () => {
  const s = boy();
  s.pending = [];
  const mate = playmates(s)[0];
  expect(mate).toBeDefined();
  for (let i = 0; i < 4 && !(s.player.friends ?? []).includes(mate.id); i++) {
    s.player.actionsLeft = 3;
    performAction(s, 'child_play', mate.id);
  }
  expect(s.player.friends).toContain(mate.id);
});

it('a dishonest guardian skims, a reading boy can find it, and the toga settles accounts', () => {
  const s = boy(5, 10);
  s.pending = [];
  s.flags.guardianHonesty = 10;
  s.player.money = 100_000;
  const lines: string[] = [];
  for (let i = 0; i < 24; i++) wardMonthly(s, lines);
  expect(s.flags.guardianSkim ?? 0).toBeGreaterThan(0);
  expect(s.flags.guardianFound ?? 0).toBe(0);
  if (!s.player.diplomas!.includes('letters')) s.player.diplomas!.push('letters');
  player(s).stats.stewardship = 20;
  player(s).stats.intrigue = 20;
  for (let i = 0; i < 20 && !s.flags.guardianFound; i++) { s.player.actionsLeft = 3; performAction(s, 'child_accounts'); }
  expect(s.flags.guardianFound).toBeGreaterThan(0);
  // come of age
  player(s).birthYear = s.year - 17;
  s.month = 1; // asked in February, seen at the Liberalia in March
  wardMonthly(s, lines);
  expect(s.pending.map((p) => p.eventId)).toContain('child_toga');
  s.pending = s.pending.filter((p) => p.eventId === 'child_toga');
  const before = s.player.money;
  resolveEvent(s, 1); // make him repay half, quietly
  expect(s.player.money).toBeGreaterThan(before);
  expect(isWard(s)).toBe(false);
  expect(s.pending.map((p) => p.eventId)).toContain('own_toga');
  const shown = ACTIONS.filter((a) => actionShown(s, a)).map((a) => a.id);
  expect(shown).toContain('befriend');
});

it('an heir under sixteen becomes a ward', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 4 });
  s.pending = [];
  const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 9, nomen: 'Vibius', praenomen: 'Lucius', faction: 'moderates', fatherId: s.playerId });
  player(s).childrenIds.push(son.id);
  playerDies(s, 'of a fever');
  expect(s.playerId).toBe(son.id);
  expect(isWard(s)).toBe(true);
  expect(guardianOf(s)).toBeDefined();
});

it('a child game plays to the toga and beyond without breaking', () => {
  const s = boy(8, 10);
  for (let m = 0; m < 12 * 8; m++) {
    let g = 0;
    while (s.pending.length && g++ < 20) {
      const before = s.pending.length;
      const ev = s.pending[0];
      let ok = false;
      for (let i = 0; i < 4 && !ok; i++) { const r = resolveEvent(s, i); ok = !!r && s.pending[0] !== ev; }
      if (s.pending.length >= before && s.pending[0] === ev) s.pending.shift();
    }
    if (s.gameOver) break;
    for (const id of ['attend_course', 'child_play', 'child_library']) { if (s.player.actionsLeft > 0) performAction(s, id, id === 'child_play' ? playmates(s)[0]?.id ?? 'street' : undefined); }
    if (s.player.actionsLeft > 0 && !s.player.schooling) performAction(s, 'enrol_course', 'letters');
    endMonth(s);
  }
  expect(isWard(s)).toBe(false);
  expect(age(s, player(s))).toBeGreaterThanOrEqual(16);
});

it('a child of three has the nursery, not the Forum', () => {
  const s = boy(6, 3);
  s.pending = [];
  expect(age(s, player(s))).toBe(3);
  const can = (id: string) => actionBlocked(s, ACTIONS.find((a) => a.id === id)!);
  expect(can('child_nurse')).toBeNull();
  expect(can('child_atrium')).toBeNull();
  expect(can('child_forum')).toMatch(/From the age of 6/);
  expect(can('enrol_course')).toMatch(/From the age of 5/);
  expect(performAction(s, 'child_nurse')).not.toMatch(/undefined/);
});

it('a quick child starts letters at five; a prodigy may take the toga at fifteen', async () => {
  const { courseBlocked, isProdigy } = await import('../src/engine/education');
  const s = boy(7, 5);
  s.pending = [];
  player(s).stats.learning = 3;
  expect(courseBlocked(s, 'letters')).toMatch(/quick child/);
  player(s).stats.learning = 6;
  expect(courseBlocked(s, 'letters')).toBeNull();
  // ten years on: grammar done, a gifted speaker, fifteen
  player(s).birthYear = s.year - 15;
  s.player.diplomas = ['letters', 'grammar'];
  player(s).stats.oratory = 10;
  expect(isProdigy(s)).toBe(true);
  s.flags.guardianFound = 1; // he dare not refuse
  const d = visibleDecisions(s).find((x) => x.id === 'child_early_toga');
  expect(d).toBeDefined();
  const { takeDecision } = await import('../src/engine/decisions');
  let tries = 0;
  while (!s.pending.some((p) => p.eventId === 'child_toga') && tries++ < 10) { s.flags[`dc_child_early_toga`] = -999; takeDecision(s, 'child_early_toga'); }
  expect(s.pending.map((p) => p.eventId)).toContain('child_toga');
  s.pending = s.pending.filter((p) => p.eventId === 'child_toga');
  resolveEvent(s, 3);
  expect(isWard(s)).toBe(false);
  expect(age(s, player(s))).toBe(15);
});
