// R705: the page of what really happened keeps each scene that an ancient writer tells, once, and only after it was answered.
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { botMonth } from '../src/sim/bots';
import { sourceOf } from '../src/data/sources';

describe('R705: what really happened', () => {
  it('notes the scenes of a life with their writers', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed: 5, scenario: 'catiline' });
    expect(s.noted).toBeUndefined();
    for (let i = 0; i < 60 && !s.gameOver; i++) botMonth(s, 'careerist');
    expect(s.noted!.length).toBeGreaterThan(5);
    expect(new Set(s.noted!.map((n) => n.id)).size).toBe(s.noted!.length);
    for (const n of s.noted!) { expect(sourceOf(n.id), n.id).toBeTruthy(); expect(n.title).not.toMatch(/undefined|NaN/); }
    expect(JSON.parse(JSON.stringify(s.noted))).toEqual(s.noted);
  }, 60_000);
});
