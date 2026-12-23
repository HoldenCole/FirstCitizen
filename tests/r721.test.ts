import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { act, open } from '../src/engine/oratio';
import { plead, strokes } from '../src/engine/causa';
import { step, ways } from '../src/engine/curiaFloor';
import { battleKind, beginPugna, foregone } from '../src/engine/pugna';
import { before, lapWith } from '../src/engine/quadrigae';
import { callNext, dayChance, strike } from '../src/engine/comitia';
import { SAMPLES, sampleGame } from '../src/engine/samples';

describe('R721: a scene by itself, from the title', () => {
  for (const x of SAMPLES) it(`${x.name} begins at once, evenly enough, for any luck`, () => {
    for (let seed = 1; seed <= 12; seed++) {
      const s = sampleGame(x.id, seed * 7919);
      if (x.id === 'acies' || x.id === 'ranks') { expect(battleKind(s!)).toBe(x.id === 'acies' ? 'legions' : 'ranks'); expect(foregone(s!)).toBe(false); expect(beginPugna(s!)).toBeTruthy(); continue; }
      if (x.id === 'circus') { const d = s!.circus!.day!; expect(d.phase).toBe('before'); expect(Math.max(...d.odds)).toBeLessThan(0.8); expect(before(s!, 'sit', 0)).toBe(true); expect(lapWith(s!, { k: 'watch', t: 0 })).toBe(true); continue; }
      if (x.id === 'poll') { const c = dayChance(s!); expect(c).toBeGreaterThan(0.15); expect(c).toBeLessThan(0.9); expect(strike(s!, 'word')).toBe(true); expect(callNext(s!)).toBe(true); continue; } // the election (R722)
      expect(s?.oratio?.k).toBe(x.id);
      expect(s!.oratio!.turn).toBeLessThanOrEqual(1);
      if (x.id === 'court') { expect(plead(s!, strokes(s!, s!.oratio!)[0])).toBe(true); continue; } // proofs (R730)
      if (x.id === 'curia') { expect(step(s!, ways(s!, s!.oratio!)[0])).toBe(true); continue; } // the floor of the House (R730)
      const m = open(s!, s!.oratio!)[0];
      expect(act(s!, m.k, m.at)).toBe(true);
    }
  }, 120000);
});
