// Round 451: dated days that keep their month and their start. A battle the sources date to its month is fought in it
// (data/histwars.ts `month`, engine/histwars.ts dueByDate): Carrhae in June 53 BC, its war begun in 54 BC (Ovid, Fasti
// 6.465–468; Plutarch, Crassus 17; Dio 40.12–13), Cannae on 2 August 216 BC (Gellius 5.17.5); the wedding at the
// Armenian court comes after Carrhae (Plutarch, Crassus 33: data/alliances.ts `after`); the AD 68 start reaches the day
// at Alexandria in AD 70 through a tribune's place on Vespasian's staff (engine/postings.ts; engine/colloquia.ts
// postAge); the 63 BC recruit marches with Pompey's army in Syria and stands at the Temple at sixteen (data/scenarios.ts
// catiline; engine/hierosolyma.ts).
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import type { Command, GameState, War } from '../src/engine/types';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { HIST_BY_ID, HIST_WARS } from '../src/data/histwars';
import { BONDS } from '../src/data/alliances';
import { datedAt, histWarsMonthly } from '../src/engine/histwars';
import { foreignWarsMonthly } from '../src/engine/foreignWars';
import { beatCame, bondInForce } from '../src/engine/foreignBonds';
import { binding } from '../src/engine/fidesRegum';
import { COLLOQUIA, canGo, colloquiaMonthly } from '../src/engine/colloquia';
import { TEMPLE_DAYS, there, holds as templeHolds } from '../src/engine/hierosolyma';
import { SCENARIOS } from '../src/data/scenarios';
import { PROVINCES } from '../src/data/world';
import { VESPASIAN_TRIBUNE, postingsMonthly } from '../src/engine/postings';
import { ACTIONS } from '../src/engine/actions';
import { addYears, age, player } from '../src/engine/util';
import { absMonth } from '../src/engine/courts';
import { botMonth } from '../src/sim/bots';

const WED = BONDS.find((b) => b.id === 'pacorus_wedding')!;
const ALEX = COLLOQUIA.find((c) => c.id === 'colq_alexandria')!;
const TEMPLE = TEMPLE_DAYS.find((d) => d.id === 'hier_pompeius')!;
const mo = (y: number, m: number) => y * 12 + m;
const start = (scenario: string, seed = 7, background = 'nobilis'): GameState =>
  createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario } as never);
/** Years from `from` to `to`, without a year 0. */
const years = (from: number, to: number): number[] => { const out: number[] = []; for (let y = from; y <= to; y = addYears(y, 1)) out.push(y); return out; };
/** When a war's chapter was told in the log: [year, month], or undefined. */
const toldAt = (s: GameState, title: string): [number, number] | undefined => {
  const l = s.log.find((x) => x.text.startsWith(`${title}: `));
  return l ? [l.year, l.month] : undefined;
};
/** The great wars alone, month by month (with the world beyond the frontier, if asked), as engine/turn.ts runs them. */
function wars(s: GameState, from: number, to: number, abroad = false, each?: (s: GameState) => void): void {
  for (const y of years(from, to)) for (let m = 0; m < 12; m++) {
    s.year = y; s.month = m;
    histWarsMonthly(s);
    if (abroad) foreignWarsMonthly(s);
    s.pending = [];
    each?.(s);
  }
}
const command = (province: string, war: string, until: number): Command =>
  ({ province, legions: 4, loyalty: 50, untilYear: until, extorted: 0, war, months: 6, campaign: { supply: 60, advance: 30, wins: 0 } }) as unknown as Command;

