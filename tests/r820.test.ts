// Round 820: Hannibal's war is fought in Italy. A Hannibal who was beaten on the first turn was thrown back to Spain or Carthage, and the war of the title never came.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { march, newConquest, settleFight } from '../src/engine/conquest/rules';
import { armiesOf, type Conquest } from '../src/engine/conquest/state';

const main = (c: Conquest) => armiesOf(c, 1).find((a) => a.chief.general)!;
/** Rome goes for him at once from Placentia, and the day goes to her. */
function rush(seed: number, me: 0 | 1 = 0): Conquest {
  const c = newConquest('hannibal', me, 'even', seed), h = main(c), a = armiesOf(c, 0).find((x) => x.at === 'placentia')!; c.phase = 'mine';
  if (me === 0) { march(c, a, h.at); if (c.fight) settleFight(c, 1); }
  return c;
}

describe('a beaten Hannibal', () => {
  it('slips past them by night into Italy, with half his men, and the Gauls come to him once', () => {
    let tried = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const c = rush(seed); if (c.towns.taurini.owner !== 0 || c.fight) continue; tried++;
      const h = main(c); expect(h, `${seed}`).toBeTruthy();
      expect(['arretium', 'cannae'], `${seed} ${h.at}`).toContain(h.at); expect(h.units.length).toBeGreaterThanOrEqual(2); expect(h.units.length).toBeLessThanOrEqual(6);
      expect(c.towns[h.at].owner).toBe(1); expect(c.news.some((x) => /slips past by night/.test(x.text))).toBe(true); expect(c.phase).not.toBe('over');
      if (c.own?.gauls) { expect(c.own.gauls).toBe(1); expect(h.units).toHaveLength(3); }
      for (const x of c.news) expect(x.text.split(/\s+/).length, x.text).toBeLessThanOrEqual(14);
    }
    expect(tried).toBeGreaterThan(20);
  });
  it('is caught at last, when no open country in Italy is left to him', () => {
    const c = newConquest('hannibal', 0, 'even', 3), a = armiesOf(c, 0).find((x) => x.at === 'placentia')!, h = main(c); c.phase = 'mine';
    for (const [i, k] of ['arretium', 'cannae'].entries()) c.armies.push({ ...structuredClone(a), id: 90 + i, at: k, chief: { ...a.chief, name: `Tribune ${i}`, general: undefined } } as never);
    march(c, a, h.at); if (c.fight) settleFight(c, 1);
    expect(['arretium', 'cannae']).not.toContain(main(c)?.at);
  });
});
