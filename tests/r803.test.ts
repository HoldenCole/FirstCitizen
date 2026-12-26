// R803: in a war without a commander of your own a man of theirs rides out as well, and one from your ranks may answer him.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { WARS } from '../src/data/conquest';
import { answer, champion, champOver, EVENLY } from '../src/engine/conquest/champion';
import { sound, strike } from '../src/engine/conquest/duel';
import { march, newConquest, weigh } from '../src/engine/conquest/rules';
import { pack, unpack } from '../src/engine/conquest/save';
import { armiesOf, near, type Conquest } from '../src/engine/conquest/state';
import type { GameState } from '../src/engine/types';

/** two armies that meet in the open on the first day of a war */
const eve = (war: (typeof WARS)[number], me: 0 | 1, seed: number): Conquest | undefined => { const c = newConquest(war.id, me, 'even', seed), a = armiesOf(c, me)[0], foe = armiesOf(c, me ? 0 : 1)[0], by = a && near(c, a.at).find((n) => !n.sea); if (!by || !foe) return undefined; foe.at = by.to; c.armies = [a, foe]; a.steps = 2; delete foe.watch; march(c, a, by.to); return c.fight?.kind === 'field' ? c : undefined; };
const all = WARS.flatMap((w) => ([0, 1] as const).flatMap((me) => Array.from({ length: 12 }, (_, i) => eve(w, me, i * 37 + 5)))).filter((c): c is Conquest => !!c), called = all.filter((c) => champion(c, c.fight!));

describe('a man rides out before their line', () => {
  it('now and then, in every war, and never twice in a battle', () => {
    expect(all.length).toBeGreaterThan(80); expect(called.length / all.length).toBeGreaterThan(0.15); expect(called.length / all.length).toBeLessThan(0.45); expect(new Set(called.map((c) => c.war)).size).toBeGreaterThan(5);
    for (const e of called) { const c = structuredClone(e); answer(c, c.fight!, false); expect(champion(c, c.fight!)).toBeUndefined(); }
  });
  it('to look at him changes nothing, and is told in few words', () => { for (const e of called) { const c = structuredClone(e), was = JSON.stringify(c), x = champion(c, c.fight!)!; expect(JSON.stringify(c)).toBe(was); expect(`${x.name} calls one of you out`.split(' ').length).toBeLessThanOrEqual(12); expect(x.won).toBeGreaterThan(x.lost); } });
  it('the battle stands afterwards where the button said, and nobody but him was at stake', () => {
    let won = 0, n = 0; for (const [i, e] of called.entries()) for (let j = 0; j < 12; j++) { const c = structuredClone(e), f = c.fight!, x = champion(c, f)!, men = JSON.stringify(c.armies.map((a) => [a.units, a.chief])); c.rng = (i * 12 + j) * 104729 + 3; const word = answer(c, f, false)!; const good = /comes back/.test(word); n++; if (good) won++; expect(f.p).toBeCloseTo(good ? x.won : x.lost, 6); expect(JSON.stringify(c.armies.map((a) => [a.units, a.chief]))).toBe(men); }
    expect(Math.abs(won / n - EVENLY)).toBeLessThan(0.08);
  });
  it('by hand it is fought, can be left and opened again, and is worth learning', () => {
    let won = 0, lost = 0, n = 0; for (const [i, e] of called.entries()) for (let j = 0; j < 12; j++) { const c = structuredClone(e), f = c.fight!, x = champion(c, f)!; c.rng = (i * 12 + j) * 7919 + 11; expect(answer(c, f, true)).toBeUndefined(); expect(f.d?.name).toBe(x.name); if (!j) expect(unpack(pack(c))?.fight).toEqual(JSON.parse(JSON.stringify(f))); while (!f.d!.over) strike(c as unknown as GameState, f.d!, sound(f.d!)); const over = f.d!.over; n++; if (over === 'won') won++; if (over === 'lost') lost++; expect(champOver(c, f).length).toBeGreaterThan(10); expect(f.d).toBeUndefined(); expect(champion(c, f)).toBeUndefined(); if (over === 'won') expect(f.p).toBeCloseTo(x.won, 6); if (over === 'lost') expect(f.p).toBeCloseTo(x.lost, 6); if (over === 'drawn') expect(f.p).toBeCloseTo(weigh(c, f), 6); }
    expect(won / n).toBeGreaterThan(0.45); expect(won / n).toBeLessThan(0.75); expect(lost / n).toBeGreaterThan(0.1);
  });
  it('a save with nonsense in it is not opened', () => { const c = structuredClone(called[0]); (c.fight as unknown as { champ: unknown }).champ = 7; expect(unpack(pack(c))).toBeUndefined(); });
});
