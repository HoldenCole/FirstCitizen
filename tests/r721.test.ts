import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { sayings, utter } from '../src/engine/turba';
import { plead, strokes } from '../src/engine/causa';
import { step, ways } from '../src/engine/curiaFloor';
import { battleKind, beginPugna, foregone } from '../src/engine/pugna';
import { plotNow, quickOdds, waysNow } from '../src/engine/machinae';
import { before, lapWith } from '../src/engine/quadrigae';
import { callNext, dayChance, strike } from '../src/engine/comitia';
import { SAMPLES, sampleGame } from '../src/engine/samples';
import { consulship } from '../src/engine/fasti';

describe('R721: a scene by itself, from the title', () => {
  it('stands under its own year\'s consuls, among men of a likely age', () => {
    for (const [id, names] of [['siege', /Octavius.*Cinna|Cinna.*Octavius/], ['wall', /Pompe/], ['sea', /Caesar and M. Valerius Messalla/]] as const) for (let k = 0; k < 6; k++) {
      const s = sampleGame(id, 77 + k * 7919)!;
      expect(consulship(s, true), id).toMatch(names);
      expect(Math.max(...Object.values(s.people).filter((p) => p.alive).map((p) => s.year - p.birthYear)), id).toBeLessThan(90);
    }
  });
  for (const x of SAMPLES) it(`${x.name} begins at once, evenly enough, for any luck`, () => {
    for (let seed = 1; seed <= 12; seed++) {
      const s = sampleGame(x.id, seed * 7919);
      if (x.id === 'acies' || x.id === 'ranks') { expect(battleKind(s!)).toBe(x.id === 'acies' ? 'legions' : 'ranks'); expect(foregone(s!)).toBe(false); expect(beginPugna(s!)).toBeTruthy(); continue; }
      if (x.id === 'siege' || x.id === 'wall') { expect(battleKind(s!)).toBe('siege'); expect(foregone(s!)).toBe(false); expect(beginPugna(s!)!.b!.plan.length).toBe(2); continue; } // R732
      if (x.id === 'sea') { expect(battleKind(s!)).toBe('sea'); { const n = beginPugna(s!)!.n!; expect(n.plan.length).toBeGreaterThan(0); expect(n.plan.length).toBeLessThanOrEqual(2); expect(n.mind).toBeTruthy(); } continue; } // R732; R743: now and then they mean to do one thing only
      if (x.id === 'circus') { const d = s!.circus!.day!; expect(d.phase).toBe('before'); expect(Math.max(...d.odds)).toBeLessThan(0.8); expect(before(s!, 'sit', 0)).toBe(true); expect(lapWith(s!, { k: 'watch', t: 0 })).toBe(true); continue; }
      if (x.id === 'plot') { const m = plotNow(s!)!; expect(m.step).toBe(0); expect(waysNow(s!, m).length).toBeGreaterThanOrEqual(3); expect(quickOdds(s!, m)).toBeLessThan(0.8); continue; }
      if (x.id === 'poll') { const c = dayChance(s!); expect(c).toBeGreaterThan(0.15); expect(c).toBeLessThan(0.9); expect(strike(s!, 'word')).toBe(true); expect(callNext(s!)).toBe(true); continue; } // the election (R722)
      expect(s?.oratio?.k).toBe(x.id);
      expect(s!.oratio!.turn).toBeLessThanOrEqual(1);
      if (x.id === 'court') { expect(plead(s!, strokes(s!, s!.oratio!)[0])).toBe(true); continue; } // proofs (R730)
      if (x.id === 'curia') { expect(step(s!, ways(s!, s!.oratio!)[0])).toBe(true); continue; } // the floor of the House (R730)
      expect(utter(s!, sayings(s!.oratio!)[0])).toBe(true); // the crowd (R730)
    }
  }, 120000);
});
