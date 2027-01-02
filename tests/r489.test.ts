// R489: every man of Cannae. The Senate's decree of 215 BC took the whole remnant of the army (Livy 23.25.7, 24.18.7–9):
// it now finds the young noble who rode out with the eight legions and lived, and the man home from Hannibal's camp,
// once he is home and free to hear it, while the war lasts and before 204 BC; and a soldier whose legion lies in Sicily
// in those years is asked once whether he will go over to the legions of Cannae.
import { describe, expect, it } from 'vitest';
import '../src/engine/game'; // every module's scenes and actions
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import type { GameState, War } from '../src/engine/types';
import { CANN, cannensesMonthly, cannensis } from '../src/engine/cannenses';
import { comeHome, takeCaptive } from '../src/engine/captivitas';
import { decreeHolds } from '../src/engine/soldier';
import { HIST_BY_ID } from '../src/data/histwars';

function game(year: number, month = 3, seed = 5): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'hannibal', startAge: 22 } as never);
  s.year = year; s.month = month;
  s.pending = []; s.log = [];
  s.player.money = 20_000;
  s.player.inRome = true;
  delete s.player.soldier;
  const pc = s.people[s.playerId];
  pc.currentOffice = undefined; pc.exiled = false;
  const def = HIST_BY_ID.hannibal;
  s.world.wars = s.world.wars.filter((w) => w.hist !== 'hannibal');
  s.world.wars.push({ id: 'w_h', name: def.name, province: def.province, enemyStrength: 60, startedYear: -218, progress: 30, severity: 3, hist: 'hannibal', chapter: 3, chapterAt: -1e6 } as War);
  return s;
}
const at = (s: GameState, y: number, m: number) => { s.year = y; s.month = m; };
const ids = (s: GameState) => s.pending.map((p) => p.eventId);
const idx = (id: string, label: RegExp) => { const i = EVENTS[id].options.findIndex((o) => label.test(o.label)); expect(i, `${id} ${label}`).toBeGreaterThanOrEqual(0); return i; };
const stats = (s: GameState, n: number) => { s.people[s.playerId].stats = { oratory: n, martial: n, intrigue: n, stewardship: n, learning: n } as never; };

