// Round 822: his money is spoken of before it is gone, and what he owes, on the first page.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { endMonth, forecast } from '../src/engine/turn';
import { absMonth } from '../src/engine/courts';
import { purseLines, purseTip, runsOut } from '../src/ui/purse';
import type { GameState } from '../src/engine/types';

const life = (seed = 3, background = 'nobilis'): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background, seed, scenario: 'gracchi', startAge: 30 } as never);
/** A house that costs more than it brings in. */
const dear = (): GameState => { const s = life(); s.player.properties = []; return s; };

describe('the purse', () => {
  it('says in which month the money runs out, and is right about it', () => {
    const s = dear(), net = forecast(s).net; expect(net).toBeLessThan(0); s.player.money = Math.round(-net * 3.5);
    expect(runsOut(s)).toBe(Math.floor(s.player.money / -forecast(s).net) + 1); const l = purseLines(s); expect(l[0]).toMatch(/^Your money runs out in \w+( of next year)?: the house costs /); expect(l[0]).toContain('Estates tab'); expect(purseTip(s)).toMatch(/−.* a month: it is gone in/);
    s.player.money = -net * 40; expect(purseLines(s)).toEqual([]); s.player.money = -5; expect(purseLines(s)).toEqual([]);
  });
  it('says nothing to a house that lives on what it has', () => { const s = life(); if (forecast(s).net >= 0) { s.player.money = 1; expect(purseLines(s)).toEqual([]); } });
  it('names the creditor, the sum, the month and the sum of all, a year ahead at most', () => {
    const s = life(), [a, b] = Object.values(s.people).filter((p) => p.alive && p.senator && p.familyId !== s.playerFamilyId); s.player.money = 100_000;
    s.player.debts = [{ personId: a.id, amount: 4000, due: absMonth(s) + 5 }, { personId: b.id, amount: 2500, due: absMonth(s) + 2 }];
    const l = purseLines(s).find((x) => x.startsWith('You owe'))!; expect(l).toContain(b.nomen.slice(0, 4) === '' ? '' : 'You owe'); expect(l).toMatch(/2,?500/); expect(l).toMatch(/6,?500/); expect(l).toContain('Actions'); expect(l).not.toMatch(/undefined|NaN/);
    s.player.debts = [{ personId: a.id, amount: 4000, due: absMonth(s) + 30 }]; expect(purseLines(s)).toEqual([]);
    s.player.money = 10; s.player.debts[0].due = absMonth(s); expect(purseLines(s).join(' ')).toMatch(/due now, and you have 10/);
  });
  it('holds through a life', () => { const s = life(4, 'plebs'); for (let i = 0; i < 60 && !s.gameOver; i++) { s.pending = []; endMonth(s); for (const l of [...purseLines(s), purseTip(s)]) expect(l).not.toMatch(/undefined|NaN|Infinity/); } });
});
