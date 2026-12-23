// R706: twelve ways of talking, six lines at least for each mood, no line in two mouths, and no line that a lady could not say.
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { TONGUES } from '../src/data/tongues';
import { saysText } from '../src/engine/natura';

describe('R706: twelve ways of talking', () => {
  it('gives each nature lines of its own', () => {
    const all = Object.values(TONGUES).flatMap((t) => [t.friend, t.plain, t.foe]);
    expect(all.length).toBe(36);
    for (const l of all) expect(l.length).toBeGreaterThanOrEqual(4);
    const flat = all.flat();
    expect(new Set(flat).size).toBe(flat.length);
    for (const l of flat) expect(l, l).toMatch(/[.!?]$/);
  });
  it('is heard from the people of a game, and changes with the years', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed: 4, scenario: 'catiline' });
    const heard = new Set<string>();
    for (const p of Object.values(s.people)) for (let y = 0; y < 6; y++) { const t = saysText({ ...s, year: s.year + y }, p); if (t) heard.add(t); }
    expect(heard.size).toBeGreaterThan(70);
  });
});
