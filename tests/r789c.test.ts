// R789: whoever opens Conquest for the first time stands before one battle, with the wars a press away; and nobody else does.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/ui/conquest';
import { ordersFor, OWN_SENSE, takeTurn, type Acies, type Order } from '../src/engine/acies';
import { plainOrders } from '../src/engine/conquest/augur';
import { sane } from '../src/engine/conquest/factumWard';
import { chanceNow, newConquest, openFight } from '../src/engine/conquest/rules';
import { armiesOf } from '../src/engine/conquest/state';
import { playField } from '../src/engine/conquest/tale';
import { sumOf } from '../src/engine/conquest/worth';
import { FIRST, warOf } from '../src/data/conquest';
import type { GameState } from '../src/engine/types';
import { battleOf, FIRST_DAY } from '../src/data/conquest/battles';

const page = readFileSync('src/ui/conquest.tsx', 'utf8'), battles = readFileSync('src/ui/conquestBattles.tsx', 'utf8');
describe('the first door of Conquest', () => {
  it('is Cannae for him who has fought nothing, won nothing and keeps no war', () => {
    expect(FIRST_DAY.id).toBe('cannae');
    expect(page).toMatch(/!fought\(\) && !laurels\(\)\.length && !keptWar\(\) \? \{ id: FIRST_DAY\.id, fresh: true \}/);
  });
  it('has the wars beside it, on a phone as well, and after the battle', () => {
    expect(battles).toContain("fresh ? 'The wars'"); expect(battles).toContain('Now a whole war');
    expect(readFileSync('src/ui/conquestBattles.css', 'utf8')).toContain('.pb-war:not(.pb-new)');
  });
  it('tells how it was won, and that only: never what the enemy will do', () => {
    const w = battleOf(FIRST_DAY.id)!, h = w.hosts[w.winner];
    expect(h.did).toMatch(/Gauls give way/); expect(h.did).not.toMatch(/Varro|will /);
  });
});
describe('a war out of a file', () => {
  it('is opened with a true account of its battle, and not with a broken one', () => {
    const c = newConquest('hannibal', 0, 'even', 7), a = armiesOf(c, 0)[0], w = warOf('hannibal'); c.fight = { at: a.at, from: a.at, kind: 'field', attack: false, mine: a.id, foe: armiesOf(c, 1)[0].id, p: 0.5, used: [], hisUsed: [] }; openFight(c);
    const f = c.fight!, x = f.a as Acies; while (!x.over) { playField(f, c as unknown as GameState, x, plainOrders(x), () => chanceNow(c)); sumOf(f, true); }
    const copy = () => JSON.parse(JSON.stringify(c)) as typeof c; expect(sane(copy(), w)).toBe(true); expect(f.told!.every((t) => t.sum?.length === 3)).toBe(true);
    for (const bad of [['a', 1, 2], [1, 2], 'none', { 0: 1 }]) { const d = copy(); (d.fight!.told![0] as { sum: unknown }).sum = bad; expect(sane(d, w)).toBe(false); }
    const d = copy(); (d.fight!.told as unknown[])[0] = null; expect(sane(d, w)).toBe(false);
  }, 60_000);
});
describe('the officers of a body that has no order', () => {
  const field = (war: string, level: 'easy' | 'even', seed: number) => { const c = newConquest(war as never, 0, level, seed), a = armiesOf(c, 0)[0]; c.fight = { at: a.at, from: a.at, kind: 'field', attack: false, mine: a.id, foe: armiesOf(c, 1)[0].id, p: 0.95, used: [], hisUsed: [] }; openFight(c); return c; };
  it('use their own sense on Easy and in the war that teaches, and nowhere else', () => { expect(field('hannibal', 'easy', 3).fight!.a!.own).toBe(OWN_SENSE); expect(field(FIRST.id, 'easy', 3).fight!.a!.own).toBe(OWN_SENSE); expect(field('hannibal', 'even', 3).fight!.a!.own).toBeUndefined(); });
  it('so that whoever only orders the middle does not lose a day that was as good as won', () => {
    const middle = (a: Acies): Order[] => { const l = ordersFor(a, 2).filter((o) => o.act === 'press' || o.act === 'hold'); return l.filter((o) => o.act === (a.mind?.sign[2] === 'close' ? 'hold' : 'press')).slice(0, 1); };
    const won = (own: boolean): number => { let n = 0; for (let i = 0; i < 60; i++) { const c = field(FIRST.id, 'easy', i * 31 + 7), a = c.fight!.a!; if (!own) delete a.own; while (!a.over) takeTurn(c as unknown as GameState, a, middle(a)); if (a.over === 'won') n++; } return n; };
    const with1 = won(true), without = won(false); expect(with1).toBeGreaterThan(without + 12); expect(with1).toBeGreaterThan(42);
  }, 60_000);
  it('is said beside what they did', () => {
    const c = field('hannibal', 'easy', 11), f = c.fight!, x = f.a!; playField(f, c as unknown as GameState, x, [], () => chanceNow(c)); const l = f.rows!.l.filter((r) => r[2].startsWith('~')); expect(l.length).toBe(x.last!.own!.length); expect(l.length).toBeGreaterThan(1);
  });
});
