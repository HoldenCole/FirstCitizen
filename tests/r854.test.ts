// R854: what the buyers of price check 23 stumbled over.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { TABLE } from '../src/data/talk';
import { byHand } from '../src/engine/quies';
import { createNewGame } from '../src/engine/newgame';
import { chiefPriestOf } from '../src/engine/historyLock';
import { projectedWinChance, whyBehind } from '../src/engine/elections';
import { ventureBlocked } from '../src/engine/commerce';
import { offered } from '../src/engine/propositumState';
import { scheduleMotion } from '../src/engine/senate';
import { LAWS } from '../src/data/laws';
import { readResult } from '../src/ui/facts';
import { player } from '../src/engine/util';

const life = (o: object = {}) => createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'plebs', seed: 9, scenario: 'gracchi', startAge: 30, ...o } as never);
const names = { wife: 'Cornelia', steward: 'Philo', guest: 'L. Piso', other: 'Q. Fabius' };

describe('a dinner told in short still says what it is about', () => {
  const said: Record<string, RegExp> = { w_maid: /spills sauce/, w_her: /look for in a wife/, w_brother: /post/, s_wine: /Falernian/, s_free: /Philo, your slave.*own price/s, c_boar: /boar is raw/, g_flute: /Q\. Fabius has hold of her wrist/, f_couch: /wine in this jug/, h_son: /ashamed of him/, ht_glove: /one hand left/, et_name: /not safe to have known/, tt_knock: /street door/, ct_grace: /praying/, ct_eunuch: /from the court/ };
  it.each(Object.entries(said))('%s', (id, re) => {
    const t = (TABLE as { id: string; open: (n: typeof names) => string }[]).find((x) => x.id === id)!, short = byHand('convivium', t.open(names));
    expect(short, id).toMatch(re); expect(short, id).not.toMatch(/\$\d|undefined/); expect(short!.split(/\s+/).length, id).toBeLessThanOrEqual(50);
    expect((short!.match(/"/g) ?? []).length % 2, id).toBe(0);
  });
});

describe('dates and offices', () => {
  it('Caesar is not chief priest before the election of 63 BC', () => {
    const s = life({ scenario: 'catiline' }); expect(s.year).toBe(-63);
    expect(s.magistrates.pontifex_maximus?.map((id) => s.people[id].cognomen)).toEqual(['Metellus Pius']);
    s.month = 8; expect(chiefPriestOf(s)?.cognomen).toBe('Caesar');
  });
  it('no British tin in the first year of the war with Hannibal', () => {
    const s = life({ scenario: 'hannibal' }); s.player.money = 1e6; s.month = 5;
    expect(s.year).toBe(-218); expect(ventureBlocked(s, 'tin_britain')).toMatch(/war with Carthage/);
  });
  it('a senator is not asked whether he would like to be the first of his people in the Senate', () => {
    for (let seed = 1; seed < 12; seed++) { const s = life({ background: 'novus', seed }); player(s).senator = true; expect(offered(s)).not.toContain('first'); }
  });
});

it('a poor chance at an office comes with its reason', () => {
  let n = 0;
  for (let seed = 1; seed < 8; seed++) {
    const s = life({ seed }); player(s).dignitas = 0; if (projectedWinChance(s, 'praetor') >= 0.2) continue;
    const y = whyBehind(s, 'praetor'); expect(y).toMatch(/^The last seat would go to .+: strength \d+, and yours is −?-?\d+/); expect(y).toMatch(/furthest behind in/); n++;
  }
  expect(n).toBeGreaterThan(0);
});

it('what could not move is not told after a joke', () => {
  expect(readResult('He laughs until he has to sit down. Dignitas can fall no lower.').prose).toBe('He laughs until he has to sit down.');
  expect(readResult('Your health is good. +2 Popularity').facts.length).toBe(1);
});

it('a law thrown out is not brought back by another man within the year', () => {
  const again = (when: number | undefined): number => {
    let n = 0;
    for (let seed = 1; seed <= 500; seed++) {
      const s = life({ seed: 1 + (seed % 5) }); s.rng = (s.rng + seed * 7919) >>> 0; s.senate.motion = undefined; s.senate.history = [];
      if (when !== undefined) for (const l of Object.values(LAWS)) s.senate.history.push({ title: `${l.name} — ${l.short}`, passed: false, year: s.year, month: s.month - when, votes: [1, 9] });
      scheduleMotion(s); if ((s.senate.motion as { kind?: string } | undefined)?.kind === 'law') n++;
    }
    return n;
  };
  expect(again(undefined)).toBeGreaterThan(5); expect(again(1)).toBe(0); expect(again(14)).toBeGreaterThan(5);
});
