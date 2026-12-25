// R778: what he did himself in the front rank is told in the evening, and a day that was settled and lost has two reasons.
import { describe, expect, it } from 'vitest';
import '../src/ui/conquest';
import { WARS } from '../src/data/conquest';
import '../src/engine/conquest/modules';
import { byHand, canJoin, join, leaveRank, quitRank } from '../src/engine/conquest/rank';
import { newConquest, openFight, settleFight, march, canGo } from '../src/engine/conquest/rules';
import { pack, unpack } from '../src/engine/conquest/save';
import { armiesOf, armyAt, other, type Conquest, type Fight } from '../src/engine/conquest/state';
import { whyFight } from '../src/engine/conquest/why';
import { alsoLost, whyLost } from '../src/ui/conquestAsk';

/** a battle on the road, begun */
function field(k: number, war: (typeof WARS)[number]['id'] = 'hannibal'): { c: Conquest; f: Fight } | undefined {
  const c = newConquest(war, 0, 'even', k); c.phase = 'mine'; const a = armiesOf(c, 0)[0], to = canGo(c, a).find((x) => x.way !== 'sea')?.to, he = armiesOf(c, other(0))[0]; if (!to || !he) return undefined;
  if (!armyAt(c, to)) he.at = to; march(c, a, to); return c.fight?.kind === 'field' ? { c, f: c.fight } : undefined;
}
describe('by his own hand', () => {
  it('is kept over two spells of it, is in the save, and is not said of one who only stood there', () => {
    let seen = 0; for (let k = 1; k < 30; k++) { const x = field(k); if (!x) continue; const { c, f } = x; openFight(c); const at = [0, 1, 2, 3, 4].find((i) => canJoin(c, f, i)); if (at === undefined) continue;
      join(c, f, at); f.o!.over = 'held'; leaveRank(c, f); expect(byHand(f)).toBeUndefined(); if (f.a!.over) continue; delete f.a!.busy; if (!canJoin(c, f, at)) continue;
      join(c, f, at); Object.assign(f.o!, { kills: 2, line: 5, over: 'broke' }); f.o!.rival = { k: 'captain', on: 1, down: true }; leaveRank(c, f); expect(byHand(f)).toBe('2 men, their captain, their line broken');
      expect(unpack(pack(c))?.fight?.hand).toEqual(f.hand); seen++; }
    expect(seen).toBeGreaterThan(3);
  });
  it('does not call a line broken by him that ran with all the others, and counts him who leaves the rest to the staff', () => {
    for (let k = 1; k < 30; k++) { const x = field(k); if (!x) continue; const { c, f } = x; openFight(c); const at = [0, 1, 2, 3, 4].find((i) => canJoin(c, f, i)); if (at === undefined) continue; join(c, f, at); Object.assign(f.o!, { kills: 1, line: 0, over: 'broke', standard: 'mine' }); quitRank(c, f); expect(byHand(f)).toBe('1 man, the standard saved'); return; }
    throw new Error('no battle to try it in');
  });
});
describe('a day that was settled and lost', () => {
  it('has a first reason and a second, in a dozen words each, and never the same one twice', () => {
    let two = 0, n = 0; for (const w of WARS) for (let k = 1; k < 9; k++) { const x = field(k, w.id); if (!x) continue; const { c, f } = x, y = whyFight(c, f), a = whyLost(y, f.p), b = alsoLost(y, f.p); n++; expect(settleFight(c, 0)?.won).toBe(false); if (!b) continue; two++; const [s1, s2] = [a, b].map((t) => t.split(' ').length); expect(s1).toBeLessThanOrEqual(12); expect(s2).toBeLessThanOrEqual(12);
      const first = a.match(/against you: (?:their )?(.*)\./)?.[1], next = b.match(/Next came (?:their )?(.*?)\./)?.[1]; if (first && next) expect(next).not.toBe(first); }
    expect(n).toBeGreaterThan(20); expect(two / n).toBeGreaterThan(0.5);
  });
});
