import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { candidateScore } from '../src/engine/elections';

it('a nomenclator adds votes while loyal, and costs them when bought', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 21, scenario: 'social' });
  const pc = s.people[s.playerId];
  s.player.candidacy = { office: 'quaestor', year: s.year, effort: 0, spent: 0, endorsements: [] };
  const x = { id: 'sv1', name: 'Hermes', role: 'nomenclator' as const, skill: 9, loyalty: 60, freed: false, since: 0 };
  s.player.household = [x];
  const part = () => candidateScore(s, pc, 'quaestor').parts.find((p) => p[0].includes('nomenclator'))?.[1];
  expect(part()).toBe(3);
  x.loyalty = 20;
  expect(part()).toBe(-3);
});
