import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { botMonth } from '../src/sim/bots';
import { figuresFor } from '../src/data/contemporaries';
import { contemporaries } from '../src/engine/contemporaries';
import { rumours } from '../src/engine/rumours';
import { SCENARIOS } from '../src/data/scenarios';
import { shortName } from '../src/engine/util';

describe('men of the age', () => {
  it('seats the famous men of every start date', () => {
    for (const sc of SCENARIOS) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'novus', seed: 5, scenario: sc.id });
      const men = contemporaries(s);
      expect(men.length).toBeGreaterThan(0);
      expect(men.length).toBeLessThanOrEqual(figuresFor(sc.id).length + (s.princepsId && s.people[s.princepsId].hist ? 1 : 0)); // a Princeps seated by the scenario may be a famous man too
      const cons = (s.magistrates.consul ?? []).map((id) => shortName(s.people[id]));
      console.log(sc.id, '| consuls:', cons.join(', '), '| men:', men.length, '|', rumours(s)[0]);
      expect(cons.length).toBe(2);
    }
    const h = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'novus', seed: 5, scenario: 'hannibal' });
    expect((h.magistrates.consul ?? []).map((id) => h.people[id].hist).sort()).toEqual(['longus', 'scipio_p']);
  });

  it('history mostly happens, but not always', () => {
    let fates = 0, kept = 0, deaths = 0, onTime = 0;
    for (const scen of ['hannibal', 'gracchi', 'social', 'catiline']) {
      for (let seed = 1; seed <= 4; seed++) {
        const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed: 300 + seed, scenario: scen });
        for (let m = 0; m < 12 * 30 && !s.gameOver; m++) botMonth(s, 'careerist');
        for (const f of figuresFor(scen)) {
          const p = Object.values(s.people).find((x) => x.hist === f.key);
          if (!p) continue;
          for (const [o, y] of f.fate ?? []) {
            if (o === 'dictator' || y > s.year) continue;
            fates++;
            if (p.offices.some((r) => r.office === o && r.year === y)) kept++;
          }
          if (f.dies !== undefined && f.dies <= s.year) { deaths++; if (p.deathYear === f.dies) onTime++; }
        }
      }
    }
    console.log(`fated offices won on time: ${kept}/${fates}; deaths in the historical year: ${onTime}/${deaths}`);
    expect(kept / fates).toBeGreaterThan(0.35);
    expect(kept).toBeLessThan(fates);
    expect(onTime / deaths).toBeGreaterThan(0.4);
  }, 400_000);
});

describe('the emergency magistracies', () => {
  it('names dictators in desperate wars, and holds interregna', () => {
    let named = 0, fabius = 0, interreg = 0;
    const who: string[] = [];
    for (let seed = 1; seed <= 6; seed++) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed: 900 + seed, scenario: 'hannibal' });
      for (let m = 0; m < 12 * 25 && !s.gameOver; m++) {
        if (s.pending.some((e) => e.eventId === 'interregnum')) interreg++;
        botMonth(s, 'careerist');
      }
      for (const p of Object.values(s.people)) for (const o of p.offices) if (o.office === 'dictator') { named++; who.push(`${shortName(p)} ${o.year}`); if (p.hist === 'fabius') fabius++; }
    }
    console.log(`dictators: ${named} (${who.join(', ')}); Fabius ${fabius}; interregnum months ${interreg}`);
    expect(named).toBeGreaterThan(0);
  }, 400_000);
});
