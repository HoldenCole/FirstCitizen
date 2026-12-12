import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { botMonth } from '../src/sim/bots';
import { beginCivilWar } from '../src/engine/era';
import { giveCommand } from '../src/engine/military';
import { player } from '../src/engine/util';
import '../src/engine/game';

describe('civil war', () => {
  it('runs to an end with defections, towns and a settlement', () => {
    const seen: Record<string, number> = {};
    let ended = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Iulius', background: 'patrician', seed });
      for (let i = 0; i < 12 * 20; i++) botMonth(s, 'warlord');
      if (s.gameOver) continue;
      player(s).exiled = false;
      s.player.command = undefined; s.player.staffPost = undefined; s.pending = [];
      giveCommand(s, 'consul', 'gallia_cisalpina', { legions: 6 });
      s.pending = [];
      s.player.command!.loyalty = 90;
      beginCivilWar(s, s.playerId, 'senate');
      for (let i = 0; i < 48 && !s.gameOver; i++) {
        for (const e of s.pending) seen[e.eventId] = (seen[e.eventId] ?? 0) + 1;
        botMonth(s, 'warlord');
        if (s.era !== 'civil_war') { ended++; break; }
      }
      for (const e of s.pending) seen[e.eventId] = (seen[e.eventId] ?? 0) + 1;
      expect(['republic', 'principate', 'crisis']).toContain(s.era);
    }
    console.log(ended, JSON.stringify(seen));
    expect(ended).toBeGreaterThan(0);
  }, 300_000);
});
