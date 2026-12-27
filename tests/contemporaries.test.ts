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

  /** offices and deaths of the famous men in bot games of thirty years; `drift`: history has left its rails from the first day */
  const tally = (drift: boolean) => {
    let fates = 0, kept = 0, deaths = 0, onTime = 0, left = 0;
    for (const scen of ['hannibal', 'gracchi', 'social', 'catiline']) {
      for (let seed = 1; seed <= 4; seed++) {
        const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed: 300 + seed, scenario: scen });
        if (drift) s.flags.fasti_drift = 1;
        let until = 9999; // a life that changes history itself (it beats Caesar in the field) is off the rails from that year
        for (let m = 0; m < 12 * 30 && !s.gameOver; m++) { botMonth(s, 'careerist'); if (!drift && until === 9999 && s.flags.fasti_drift) { until = s.year; left++; } }
        for (const f of figuresFor(scen)) {
          const p = Object.values(s.people).find((x) => x.hist === f.key);
          if (!p) continue;
          for (const [o, y] of f.fate ?? []) {
            if (o === 'dictator' || y > s.year || y >= until) continue;
            fates++;
            if (p.offices.some((r) => r.office === o && r.year === y)) kept++;
          }
          if (f.dies !== undefined && f.dies <= s.year && f.dies < until) { deaths++; if (p.deathYear === f.dies) onTime++; }
        }
      }
    }
    console.log(`${drift ? 'off' : 'on'} the rails: fated offices won on time: ${kept}/${fates}; deaths in the historical year: ${onTime}/${deaths}`);
    return { fates, kept, deaths, onTime, left };
  };
  it('history mostly happens, but not always', () => {
    const { fates, kept, deaths, onTime } = tally(true);
    expect(kept / fates).toBeGreaterThan(0.35);
    expect(kept).toBeLessThan(fates);
    expect(onTime / deaths).toBeGreaterThan(0.4);
  }, 1_200_000);
  it('on its rails history happens (R541)', () => {
    const { fates, kept, deaths, onTime, left } = tally(false);
    expect(left).toBeLessThan(8); // and most lives leave it on them
    expect(kept / fates).toBeGreaterThan(0.9);
    expect(onTime / deaths).toBeGreaterThan(0.85);
  }, 1_200_000);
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
  }, 1_200_000);
});
