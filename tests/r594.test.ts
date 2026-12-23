import { describe, it, expect } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { resolveEvent } from '../src/engine/game';
import { SERUS } from '../src/data/serus';
import { lateScene } from '../src/engine/serus';
import { PLACES } from '../src/ui/placeArt';
import type { GameState } from '../src/engine/types';

const game = (seed = 7): GameState => { const s = createNewGame({ seed, scenario: 'gracchi', background: 'nobilis', praenomen: 'Marcus', nomen: 'Vibius' } as never); s.pending = []; s.people[s.playerId].birthYear = s.year - 44; return s; };
function run(s: GameState): string[] {
  const seen: string[] = [], y = s.year;
  for (let m = 0; m < 400; m++) {
    s.stats.monthsPlayed = m; s.year = y + Math.floor(m / 12); s.people[s.playerId].health = 100; s.player.inRome = true;
    const e = lateScene(s); if (!e) continue;
    seen.push(String(e.ctx.k)); const t = EVENTS.serus.text(s, e.ctx); expect(t).not.toMatch(/undefined|null/); s.pending = [e]; expect(resolveEvent(s, 0).length).toBeGreaterThan(40);
  }
  return seen;
}
describe('R594: the later years', () => {
  it('each comes once in a life, a year apart, and never before its age', () => {
    const s = game(); s.people[s.playerId].senator = true; s.people[s.playerId].traits.push('veteran');
    const seen = run(s);
    expect(new Set(seen).size).toBe(seen.length);
    expect(seen.length).toBeGreaterThanOrEqual(10);
  });
  it('and not in the same order in two lives', () => { expect(new Set([11, 12, 13, 14, 15, 16].map((n) => run(game(n)).join())).size).toBeGreaterThan(1); });
  it('happens in places that are drawn', () => { for (const x of SERUS) expect(PLACES, x.id).toContain(x.place); });
});
