// R753: war after war. One man and his bands go from one short war into the next until one is lost (engine/conquest/iter.ts).
import { describe, expect, it } from 'vitest';
import { warOf } from '../src/data/conquest';
import { answerWell } from '../src/engine/conquest/ask';
import { duxArmy } from '../src/engine/conquest/duxWar';
import { factumOf } from '../src/engine/conquest/factum';
import { act, handOver, hisStep, spendWell } from '../src/engine/conquest/foe';
import { AGES_ON, goodRun, manIn, markOf, moreIn, newRun, ranked, set, settleRun, SPOILS, takeSpoil, takeWay, type Run, type Spoil } from '../src/engine/conquest/iter';
import '../src/engine/conquest/modules';
import { answerNote } from '../src/engine/conquest/sworn';
import { chanceNow, settleFight } from '../src/engine/conquest/rules';
import { unpack } from '../src/engine/conquest/save';
import { armiesOf, CAP, other, type Conquest } from '../src/engine/conquest/state';

const words = (t: string): number => t.trim().split(/\s+/).length, copy = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const bands = (c: Conquest, w: 0 | 1): number => armiesOf(c, w).reduce((n, a) => n + a.units.length, 0);
const settle = (c: Conquest): void => { for (let k = 0; k < 9 && c.fight; k++) settleFight(c, chanceNow(c)); };
function play(c: Conquest): void {
  for (let g = 0; c.phase !== 'over' && g < 40; g++) {
    answerWell(c); if (c.phase === 'mine') { spendWell(c, c.me, 'even'); for (const a of [...armiesOf(c, c.me)]) for (let k = 0; k < 3 && c.phase === 'mine' && c.armies.includes(a); k++) { const d = act(c, a, 'even'); settle(c); if (!d || a.steps <= 0) break; } if ((c.phase as string) === 'mine') handOver(c); }
    settle(c); for (let q = 0; q < 60 && (c.phase as string) === 'his'; q++) { hisStep(c); settle(c); }
  }
  expect(c.phase).toBe('over');
}
const choose = (r: Run): void => { if (r.house.pick) takeWay(r, r.house.pick[0]); while (r.spoils) takeSpoil(r, r.spoils[0]); /* since R776 a letter waits, too */ if (r.note) answerNote(r, 1); };
/** the war is decided by hand */
const end = (r: Run, won: boolean): void => { const c = r.war!; c.phase = 'over'; c.won = won ? c.me : other(c.me); c.how = 'map'; settleRun(r); };