describe('R451: a battle the sources date keeps its month (data/histwars.ts `month`)', () => {
  it('every dated chapter has a year and a month, in the order of its war', () => {
    const dated: string[] = [];
    for (const def of HIST_WARS) {
      let last = -1e9;
      for (const ch of def.chapters) {
        if (ch.month === undefined) continue;
        dated.push(`${def.id}.${ch.id}`);
        expect(Number.isInteger(ch.month) && ch.month >= 0 && ch.month <= 11, `${def.id}.${ch.id}`).toBe(true);
        expect(ch.year, `${def.id}.${ch.id}`).toBeDefined();
        expect(datedAt(ch)!, `${def.id}.${ch.id}`).toBeGreaterThan(last);
        last = datedAt(ch)!;
      }
    }
    expect(dated).toEqual(expect.arrayContaining(['carrhae.carrhae', 'hannibal.cannae', 'hannibal.trasimene', 'hannibal.trebia', 'jewish.jerusalem']));
    expect(HIST_BY_ID.carrhae.chapters.find((c) => c.id === 'carrhae')!.month).toBe(5); // the Vestalia, 9 June
    expect(HIST_BY_ID.hannibal.chapters.find((c) => c.id === 'cannae')!.month).toBe(7); // a.d. IV Non. Sext., 2 August
    // the war of Carrhae begins in 54 BC, the year Crassus first crossed the Euphrates
    expect([HIST_BY_ID.carrhae.from, HIST_BY_ID.carrhae.to, HIST_BY_ID.carrhae.chance]).toEqual([-54, -54, 1]);
  });

  it('Carrhae: the war begins in 54 BC and the battle is fought in June 53 BC in every game; the wedding is told after it', () => {
    for (let seed = 1; seed <= 16; seed++) {
      const s = start('catiline', seed);
      s.world.wars = []; s.pending = [];
      wars(s, -55, -52, true, (t) => {
        // no wedding at the Armenian court before the battle, and nothing it binds
        if (!t.sflags.hwc_carrhae_carrhae) {
          expect(t.log.some((l) => l.text === WED.how), `seed ${seed} ${t.year}/${t.month}`).toBe(false);
          expect(bondInForce(t, WED)).toBe(false);
          expect(binding(t, 'armenia', 'parthia')).toBeUndefined();
        }
      });
      expect(s.sflags.hw_carrhae, `seed ${seed}`).toBe('-54');
      expect(toldAt(s, 'Carrhae'), `seed ${seed}`).toEqual([-53, 5]);
      const battle = s.log.findIndex((l) => l.text.startsWith('Carrhae: '));
      const wed = s.log.findIndex((l) => l.text === WED.how);
      expect(wed, `seed ${seed}`).toBeGreaterThan(battle);
      expect([s.log[wed].year, s.log[wed].month]).toEqual([-53, 5]);
      expect(s.log.filter((l) => l.text === WED.how).length).toBe(1);
      // from then on the wedding binds Artavasdes to Parthia
      expect(binding(s, 'armenia', 'parthia')?.id).toBe('pacorus_wedding');
    }
  });

  it('Carrhae comes to a commander of Syria in June 53 BC, never earlier, though he drives the war on', () => {
    const s = start('catiline');
    s.world.wars = []; s.pending = [];
    s.year = -54; s.month = 0;
    histWarsMonthly(s);
    const war = s.world.wars.find((w) => w.hist === 'carrhae')!;
    s.player.command = command('syria', war.id, -52);
    war.progress = 80;
    let asked: number | undefined;
    for (const y of years(-54, -53)) for (let m = 0; m < 12 && asked === undefined; m++) {
      s.year = y; s.month = m;
      if (y === -54 && m === 0) continue;
      histWarsMonthly(s);
      const p = s.pending.find((e) => e.eventId.startsWith('hwc_carrhae_'));
      if (p?.eventId === 'hwc_carrhae_carrhae') asked = mo(y, m);
      else if (p) EVENTS[p.eventId].options[0].effect(s, p.ctx);
      s.pending = [];
    }
    expect(asked).toBe(mo(-53, 5));
  });

  it('the other dated battles keep their months: the Trebia, Trasimene, Cannae, the Tolenus, Arausio, Tigranocerta, Jerusalem', () => {
    for (const seed of [1, 2, 3, 4]) {
      const h = start('hannibal', seed); h.pending = [];
      wars(h, -218, -216);
      expect(toldAt(h, 'The Trebia'), `seed ${seed}`).toEqual([-218, 11]);
      expect(toldAt(h, 'Lake Trasimene'), `seed ${seed}`).toEqual([-217, 5]);
      expect(toldAt(h, 'Cannae'), `seed ${seed}`).toEqual([-216, 7]);

      const so = start('social', seed); so.pending = [];
      // R526: the allies rise once Drusus is dead, in the autumn of 91 (this runs the wars alone, so he dies here)
      for (const p of Object.values(so.people)) if (p.hist === 'drusus') { p.alive = false; p.deathYear = -91; }
      wars(so, -91, -90);
      expect(toldAt(so, 'A Consul Falls'), `seed ${seed}`).toEqual([-90, 5]);

      const ci = start('gracchi', seed); ci.world.wars = []; ci.pending = [];
      wars(ci, -113, -105);
      expect(ci.sflags.hw_cimbri).toMatch(/^-1(09|1[0-3])$/);
      expect(toldAt(ci, 'Arausio'), `seed ${seed}`).toEqual([-105, 9]);

      const lu = start('social', seed); lu.world.wars = []; lu.pending = [];
      wars(lu, -74, -69);
      expect(lu.sflags.hw_lucullus).toMatch(/^-7[34]$/);
      expect(toldAt(lu, 'Tigranocerta'), `seed ${seed}`).toEqual([-69, 9]);
      // Tigranes was in the war, after Cabira, before Lucullus met him at his capital
      expect(lu.sflags.hwc_lucullus_cabira).toBeDefined();

      const je = start('nero', seed); je.pending = [];
      wars(je, 68, 70);
      expect(toldAt(je, 'The Siege of Jerusalem'), `seed ${seed}`).toEqual([70, 8]);
    }
  });

  it('a war held back from its chapters still waits, and the wedding waits with Carrhae; with no war it keeps June 53 BC', () => {
    const held = start('catiline');
    held.world.wars = [{ id: 'wc', name: 'the Parthians', province: 'syria', enemyStrength: 75, startedYear: -54, progress: 0, severity: 3, hist: 'carrhae', chapter: 0, chapterAt: -1e6 } as War];
    held.sflags.hw_carrhae = '-54'; held.flags.hwYear = -53;
    for (const y of years(-53, -51)) for (let m = 0; m < 12; m++) {
      held.year = y; held.month = m;
      const w = held.world.wars.find((x) => x.hist === 'carrhae');
      if (w) w.chapterAt = absMonth(held); // a chapter every month: none is due
      histWarsMonthly(held);
      foreignWarsMonthly(held);
      held.pending = [];
      if (!held.sflags.hwc_carrhae_carrhae) expect(held.log.some((l) => l.text === WED.how), `${y}/${m}`).toBe(false);
    }
    // the war ended by its date (October 51 BC) with Carrhae, lost; the wedding then, after it
    expect(toldAt(held, 'Carrhae')).toEqual([-51, 9]);
    const wl = held.log.find((l) => l.text === WED.how)!;
    expect([wl.year, wl.month]).toEqual([-51, 9]);

    const none = start('catiline');
    none.world.wars = []; none.pending = [];
    none.sflags.hw_carrhae = 'missed';
    for (let m = 0; m < 12; m++) {
      none.year = -53; none.month = m;
      expect(beatCame(none, WED)).toBe(m >= 5);
      foreignWarsMonthly(none);
    }
    const nl = none.log.find((l) => l.text === WED.how)!;
    expect([nl.year, nl.month]).toEqual([-53, 5]);
  });
});

