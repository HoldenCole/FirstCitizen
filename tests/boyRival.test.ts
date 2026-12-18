import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { choose } from '../src/engine/aemulus';

it('the schoolroom bully is first choice for your rival of stature', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 340, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 35;
  const b = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.senator)!;
  b.birthYear = s.year - 37; b.exiled = false; b.dignitas = 0;
  s.sflags.boyRival = b.id;
  expect(choose(s)?.id).toBe(b.id);
});
