import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { choices, sore } from '../src/engine/conquest/foe';
import { newConquest, settleFight } from '../src/engine/conquest/rules';
import { armiesOf, near } from '../src/engine/conquest/state';
import { herdsAt } from '../src/ui/warField';

describe('R805: elephants are drawn where they were put', () => {
  it('every one waits behind its own body', () => {
    expect(herdsAt([0, 0, 1, 2, 0])).toEqual([{ i: 2, many: 1 }, { i: 3, many: 2 }]);
    expect(herdsAt([0, 0, 0, 0, 0])).toEqual([]);
  });
  it('one goes in where it was let loose, and the others stay', () => {
    expect(herdsAt([0, 0, 1, 2, 0], 3)).toEqual([{ i: 2, many: 1 }, { i: 3, many: 1 }, { i: 3, many: 1, goes: true }]);
    expect(herdsAt([0, 0, 1, 2, 0], 2)).toEqual([{ i: 2, many: 1, goes: true }, { i: 3, many: 2 }]);
    expect(herdsAt([0, 0, 1, 2, 0], 0)).toHaveLength(2);
  });
});

describe('R805: a beaten general does not run at the same field again and again', () => {
  const war = () => { const c = newConquest('gaul', 0, 'even', 5), me = armiesOf(c, 0)[0], he = armiesOf(c, 1)[0], n = near(c, me.at).find((x) => !x.sea)!; he.at = n.to; he.steps = 1; c.armies = [me, he]; return { c, me, he }; };
  it('where he was beaten is kept with his army', () => {
    let kept = 0;
    for (let s = 1; s < 30 && !kept; s++) { const c = newConquest('gaul', 0, 'even', s), a = armiesOf(c, 0)[0], b = armiesOf(c, 1)[0]; c.fight = { kind: 'field', at: b.at, from: a.at, mine: a.id, foe: b.id, attack: true, p: 0.9, used: [], hisUsed: [] } as never; const at = b.at, r = settleFight(c)!; if (r.won && c.armies.includes(b)) { expect(b.beaten).toEqual({ at, on: c.turn }); kept++; } }
    expect(kept).toBe(1);
  });
  it('it makes that march worth less to him, for three turns, and it never binds yours', () => {
    const { c, me, he } = war(), worth = () => choices(c, he, 'even').find((x) => x.to === me.at && !x.deed)!.v, fresh = worth();
    he.beaten = { at: me.at, on: c.turn }; expect(sore(c, he, me.at)).toBe(true); expect(worth()).toBeLessThan(fresh - 1);
    he.beaten.on = c.turn - 4; expect(sore(c, he, me.at)).toBe(false); expect(worth()).toBeCloseTo(fresh, 6);
    me.beaten = { at: he.at, on: c.turn }; expect(sore(c, me, he.at)).toBe(false);
  });
});
