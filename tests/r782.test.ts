// A turn that was well read and went ill all the same (R782): the page says which places had no order and needed one, or that they were the stronger.
import { expect, it } from 'vitest';
import '../src/ui/conquest';
import { chanceNow, newConquest, openFight } from '../src/engine/conquest/rules';
import { soundOrders } from '../src/engine/consulta';
import { playField, readsNow, rowsNow } from '../src/engine/conquest/tale';
import { armiesOf, type Fight } from '../src/engine/conquest/state';
import type { GameState } from '../src/engine/types';
import { butLine, readsLine } from '../src/ui/readMark';

const NAMES = ['Horse', 'Left', 'Middle', 'Right', 'Horse on the right'];
it('says where an order was wanting, and never praises alone a turn that cost much', () => {
  let turns = 0, well = 0, bare = 0, stronger = 0; const seen = new Set<string>();
  for (let i = 0; i < 60; i++) {
    const c = newConquest(i % 2 ? 'scipio' : 'hannibal', 0, 'even', i * 31 + 7), a = armiesOf(c, 0)[0]; c.fight = { at: a.at, from: a.at, kind: 'field', attack: false, mine: a.id, foe: armiesOf(c, 1)[0].id, p: 0.5, used: [], hisUsed: [] } as unknown as Fight; openFight(c); const f = c.fight!, x = f.a!, s = c as unknown as GameState;
    while (!x.over) {
      const was = chanceNow(c), given = soundOrders(x); playField(f, s, x, given, () => chanceNow(c)); if (x.over) break; turns++;
      const r = readsNow(f, x), w = rowsNow(f, x), b = butLine(r, w, NAMES), fell = Math.round(was * 100) - Math.round(chanceNow(c) * 100) >= 5, all = !!r?.length && r.every(([, ok]) => ok);
      expect(!!w?.fell).toBe(fell && !!w); expect(!!b, readsLine(r)).toBe(fell && all && !!w); if (!b) continue;
      well++; seen.add(b[0]); const text = b.join(' '); expect(b[0].split(' ').length).toBeLessThanOrEqual(12); expect(text).not.toMatch(/undefined|NaN/);
      if (b[1] === undefined) stronger++; else { bare++; for (const [at, , mine, better] of w!.l) if (b[1] !== 'most of the line' && b[1].split(', ').includes(NAMES[at])) { expect(mine).toBe(''); expect(better).not.toBe(''); expect(given.some((o) => o.lane === at)).toBe(false); } }
    }
  }
  if (process.env.SHOW) console.log({ turns, well, bare, stronger }); expect(bare).toBeGreaterThan(5); expect(seen.size).toBe(2);
}, 120_000);
