import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { botMonth, type Persona } from '../src/sim/bots';
import { player, age } from '../src/engine/util';
import { SOLDIER_RANKS } from '../src/engine/soldier';
import { HIST_WARS } from '../src/data/histwars';

describe("the soldier's path", () => {
  it('rises through the ranks, rarely dies, and comes home to politics', () => {
    const rows: string[] = [];
    let deaths = 0, centurions = 0, out = 0;
    const personas: Persona[] = ['careerist', 'warlord', 'merchant', 'random'];
    for (let seed = 1; seed <= 16; seed++) {
      const persona = personas[seed % 4];
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'miles', seed: 9000 + seed });
      expect(s.player.soldier).toBeTruthy();
      const first = s.playerId;
      let maxRank = 0, leftAt = 0, fights = 0;
      for (let m = 0; m < 12 * 20 && !s.gameOver && player(s).id === first; m++) {
        fights += s.pending.filter((p) => p.eventId === 'soldier_fight').length;
        botMonth(s, persona);
        if (s.player.soldier) maxRank = Math.max(maxRank, s.player.soldier.rank);
        else if (!leftAt) leftAt = age(s, player(s));
      }
      const died = !player(s).alive || s.playerId !== first || !!s.gameOver;
      if (died) deaths++;
      if (maxRank >= 3) centurions++;
      if (leftAt) out++;
      rows.push(`${persona.padEnd(9)} seed ${seed}: ${SOLDIER_RANKS[maxRank].name.padEnd(12)} left at ${leftAt || '-'} fights≈${fights} decorations ${(s.player.decorations ?? []).join(',') || '-'} money ${Math.round(s.player.money)} ${died ? 'DIED' : ''}`);
    }
    console.log(rows.join('\n'));
    console.log({ deaths, centurions, out });
    expect(deaths).toBeLessThanOrEqual(4);
    expect(centurions).toBeGreaterThanOrEqual(4);
  }, 1_800_000); // six lives of ninety years: slow on a busy machine

  it('historical wars break out and run through their chapters', () => {
    const seen: Record<string, number> = {};
    const won: Record<string, number> = {};
    for (let seed = 1; seed <= 6; seed++) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 500 + seed });
      for (let m = 0; m < 12 * 90 && !s.gameOver; m++) {
        botMonth(s, 'careerist');
        for (const w of s.world.wars) if (w.hist) seen[w.hist] = Math.max(seen[w.hist] ?? 0, w.chapter ?? 0);
      }
      for (const def of HIST_WARS) if (s.sflags[`hw_${def.id}`] && s.sflags[`hw_${def.id}`] !== 'missed' && !s.world.wars.some((w) => w.hist === def.id)) won[def.id] = (won[def.id] ?? 0) + 1;
    }
    console.log({ seen, ended: won });
    expect(seen.numantia).toBeGreaterThanOrEqual(2);
    expect(Object.keys(seen).length).toBeGreaterThanOrEqual(3);
  }, 1_800_000); // six lives of ninety years: slow on a busy machine
});
