import { it, expect } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { pick } from '../src/engine/rng';

const LINES = [
  'The Forum is crowded with petitioners this morning.',
  'Rain drives the crowds under the porticoes of the Basilica.',
  'A herald reads out the names of the new jurors at the Rostra.',
  'Smoke from the temple of Vesta hangs over the Sacred Way.',
];

it('a prose list gives every line once before any repeats, and never the same line twice running', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 9, scenario: 'gracchi' });
  let last = '';
  for (let round = 0; round < 5; round++) {
    const seen = new Set<string>();
    for (let i = 0; i < LINES.length; i++) {
      const x = pick(s, LINES);
      expect(x).not.toBe(last);
      seen.add(x);
      last = x;
    }
    if (round === 0) expect(seen.size).toBe(LINES.length);
  }
  // the memory survives a save
  const copy = JSON.parse(JSON.stringify(s));
  expect(copy.lineMemory).toEqual(s.lineMemory);
});

it('names and short lists are picked as before, with no memory kept', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 9, scenario: 'gracchi' });
  const before = Object.keys(s.lineMemory ?? {}).length;
  for (let i = 0; i < 50; i++) pick(s, ['Gaius', 'Lucius', 'Marcus']);
  expect(Object.keys(s.lineMemory ?? {}).length).toBe(before);
});
