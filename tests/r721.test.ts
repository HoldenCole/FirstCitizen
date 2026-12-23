import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { act, open } from '../src/engine/oratio';
import { SAMPLES, sampleGame } from '../src/engine/samples';

describe('R721: a scene by itself, from the title', () => {
  for (const x of SAMPLES) it(`${x.name} begins at once, evenly enough, for any luck`, () => {
    for (let seed = 1; seed <= 12; seed++) {
      const s = sampleGame(x.id, seed * 7919);
      expect(s?.oratio?.k).toBe(x.id);
      expect(s!.oratio!.turn).toBeLessThanOrEqual(1);
      const m = open(s!, s!.oratio!)[0];
      expect(act(s!, m.k, m.at)).toBe(true);
    }
  }, 120000);
});
