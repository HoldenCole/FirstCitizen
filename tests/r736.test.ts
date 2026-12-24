// R736: the rules of Conquest's battles. What the staff say is what comes true, however the battle is fought on.
import { describe, expect, it } from 'vitest';
import { WARS } from '../src/data/conquest';
import { giveOrder, takeTurn as fieldTurn, type Acies, type Order } from '../src/engine/acies';
import { giveMove, left, takeTurn as siegeTurn, type Obsidio } from '../src/engine/obsidio';
import { foretold, plainMoves, plainOrders, playPlain } from '../src/engine/conquest/augur';
import '../src/engine/conquest/modules';
import { MODULES } from '../src/engine/conquest/seam';
import { canGo, chanceNow, march, newConquest, openFight, weigh } from '../src/engine/conquest/rules';
import { armiesOf, dice, other, type Conquest, type Fight, type Unit, type Who } from '../src/engine/conquest/state';

const bands = (n: number): Unit[] => Array.from({ length: n }, (_, i) => ({ k: i % 4 === 3 ? 'horse' : 'foot', men: 95, vet: 0 }) as Unit);
/** a siege of so many bands against so many, with the odds that the war itself gives it */
function siegeOf(k: number, n: number, garr: number, attack = true): Conquest & { fight: Fight } {
  const c = newConquest(WARS[k % 5].id, (k % 2) as Who, 'even', k * 31 + 5), side = attack ? c.me : other(c.me), h = armiesOf(c, side)[0], towns = Object.keys(c.towns).filter((x) => c.towns[x].owner === other(side)), at = towns[k % towns.length];
  h.units = bands(n); c.towns[at].garr = garr; c.fight = { kind: 'siege', at, from: h.at, mine: attack ? h.id : -1, ...(attack ? {} : { foe: h.id }), attack, garr, p: 0, used: [], hisUsed: [] };
  weigh(c, c.fight); openFight(c); return c as Conquest & { fight: Fight };
}
describe('what the staff say (R736)', () => {
  it('a siege by hand is worth what was said, and the garrison is the men who are there', () => {
    const rows: [number, number, number, number][] = [];
    for (const [n, garr] of [[8, 1], [8, 4], [5, 3], [6, 5]]) { let said = 0, won = 0, men = 0; const N = 24; for (let k = 0; k < N; k++) { const c = siegeOf(k, n, garr), o = c.fight.x as Obsidio; said += c.fight.p; men += o.posts.reduce((x, p) => x + p.men, 0); playPlain('siege', o, dice(c)); if (o.over === 'won') won++; } rows.push([garr, said / N, won / N, men / N]); }
    for (const [garr, said, won] of rows) expect([garr, Math.abs(said - won) < 0.27 || won > said, said.toFixed(2), won.toFixed(2)]).toEqual([garr, true, said.toFixed(2), won.toFixed(2)]);
    expect(rows[0][2]).toBeGreaterThan(0.9); expect(rows[0][3]).toBeLessThan(rows[1][3] * 0.6); // one band is not drawn as a full wall
    const c = siegeOf(3, 8, 1), o = c.fight.x as Obsidio; expect(left(o).foe).toBeGreaterThan(0.85); expect(left(o).mine).toBe(1);
  }, 60000);
  it('the chance moves by steps that can be followed, and ends where the siege ends', () => {
    let far = 0, n = 0;
    for (let k = 0; k < 6; k++) { const c = siegeOf(k, 8, 4), o = c.fight.x as Obsidio; let was = chanceNow(c); expect(was).toBeCloseTo(Math.min(0.98, c.fight.p), 1); while (!o.over) { siegeTurn(dice(c), o, plainMoves(o)); if (o.over) break; const now = chanceNow(c); far += Math.abs(now - was); n++; was = now; } }
    expect(far / n).toBeLessThan(0.2);
  }, 30000);
  it('on the field too: a reserve that nobody sent is not counted at dusk', () => {
    const c = newConquest('hannibal', 0, 'even', 3); for (const a of armiesOf(c, 0)) { const g = canGo(c, a).find((x) => x.way === 'field'); if (g && !c.fight) march(c, a, g.to); } if (!c.fight) c.fight = { kind: 'field', at: Object.keys(c.towns)[3], from: 'roma', mine: armiesOf(c, 0)[0].id, foe: armiesOf(c, 1)[0].id, attack: true, p: 0.5, used: [], hisUsed: [] };
    openFight(c); const a = c.fight!.a as Acies; a.turn = a.of; a.reserve = true; a.foeReserve = false; a.mine.forEach((b) => { b.nerve = 50; }); a.foe.forEach((b) => { b.nerve = 62; });
    const kept = JSON.parse(JSON.stringify(a)) as Acies; kept.reserve = false; const say = foretold('field', a); let won = 0; for (let k = 0; k < 60; k++) { const x = JSON.parse(JSON.stringify(a)) as Acies; fieldTurn({ rng: k * 977 + 3 } as never, x, plainOrders(x)); if (x.over === 'won') won++; }
    expect(Math.abs(say - won / 60)).toBeLessThan(0.3); expect(foretold('field', kept)).toBeLessThanOrEqual(say + 0.02);
  });
  it('asking the staff does not move the dice of the war', () => { const c = siegeOf(2, 6, 3), was = c.rng; chanceNow(c); foretold('siege', c.fight.x as Obsidio); expect(c.rng).toBe(was); expect(MODULES.siege!.at(c.fight.x).tide).toBe(foretold('siege', c.fight.x as Obsidio)); });
  it('an order too many pushes out the oldest, which is the one that is named', () => {
    const a = { lead: -1, small: false } as Acies, given: Order[] = [{ lane: 1, act: 'reserve' }, { lane: 2, act: 'hold' }], next = (o: Order) => given.filter((x) => !giveOrder(a, given, o).includes(x));
    expect(next({ lane: 3, act: 'press' })).toEqual([given[0]]); expect(next({ lane: 2, act: 'press' })).toEqual([given[1]]); expect(giveMove([{ at: 0, act: 'ram' }, { at: 1, act: 'shoot' }], { at: 2, act: 'ram' })).toEqual([{ at: 1, act: 'shoot' }, { at: 2, act: 'ram' }]);
  });
});
