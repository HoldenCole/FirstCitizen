import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FIRST, WARS } from '../src/data/conquest';
import { BATTLES } from '../src/data/conquest/battles';
import { ERAS } from '../src/data/conquest/orbis';
import { ACHIEVEMENTS, steamApiName } from '../src/engine/achievements';
import type { House, Past } from '../src/engine/conquest/dux';
import { HONOURS, SHELVES, farOf, honourApi, honourOf, isWon, newly, type Kept } from '../src/engine/conquest/praemia';
import { bestOf, type Record1 } from '../src/engine/conquest/pugnae';
import type { Laurel } from '../src/engine/conquest/save';

// Every id is a Steam achievement's name and is kept by players: add to this list, never rename or remove one.
const SHIPPED = ['cq_ages', 'cq_all_days', 'cq_all_sides', 'cq_all_wars', 'cq_better', 'cq_both', 'cq_cannae', 'cq_civil', 'cq_day', 'cq_duel', 'cq_emperors', 'cq_father', 'cq_first', 'cq_gates', 'cq_hard', 'cq_heir', 'cq_long_road', 'cq_republic', 'cq_road', 'cq_school', 'cq_sparing', 'cq_stranger', 'cq_swift', 'cq_three', 'cq_turned', 'cq_varus', 'cq_veteran', 'cq_war', 'cq_weaker', 'cq_world'];
const NONE: Kept = { won: [], days: [], roads: [], houses: [], lessons: 0 };
const laurel = (war: string, me: 0 | 1 = 0, more: Partial<Laurel> = {}): Laurel => ({ war: war as Laurel['war'], me, level: 'even', turns: 20, bands: 12, ...more });
const day = (id: string, me: 0 | 1, more: Partial<Record1> = {}): Record1 => ({ id: id as Record1['id'], me, level: 'even', medal: 'was', turn: 6, share: 0.3, ...more });
const ids = (k: Partial<Kept>, had: string[] = []): string[] => newly({ ...NONE, ...k }, had).map((h) => h.id).sort();
const past = (more: Partial<Past>): Past => ({ man: 0, how: 'won', gates: 0, duels: 0, ...more } as Past), house = (men: number, wars: Past[]): House => ({ men: Array.from({ length: men }, () => ({})), wars } as unknown as House);

describe('R758: the honours of Conquest', () => {
  it('are the shipped list, each on a shelf, and none is called as one of a life is', () => {
    expect(HONOURS.map((h) => h.id).sort()).toEqual(SHIPPED);
    for (const h of HONOURS) { expect(honourApi(h.id)).toMatch(/^FC_CQ_[A-Z_]+$/); expect(SHELVES.some((s) => s.id === h.on)).toBe(true); expect(h.say.split(' ').length, h.say).toBeLessThanOrEqual(12); expect(h.say).toMatch(/\.$/); }
    expect(new Set(HONOURS.map((h) => h.name)).size).toBe(HONOURS.length);
    const life = new Set(ACHIEVEMENTS.map((a) => steamApiName(a.id))); for (const h of HONOURS) expect(life.has(honourApi(h.id))).toBe(false);
  });
  it('docs/CONQUEST_HONOURS.md lists each as it is', () => {
    const doc = readFileSync('docs/CONQUEST_HONOURS.md', 'utf8'); expect(doc.match(/^\| `FC_/gm)).toHaveLength(HONOURS.length);
    for (const h of HONOURS) expect(doc).toContain(`| \`${honourApi(h.id)}\` | ${h.name} | ${h.say} |`);
  });
  it('who has done nothing has none, and who has done all has all', () => {
    expect(ids({})).toEqual([]);
    const won = [laurel(FIRST.id), ...WARS.flatMap((w) => [laurel(w.id, 0, { level: 'hard', turns: 6, bands: 2 }), laurel(w.id, 1, { level: 'hard', turns: 6, bands: 2 })])];
    const days = BATTLES.flatMap((b) => ([0, 1] as const).map((k) => day(b.id, k, { medal: b.winner === k ? 'better' : 'turned' })));
    const all = { won, days, roads: [6], houses: [house(2, [past({ duels: 1 }), past({ gates: 1 }), past({}), past({ man: 1, paid: true })])], lessons: 5, worlds: ERAS.map((e) => ({ era: e.id, me: e.powers.findIndex((q) => q.look !== 'romans'), level: 'hard' as const, turns: 30 })) };
    expect(ids({ worlds: [{ era: 'heirs', me: 0, level: 'easy', turns: 20 }] })).toEqual(['cq_world']);
    expect(ids(all)).toEqual(SHIPPED); expect(newly({ ...NONE, ...all }, SHIPPED)).toEqual([]);
    for (const h of HONOURS) expect(farOf(h, { ...NONE, ...all })).toBe(h.of ?? 1);
  });
  it('the small first war is no great war, and an easy one wins none of the hard ones', () => {
    expect(ids({ won: [laurel(FIRST.id, 0, { turns: 5, bands: 0 })] })).toEqual(['cq_first']);
    const weak = WARS.find((w) => w.weaker !== undefined)!;
    expect(ids({ won: [laurel(weak.id, weak.weaker as 0 | 1, { level: 'easy', turns: 5, bands: 0 })] })).toEqual(['cq_war']);
    expect(ids({ won: [laurel(weak.id, weak.weaker as 0 | 1, { turns: 5, bands: 0 })] })).toEqual(['cq_sparing', 'cq_swift', 'cq_war', 'cq_weaker']);
    expect(ids({ days: [day('cannae', 0, { level: 'easy', medal: 'turned' })] })).toEqual(['cq_day', 'cq_turned']);
  });
  it('what the staff won is a day won, but not one of the hard ones; and what he won himself is kept before theirs', () => {
    const his = day('cannae', 0, { medal: 'turned', level: 'hard', staff: true }), mine = day('cannae', 0, { medal: 'turned' });
    expect(ids({ days: [his] })).toEqual(['cq_day']); expect(bestOf([his, mine], 'cannae' as Record1['id'], 0)).toBe(mine);
    expect(ids({ days: [mine] })).toEqual(['cq_cannae', 'cq_day', 'cq_turned']);
  });
  it('three wars must be of one man, and a lost one does not count', () => {
    expect(ids({ houses: [house(2, [past({}), past({}), past({ man: 1 })])] })).toEqual(['cq_heir']);
    expect(ids({ houses: [house(1, [past({}), past({ how: 'lost' }), past({})])] })).toEqual([]);
    expect(ids({ houses: [house(1, [past({}), past({}), past({})])] })).toEqual(['cq_veteran']);
  });
  it('what is half done is counted, and what was won stays won', () => {
    const k = { ...NONE, won: [laurel(WARS[0].id), laurel(WARS[0].id), laurel(WARS[1].id)] }, all = honourOf('cq_all_wars')!;
    expect(farOf(all, k)).toBe(2); expect(isWon(all, k)).toBe(false); expect(ids({}, ['cq_war'])).toEqual([]);
  });
});
