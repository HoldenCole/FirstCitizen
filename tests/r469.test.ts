// R469: the legions of Cannae. A soldier who lives through the rout is sent to Sicily by the Senate's decree and held
// there until Hannibal is out of Italy; he sees Syracuse fall, may cross to Africa with Scipio and stand at Zama, and
// comes home with land. A staff officer who reaches Canusium is there the night Scipio draws his sword.
import { describe, expect, it } from 'vitest';
import '../src/engine/game'; // every module's scenes and actions
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import type { GameState, War } from '../src/engine/types';
import { CANN, CANN_FLAGS, cannensesMonthly, cannensis, ladderOdds } from '../src/engine/cannenses';
import { captivitasMonthly, captive } from '../src/engine/captivitas';
import { decreeHolds } from '../src/engine/soldier';
import { ACTIONS } from '../src/engine/actions';
import { HIST_BY_ID } from '../src/data/histwars';
import { eligibility } from '../src/engine/elections';
import { takeCaptive } from '../src/engine/captivitas';
import * as fx from '../src/engine/effects';

function game(year: number, seed = 5): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'plebs', seed, scenario: 'hannibal', startAge: 22 } as never);
  s.year = year;
  s.month = 3;
  s.pending = [];
  s.player.money = 5000;
  // the war with Hannibal is on
  const def = HIST_BY_ID.hannibal;
  s.world.wars = s.world.wars.filter((w) => w.hist !== 'hannibal');
  s.world.wars.push({ id: 'w_h', name: def.name, province: def.province, enemyStrength: 60, startedYear: -218, progress: 30, severity: 3, hist: 'hannibal', chapter: 3, chapterAt: -1e6 } as War);
  return s;
}
const soldier = (s: GameState, province = 'italia', rank = 1) => {
  s.player.soldier = { province, rank, renown: 10, regard: 50, bond: 50, campaigns: 2, wounds: 0, enlistedYear: -218, comrades: [], lastFight: -1e6 } as never;
  s.player.inRome = false;
};
const idx = (id: string, label: RegExp) => { const i = EVENTS[id].options.findIndex((o) => label.test(o.label)); expect(i, `${id} ${label}`).toBeGreaterThanOrEqual(0); return i; };
const at = (s: GameState, y: number, m: number) => { s.year = y; s.month = m; };
/** Run the module once and resolve what it queued with the option matching `label`. */
function step(s: GameState, id: string, label: RegExp): string {
  s.pending = [];
  cannensesMonthly(s);
  expect(s.pending.map((p) => p.eventId)).toEqual([id]);
  return resolveEvent(s, idx(id, label)) as unknown as string;
}
/** A stat high enough that every check passes (95%). */
const sure = (s: GameState) => { const pc = s.people[s.playerId]; pc.stats = { oratory: 30, martial: 30, intrigue: 30, stewardship: 30, learning: 30 } as never; };
const hopeless = (s: GameState) => { const pc = s.people[s.playerId]; pc.stats = { oratory: 0, martial: 0, intrigue: 0, stewardship: 0, learning: 0 } as never; };

