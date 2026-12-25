// R767: war after war is against one man after another, and not the same one each time.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { answerNote } from '../src/engine/conquest/sworn';
import { warOf } from '../src/data/conquest';
import { codeOf, factumOf, officersOf, readCode } from '../src/engine/conquest/factum';
import { AGES_ON, foeIn, goodRun, newRun, set, settleRun, takeSpoil, takeWay } from '../src/engine/conquest/iter';
import { armiesOf, other } from '../src/engine/conquest/state';

const runs = Array.from({ length: 160 }, (_x, i) => newRun(i * 7919 + 3));
describe('who leads the other side', () => {
  it('two wars are never offered against the same man, in any age', () => {
    expect(new Set(runs.map((r) => r.age)).size).toBe(AGES_ON.length);
    for (const r of runs) { const [a, b] = r.offers!; expect(foeIn(a)).not.toBe(foeIn(b)); expect(warOf(a.war).name).not.toBe(warOf(b.war).name); expect(goodRun(JSON.parse(JSON.stringify(r)))).toBe(true); }
  });
  it('he is an officer of that people, he leads the first army, and nobody is there twice', () => {
    for (const r of runs) for (const o of r.offers!) { const s = warOf(o.war).sides[other(o.me)], all = [s.general, ...s.chiefs].map((x) => x.name); expect(new Set(all).size).toBe(all.length); expect(s.armies[0].chief).toBe(s.general.name); expect(new Set(s.armies.map((x) => x.chief)).size).toBe(s.armies.length); }
    const c = set(newRun(5), 0)!; expect(armiesOf(c, other(c.me)).length).toBeGreaterThan(0);
  });
  it('the great man comes with the harder war, after the second always', () => {
    let first = 0, late = 0; for (const x of runs) { const f = factumOf(x.offers![1].war)!; if (!f.lead0 && !f.lead1) first++; }
    expect(first).toBe(0);
    for (const x of runs.slice(0, 40)) { const r = newRun(x.seed); r.wars = 2; const c = set(r, 0)!; expect(r.met).toEqual([foeIn(r.now!)]); c.phase = 'over'; c.won = c.me; settleRun(r); while (r.spoils) takeSpoil(r, r.spoils[0]); if (r.note) answerNote(r, 1); /* since R776 */ while (r.house.pick?.length) takeWay(r, r.house.pick[0]); if (r.over) continue; late++; const [a, b] = r.offers!.map((o) => { const f = factumOf(o.war)!; return other(o.me) ? f.lead1 : f.lead0; }); expect(a).toBeGreaterThan(0); expect(b).toBeUndefined(); expect(foeIn(r.offers![0])).not.toBe(r.met![0]); }
    expect(late).toBeGreaterThan(20);
  });
  it('is in the code, and a code from before says what it said', () => {
    for (const r of runs.slice(0, 40)) { const f = factumOf(r.offers![0].war)!, back = readCode(codeOf(f)); expect(back).toEqual(f); const old = { ...f }; delete old.lead0; delete old.lead1; expect(readCode(codeOf(old))).toEqual(old); expect(codeOf({ ...old, lead0: 0, lead1: 0 })).toBe(codeOf(old)); const n = officersOf(f, 0).length + 1; if (n < 8) expect(readCode(codeOf({ ...f, lead0: n }))).toBeUndefined(); }
  });
});
