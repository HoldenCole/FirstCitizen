// The way into the Church: only meetings whose premise holds. A man with no young son is not told "your son burns with
// fever", and a man away from Rome does not meet his Roman neighbour.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { faithMonthly } from '../src/engine/faith';
import type { GameState } from '../src/engine/types';

function kindsSeen(setup: (s: GameState) => void): Set<string> {
  const seen = new Set<string>();
  for (let k = 0; k < 400 && seen.size < 6; k++) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 7, scenario: 'decius', faith: 'pagan' });
    s.pending = [];
    setup(s);
    s.rng = 5000 + k * 7919;
    for (let m = 0; m < 600 && !s.flags.metChristian; m++) { s.pending = []; faithMonthly(s); }
    const ev = s.pending.find((e) => e.eventId === 'meet_christian');
    if (ev) seen.add(String(ev.ctx.kind));
  }
  return seen;
}

describe('meeting the Christians', () => {
  it('a childless man abroad meets them only in ways that can happen to him', () => {
    const seen = kindsSeen((s) => {
      const pc = s.people[s.playerId];
      for (const id of pc.childrenIds) { const c = s.people[id]; if (c) c.alive = false; }
      s.player.inRome = false;
    });
    expect(seen.size).toBeGreaterThan(0);
    expect(seen.has('physician')).toBe(false);
    expect(seen.has('neighbour')).toBe(false);
  }, 600_000);
});
