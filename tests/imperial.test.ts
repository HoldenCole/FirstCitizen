import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { botMonth, type Persona } from '../src/sim/bots';
import { age, player } from '../src/engine/util';
import { POST_BY_ID } from '../src/engine/imperial';
import type { Background } from '../src/engine/types';

describe('the imperial career', () => {
  it('senators and knights climb by appointment under Trajan', () => {
    const rows: string[] = [];
    let anyPost = 0;
    const bgs: Background[] = ['nobilis', 'novus', 'patrician', 'heir', 'miles', 'provincial'];
    for (let seed = 1; seed <= 12; seed++) {
      const bg = bgs[seed % bgs.length];
      const persona: Persona = seed % 2 ? 'careerist' : 'warlord';
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: bg, seed: 800 + seed, scenario: 'trajan' });
      const first = s.playerId;
      const seen: string[] = [];
      for (let m = 0; m < 12 * 35 && !s.gameOver && s.playerId === first; m++) {
        botMonth(s, persona);
        if (s.player.post && !seen.includes(s.player.post.id)) seen.push(s.player.post.id);
      }
      if (seen.length) anyPost++;
      rows.push(`${bg.padEnd(10)} ${persona.padEnd(9)} age ${age(s, player(s))}: ${seen.map((id) => POST_BY_ID[id].name).join(' → ') || '-'} | consul ${player(s).offices.some((o) => o.office === 'consul') ? 'yes' : 'no'} | money ${Math.round(s.player.money)}`);
    }
    console.log(rows.join('\n'));
    expect(anyPost).toBeGreaterThanOrEqual(6);
  }, 400_000);

  it('Nero falls to a pretender in AD 68', () => {
    let wars = 0;
    for (let seed = 1; seed <= 4; seed++) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 50 + seed, scenario: 'nero' });
      const nero = s.princepsId!;
      expect(s.people[nero].praenomen).toBe('Nero');
      for (let m = 0; m < 30 && !s.gameOver; m++) { botMonth(s, 'careerist'); if (s.era === 'civil_war') wars++; }
      expect(s.era === 'principate' || s.era === 'civil_war').toBe(true);
    }
    expect(wars).toBeGreaterThan(0);
  });
});
