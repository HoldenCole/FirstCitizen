import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { wifeOf } from '../src/engine/wife';
import { wifeArcMonthly, PLEA } from '../src/engine/wifeArc';

function married() {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 12, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.player.money = 100_000;
  const pc = s.people[s.playerId];
  let w = pc.spouseId ? s.people[pc.spouseId] : undefined;
  if (!w) { w = Object.values(s.people).find((p) => p.alive && p.gender === 'f' && !p.spouseId && p.familyId !== s.playerFamilyId)!; pc.spouseId = w.id; w.spouseId = pc.id; }
  return { s, w };
}

it('a loving wife pleads for her husband at his trial', () => {
  const { s, w } = married();
  w.opinion = 70;
  s.player.trial = { id: 't1', charge: 'repetundae', prosecutorId: Object.keys(s.people).find((id) => id !== s.playerId)!, defendantId: s.playerId, month: 12, year: s.year + 1, playerRole: 'defendant', strength: 50, prepared: 0 };
  for (let i = 0; i < 100 && !s.pending.length; i++) wifeArcMonthly(s);
  expect(s.pending[0]?.eventId).toBe('wife_intercedes');
  resolveEvent(s, 0);
  expect(s.player.trial!.edge).toBeCloseTo(PLEA);
});

it('a wife who hates you divorces you and takes her dowry', () => {
  const { s, w } = married();
  w.opinion = -60;
  for (let i = 0; i < 3000 && !s.pending.length; i++) { s.stats.monthsPlayed++; wifeArcMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('wife_leaves');
  const dowry = Number(s.pending[0].ctx.dowry);
  const money = s.player.money;
  resolveEvent(s, 0);
  expect(wifeOf(s)).toBeUndefined();
  expect(s.player.money).toBe(money - dowry);
});

it('years abroad wear at a marriage', () => {
  const { s, w } = married();
  w.opinion = 20; s.player.inRome = false;
  for (let i = 0; i < 60; i++) wifeArcMonthly(s);
  expect(w.opinion).toBeLessThan(20);
});
