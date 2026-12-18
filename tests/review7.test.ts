import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { addBond, bonded, bondsWith, dissolve } from '../src/engine/bonds';
import { rivalWithdrawn } from '../src/engine/rivalCandState';
import { visitCost, visitGain } from '../src/engine/captatio';

function setup() {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 24, scenario: 'social' });
  const men = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId);
  return { s, a: men[0] };
}

it('dissolve with a kind leaves other bonds with the same man', () => {
  const { s, a } = setup();
  addBond(s, 'amicitia', a.id, 'friend');
  addBond(s, 'gratia', a.id, 'debt');
  dissolve(s, a.id, 'amicitia');
  expect(bondsWith(s, a.id, 'amicitia')).toHaveLength(0);
  expect(bondsWith(s, a.id, 'gratia')).toHaveLength(1);
  dissolve(s, a.id);
  expect(bonded(s, a.id)).toBe(false);
});

it('a friend who stands aside is out of this year\'s race only', () => {
  const { s, a } = setup();
  s.player.candidacy = { office: 'quaestor', year: s.year, effort: 0, spent: 0, endorsements: [] };
  s.sflags.friendWithdrew = a.id; s.flags.friendWithdrewYear = s.year;
  expect(rivalWithdrawn(s, a.id)).toBe(true);
  s.player.candidacy.year = s.year + 1;
  expect(rivalWithdrawn(s, a.id)).toBe(false);
});

it('legacy visits cost a hundredth of the prize and count for less each time', () => {
  const { s } = setup();
  s.flags.captatioSum = 60_000;
  expect(visitCost(s)).toBe(600);
  const g0 = visitGain(s);
  s.flags.captatioVisits = 6;
  expect(visitGain(s)).toBeLessThan(g0);
  s.flags.captatioVisits = 50;
  expect(visitGain(s)).toBe(0.01);
});

it('after a defeat you may congratulate the winner or prosecute him', async () => {
  const { EVENTS } = await import('../src/engine/events');
  const { s, a } = setup();
  s.pending = [];
  const ev = EVENTS.election_lost;
  const c = { office: 'quaestor', place: 5, of: 8, winner: a.id };
  const op = a.opinion;
  ev.options[2].effect(s, c);
  expect(a.opinion).toBeGreaterThan(op);
  delete s.player.trial;
  ev.options[3].effect(s, c);
  expect((s.player as { trial?: { defendantId: string } }).trial?.defendantId).toBe(a.id);
});