describe('R469: the legions of Cannae', () => {
  it('a soldier who breaks out of the rout at Cannae is marked for the decree; one who surrenders is not', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = game(-216, seed);
      at(s, -216, 7);
      soldier(s);
      sure(s);
      s.sflags.hwLost = 'w_h|hannibal|cannae|ranks';
      captivitasMonthly(s);
      expect(s.pending.map((p) => p.eventId)).toContain('capt_rout');
      s.pending = s.pending.filter((p) => p.eventId === 'capt_rout');
      resolveEvent(s, 0); // cut through to Canusium (95%)
      if (captive(s)) continue; // the 5%
      expect(s.flags.cannRanks).toBe(1);
      return;
    }
    throw new Error('no seed broke out');
  });

  it('the arc\'s own volunteer at Cannae is not routed twice', () => {
    const s = game(-216);
    at(s, -216, 7);
    soldier(s);
    s.flags.cannaeArmy = 1;
    s.sflags.hwLost = 'w_h|hannibal|cannae|ranks';
    captivitasMonthly(s);
    expect(s.pending.some((p) => p.eventId === 'capt_rout')).toBe(false);
  });

  it('the decree waits for 215 BC, sends him to Sicily and holds him: no discharge, no new orders', () => {
    const s = game(-216);
    at(s, -216, 9);
    soldier(s);
    s.flags.cannRanks = 1;
    cannensesMonthly(s);
    expect(s.pending).toEqual([]);
    at(s, -215, 3);
    step(s, 'cann_decree', /^Go to Sicily/);
    expect(s.player.soldier!.province).toBe('sicilia');
    expect(cannensis(s)).toBe(true);
    expect(decreeHolds(s)).toMatch(/Hannibal is out of Italy/);
    // the action and the discharge options are closed while the decree holds
    const leave = ACTIONS.find((a) => a.id === 'legion_leave')!;
    expect(leave.blocked!(s)).toMatch(/decree/);
    s.player.soldier!.campaigns = 9;
    expect(EVENTS.soldier_discharge.options[0].blocked!(s, {})).toMatch(/decree/);
    expect(EVENTS.soldier_orders.options[1].blocked!(s, {})).toMatch(/decree/);
    // the journey is on the map of his life
    expect(s.player.journeys?.some((j) => j.place === 'sicilia' && j.what === 'ranks')).toBe(true);
  });

  it('a deserter who gets away is out of the army and marked; one who is caught is flogged and shipped', () => {
    const a = game(-215);
    soldier(a);
    sure(a);
    a.flags.cannRanks = 1;
    const dig = 50; // dignitas never goes below 0, so start above it
    // a roll against 95% can still fail: try seeds until the deserter gets away
    let got = false;
    for (let seed = 1; seed <= 20 && !got; seed++) {
      const s = game(-215, seed);
      soldier(s);
      sure(s);
      s.flags.cannRanks = 1;
      s.people[s.playerId].dignitas = dig;
      step(s, 'cann_decree', /^Slip away/);
      if (s.player.soldier) continue;
      got = true;
      expect(s.player.inRome).toBe(true);
      expect(CANN_FLAGS.some((k) => s.flags[k] !== undefined && k !== 'cd_decree')).toBe(false);
      expect(s.people[s.playerId].dignitas).toBeLessThan(dig);
    }
    expect(got).toBe(true);
    const b = game(-215);
    soldier(b);
    hopeless(b);
    b.flags.cannRanks = 1;
    const hp = b.people[b.playerId].health;
    step(b, 'cann_decree', /^Slip away/);
    expect(b.player.soldier!.province).toBe('sicilia');
    expect(b.people[b.playerId].health).toBe(hp + CANN.caughtHealth);
    expect(cannensis(b)).toBe(true);
  });

  it('only a centurion may keep his century together (the option is hidden and blocked below the rank)', () => {
    const s = game(-215);
    soldier(s, 'italia', 1);
    const o = EVENTS.cann_decree.options[idx('cann_decree', /^Keep your century/)];
    expect(o.hidden!(s, {})).toBe(true);
    expect(o.blocked!(s, {})).toMatch(/centurion/);
    s.player.soldier!.rank = 3;
    expect(o.hidden!(s, {})).toBe(false);
    expect(o.blocked!(s, {})).toBeNull();
  });

  it('Syracuse comes in order and once: the engines, the petition, the feast of Artemis, the geometer', () => {
    const s = game(-215);
    soldier(s);
    sure(s);
    s.flags.cannRanks = 1;
    step(s, 'cann_decree', /^Go to Sicily/);
    at(s, -214, 6);
    s.pending = [];
    cannensesMonthly(s);
    expect(s.pending).toEqual([]);
    at(s, -213, 4);
    step(s, 'cann_engines', /^Watch the engines/);
    at(s, -212, 2);
    step(s, 'cann_petition', /^Speak for them/);
    at(s, -212, 5);
    // what he learned of the engines is on the ladder's odds and its hint
    if (s.flags.cannRange) {
      expect(ladderOdds(s)).toBeCloseTo(Math.min(0.95, fx.checkChance(s, 'martial', CANN.ladderDiff) + CANN.rangeBonus));
      expect(EVENTS.cann_artemis.options[0].hint!(s, {})).toMatch(/for what you learned of the engines/);
    }
    step(s, 'cann_artemis', /^Carry a ladder/);
    at(s, -212, 6);
    s.pending = [];
    cannensesMonthly(s);
    expect(s.pending).toEqual([]); // the geometer waits for the autumn
    at(s, -212, 9);
    step(s, 'cann_archimedes', /^Look for Archimedes/);
    at(s, -210, 4);
    s.pending = [];
    cannensesMonthly(s);
    expect(s.pending).toEqual([]);
  });

  it('a man still in Sicily when Scipio comes may cross to Africa, fight at Zama and go home with land', () => {
    const s = game(-215);
    soldier(s);
    sure(s);
    s.flags.cannRanks = 1;
    step(s, 'cann_decree', /^Go to Sicily/);
    for (const k of ['engines', 'petition', 'artemis', 'archimedes']) s.flags[`cd_${k}`] = 1;
    at(s, -204, 3);
    step(s, 'cann_scipio', /^Cross to Africa/);
    expect(s.player.soldier!.province).toBe('africa');
    at(s, -203, 3);
    step(s, 'cann_camps', /^Hold the gate/);
    at(s, -203, 10);
    s.pending = [];
    cannensesMonthly(s);
    expect(s.pending).toEqual([]); // no release from Sicily for a man in Africa
    s.sflags.hwc_hannibal_zama = 'won';
    at(s, -202, 10);
    const z = EVENTS.cann_zama.options;
    expect(z[idx('cann_zama', /^Fall back/)].hidden!(s, {})).toBe(true);
    step(s, 'cann_zama', /^Hold your place/);
    // the war ends: home with the bounty, a farm and the shame washed off
    s.world.wars = s.world.wars.filter((w) => w.hist !== 'hannibal');
    at(s, -201, 4);
    const dig = s.people[s.playerId].dignitas;
    const text = step(s, 'cann_home', /^Take your discharge/);
    expect(s.player.soldier).toBeUndefined();
    expect(s.player.inRome).toBe(true);
    expect(s.people[s.playerId].dignitas).toBeGreaterThan(dig);
    expect(decreeHolds(s)).toBeNull();
    expect(CANN_FLAGS.every((k) => s.flags[k] === undefined)).toBe(true);
    expect(String(text)).not.toMatch(/undefined|NaN/);
  });

  it('a man who stays in Sicily is released when Hannibal sails, and may sign on again', () => {
    const s = game(-215);
    soldier(s);
    s.flags.cannRanks = 1;
    step(s, 'cann_decree', /^Go to Sicily/);
    for (const k of ['engines', 'petition', 'artemis', 'archimedes']) s.flags[`cd_${k}`] = 1;
    at(s, -204, 3);
    step(s, 'cann_scipio', /^Stay with the garrison/);
    expect(s.player.soldier!.province).toBe('sicilia');
    at(s, -203, 9);
    s.pending = [];
    cannensesMonthly(s);
    expect(s.pending).toEqual([]);
    at(s, -203, 10);
    step(s, 'cann_release', /^Sign on again/);
    expect(s.player.soldier).toBeTruthy();
    expect(decreeHolds(s)).toBeNull();
  });

  it('the decree lets go of a man whose service ends some other way, and a war ended before 215 BC brings no decree', () => {
    const s = game(-215);
    soldier(s);
    s.flags.cannRanks = 1;
    step(s, 'cann_decree', /^Go to Sicily/);
    delete s.player.soldier; // killed, captured or sent home by another road
    cannensesMonthly(s);
    expect(CANN_FLAGS.every((k) => s.flags[k] === undefined)).toBe(true);
    const t = game(-216);
    at(t, -216, 10);
    soldier(t);
    t.flags.cannRanks = 1;
    t.world.wars = [];
    cannensesMonthly(t);
    expect(t.flags.cannRanks).toBeUndefined();
    expect(t.pending).toEqual([]);
  });

  it('a staff officer who reaches Canusium is there for the oath, and Scipio remembers who came', () => {
    const s = game(-216);
    at(s, -216, 7);
    sure(s);
    s.sflags.tribuneProv = 'italia';
    s.sflags.hwLost = 'w_h|hannibal|cannae|staff';
    captivitasMonthly(s);
    s.pending = s.pending.filter((p) => p.eventId === 'capt_rout');
    for (let tries = 0; tries < 1; tries++) resolveEvent(s, 0);
    if (captive(s)) return; // the 5%: no oath for a prisoner
    expect(s.pending.map((p) => p.eventId)).toContain('cann_oath');
    const scipio = Object.values(s.people).find((p) => p.hist === 'africanus' && p.alive);
    const before = scipio ? (scipio.opinion ?? 0) : 0;
    s.pending = s.pending.filter((p) => p.eventId === 'cann_oath');
    resolveEvent(s, idx('cann_oath', /^Go with Scipio/));
    if (scipio) expect(scipio.opinion ?? 0).toBeGreaterThan(before);
  });

  it('a man away from Rome cannot stand for office or ask for a legate\'s place: a captive, an envoy, a commissioner', () => {
    const s = game(-150);
    s.people[s.playerId].birthYear = -190;
    const office = 'quaestor';
    expect(eligibility(s, s.people[s.playerId], office).reasons.some((r) => /away from Rome|prisoner/.test(r))).toBe(false);
    s.player.inRome = false; // on a king's road, a commission on the ground, Caesar's journey
    expect(eligibility(s, s.people[s.playerId], office).reasons).toContain('You are away from Rome: a candidate declares himself in person.');
    // next year's planning is not barred by this year's journey
    expect(eligibility(s, s.people[s.playerId], office, s.year + 1).reasons.some((r) => /away from Rome/.test(r))).toBe(false);
    const seek = ACTIONS.find((a) => a.id === 'seek_staff_post')!;
    expect(seek.blocked!(s)).toMatch(/away from Rome/);
    // a prisoner is told whose
    s.player.inRome = true;
    soldier(s, 'italia');
    takeCaptive(s, 'hannibal', 'ranks', 'cannae');
    expect(eligibility(s, s.people[s.playerId], office).reasons.some((r) => /prisoner of Hannibal/.test(r))).toBe(true);
    // his captivity is on the map of his life, where Hannibal's camp held him: in Italy, not at Carthage (R480)
    expect(s.player.journeys?.some((j) => j.what === 'captive' && j.place === 'Cannae')).toBe(true);
  });

  it('every option states its numbers, and no text says undefined', () => {
    const s = game(-212);
    soldier(s, 'sicilia', 3);
    s.flags.cannensis = 1;
    s.flags.cannAfrica = 1;
    s.flags.cannAfricaFrom = -204;
    for (const won of ['won', 'lost']) {
      s.sflags.hwc_hannibal_zama = won;
      for (const id of Object.keys(EVENTS).filter((k) => k.startsWith('cann_'))) {
        const e = EVENTS[id];
        const txt = typeof e.text === 'function' ? e.text(s, {}) : String(e.text);
        expect(txt, id).not.toMatch(/undefined|NaN/);
        if (e.options.length < 2) continue;
        for (const o of e.options) {
          if (o.hidden?.(s, {})) { expect(o.blocked, `${id} ${o.label}`).toBeTruthy(); continue; }
          expect(o.hint!(s, {}), `${id} ${o.label}`).toMatch(/\d/);
        }
      }
    }
  });
});
