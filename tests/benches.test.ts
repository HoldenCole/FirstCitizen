import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { addBond, breach } from '../src/engine/bonds';
import { benches, benchEdge, benchLine, scheduleTrial, trialChance } from '../src/engine/courts';
import type { GameState, Person } from '../src/engine/types';

/** One man of each house: nobody sits for you against his own kinsman (R542b). */
const houses = (s: GameState): Person[] => Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.exiled)
  .filter((p, i, all) => all.findIndex((q) => q.familyId === p.familyId) === i);

it('bound men sit on your benches at trial; men you wronged watch you fall', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 24, scenario: 'social' });
  const men = houses(s);
  const [pros, a, b, c] = men;
  scheduleTrial(s, { charge: 'repetundae', prosecutorId: pros.id, defendantId: s.playerId, playerRole: 'defendant', strength: 60 });
  const base = trialChance(s, 'self');
  addBond(s, 'amicitia', a.id, 'friend'); addBond(s, 'beneficium', b.id, 'saved'); a.opinion = 20; b.opinion = 20;
  expect(benches(s).forYou.map((p) => p.id).sort()).toEqual([a.id, b.id].sort());
  expect(benchEdge(s)).toBeCloseTo(0.03);
  expect(trialChance(s, 'self')).toBeGreaterThan(base);
  addBond(s, 'fides', c.id, 'word'); breach(s, c.id, 'test');
  expect(benches(s).against.map((p) => p.id)).toEqual([c.id]);
  expect(benchLine(s)).toContain('mourning grey');
});

it('a friend who has come to hate you stays home', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 24, scenario: 'social' });
  const [pros, a] = houses(s);
  scheduleTrial(s, { charge: 'repetundae', prosecutorId: pros.id, defendantId: s.playerId, playerRole: 'defendant', strength: 60 });
  addBond(s, 'amicitia', a.id, 'friend'); a.opinion = -40;
  expect(benches(s).forYou).toHaveLength(0);
});
