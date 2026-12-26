// R804: the weather of a day in the field. It is the same for both sides, hangs on the place and the day, and the chance that is said is the chance of that day.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { FIRST, WARS } from '../src/data/conquest';
import { seesPlan, takeTurn } from '../src/engine/acies';
import { meansField, seenField, veiled } from '../src/ui/foeSigns';
import { LIFTS, SKY_SAY, skyOf, type Sky } from '../src/engine/conquest/caelum';
import { setField } from '../src/engine/conquest/proelium';
import { march, newConquest, openFight } from '../src/engine/conquest/rules';
import { pack, unpack } from '../src/engine/conquest/save';
import { armiesOf, dice, near, placeOf, seasonAt, type Conquest } from '../src/engine/conquest/state';

const eve = (war: string, me: 0 | 1, seed: number, turn = 1): Conquest | undefined => {
  const c = newConquest(war as Conquest['war'], me, 'even', seed), a = armiesOf(c, me)[0], foe = armiesOf(c, me ? 0 : 1)[0], by = a && near(c, a.at).find((n) => !n.sea);
  if (!by || !foe) return undefined; c.turn = turn; foe.at = by.to; c.armies = [a, foe]; a.steps = 2; delete foe.watch; march(c, a, by.to); return c.fight?.kind === 'field' ? c : undefined;
};
const all = WARS.flatMap((w) => ([0, 1] as const).flatMap((me) => Array.from({ length: 16 }, (_, i) => eve(w.id, me, i * 37 + 5, 1 + (i % 8))))).filter((c): c is Conquest => !!c);
const under = (k: Sky) => all.filter((c) => skyOf(c, c.fight!) === k);

describe('the weather of a day in the field', () => {
  it('most days are fair, and each weather comes in its season', () => {
    const l = all.filter((c) => c.war !== FIRST.id && !placeOf(c, c.fight!.at).dry), n = l.filter((c) => skyOf(c, c.fight!)).length;
    expect(l.length).toBeGreaterThan(60); expect(n / l.length).toBeGreaterThan(0.12); expect(n / l.length).toBeLessThan(0.45);
    for (const k of Object.keys(SKY_SAY) as Sky[]) expect(under(k).length, k).toBeGreaterThan(0);
    for (const c of under('heat')) expect(seasonAt(c)).toBe('Summer'); for (const c of under('rain')) expect(seasonAt(c)).not.toBe('Winter');
  });
  it('none in the war that teaches, in a desert or by night, and to look changes nothing', () => {
    for (const c of all) { const was = JSON.stringify(c), k = skyOf(c, c.fight!); expect(skyOf(c, c.fight!)).toBe(k); expect(JSON.stringify(c)).toBe(was); if (c.war === FIRST.id || placeOf(c, c.fight!.at).dry) expect(k).toBeUndefined(); expect(skyOf(c, { ...c.fight!, night: true })).toBeUndefined(); }
  });
  it('is on the field, and is told in few words', () => {
    for (const s of Object.values(SKY_SAY)) expect(s.split(/\s+/).length).toBeLessThanOrEqual(12);
    const of = (k: Sky) => { const c = structuredClone(under(k)[0]); return setField(c, c.fight!); };
    expect(of('rain').wet).toBe(true); expect(of('heat').heat).toBe(true); expect(of('mist')).toMatchObject({ blind: true, mist: LIFTS });
  });
  it('the mist hides them until it lifts', () => {
    const c = structuredClone(under('mist')[0]); openFight(c); const a = c.fight!.a!; a.lead = -1; let hidden = 0;
    for (const i of [0, 1, 2, 3, 4]) { expect(veiled(a, i)).toBe(!seesPlan(a, i)); if (veiled(a, i)) { expect(seenField(a, i)).toBe('mist'); expect(meansField(a, i)).toMatch(/^Mist: ride there/); } }
    { const i = [0, 1, 2, 3, 4].find((j) => veiled(a, j))!, b = structuredClone(a); b.mind!.look = { at: i, until: b.turn + 2 }; expect(veiled(b, i)).toBe(false); expect(seenField(b, i)).not.toBe('mist'); }
    while (!a.over && a.turn < LIFTS) { hidden += [0, 1, 2, 3, 4].filter((i) => !seesPlan(a, i)).length; takeTurn(dice(c), a, []); }
    expect(hidden).toBeGreaterThan(0); if (!a.over) { expect(a.blind).toBeUndefined(); expect(a.last!.says).toContain('The mist lifts'); expect([0, 1, 2, 3, 4].every((i) => seesPlan(a, i))).toBe(true); }
  });
  it('the day opens as near to the chance that was said as a fair day does: his plan is seen on the field, and the weather adds nothing', () => {
    const off = (l: readonly Conquest[]) => { const d = l.map((e) => { const c = structuredClone(e), p = c.fight!.p; openFight(c); return c.fight!.t0! - p; }); return { size: d.reduce((n, x) => n + Math.abs(x), 0) / d.length, side: d.reduce((n, x) => n + x, 0) / d.length }; };
    const fair = off(all.filter((c) => !skyOf(c, c.fight!)).filter((_, i) => i % 6 === 0)), foul = off(all.filter((c) => skyOf(c, c.fight!)));
    expect(foul.size).toBeLessThan(fair.size + 0.05); expect(Math.abs(foul.side)).toBeLessThan(0.08);
  }, 60000);
  it('a save with nonsense in it is not opened', () => { const c = structuredClone(under('mist')[0]); openFight(c); expect(unpack(pack(c))).toBeDefined(); (c.fight!.a as unknown as { mist: unknown }).mist = 'thick'; expect(unpack(pack(c))).toBeUndefined(); });
});
