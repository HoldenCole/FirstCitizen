// R604: a scene met in an earlier life waits behind those the player has never seen.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { earlierLives, pickRandomEvent } from '../src/engine/events';
import '../src/engine/turn';

const life = (seed: number, heard?: Record<string, number>) => createNewGame({ seed, scenario: 'gracchi', background: 'nobilis', praenomen: 'Marcus', nomen: 'Vibius', ...(heard ? { heard } : {}) });
/** the scenes of a life's first months, picked as the turn picks them */
function met(s: ReturnType<typeof life>, n = 24): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i++) { s.stats.monthsPlayed++; s.month = (s.month + 1) % 12; if (!s.month) s.year++; const e = pickRandomEvent(s); if (e) out.push(e.eventId); }
  return out;
}
describe('R604: other lives, other scenes', () => {
  it('a second life meets fewer of the first life\'s scenes than it would have', () => {
    let plain = 0, kept = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const a = life(seed, {}), first = new Set(met(a));
      plain += met(life(seed + 100)).filter((x) => first.has(x)).length;
      kept += met(life(seed + 100, a.heard)).filter((x) => first.has(x)).length;
    }
    expect(kept).toBeLessThan(plain * 0.8);
  });
  it('counts a scene once for each life, and changes nothing without a memory', () => {
    const s = life(5, {});
    met(s, 60);
    const ids = Object.keys(s.heard!).filter((k) => k.startsWith('ev:'));
    expect(ids.length).toBeGreaterThan(5);
    for (const k of ids) { expect(s.heard![k]).toBe(1); expect(earlierLives(s, k.slice(3))).toBe(1); }
    const none = life(5); met(none, 10); expect(none.heard).toBeUndefined();
  });
});
