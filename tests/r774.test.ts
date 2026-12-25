// R774: "You are through the gate, and inside", and the chance fell from 30 to 17. Whoever got in and came back alive has done something for the day.
import { expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { WARS } from '../src/data/conquest';
import { chanceNow, newConquest, openFight } from '../src/engine/conquest/rules';
import { canJoin, join, leaveRank } from '../src/engine/conquest/rank';
import { doDeed, wiseDeed, type Ordo } from '../src/engine/ordo';
import type { Obsidio } from '../src/engine/obsidio';
import { armiesOf, dice, other, type Fight } from '../src/engine/conquest/state';

it('a gate that was taken in person helps, and seldom looks as if it had not; and it does not win the town alone', () => {
  let n = 0, sum = 0, worse = 0;
  for (let k = 0; k < 260; k++) {
    const c = newConquest(WARS[k % 5].id, (k % 2) as 0 | 1, 'even', k * 31 + 5), me = armiesOf(c, c.me)[0], towns = Object.keys(c.towns).filter((x) => c.towns[x].owner === other(c.me)), at = towns[k % towns.length];
    me.units = [...'ffffhhl'].map((x) => ({ k: x === 'f' ? 'foot' : x === 'h' ? 'horse' : 'light', men: 100, vet: 0 })) as never; c.armies = [me]; c.towns[at].garr = 5;
    const f = c.fight = { kind: 'siege', at, from: me.at, mine: me.id, garr: 5, attack: true, p: 0.5, used: [], hisUsed: [] } as Fight; openFight(c); const x = f.x as Obsidio; x.posts[1].wall = 0; x.posts[1].men = 20 + (k * 7) % 70; x.turn = 1 + (k % x.of);
    if (!canJoin(c, f, 1)) continue; const was = chanceNow(c); join(c, f, 1); const o = f.o as Ordo; while (!o.over) doDeed(dice(c), o, wiseDeed(o)); const took = o.took && o.over !== 'dead'; leaveRank(c, f); if (!took) continue; const d = chanceNow(c) - was; n++; sum += d; if (d < -0.02) worse++;
  }
  expect(n).toBeGreaterThan(50); expect(sum / n).toBeGreaterThan(0.03); expect(sum / n).toBeLessThan(0.17); expect(worse / n).toBeLessThan(0.06); // it was one in four
});
