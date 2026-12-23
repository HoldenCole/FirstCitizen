// The fifth cycle's faults of rules and saves: what a debt can be paid with, whose war a name comes from, who speaks for a
// dead emperor when you killed him, and what a man inherits from his brother.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { inheritBonds } from '../src/engine/bonds';
import { childCourseBlocked } from '../src/engine/education';
import { COURSES } from '../src/data/schools';
import { oneStressHint } from '../src/engine/nature';
import { player } from '../src/engine/util';
import '../src/engine/game';

const start = (scenario: string, seed = 3) => createNewGame({ seed, scenario, background: 'nobilis', praenomen: 'Marcus', nomen: 'Tullius' });
const lender = (s: ReturnType<typeof start>) => Object.values(s.people).find((p) => p.alive && p.senator && p.familyId !== s.playerFamilyId)!;

describe('cycle 5: rules', () => {
  it('votes pay a debt once in ten years, never a great one, and never under the emperors', () => {
    const s = start('hannibal'), l = lender(s), o = EVENTS.debt_due.options[1], c = { pid: l.id };
    s.player.debts = [{ personId: l.id, amount: 68_000, due: 0 }];
    expect(o.blocked!(s, c)).toBeNull();
    s.player.debts[0].amount = 544_000;
    expect(o.blocked!(s, c)).toMatch(/210,000/);
    s.player.debts[0].amount = 68_000;
    o.effect(s, c);
    s.year += 5;
    s.player.debts = [{ personId: l.id, amount: 68_000, due: 0 }];
    expect(o.blocked!(s, c)).toMatch(/not long ago/);
  });
  it('a bond from a brother is told of the brother, and his father stays yours', () => {
    const s = start('hannibal'), l = lender(s);
    s.player.bonds = [{ pid: l.id, kind: 'gratia', why: 'he endorsed your candidacy when your father asked', since: s.year } as never];
    inheritBonds(s, 'brother');
    expect(s.player.bonds![0].why).toBe("he endorsed your brother's candidacy when your father asked");
  });
  it('a son goes abroad to study no sooner than his father could', () => {
    const s = start('hannibal'), me = player(s), boy = { ...me, birthYear: s.year - 17, diplomas: Object.keys(COURSES) } as never;
    const away = Object.entries(COURSES).filter(([, c]) => c.abroad && c.from !== undefined && c.from > s.year);
    expect(away.length).toBeGreaterThan(0);
    for (const [id] of away) expect(childCourseBlocked(s, { ...(boy as object), diplomas: Object.keys(COURSES).filter((x) => x !== id) } as never, id)).toMatch(/Not yet/);
  });
  it('the stress of a choice against your nature is not called less for it', () => {
    expect(oneStressHint('stress −4', { trait: 'ambitious', stress: 6 })).toMatch(/^stress \+2, because it is against your nature/);
    expect(oneStressHint('stress +5', { trait: 'ambitious', stress: 6 })).toMatch(/^stress \+11, more because/);
  });
  it('the dead emperor is yours to judge when you have his place', () => {
    const s = start('trajan'), old = s.people[s.princepsId!];
    old.alive = false; old.deathYear = s.year; s.princepsId = s.playerId;
    const e = EVENTS.deification_mine, c = { pid: old.id };
    expect(e.valid!(s, c)).toBe(true);
    expect(EVENTS.deification.text(s, c)).not.toMatch(/Hadrian/);
    for (const o of e.options) expect((o.hint as (...a: unknown[]) => string)(s, c)).not.toMatch(/new Princeps/);
  });
});
