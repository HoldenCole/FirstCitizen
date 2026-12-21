import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { botMonth, type Persona } from '../src/sim/bots';
import { player, rankOf } from '../src/engine/util';
import { SCENARIOS } from '../src/data/scenarios';
import { isCitizen } from '../src/engine/citizenState';
import { HIST_BY_ID } from '../src/data/histwars';
import { outbreak } from '../src/engine/histwars';

describe('start dates', () => {
  it('every scenario starts cleanly and runs for 30 years', () => {
    const rows: string[] = [];
    for (const sc of SCENARIOS) {
      for (const bg of sc.backgrounds) {
        const persona: Persona = bg === 'miles' || bg === 'socius' || bg === 'provincial' ? 'warlord' : 'careerist';
        const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: bg, seed: 4242, scenario: sc.id });
        expect(s.year).toBe(sc.year);
        expect(s.era).toBe(sc.era);
        if (sc.npcPrinceps) expect(s.princepsId && s.people[s.princepsId].alive).toBeTruthy();
        let maxRank = 0;
        const wars = new Set<string>();
        for (let m = 0; m < 12 * 30 && !s.gameOver; m++) {
          botMonth(s, persona);
          maxRank = Math.max(maxRank, rankOf(s, player(s)));
          for (const w of s.world.wars) if (w.hist) wars.add(w.hist);
        }
        rows.push(`${sc.id.padEnd(9)} ${bg.padEnd(10)} → ${s.year} ${s.era.padEnd(10)} rank ${maxRank} citizen ${isCitizen(s) ? 'yes' : 'NO'} wars ${[...wars].join(',') || '-'} stab ${Math.round(s.world.stability)}`);
      }
    }
    console.log(rows.join('\n'));
  }, 1_800_000);

  it('the great war of each start date is already burning', () => {
    for (const [id, hw] of [['hannibal', 'hannibal'], ['gracchi', 'numantia']]) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'miles', seed: 7, scenario: id });
      expect(s.world.wars.some((w) => w.hist === hw)).toBe(true);
      expect(s.player.soldier?.province).toBe(s.world.wars.find((w) => w.hist === hw)!.province);
    }
  });

  // R526: the 91 BC start opens in January, before Drusus is stabbed; the allies rise that autumn (Appian, Civil Wars
  // 1.36-39), as the start's own tagline says ("Italy is about to go to war with Rome"). The war is not burning yet, and
  // the recruit is levied in Italy, where it will break out.
  it('the 91 BC start opens before the Social War, with the recruit in Italy where it will come', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'miles', seed: 7, scenario: 'social' });
    expect(s.month).toBe(0);
    expect(s.world.wars.some((w) => w.hist === 'social')).toBe(false);
    expect(s.player.soldier?.province).toBe(HIST_BY_ID.social.province);
    expect(outbreak(HIST_BY_ID.social)).toEqual({ year: -91, month: 9 });
  });
});
