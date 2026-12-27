// R836: what two price buyers met on 27 December.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { marketMonthly } from '../src/engine/commerce';
import { openWar } from '../src/engine/conquest/begin';
import { DECISION_WORDS } from '../src/data/periodWords';
import { ACTIONS } from '../src/engine/actions';
import { rivals } from '../src/engine/rivals';
import { LAWS } from '../src/data/laws';
import { SCENARIOS } from '../src/data/scenarios';
import { createNewGame } from '../src/engine/newgame';
import { sampleGame, SAMPLES } from '../src/engine/samples';
import { player } from '../src/engine/util';

describe('R836: the buyers of 27 December', () => {
  it('no news comes out of its season', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Volumnius', seed: 5, scenario: 'hannibal', background: 'nobilis' }), seen = new Set<string>();
    for (let i = 0; i < 30000; i++) {
      s.month = i % 12; for (const c of ['grain', 'wine', 'oil']) delete s.flags[`shockUntil_${c}`];
      const l: string[] = []; marketMonthly(s, l);
      for (const t of l) {
        if (/hard frost/.test(t)) { seen.add('frost'); expect([11, 0, 1, 2]).toContain(s.month); }
        if (/Hail/.test(t)) { seen.add('hail'); expect([4, 5, 6, 7]).toContain(s.month); }
        if (/Every grove/.test(t)) { seen.add('grove'); expect([9, 10, 11]).toContain(s.month); }
        expect(t).not.toContain('undefined');
      }
    }
    expect(seen.size).toBe(3);
  });

  it('whoever stands in a great scene has held what comes before it, and nobody held an office before he was grown', () => {
    for (const { id } of SAMPLES.filter((x) => x.id !== 'ranks' && x.id !== 'circus' && x.id !== 'sea')) {
      const s = sampleGame(id, 7); expect(s, id).toBeTruthy();
      expect(player(s!).offices.some((o) => o.office === 'quaestor'), id).toBe(true);
      for (const p of Object.values(s!.people)) for (const o of p.offices) { expect(o.year, `${id} ${p.nomen}`).toBeLessThanOrEqual(s!.year); expect(o.year - p.birthYear, `${id} ${p.nomen} ${o.office}`).toBeGreaterThan(15); }
    }
  });

  it('no start has a tribune of eleven, or an office that is still to come', () => {
    for (const { id } of SCENARIOS) for (const seed of [3, 17, 51]) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Volumnius', seed, scenario: id, background: 'nobilis' });
      for (const p of Object.values(s.people)) for (const o of p.offices) { expect(o.year, `${id} ${p.nomen} ${o.office}`).toBeLessThanOrEqual(s.year); expect(o.year - p.birthYear, `${id} ${p.nomen} ${o.office}`).toBeGreaterThan(14); }
    }
  });

  it('a plan that has not moved cannot be spoiled', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Volumnius', seed: 5, scenario: 'gracchi', background: 'nobilis' }), a = ACTIONS.find((x) => x.id === 'counter_rival')!;
    s.rivals = [{ famId: Object.values(s.families).find((f) => !f.isPlayer)!.id, plan: 'coalition', progress: 0, since: 0, memory: [], tags: [] }]; const l = rivals(s);
    s.player.influence = 50; expect(l.length).toBeGreaterThan(0);
    for (const r of l) r.progress = 0; expect(a.blocked!(s)).toMatch(/far enough/);
    l[0].progress = 30; expect(a.blocked!(s)).toBeNull(); expect(a.arg!.options(s)).toHaveLength(1);
  });

  it('a law of his own has nobody else\'s name on it, and before Pollio a man read to his friends', () => {
    for (const id of ['lex_aqua', 'lex_viae', 'lex_agraria', 'lex_claudia', 'lex_frumentaria', 'lex_coloniae']) expect(LAWS[id].name).not.toMatch(/Claudia|Clodia|Sempronia|Flaminia/);
    expect(DECISION_WORDS.recitatio.hannibalic!.name).toBe('Read to Your Friends');
  });

  it('Syracuse does not begin Hannibal\'s war on the side of Carthage', () => {
    let rome = 0;
    for (let k = 1; k <= 60; k++) { const l = openWar('hannibal', (k % 2) as 0 | 1, 'even', k * 31).lean?.syracusae; expect(l).not.toBe(1); if (l === 0) rome++; }
    expect(rome).toBeGreaterThan(10);
  });
});
