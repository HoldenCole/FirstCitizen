// Cycle 4, the rules: no scene without an answer, and three sums that went wrong.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { absMonth } from '../src/engine/courts';
import { inaugurate } from '../src/engine/elections';
import { createNewGame } from '../src/engine/newgame';
import { endMonth } from '../src/engine/turn';
import { netWorth, wipeDebts } from '../src/engine/util';
import { build, type Recipe } from './fixtures/eventStates';

const RECIPES = JSON.parse(readFileSync(new URL('./fixtures/allEvents.json', import.meta.url), 'utf8')) as Recipe[];

describe('a scene can always be answered', () => {
  it('even by a man with nothing', () => {
    const stuck: string[] = []; let last = 0;
    for (const r of RECIPES) {
      const s = build(r), ev = EVENTS[r.id], pe = s.pending[0];
      if (!ev || !pe) continue;
      s.player.money = -40; s.player.influence = 0; s.player.clients = 0;
      const open = ev.options.filter((o) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx));
      if (ev.options.length && !open.length) stuck.push(r.id);
      if (open.length === 1 && open[0].hint?.(s, pe.ctx) === 'Stress +2') last++;
    }
    expect(stuck).toEqual([]);
    expect(last).toBeGreaterThan(0);
  });
  it('the last answer is not shown while there is another', () => {
    const r = RECIPES.find((x) => x.id === 'lib_ludus')!, s = build(r);
    s.player.money = 50_000;
    const o = EVENTS.lib_ludus.options.at(-1)!;
    expect(o.hidden!(s, s.pending[0].ctx)).toBe(true);
    s.player.money = -40;
    expect(o.hidden!(s, s.pending[0].ctx)).toBe(false);
    expect(optionLabel(s, o, s.pending[0].ctx)).toMatch(/Teach him/);
    const n = s.pending.length; resolveEvent(s, EVENTS.lib_ludus.options.length - 1);
    expect(s.pending.length).toBeLessThan(n);
  });
});

describe('ventures and debts', () => {
  it('a moment on the way is about its own venture, though another came home before it was read', () => {
    const s = build(RECIPES.find((x) => x.id === 'venture_moment')!), due = absMonth(s) + 3;
    s.player.ventures = [{ kind: 'wine_gaul', stake: 1000, due: due - 3, odds: 1 }, { kind: 'grain_sicily', stake: 4000, due, odds: 0.5, moment: 1 }];
    s.pending = [{ eventId: 'venture_moment', ctx: { i: 1, what: 'grain_sicily', due, stake: 4000, kind: 'partner' } }];
    s.player.ventures.shift();
    expect(EVENTS.venture_moment.valid!(s, s.pending[0].ctx)).toBe(true);
    s.player.ventures = [];
    expect(EVENTS.venture_moment.valid!(s, s.pending[0].ctx)).toBe(false);
  });
  it('the same votes cannot pay two debts', () => {
    const r = RECIPES.find((x) => x.id === 'debt_due')!, s = build(r), c = s.pending[0].ctx;
    const o = EVENTS.debt_due.options.find((x) => /in votes/.test(x.label))!;
    delete s.flags[Object.keys(s.flags).find((k) => k.startsWith('rivalConsul_')) ?? ''];
    s.player.debts!.find((x) => x.personId === c.pid)!.amount = 68_000; // a debt that votes can pay
    expect(o.blocked!(s, c)).toBeNull();
    s.flags.rivalConsul_someone = s.year;
    expect(o.blocked!(s, c)).toMatch(/promised/);
  });
});

describe('the throne, the debts and the turn of the age', () => {
  const plain = (year: number) => { const s = createNewGame({ seed: 5, scenario: 'nero', background: 'nobilis', praenomen: 'Lucius', nomen: 'Rufius' }); s.year = year; return s; };
  it('an emperor who is also chief priest keeps his title through January', () => {
    const s = plain(120), pc = s.people[s.playerId];
    s.princepsId = pc.id; pc.currentOffice = 'princeps'; pc.offices.push({ office: 'princeps', year: 118 });
    s.magistrates.pontifex_maximus = [pc.id];
    inaugurate(s);
    expect(pc.currentOffice).toBe('princeps');
    pc.currentOffice = undefined; inaugurate(s); // a save from before
    expect(pc.currentOffice).toBe('princeps');
  });
  it('borrowed money is not a fortune, and a cancelled debt is gone from both books', () => {
    const s = plain(-60), had = netWorth(s);
    s.player.money += 100_000; s.player.debts = [{ personId: 'x', amount: 133_000, due: 0 }];
    expect(netWorth(s)).toBeLessThan(had);
    s.flags.loanBook = 200_000; s.player.loans = [{ personId: 'x', amount: 5_000, year: -61 }];
    expect(wipeDebts(s)).toEqual([205_000, 133_000]);
    expect(s.flags.loanBook).toBe(0);
  });
  it('a venture out over the turn of the age comes home in its month', () => {
    const s = plain(-1); s.month = 11;
    s.player.ventures = [{ kind: 'wine_gaul', stake: 1000, due: absMonth(s) + 6, odds: 1, moment: 1 }];
    endMonth(s);
    expect(s.year).toBe(1);
    expect(s.player.ventures![0].due - absMonth(s)).toBe(5);
  });
});
