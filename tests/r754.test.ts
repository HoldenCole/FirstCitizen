// R754: what three buyers of Conquest called small lies: a number on the map that the next page did not keep, names, and what is said of a day that ends in the dark.
import { describe, expect, it } from 'vitest';
import { WARS } from '../src/data/conquest';
import { act, handOver, hisStep, spendWell } from '../src/engine/conquest/foe';
import { answerWell } from '../src/engine/conquest/ask';
import '../src/engine/conquest/modules';
import { canGo, chanceNow, march, newConquest, oddsAt, oddsGoing, settleFight } from '../src/engine/conquest/rules';
import { sees } from '../src/engine/conquest/sight';
import { tollOf } from '../src/engine/conquest/seasons';
import { armiesOf, armyAt, other, shortOf, type Conquest } from '../src/engine/conquest/state';
import { atDusk } from '../src/engine/conquest/tale';
import { whyAt } from '../src/engine/conquest/why';

const settle = (c: Conquest): void => { for (let k = 0; k < 9 && c.fight; k++) settleFight(c, chanceNow(c)); };
describe('what the map says is so', () => {
  it('gives the chance that the battle has, in winter too', () => {
    let n = 0, cold = 0; for (const w of WARS) for (let seed = 1; seed < 7; seed++) {
      const c = newConquest(w.id, seed % 2 as 0 | 1, 'even', seed * 977);
      for (let t = 0; t < 14 && c.phase !== 'over'; t++) {
        answerWell(c); if (c.phase !== 'mine') break; spendWell(c, c.me, 'even');
        for (const a of armiesOf(c, c.me)) for (const x of canGo(c, a)) if (x.way === 'field' && sees(c, x.to)) {
          const d = JSON.parse(JSON.stringify(c)) as Conquest, b = d.armies.find((y) => y.id === a.id)!, said = oddsGoing(d, b, x.to), why = whyAt(d, b, x.to), toll = tollOf(d, b, x.to), at = armyAt(d, x.to, other(d.me))?.id; march(d, b, x.to);
          if (!d.fight || d.fight.kind !== 'field' || d.fight.hisUsed.length || d.fight.lair || d.fight.foe !== at) continue; n++; if (toll) cold++; expect(Math.abs(d.fight.p - said!), `${w.id} ${seed} ${t} ${x.to} toll ${toll}`).toBeLessThan(0.011); expect(why!.p).toBeCloseTo(said!, 5);
        }
        for (const a of [...armiesOf(c, c.me)]) if (c.phase === 'mine' && c.armies.includes(a)) { act(c, a, 'even'); settle(c); }
        if ((c.phase as string) === 'mine') handOver(c); settle(c); for (let q = 0; q < 60 && (c.phase as string) === 'his'; q++) { hisStep(c); settle(c); }
      }
    }
    expect(n).toBeGreaterThan(200); expect(cold).toBeGreaterThan(10);
  }, 120_000);
  it('leaves the number of an army that stands there already as it was', () => { const c = newConquest('scipio', 0, 'even', 5), a = armiesOf(c, 0)[0]; expect(oddsGoing(c, a, a.at)).toBe(oddsAt(c, a, a.at)); });
  it('calls a man by one short name', () => {
    expect(['Hannibal, son of Gisco', 'Hasdrubal, son of Hanno', 'Xanthippus the Spartan', 'Pompey the Great', 'Publius Scipio', 'Hanno', 'The men of the place'].map(shortOf)).toEqual(['Hannibal', 'Hasdrubal', 'Xanthippus', 'Pompey', 'Scipio', 'Hanno', 'The men of the place']);
    for (const w of WARS) for (const s of w.sides) for (const x of [s.general, ...s.chiefs]) { expect(shortOf(x.name)).not.toMatch(/,| the | of $/); expect(shortOf(x.name).length).toBeGreaterThan(2); }
  });
  it('tells both sums of a day that ends in the dark, and only then', () => {
    const b = (nerve: number, up = true) => ({ nerve, up, str: 100 }) as never, day = (mine: number, his: number, over?: 'won' | 'lost', how?: 'broke' | 'dusk', must?: true) => atDusk({ kind: 'field', a: { mine: [b(mine), b(50, false)], foe: [b(his)], over, how, must } as never });
    expect(day(60, 40)).toBeUndefined(); expect(day(60, 40, 'won', 'broke')).toBeUndefined(); expect(day(60, 40, 'won', 'dusk')?.label).toBe('Strength at nightfall'); const l = day(40, 60, 'lost', 'dusk')!.value.split(' to ').map(Number); expect(l[0]).toBeLessThan(l[1]); expect(day(60, 58, 'lost', 'dusk', true)?.label).toContain('ditch');
  });
});
