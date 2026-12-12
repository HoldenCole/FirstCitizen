import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { botMonth } from '../src/sim/bots';
import { age, player } from '../src/engine/util';

describe('heir of a great house', () => {
  it('starts as the consul\'s son and inherits when his father dies', () => {
    let inherited = 0, consuls = 0;
    const rows: string[] = [];
    for (let seed = 1; seed <= 10; seed++) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'heir', seed: 300 + seed });
      const f = s.people[s.sflags.heirFather];
      expect(f?.alive).toBe(true);
      expect(s.magistrates.consul).toContain(f.id);
      expect(player(s).fatherId).toBe(f.id);
      let inhAt = 0, consulAt = 0, marriedAt = 0;
      for (let m = 0; m < 12 * 40 && !s.gameOver; m++) {
        botMonth(s, 'careerist');
        const pc = player(s);
        if (!inhAt && s.sflags.heirInherited) inhAt = age(s, pc);
        if (!marriedAt && pc.spouseId) marriedAt = age(s, pc);
        if (!consulAt && pc.offices.some((o) => o.office === 'consul')) consulAt = age(s, pc);
      }
      if (inhAt) inherited++;
      if (consulAt) consuls++;
      rows.push(`seed ${seed}: inherited at ${inhAt || '-'} married ${marriedAt || '-'} consul ${consulAt || '-'} money ${Math.round(s.player.money)}`);
    }
    console.log(rows.join('\n'));
    expect(inherited).toBeGreaterThanOrEqual(7);
  }, 300_000);
});
