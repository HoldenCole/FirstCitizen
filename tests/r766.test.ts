// R766: men who ran come back to a beaten army that stands in a town of its own, on either side.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { newConquest, STRAYS, wake } from '../src/engine/conquest/rules';
import { armiesOf, type Conquest, type Who } from '../src/engine/conquest/state';
import { unpack, pack } from '../src/engine/conquest/save';

const men = (c: Conquest, id: number): number[] => c.armies.find((a) => a.id === id)!.units.map((u) => u.men);
const beaten = (side: Who, over: (c: Conquest) => void = () => undefined): { c: Conquest; id: number } => { const c = newConquest('hannibal', 0, 'even', 9), a = armiesOf(c, side).find((x) => c.towns[x.at].owner === side)!; c.turn = 9; for (const u of a.units) u.men = 60; a.units[0].men = 95; a.ran = true; over(c); return { c, id: a.id }; };

describe('after a defeat', () => {
  it('some of the men are back the next morning, once, on either side', () => {
    for (const side of [0, 1] as const) { const { c, id } = beaten(side), n = men(c, id).length; expect(unpack(pack(c))).toBeTruthy(); wake(c, side); const now = men(c, id); expect(now).toHaveLength(n); expect(now[0]).toBe(100); expect(now.slice(1).every((x) => x === 60 + STRAYS)).toBe(true); const word = c.news.filter((x) => /Men who ran/.test(x.text)); expect(word).toHaveLength(1); expect(word[0].text.split(' ').length).toBeLessThanOrEqual(12); wake(c, side); expect(men(c, id)).toEqual(now); }
  });
  it('not where the town is not his, and not to men who were not beaten', () => {
    const lost = beaten(0, (c) => { c.towns[armiesOf(c, 0).find((a) => a.ran)!.at].owner = 2; }), a = lost.c.armies.find((x) => x.id === lost.id)!; lost.c.towns[a.at].garr = 0; wake(lost.c, 0); expect(Math.max(...men(lost.c, lost.id).slice(1))).toBeLessThanOrEqual(60);
    const calm = beaten(0, (c) => { for (const x of c.armies) delete x.ran; }); wake(calm.c, 0); expect(men(calm.c, calm.id).slice(1).every((x) => x === 60)).toBe(true);
  });
});
