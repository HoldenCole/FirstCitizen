import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { arcSoon } from '../src/engine/arcs';

describe('an errand abroad waits for the crisis at home', () => {
  it('sees a crisis due within the year, and none in a quiet one', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 8, scenario: 'social' });
    s.year = -89; s.month = 6;
    expect(arcSoon(s, 12)).toBe(true); // Sulpicius' law, April 88 BC
    expect(arcSoon(s, 3)).toBe(false);
    s.arcs = { sulla: { stage: 2, tally: 0, stances: [] } };
    s.year = -88; s.month = 1;
    expect(arcSoon(s, 12)).toBe(false); // Marius returns in December 87 BC, 22 months off
    s.year = -87; s.month = 2;
    expect(arcSoon(s, 12)).toBe(true);
    s.arcs.sulla.done = true;
    expect(arcSoon(s, 12)).toBe(false);
  });
});
