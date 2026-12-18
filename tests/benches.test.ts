import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { addBond, breach } from '../src/engine/bonds';
import { benches, benchEdge, benchLine, scheduleTrial, trialChance } from '../src/engine/courts';

it('bound men sit on your benches at trial; men you wronged watch you fall', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 24, scenario: 'social' });
  const men = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.exiled);
  const [pros, a, b, c] = men;
  scheduleTrial(s, { charge: 'repetundae', prosecutorId: pros.id, defendantId: s.playerId, playerRole: 'defendant', strength: 60 });
  const base = trialChance(s, 'self');
  addBond(s, 'amicitia', a.id, 'friend'); addBond(s, 'beneficium', b.id, 'saved');
  expect(benches(s).forYou.map((p) => p.id).sort()).toEqual([a.id, b.id].sort());
  expect(benchEdge(s)).toBeCloseTo(0.03);
  expect(trialChance(s, 'self')).toBeGreaterThan(base);
  addBond(s, 'fides', c.id, 'word'); breach(s, c.id, 'test');
  expect(benches(s).against.map((p) => p.id)).toEqual([c.id]);
  expect(benchLine(s)).toContain('mourning grey');
});