describe('R451: the AD 68 start reaches the day at Alexandria (AD 70) on Vespasian\'s staff', () => {
  const vespasian = (s: GameState) => Object.values(s.people).find((p) => p.hist === 'vespasian')!;

  it('in the first spring a young man of a good house is offered a tribune\'s place in Judaea, once; he sails until the end of AD 70', () => {
    const s = start('nero', 3);
    s.pending = [];
    s.month = 1;
    postingsMonthly(s);
    expect(s.pending.some((p) => p.eventId === 'tribune_vespasian'), 'not before March').toBe(false);
    s.month = VESPASIAN_TRIBUNE.from;
    postingsMonthly(s);
    const p = s.pending.find((e) => e.eventId === 'tribune_vespasian')!;
    expect(p).toBeDefined();
    const ev = EVENTS.tribune_vespasian;
    expect(ev.valid!(s, p.ctx)).toBe(true);
    expect(ev.text(s, p.ctx)).toContain('Vespasian');
    expect(ev.text(s, p.ctx)).not.toMatch(/undefined|NaN/);
    expect(String(ev.options[0].hint!(s, p.ctx))).toMatch(/AD 70.*opinion \+15/);
    const v = vespasian(s);
    const before = v.opinion;
    const out = ev.options[0].effect(s, p.ctx);
    expect(s.player.staffPost).toEqual({ governorId: v.id, province: 'syria', role: 'tribune', untilYear: 70 });
    expect(s.player.inRome).toBe(false);
    expect(v.opinion - before).toBe(Math.min(15, 100 - before));
    expect(out).toContain(`His opinion +${v.opinion - before}`);
    // once only
    s.pending = [];
    delete s.player.staffPost;
    s.month = 4;
    postingsMonthly(s);
    expect(s.pending).toEqual([]);
    // a house of no rank, a man already serving, or another year: no offer
    const poor = start('nero', 3);
    poor.pending = []; poor.month = 2;
    poor.families[poor.playerFamilyId].prestige = 0; delete poor.flags.equestrian;
    postingsMonthly(poor);
    expect(poor.pending).toEqual([]);
    const late = start('nero', 3);
    late.pending = []; late.year = 69; late.month = 3;
    postingsMonthly(late);
    expect(late.pending).toEqual([]);
  });

  it('at eighteen, on the staff in Syria and in Caesar\'s favour, he stands at Alexandria; at seventeen, in Rome or elsewhere, he does not', () => {
    const at = (o: { age?: number; where?: string; opinion?: number } = {}) => {
      const s = start('nero', 3);
      s.pending = [];
      const v = vespasian(s);
      s.year = 70; s.month = ALEX.month;
      s.princepsId = v.id; s.era = 'principate';
      v.opinion = o.opinion ?? 30;
      const pc = player(s);
      pc.birthYear = 70 - (o.age ?? 18); pc.birthMonth = 0;
      if (o.where !== 'rome') s.player.staffPost = { governorId: v.id, province: o.where ?? 'syria', role: 'tribune', untilYear: 70 };
      return s;
    };
    expect(canGo(at(), ALEX)).toBe(true);
    expect(canGo(at({ where: 'aegyptus' }), ALEX)).toBe(true);
    expect(canGo(at({ age: 17 }), ALEX)).toBe(false);
    expect(canGo(at({ where: 'rome' }), ALEX)).toBe(false);
    expect(canGo(at({ where: 'gallia_transalpina' }), ALEX)).toBe(false);
    expect(canGo(at({ opinion: 10 }), ALEX)).toBe(false);
    // the other meetings keep the age of twenty-five for a man on a post
    const island = COLLOQUIA.find((c) => c.id === 'colq_island')!;
    expect(island.postAge).toBeUndefined();
    const s = at();
    colloquiaMonthly(s);
    expect(s.pending.some((p) => p.eventId === 'colq_alexandria')).toBe(true);
  });

  it('played from January AD 68: the offer comes, the tribune serves, Vespasian is Caesar, and the day at Alexandria comes to him', () => {
    let reached = 0;
    for (const seed of [1, 2, 3, 4]) {
      const s = start('nero', seed);
      let took = false, day = false;
      while (!s.gameOver && absMonth(s) <= mo(70, ALEX.month)) {
        const pc = player(s);
        pc.health = 100;
        // the tribune's own answers, wherever they wait among the month's events: he takes the post, and like his
        // general he stays at it while Rome changes masters in 68–69 (eraEvents.ts civil_war, option 2: 'Stay at your
        // post, far from Italy, and wait.'); the bot answers the rest
        for (let k = 0, i; k < 20 && (i = s.pending.findIndex((p) => p.eventId === 'tribune_vespasian' || p.eventId === 'civil_war')) >= 0; k++) {
          const [p] = s.pending.splice(i, 1);
          s.pending.unshift(p);
          resolveEvent(s, p.eventId === 'civil_war' ? 2 : 0);
        }
        took ||= s.log.some((l) => l.text.startsWith(`${EVENTS.tribune_vespasian.title(s, {})}: Go out to Judaea`));
        if (s.pending.some((p) => p.eventId === 'colq_alexandria')) day = true;
        // a tribune who serves his general well
        if (s.player.staffPost && s.month % 2 === 0) ACTIONS.find((a) => a.id === 'staff_duty')!.run(s);
        botMonth(s, 'careerist');
      }
      if (s.pending.some((p) => p.eventId === 'colq_alexandria')) day = true;
      expect(took, `seed ${seed}: the offer in AD 68`).toBe(true);
      // a death in the field, or a sentence the courts give for something else, ends his service as it would any man's
      if (s.gameOver || !player(s).alive || player(s).exiled) continue;
      expect(age(s, player(s))).toBe(18);
      expect(s.player.staffPost?.province, `seed ${seed}`).toBe('syria');
      expect(s.people[s.princepsId!]?.hist).toBe('vespasian');
      expect(day, `seed ${seed}: Vespasian's opinion ${vespasian(s).opinion}`).toBe(true);
      reached++;
    }
    expect(reached, 'games where he lived and kept his place').toBeGreaterThanOrEqual(3);
  }, 100_000);
});