describe('R489: the decree finds the men of Cannae at home', () => {
  it('the horseman who lived waits for the decree of March 215 BC, then hears it', () => {
    const s = game(-216, 9);
    s.flags.cannHome = 1;
    cannensesMonthly(s);
    expect(ids(s)).toEqual([]);
    at(s, -215, 2); cannensesMonthly(s);
    expect(ids(s)).toEqual([]);
    at(s, -215, 3); cannensesMonthly(s);
    expect(ids(s)).toEqual(['cann_reditus']);
    expect(s.pending[0].ctx.how).toBe('eques');
    expect(EVENTS.cann_reditus.text(s, s.pending[0].ctx)).toMatch(/does not spare the horsemen/);
    cannensesMonthly(s); // queued once
    expect(ids(s)).toEqual(['cann_reditus']);
    const dig = s.people[s.playerId].dignitas;
    resolveEvent(s, idx('cann_reditus', /^Go to Sicily/));
    expect(s.player.soldier?.province).toBe('sicilia');
    expect(cannensis(s)).toBe(true);
    expect(decreeHolds(s)).toMatch(/decree/);
    expect(s.flags.cannHome).toBeUndefined();
    expect(s.flags.cd_decree).toBe(1);
    expect(s.people[s.playerId].dignitas).toBe(Math.max(0, dig + CANN.reditDig));
    expect(s.player.houseHistory.at(-1)).toMatch(/rode out with the eight legions to Cannae, lived, and was sent to Sicily/);
    // he is in the thread now: Syracuse's engines come in April 213 BC
    s.pending = [];
    at(s, -213, 4); cannensesMonthly(s);
    expect(ids(s)).toEqual(['cann_engines']);
  });

  it('staying at home: the fathers look away, or the censors strike him from his tribe', () => {
    for (const [n, ok] of [[40, true], [-20, false]] as const) {
      const s = game(-214, 5, 6); // (the check is 95% or 5%: a seed in which neither long chance comes up)
      s.flags.cannHome = 1;
      stats(s, n);
      cannensesMonthly(s);
      const pc = s.people[s.playerId];
      pc.dignitas = 40; s.player.popularity = 40;
      const hint = EVENTS.cann_reditus.options[1].hint!(s, s.pending[0].ctx) as string;
      expect(hint).toMatch(/^Intrigue check (95|5)%/);
      expect(hint).toContain('take your public horse');
      resolveEvent(s, idx('cann_reditus', /^Stay in Rome/));
      expect(s.flags.cannHome).toBeUndefined();
      expect(s.player.soldier).toBeUndefined();
      if (ok) expect(pc.dignitas).toBe(40 + CANN.stayDig);
      else {
        expect(pc.dignitas).toBe(40 + CANN.markDig);
        expect(s.player.popularity).toBe(40 + CANN.markPop);
        expect(s.player.houseHistory.at(-1)).toMatch(/struck from his tribe by the censors/);
      }
    }
  });

  it('a man taken at Cannae and home from Hannibal\'s camp is on the list; one taken in another battle is not', () => {
    const s = game(-216, 8);
    takeCaptive(s, 'hannibal', 'ranks', 'cannae');
    expect(s.flags.captCannae).toBe(1);
    at(s, -214, 6);
    comeHome(s, 'escape');
    expect(s.flags.captCannae).toBeUndefined();
    expect(s.flags.cannHome).toBe(2);
    s.pending = [];
    cannensesMonthly(s);
    expect(ids(s)).toEqual(['cann_reditus']);
    expect(s.pending[0].ctx.how).toBe('captivus');
    const text = EVENTS.cann_reditus.text(s, s.pending[0].ctx);
    expect(text).toMatch(/home from Hannibal's camp/);
    expect(EVENTS.cann_reditus.options[1].hint!(s, s.pending[0].ctx)).not.toContain('public horse');
    resolveEvent(s, 0);
    expect(s.player.houseHistory.at(-1)).toMatch(/came home from Hannibal's camp and was sent to Sicily/);
    // the Trebia's captives are not men of Cannae
    const t = game(-218, 12);
    takeCaptive(t, 'hannibal', 'ranks', 'trebia');
    at(t, -214, 6);
    comeHome(t, 'escape');
    expect(t.flags.cannHome).toBeUndefined();
  });

  it('the Cannae arc\'s own exits mark him: the field survived, the camp escaped or bought out of', () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const s = game(-216, 8, seed);
      const id = s.playerId;
      s.pending = [{ eventId: 'han_field', ctx: {} }];
      resolveEvent(s, 0); // cut your way out: 15% he dies, and his heir is head of the house
      if (!s.people[id].alive || s.playerId !== id) continue;
      expect(s.flags.cannHome).toBe(1);
    }
    const s = game(-216, 9);
    s.flags.cannaeCaptive = 1;
    s.pending = [{ eventId: 'han_captive', ctx: {} }];
    resolveEvent(s, idx('han_captive', /^Buy your own freedom/));
    expect(s.flags.cannaeCaptive).toBeUndefined();
    expect(s.flags.cannHome).toBe(2);
  });

  it('it waits for him out of office and in Rome, and gives up when it is too late', () => {
    const s = game(-215, 3);
    s.flags.cannHome = 2;
    s.people[s.playerId].currentOffice = 'quaestor' as never;
    cannensesMonthly(s);
    expect(ids(s)).toEqual([]);
    s.people[s.playerId].currentOffice = undefined;
    s.player.inRome = false;
    cannensesMonthly(s);
    expect(ids(s)).toEqual([]);
    s.player.inRome = true;
    cannensesMonthly(s);
    expect(ids(s)).toEqual(['cann_reditus']);
    // 204 BC: Scipio has taken the legions to Africa, and nobody comes for a man at home
    const late = game(-204, 3);
    late.flags.cannHome = 1;
    cannensesMonthly(late);
    expect(ids(late)).toEqual([]);
    expect(late.flags.cannHome).toBeUndefined();
    // the war over
    const peace = game(-214, 3);
    peace.flags.cannHome = 1;
    peace.world.wars = [];
    cannensesMonthly(peace);
    expect(peace.flags.cannHome).toBeUndefined();
  });
});

describe('R489: the legions of Cannae fill their ranks in Sicily', () => {
  const soldier = (s: GameState, province: string) => {
    s.player.soldier = { province, rank: 1, renown: 10, regard: 50, bond: 50, campaigns: 2, wounds: 0, enlistedYear: -216, comrades: [], lastFight: -1e6 } as never;
    s.player.inRome = false;
  };
  it('a soldier in Sicily is asked once, and may go over', () => {
    const s = game(-214, 4);
    soldier(s, 'sicilia');
    cannensesMonthly(s);
    expect(ids(s)).toEqual(['cann_supplementum']);
    for (const o of EVENTS.cann_supplementum.options) expect(o.hint!(s, {}) as string).toMatch(/\d/);
    resolveEvent(s, idx('cann_supplementum', /^Go over/));
    expect(cannensis(s)).toBe(true);
    expect(s.player.soldier!.regard).toBe(50 + CANN.suppRegard);
    expect(s.player.soldier!.renown).toBe(10 + CANN.suppRenown);
    expect(s.player.houseHistory.at(-1)).toMatch(/went over to the legions of Cannae/);
  });
  it('staying with his own legion keeps him free of the decree, and he is not asked again', () => {
    const s = game(-214, 4);
    soldier(s, 'sicilia');
    cannensesMonthly(s);
    resolveEvent(s, idx('cann_supplementum', /^Stay/));
    expect(s.flags.cannensis).toBeUndefined();
    expect(s.player.soldier!.bond).toBe(50 + CANN.suppBond);
    for (let m = 0; m < 12; m++) { s.pending = []; cannensesMonthly(s); expect(ids(s)).toEqual([]); }
  });
  it('not outside Sicily, before the decree, or after 205 BC', () => {
    for (const [y, m, prov] of [[-214, 4, 'italia'], [-215, 2, 'sicilia'], [-204, 4, 'sicilia']] as const) {
      const s = game(y, m);
      soldier(s, prov);
      cannensesMonthly(s);
      expect(ids(s), `${y} ${m} ${prov}`).toEqual([]);
    }
  });
});
