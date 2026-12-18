import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { iusLiberorumPart } from '../src/engine/iusLiberorum';

it('fathers of three gain at the polls after 18 BC; the childless lose after AD 9', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Papius', background: 'nobilis', seed: 330, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 40;
  const kids = Object.values(s.people).filter((p) => p.alive && p.id !== s.playerId).slice(0, 3).map((p) => p.id);
  pc.childrenIds = kids; s.year = -50;
  expect(iusLiberorumPart(s)).toBeUndefined();
  s.year = 0; pc.birthYear = -40; expect(iusLiberorumPart(s)?.[1]).toBe(2);
  pc.childrenIds = []; s.year = 20; pc.birthYear = -20; expect(iusLiberorumPart(s)?.[1]).toBeLessThan(0);
});
