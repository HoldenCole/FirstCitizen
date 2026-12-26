// R823: the order that was not given is named after the turn and after a lost day; a debate opens even when they are with him already; and a
// man whose recorded death waits for Caesar's war lives until it.
import { describe, expect, it } from 'vitest';
import '../src/ui/conquest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/game';
import type { GameState } from '../src/engine/types';
import { plainOrders } from '../src/engine/conquest/augur';
import { chanceNow, newConquest, openFight } from '../src/engine/conquest/rules';
import { pack, unpack } from '../src/engine/conquest/save';
import { armiesOf, type Conquest, type Fight } from '../src/engine/conquest/state';
import { playField } from '../src/engine/conquest/tale';
import { MISSED, missOf, missOfDay, moreBy, sumOf, workOn } from '../src/engine/conquest/worth';
import { lockedMortality, seat } from '../src/engine/historyLock';
import { missedLine } from '../src/ui/readMark';

const begun = (i: number): Conquest => { const c = newConquest(i % 2 ? 'scipio' : 'hannibal', 0, 'even', i * 31 + 7), a = armiesOf(c, 0)[0]; c.fight = { at: a.at, from: a.at, kind: 'field', attack: false, mine: a.id, foe: armiesOf(c, 1)[0].id, p: 0.5, used: [], hisUsed: [] } as unknown as Fight; openFight(c); return c; };

describe('the order that was not given', () => {
  it('is named with what it would have done, agrees with the table, moves nothing, and is kept for the evening and in the save', () => {
    let named = 0;
    for (let i = 0; i < 4; i++) {
      const c = begun(i), f = c.fight!, x = f.a!; if (!x) continue;
      while (!x.over) {
        playField(f, c as unknown as GameState, x, plainOrders(x), () => chanceNow(c)); if (x.over) break; sumOf(f, true); const now = JSON.stringify(x), rng = c.rng; while (!workOn(f)) { /* a little at a time */ }
        expect(JSON.stringify(x)).toBe(now); expect(c.rng).toBe(rng); const m = missOf(f); if (!m) continue;
        named++; expect(m[2]).toBeGreaterThanOrEqual(MISSED); expect(moreBy(f, m[0], m[1])).toBe(m[2]); expect(f.rows!.l.find(([at]) => at === m[0])![3]).toBe(m[1]);
      }
      const t = missOfDay(f); if (!t) continue; expect(t.miss![2]).toBe(Math.max(...f.told!.map((q) => q.miss?.[2] ?? 0)));
      const line = missedLine(f, f)!; expect(line).toMatch(/^Turn \d+, .+: .+ would have done \+\d+\.$/); expect(line.split(' ').length).toBeLessThanOrEqual(14);
      const d = unpack(pack(c)); if (d?.fight) expect(d.fight.told!.map((q) => q.miss)).toEqual(f.told!.map((q) => q.miss));
    }
    expect(named).toBeGreaterThan(2);
  }, 120_000);
});

describe('the men of history', () => {
  it('Gabinius does not die before Caesar\'s war, which his death waits for', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed: 6, scenario: 'catiline' }), g = seat(s, 'Aulus|Gabinius|', -58)!; expect(g.nomen).toBe('Gabinius');
    for (const y of [-57, -54, -50]) { s.year = y; expect(lockedMortality(s, g), String(y)).toBe(0); }
  });
});
