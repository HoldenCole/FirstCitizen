// R788: what was left of the sixth round's complaints. A man who comes again in every war is brought before you when he is taken.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { answer, asked, CHAINS, defOf } from '../src/engine/conquest/ask';
import { caught, OFFICER } from '../src/engine/conquest/honours';
import { goodRun, newRun, set, settleRun, takeSpoil, takeWay, type Run } from '../src/engine/conquest/iter';
import { unpack } from '../src/engine/conquest/save';
import { answerNote } from '../src/engine/conquest/sworn';
import { other, type Conquest } from '../src/engine/conquest/state';
import { GREATS, greatOf, isGreat } from '../src/engine/conquest/greats';
import type { Acies } from '../src/engine/acies';

const words = (t: string): number => t.trim().split(/\s+/).length;
const ready = (r: Run): Run => { if (r.house.pick) takeWay(r, r.house.pick[0]); while (r.spoils) takeSpoil(r, r.spoils[0]); return r; };
const won = (r: Run, c: Conquest, yes?: boolean): void => {
  const v = c.dux!.rival!; c.dux!.met = [{ name: v.name, gift: v.gift, how: 'fled', at: 'Tarentum' }];
  if (yes !== undefined) { c.held = [{ name: v.name, of: other(c.me) }]; c.phase = 'mine'; delete c.fight; c.asks = []; caught(c, v.name, OFFICER, other(c.me)); expect(asked(c)!.id).toBe('chains'); expect(answer(c, yes)).toBe(true); }
  c.phase = 'over'; c.won = c.me; c.how = 'map'; settleRun(r); ready(r);
};
/** the second war of a road on which he fled once */
const second = (seed: number): [Run, Conquest] => { const r = newRun(seed); ready(r); won(r, set(r, 0)!); if (r.note) answerNote(r, 1); return [r, set(r, 0)!]; };

describe('the man who comes again, in chains', () => {
  it('is brought before you, whatever his side can pay, and any other man is sold as before', () => {
    const [, c] = second(31), v = c.dux!.rival!; expect(v.face).toBeTruthy(); c.phase = 'mine'; delete c.fight; c.asks = [{ id: 'captive', who: 'Mago', n: 4 }]; c.silver[other(c.me)] = 0;
    caught(c, 'Hanno', OFFICER, other(c.me)); expect(c.asks).toHaveLength(1); caught(c, v.name, OFFICER, other(c.me)); expect(asked(c)!.id).toBe('chains'); expect(unpack(JSON.stringify(c))).toBeTruthy();
    c.silver[other(c.me)] = 20; caught(c, 'Hanno', OFFICER, other(c.me)); expect(c.asks!.filter((k) => k.id === 'captive')).toHaveLength(2);
  });
  it('says one short thing, by how you last parted', () => {
    const [, c] = second(31), v = c.dux!.rival!, k = { id: 'chains', who: v.name }; for (const how of ['fled', 'beat', 'freed', 'kept'] as const) { v.was = { how, at: 'Tarentum', him: 'self', me: 'self' }; const t = defOf('chains').line(c, k); expect(t).toContain(CHAINS[how]); expect(words(t), t).toBeLessThanOrEqual(12); }
    delete v.was; expect(defOf('chains').line(c, k)).toContain(CHAINS.none);
  });
  it('writes that he owes you, if you let him go, and from his chains if you did not', () => {
    for (const seed of [31, 55, 97]) { const [r, c] = second(seed); won(r, c, true); expect(r.foe!.how).toBe('freed'); expect(r.note?.id).toBe('owed'); expect(goodRun(JSON.parse(JSON.stringify(r)))).toBe(true); const [q, d] = second(seed); won(q, d, false); expect(q.foe!.how).toBe('kept'); expect(q.note?.id).toBe('kept'); }
  });
});

describe('the great moments of a battle', () => {
  const day = (up: boolean[], extra: object = {}): Acies => ({ foe: up.map((u) => ({ up: u, pos: 0 })), mine: up.map(() => ({ up: true, pos: 0 })), last: { foe: [5, 5, 25, 5, 5], mine: [2, 2, 2, 2, 2], says: [] }, turn: 4, ...extra }) as never, all = [true, true, true, true, true], was = { mine: all, foe: all };
  it('are called by what happened, and not on a turn like any other', () => {
    expect(greatOf(day(all), [], was)).toBeUndefined(); expect(greatOf(day([true, true, false, true, true]), [], was)).toBe('cut'); expect(greatOf(day([false, true, true, true, false]), [], was)).toBe('wings'); expect(greatOf(day([false, false, false, true, false]), [], was)).toBe('lone');
    expect(greatOf(day([true, true, false, true, true]), [], { mine: all, foe: [true, true, false, true, true] })).toBeUndefined(); expect(greatOf(day(all, { rule: 'cannae1' }), [{ lane: 1, act: 'wheel', to: 2 }, { lane: 3, act: 'wheel', to: 2 }], was)).toBe('pocket'); expect(greatOf(day([true, true, false, true, true], { over: 'won' }), [], was)).toBeUndefined();
  });
  it('are short, and known again by their words', () => { for (const g of Object.values(GREATS)) { expect(words(g), g).toBeLessThanOrEqual(12); expect(isGreat(g)).toBe(true); } expect(isGreat('Turn 3.')).toBe(false); });
});