describe('war after war', () => {
  it('goes on until a war is lost, and is the same when it is laid down and taken up again', () => {
    let far = 0; for (let i = 0; i < 24; i++) {
      let r = newRun(i * 7919 + 13); for (let n = 0; n < 12 && !r.over; n++) {
        expect(r.wars).toBe(n); choose(r); expect(goodRun(copy(r))).toBe(true); const a = copy(r), c = set(r, i % 2)!, d = set(a, i % 2)!; expect(JSON.stringify(d)).toBe(JSON.stringify(c)); expect(unpack(JSON.stringify(c))).toBeTruthy();
        expect(c.run).toBe(n + 1); expect(c.dux!.role).toBe(2); expect(duxArmy(c)!.chief.name).toBe(manIn(r).name); for (const x of c.armies) expect(x.units.length).toBeLessThanOrEqual(CAP); expect(set(r, 0)).toBeUndefined();
        play(c); const won = c.won === c.me; r = copy(r); settleRun(r); const once = JSON.stringify(r); settleRun(r); expect(JSON.stringify(r)).toBe(once); expect(!!r.over).toBe(!won); }
      far = Math.max(far, r.wars); } expect(far).toBeGreaterThanOrEqual(2);
  }, 120_000);
  it('begins even, in every age that has small countries, and the other side has more men each time', () => {
    const ages = new Set<number>(); let over = 0; for (let i = 0; i < 200; i++) { const r = newRun(i * 31 + 5); ages.add(r.age); const [a, b] = r.offers!; expect(factumOf(a.war)!.land).not.toBe(factumOf(b.war)!.land); expect(moreIn(r, a)).toBe(0); expect(moreIn(r, b)).toBe(2); for (const o of [a, b]) expect(Object.keys(warOf(o.war).places).length).toBeLessThanOrEqual(12); const c = set(r, 0)!; over += bands(c, other(c.me)) - bands(c, c.me); }
    expect([...ages].sort()).toEqual([...AGES_ON].sort()); expect(over / 200).toBeLessThan(3);
    const r = newRun(77), was: number[] = []; for (let n = 0; n < 5; n++) { choose(r); was.push(moreIn(r, r.offers![0])); set(r, 0); end(r, true); } expect(was).toEqual([0, 1, 2, 3, 4]);
  });
  it('takes his own bands along, and he grows a year older', () => {
    const r = newRun(1234), c = set(r, 0)!, a = duxArmy(c)!, born = manIn(r).born; a.units = [{ k: 'foot', men: 40, vet: 2, title: 'The Iron Band' }, { k: 'horse', men: 90, vet: 1 }, { k: 'foot', men: 100, vet: 0 }]; end(r, true);
    expect(r.units.map((u) => u.title ?? u.k)).toEqual(['The Iron Band', 'horse', 'foot']); expect(manIn(r).born).toBeLessThan(born); choose(r); r.with = []; const d = set(r, 0)!, b = duxArmy(d)!; expect(b.units.some((u) => u.title === 'The Iron Band' && u.vet === 2 && u.men === 85)).toBe(true); expect(b.units.length).toBeGreaterThan(3); expect(b.units.filter((u) => u.title === 'The Iron Band')).toHaveLength(1);
  });
  it('asks one thing at a time, and gives one thing once', () => {
    const r = newRun(99); set(r, 1); end(r, true); expect(r.picks).toBe(2); expect(set(r, 0)).toBeUndefined(); choose(r); expect(r.with).toHaveLength(2); expect(r.with.filter((x) => ['ambush', 'night', 'gate'].includes(x)).length).toBeLessThanOrEqual(1); const n = r.with.length; takeSpoil(r, 'chest'); expect(r.with).toHaveLength(n); expect(set(r, 0)).toBeTruthy(); expect(r.with).toHaveLength(0);
    for (const s of Object.keys(SPOILS) as Spoil[]) { const x = newRun(500); x.with = [s]; const y = newRun(500); expect(JSON.stringify(set(x, 0)), s).not.toBe(JSON.stringify(set(y, 0))); expect(words(SPOILS[s].say), s).toBeLessThanOrEqual(12); }
  });
  it('has somebody after a man who fell in a war that was won, and remembers the best roads', () => {
    const r = newRun(4321), c = set(r, 0)!, name = manIn(r).name; c.dux!.fell = { at: Object.keys(c.towns)[0], turn: 3 }; const a = duxArmy(c); expect(a).toBeUndefined(); end(r, true); choose(r); expect(r.house.pick).toBeUndefined(); const d = set(r, 0)!; expect(d.dux!.name).not.toBe(name); expect(duxArmy(d)!.chief.name).toBe(d.dux!.name); expect(markOf(r).wars).toBe(1);
    const m = markOf(r); expect(ranked([{ ...m, wars: 1 }, { ...m, wars: 4 }, { ...m, wars: 1, battles: 9 }]).map((x) => [x.wars, x.battles])).toEqual([[4, m.battles], [1, 9], [1, m.battles]]);
    for (const bad of [null, {}, { ...newRun(1), age: 99 }, { ...newRun(1), offers: [{ war: 'm-0000-0000-000', me: 0, seed: 1 }] }, { ...newRun(1), house: undefined }]) expect(goodRun(bad)).toBe(false);
  });
});
