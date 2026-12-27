// R850: what the history buyer of the twenty-first price check met. A man who rode to Cannae fights there on the day Rome wins too,
// and is told what turned it; he is at home until the column leaves; nobody made up bears a consul's name; sums have a coin.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { hingeDaysMonthly } from '../src/engine/hingeDays';
import { scenePlace } from '../src/engine/place';
import { postFor } from '../src/engine/locus';
import { beginPost, endPugna, orderPugna, pugnaOver } from '../src/engine/pugna';
import { wiseOrders } from '../src/engine/acies';
import { withHer } from '../src/engine/partus';
import { honosBegin } from '../src/engine/honos';
import { FASTI } from '../src/data/fasti';
import { coinWords } from '../src/data/coinage';
import { TIES } from '../src/engine/tieAbroad';
import { SESSION_FIT } from '../src/data/sessions';
import { resolveEvent } from '../src/engine/game';
import type { GameState } from '../src/engine/types';

const life = (seed: number, over: Record<string, unknown> = {}): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'hannibal', ...over } as never); s.pending = []; return s; };
const won = (seed: number): GameState => {
  const s = life(seed); s.year = -216; s.month = 8; s.people[s.playerId].birthYear = -246; s.flags.cannaeArmy = 1; s.flags.cannAway = 1; s.player.inRome = false; s.sflags.hwc_hannibal_cannae = 'won';
  s.log.push({ year: -216, month: 7, text: 'Cannae: the legions hold.', kind: 'war' } as never);
  s.pending = [{ eventId: 'han_field_won', ctx: {} }]; return s;
};

describe('R850: Cannae, on the day that Rome wins it', () => {
  it('is fought from his own post, told first, and headed by the place', () => {
    const s = won(5); hingeDaysMonthly(s);
    expect(s.pending.map((e) => e.eventId)).toEqual(['han_field_won']); expect(s.log.some((l) => /Cannae: the legions/.test(l.text))).toBe(false);
    expect(scenePlace(s, 'han_field_won').where).toBe('at Cannae'); expect(postFor(s)?.id).toBe('cannae');
    let held = 0;
    for (let k = 0; k < 20; k++) {
      const t = won(30 + k), g = beginPost(t)!; while (!pugnaOver(g)) orderPugna(t, wiseOrders(g.a!));
      expect(g.a!.over).toBe('won'); const e = endPugna(t)!; expect(t.flags.cannaeArmy).toBeUndefined(); if (e.won === 'won') held++;
      if (t.people[t.playerId].alive) expect(e.told).toMatch(/going back across the river/);
    }
    expect(held).toBeGreaterThan(5);
  });
  it('and the written answers say how it ended', () => {
    for (const i of [0, 1]) { const s = won(9); expect(resolveEvent(s, i)).toMatch(/across the river/); expect(s.flags.cannaeArmy).toBeUndefined(); }
    expect(EVENTS.han_field_won.text(won(9), {})).toMatch(/told the consul/);
  });
});

describe('R850: smaller faults', () => {
  it('he is at home for a birth until the column leaves', () => {
    const s = life(3); const me = s.people[s.playerId], w = Object.values(s.people).find((p) => p.gender === 'f' && p.alive && !p.spouseId)!; me.spouseId = w.id; w.spouseId = me.id; const k = { ...me, id: 'kid', motherId: w.id }; s.people.kid = k as never;
    s.flags.cannaeArmy = 1; s.player.inRome = true; expect(withHer(s, { childId: 'kid' })).toBe(true); s.player.inRome = false; expect(withHer(s, { childId: 'kid' })).toBe(false);
  });
  it('the enemy of a first year in office bears no consul\'s name', () => {
    for (let i = 0; i < 40; i++) {
      const s = life(300 + i, { startAge: 30 }); s.people[s.playerId].currentOffice = 'tribune_plebs'; const h = honosBegin(s); if (!h) continue; const f = s.people[h.foe], n = [f.praenomen, f.nomen, f.cognomen].filter(Boolean).join('|');
      for (let y = f.birthYear + 20; y <= f.birthYear + 75; y++) expect(FASTI[y] ?? []).not.toContain(n);
    }
  });
  it('a sum of the treasury has a coin', () => {
    expect(coinWords('Treasury −3,000,000. Unrest −6', -63)).toMatch(/15\.0M denarii\. Unrest/); expect(coinWords('treasury +10,000/month', -63)).toMatch(/denarii\/month/); expect(coinWords('the treasury +250,000 denarii', -63)).not.toMatch(/denarii denarii/);
  });
  it('a poor man\'s friend abroad came by his uncle, and her list is not made in the month of the wedding', () => {
    for (const t of TIES) if (t.bgs.includes('plebs')) expect(t.how({ year: 20 } as never, 'plebs', 'X', 'Y'), t.id).not.toMatch(/Your father (?:carried|loaded|bought|drove|sailed|kept|unloaded)/);
    expect(SESSION_FIT.uxor[1]!({ hall: true, long: false } as never)).toBe(false); expect(SESSION_FIT.uxor[1]!({ hall: true, long: true } as never)).toBe(true);
  });
});

describe('R850: a lender before Christ', () => {
  it('answers in words in every month of every age', () => {
    for (const scenario of ['hannibal', 'tiberius']) for (let m = 0; m < 12; m++) {
      const s = life(7, { scenario, startAge: 30 }), who = Object.values(s.people).find((p) => p.senator && p.alive && p.id !== s.playerId)!; s.month = m;
      s.player.debts = [{ personId: who.id, amount: 1000, due: s.year * 12 + m, at: s.year * 12 + m - 36 } as never]; who.opinion = 60; s.pending = [{ eventId: 'debt_due', ctx: { pid: who.id } }];
      const i = EVENTS.debt_due.options.findIndex((o) => /three more years/.test(o.label)), said = resolveEvent(s, i);
      expect(said, `${scenario} ${m}`).toMatch(/You now owe/); expect(said, `${scenario} ${m}`).not.toMatch(/undefined/);
    }
  });
});