describe('R451: the 63 BC recruit marches with Pompey\'s army in Syria, and stands at the Temple at sixteen', () => {
  it('the levy is Syria, with Pompey\'s legions, which stay there through the year', () => {
    const sc = SCENARIOS.find((x) => x.id === 'catiline')!;
    expect(sc.levy).toBe('syria');
    expect(sc.garrison).toBe('gallia_transalpina');
    const s = start('catiline', 7, 'miles');
    expect(s.player.soldier?.province).toBe('syria');
    expect(s.log.some((l) => l.text.endsWith('marches for Syria to join Pompey\'s legions.'))).toBe(true);
    expect(s.flags.soldierIdle).toBe(4 - sc.levyStays!);
    // another start's conscript is told as before
    const h = start('hannibal', 7, 'miles');
    expect(h.log.some((l) => l.text.endsWith(`marches for ${PROVINCES[h.player.soldier!.province].name}.`))).toBe(true);
  });

  it('a recruit of sixteen in Syria is at the Temple in September 63 BC; one of fifteen is not, nor anyone at another day under seventeen', () => {
    const s = start('catiline', 7, 'miles');
    s.year = -63; s.month = TEMPLE.month;
    expect(age(s, player(s))).toBe(16);
    expect(TEMPLE.minAge).toBe(16);
    expect(templeHolds(s, TEMPLE)).toBe(true);
    expect(there(s, TEMPLE)).toBe(true);
    player(s).birthYear = -78;
    expect(there(s, TEMPLE)).toBe(false);
    const aelia = TEMPLE_DAYS.find((d) => d.id === 'hier_aelia')!;
    expect(aelia.minAge).toBeUndefined();
  });

  it('played from January 63 BC: no orders take him from Syria, and the Temple day comes to him in September', () => {
    for (const seed of [1, 2, 3]) {
      const s = start('catiline', seed, 'miles');
      const seen: string[] = [];
      while (!s.gameOver && absMonth(s) <= mo(-63, TEMPLE.month)) {
        player(s).health = 100;
        for (let k = 0; k < 30 && s.pending.length; k++) { const id = s.pending[0].eventId; seen.push(id); resolveEvent(s, id === 'hg_hier_tower' ? 1 : 0); } // he does not climb the tower, where one may die
        if (absMonth(s) <= mo(-63, TEMPLE.month)) endMonth(s);
      }
      seen.push(...s.pending.map((p) => p.eventId));
      expect(seen, `seed ${seed}`).not.toContain('soldier_orders');
      expect(s.player.soldier?.province, `seed ${seed}`).toBe('syria');
      expect(seen, `seed ${seed}`).toContain('hier_pompeius');
    }
  }, 100_000);
});
