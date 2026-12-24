import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { openWar as begin } from '../src/engine/conquest/begin';
import { foretell, handOver, hisStep } from '../src/engine/conquest/foe';
import { canGo, march, settleFight } from '../src/engine/conquest/rules';
import { before, canRegret, regret } from '../src/engine/conquest/regret';
import { sees } from '../src/engine/conquest/sight';
import { armiesOf, type Conquest } from '../src/engine/conquest/state';
import { WARS } from '../src/data/conquest';

/** every march that is offered in many wars, tried on a copy */
const marches = (f: (c: Conquest, r: ReturnType<typeof canRegret>, way: string, was: string, to: string) => void): number => {
  let n = 0;
  for (const w of WARS) for (const me of [0, 1] as const) for (const lvl of ['even', 'hard'] as const) {
    const c = begin(w.id, me, lvl, 77); foretell(c);
    for (let t = 0; t < 5 && c.phase !== 'over'; t++) {
      for (const a of armiesOf(c, c.me)) for (const g of canGo(c, a)) { const x: Conquest = JSON.parse(JSON.stringify(c)), b = x.armies.find((q) => q.id === a.id)!, was = JSON.stringify(x), r = before(x, b, g.to), k = x.news.length; march(x, b, g.to); f(x, canRegret(x, r, x.news.length !== k), g.way, was, g.to); n++; }
      const m = armiesOf(c, c.me)[0], g = m && canGo(c, m).find((q) => q.way === 'move' || q.way === 'take'); if (g) march(c, m, g.to); while (c.fight) settleFight(c);
      handOver(c); for (let i = 0; i < 30 && c.phase === 'his'; i++) { hisStep(c); while (c.fight) settleFight(c); }
    }
  }
  return n;
};
describe('R761: a march is taken back', () => {
  it('only over ground of your own, and everything is as it was', () => {
    let yes = 0; const n = marches((c, r, way, was, to) => { if (!r) return; yes++; expect(way).toBe('move'); expect(c.fight).toBeUndefined(); expect(c.armies.find((a) => a.id === r.id)!.at).toBe(to); const same = c; regret(c, r); expect(c).toBe(same); expect(JSON.stringify(c)).toBe(was); });
    expect(n).toBeGreaterThan(200); expect(yes).toBeGreaterThan(30);
  });
  it('not where it showed something, met somebody, or the dice were thrown', () => {
    marches((c, r, _way, was) => { if (!r) return; const o: Conquest = JSON.parse(was); expect(c.rng).toBe(o.rng); for (const k of Object.keys(c.towns)) if (sees(c, k)) expect(sees(o, k), k).toBe(true); });
    const c = begin('hannibal', 0, 'even', 5); foretell(c); const a = armiesOf(c, 0).find((x) => canGo(c, x).some((g) => g.way === 'move')); if (!a) return;
    const to = canGo(c, a).find((g) => g.way === 'move')!.to, r = before(c, a, to); march(c, a, to); expect(canRegret(c, r, true)).toBeUndefined(); c.rng++; expect(canRegret(c, r, false)).toBeUndefined();
  });
});
