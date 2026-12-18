import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { arcAwaits } from '../src/engine/arcs';

it('a famous man an arc still needs is protected from chance exile until his story is over', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 21, scenario: 'catiline' });
  expect(arcAwaits(s, 'catiline')).toBe(true);
  expect(arcAwaits(s, undefined)).toBe(false);
  s.year = 10; expect(arcAwaits(s, 'catiline')).toBe(false);
});
