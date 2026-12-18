import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { addBond, bonded, breach, repay, BREACH } from '../src/engine/bonds';
import { scheduleTrial } from '../src/engine/courts';
import { candidateScore } from '../src/engine/elections';
import { rel } from '../src/engine/religionState';

function setup() {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 24, scenario: 'social' });
  const men = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId);
  return { s, a: men[0], b: men[1] };
}

it('breaking faith costs with the man, his house, and every other man bound to you', () => {
  const { s, a, b } = setup();
  addBond(s, 'amicitia', a.id, 'test');
  addBond(s, 'fides', b.id, 'test');
  const oa = a.opinion, ob = b.opinion, rel = s.families[a.familyId].relation;
  const txt = breach(s, a.id, 'a test');
  expect(txt).toContain('broken');
  expect(a.opinion).toBe(Math.max(-100, oa + BREACH.opinion));
  expect(b.opinion).toBe(ob + BREACH.others);
  expect(s.families[a.familyId].relation).toBeLessThan(rel);
  expect(bonded(s, a.id)).toBe(false);
  expect(breach(s, a.id, 'again')).toBe('');
});

it('prosecuting a sworn friend breaks faith; gratia can be repaid', () => {
  const { s, a, b } = setup();
  addBond(s, 'amicitia', a.id, 'test');
  scheduleTrial(s, { charge: 'repetundae', prosecutorId: s.playerId, defendantId: a.id, playerRole: 'prosecutor', strength: 50 });
  expect(bonded(s, a.id)).toBe(false);
  addBond(s, 'gratia', b.id, 'test');
  expect(repay(s, b.id)).toContain('repaid');
  expect(bonded(s, b.id)).toBe(false);
});

it('sworn friends canvass at elections', () => {
  const { s, a } = setup();
  s.player.candidacy = { office: 'quaestor', year: s.year, effort: 0, spent: 0, endorsements: [] };
  addBond(s, 'amicitia', a.id, 'test');
  a.opinion = -5; // a cold friend does not canvass
  expect(candidateScore(s, s.people[s.playerId], 'quaestor').parts.find((p) => p[0].startsWith('Your sworn friends'))).toBeUndefined();
  a.opinion = 20;
  const part = candidateScore(s, s.people[s.playerId], 'quaestor').parts.find((p) => p[0].includes('sworn friends'));
  expect(part?.[1]).toBe(2);
});

it('a pact makes amicitia with both partners; the pact breaking dissolves it without a breach', async () => {
  const { dissolve } = await import('../src/engine/bonds');
  const { s, a } = setup();
  addBond(s, 'amicitia', a.id, 'the pact of three');
  const d = s.people[s.playerId].dignitas;
  dissolve(s, a.id);
  expect(bonded(s, a.id)).toBe(false);
  expect(s.people[s.playerId].dignitas).toBe(d);
  expect(s.player.bonds!.length).toBe(0);
});

it('marriage binds you to her house head; divorcing her breaks faith with him', async () => {
  const { marry, divorce } = await import('../src/engine/family');
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 25, scenario: 'social' });
  const pc = s.people[s.playerId];
  if (pc.spouseId) divorce(s, s.playerId);
  const fam = Object.values(s.families).find((f) => !f.isPlayer && f.headId && Object.values(s.people).some((p) => p.alive && p.gender === 'f' && !p.spouseId && p.familyId === f.id && p.id !== f.headId))!;
  const bride = Object.values(s.people).find((p) => p.alive && p.gender === 'f' && !p.spouseId && p.familyId === fam.id && p.id !== fam.headId)!;
  marry(s, pc, bride, 0);
  expect(bonded(s, fam.headId!, 'amicitia')).toBe(true);
  divorce(s, s.playerId);
  expect(bonded(s, fam.headId!)).toBe(false);
  expect(s.player.bonds!.find((b) => b.pid === fam.headId)?.broken).toBeDefined();
});

it('bonds pass to the heir: friendships and debts stay, his word given lapses', async () => {
  const { inheritBonds } = await import('../src/engine/bonds');
  const { s, a, b } = setup();
  addBond(s, 'amicitia', a.id, 'the oath');
  addBond(s, 'fides', b.id, 'your staff');
  inheritBonds(s);
  expect(bonded(s, a.id, 'amicitia')).toBe(true);
  // the reason is retold once for the heir, in plain words (no "your father's: " prefix to stack up)
  expect(s.player.bonds![0].why).toBe('the oath, between your father and him');
  expect(bonded(s, b.id)).toBe(false);
});

it('a sworn friend is named guardian before kin, and keeps faith with the dead', async () => {
  const { pickGuardian, beginWardship } = await import('../src/engine/childState');
  const { s } = setup();
  const f = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.exiled && s.year - p.birthYear >= 30 && s.year - p.birthYear <= 60)!;
  addBond(s, 'amicitia', f.id, 'test');
  expect(pickGuardian(s)?.id).toBe(f.id);
  beginWardship(s);
  expect(s.sflags.guardian).toBe(f.id);
  expect(s.flags.guardianHonesty).toBeGreaterThanOrEqual(75);
});

it('breaking a sworn bond is perjury before Fides', () => {
  const { s, a } = setup();
  addBond(s, 'amicitia', a.id, 'the boyhood oath');
  const pi = rel(s).pietas;
  const txt = breach(s, a.id, 'test');
  expect(txt).toContain('Fides');
  expect(rel(s).pietas).toBeLessThan(pi);
});

it('senators bound to you follow your vote in the House', async () => {
  const { projectedVotes } = await import('../src/engine/senate');
  const { s, a } = setup();
  const m = { id: 'mx', kind: 'law', title: 'T', proposerId: s.playerId, support: { optimates: 0.4, moderates: 0.4, populares: 0.4 }, route: 'senate', debateRound: 0, playerSpoke: false, playerLobbied: 0 } as any;
  const before = projectedVotes(s, m, 'for')[0];
  a.senator = true; a.opinion = 30; addBond(s, 'amicitia', a.id, 'x');
  expect(projectedVotes(s, m, 'for')[0]).toBeGreaterThan(before);
});
