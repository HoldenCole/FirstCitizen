// Conquest with the siege and the sea battle in it (R731 and R732): each begins from the chance that the map showed, is
// played to its end, and gives the war back what is left of both sides.
import { expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { WARS } from '../src/data/conquest';
import { MODULES } from '../src/engine/conquest/seam';
import { canGo, canStorm, chanceNow, closeFight, march, newConquest, openFight, storm } from '../src/engine/conquest/rules';
import { armiesOf, dice, other } from '../src/engine/conquest/state';

it('the walls and the sea are fought in their own way, from the odds that were shown', () => {
  const seen = { siege: 0, sea: 0 }, won = { siege: 0, sea: 0 };
  for (const w of WARS) for (const me of [0, 1] as const) for (let k = 1; k < 16; k++) {
    const c = newConquest(w.id, me, 'even', k); c.ships[me] = k % 2 ? 1 : 4; c.ships[other(me)] = 3;
    for (const a of [...armiesOf(c, me)]) {
      const g = canGo(c, a).find((x) => x.way === 'sit' || x.way === 'sea'); if (!g || c.phase !== 'mine') continue;
      march(c, a, g.to); if (!c.fight) { delete a.camped; a.steps = 1; if (!canStorm(c, a)) continue; storm(c, a); }
      const f = c.fight; if (!f || f.kind === 'field') { if (f) return; continue; }
      openFight(c); expect(f.a).toBeUndefined(); expect(chanceNow(c)).toBeCloseTo(Math.min(0.98, Math.max(0.02, f.p)), 1); const m = MODULES[f.kind]!; m.playOut(dice(c), f.x); expect(m.over(f.x)).toBeTruthy(); JSON.parse(JSON.stringify(c));
      const kind = f.kind, r = closeFight(c)!; expect(r.kind).toBe(kind); expect(c.fight).not.toBe(f); expect(r.men).toBeGreaterThanOrEqual(0); expect(r.men).toBeLessThanOrEqual(1); seen[kind]++; if (r.won) won[kind]++;
    }
  }
  expect(seen.siege).toBeGreaterThan(20); expect(seen.sea).toBeGreaterThan(5); expect(won.siege).toBeGreaterThan(5);
});
