import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { advocateCost, bribeCost, estimateConviction, exileNpc, informerCount, prosecutionTargets, scheduleTrial, trialChance } from '../src/engine/courts';
import type { GameState, Person } from '../src/engine/types';

function game(seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 30;
  pc.senator = true;
  s.player.inRome = true;
  s.pending = [];
  return s;
}
const senators = (s: GameState): Person[] => Object.values(s.people).filter((p) => p.alive && !p.exiled && p.gender === 'm' && p.senator && !s.families[p.familyId].isPlayer && p.offices.length > 0);

it('a trial is three scenes in one month: the witnesses, the speech, the verdict', () => {
  const s = game();
  const opp = senators(s)[0];
  scheduleTrial(s, { charge: 'repetundae', prosecutorId: s.playerId, defendantId: opp.id, playerRole: 'prosecutor', strength: 60 });
  s.pending = [{ eventId: 'trial_day', ctx: { charge: 'repetundae' } }];
  resolveEvent(s, 0);
  expect(s.pending[0]?.eventId).toBe('trial_speech');
  expect(s.player.trial?.edge).not.toBeUndefined();
  resolveEvent(s, 1);
  expect(s.pending[0]?.eventId).toBe('trial_verdict');
  resolveEvent(s, 0);
  expect(s.player.trial).toBeUndefined();
  expect(s.pending.some((e) => e.eventId.startsWith('trial_'))).toBe(false);
});

it('the witnesses and the speech move the odds the verdict shows', () => {
  const s = game();
  const opp = senators(s)[0];
  scheduleTrial(s, { charge: 'repetundae', prosecutorId: s.playerId, defendantId: opp.id, playerRole: 'prosecutor', strength: 50 });
  const before = trialChance(s, 'self');
  s.player.trial!.edge = 0.15;
  expect(trialChance(s, 'self')).toBeGreaterThan(before);
  s.player.trial!.edge = -0.15;
  expect(trialChance(s, 'self')).toBeLessThan(before);
});

it('a magistrate in office cannot be charged', () => {
  const s = game();
  const p = senators(s)[0];
  expect(prosecutionTargets(s).some((x) => x.id === p.id) || prosecutionTargets(s).length === 40).toBe(true);
  p.currentOffice = 'consul';
  expect(prosecutionTargets(s).some((x) => x.id === p.id)).toBe(false);
});

it('an informer is trusted less: conviction odds fall after the third prosecution in ten years', () => {
  const s = game();
  const p = senators(s)[0];
  s.player.prosecutions = [];
  const fresh = estimateConviction(s, p, 50);
  s.player.prosecutions = [s.year, s.year, s.year, s.year, s.year, s.year];
  expect(informerCount(s)).toBe(6);
  expect(estimateConviction(s, p, 50)).toBeLessThan(fresh);
  // ten years on, the name has faded
  s.player.prosecutions = [s.year - 12, s.year - 12, s.year - 12, s.year - 12, s.year - 12, s.year - 12];
  expect(informerCount(s)).toBe(0);
});

it('a greater defendant is harder to convict and dearer to plead against', () => {
  const s = game();
  const p = senators(s)[0];
  s.player.money = 100_000;
  s.player.prosecutions = [];
  p.dignitas = 50;
  const small = estimateConviction(s, p, 50);
  scheduleTrial(s, { charge: 'ambitus', prosecutorId: s.playerId, defendantId: p.id, playerRole: 'prosecutor', strength: 50 });
  const feeSmall = advocateCost(s);
  p.dignitas = 600;
  expect(advocateCost(s)).toBeGreaterThan(feeSmall);
  s.player.trial = undefined;
  expect(estimateConviction(s, p, 50)).toBeLessThan(small);
});

it('each jury bought makes the next one dearer', () => {
  const s = game();
  s.player.money = 100_000;
  const first = bribeCost(s);
  s.flags.juryBribes = 2;
  expect(bribeCost(s)).toBe(first * 2);
});

it('a condemned man leaves the Senate and every office, and is no longer a target', () => {
  const s = game();
  const p = senators(s)[0];
  s.magistrates.praetor = [...(s.magistrates.praetor ?? []), p.id];
  exileNpc(s, p);
  expect(p.exiled).toBe(true);
  expect(p.senator).toBe(false);
  expect(s.magistrates.praetor).not.toContain(p.id);
  expect(prosecutionTargets(s).some((x) => x.id === p.id)).toBe(false);
});
