// R467: taken by the enemy. The rout of a lost chapter, the captivity, the ransom and the road home.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { migrate } from '../src/engine/game';
import type { GameState, War } from '../src/engine/types';
import { CAPT, CAPTORS, ROUT_CHAPTERS, captive, captivitasMonthly, captorOf, escapeOdds, friendAtCourt, priceFor, releaseOf, takeCaptive } from '../src/engine/captivitas';
import { histWarsMonthly, counselKey } from '../src/engine/histwars';
import { HIST_BY_ID } from '../src/data/histwars';
import { absMonth } from '../src/engine/courts';
import { knowExterus, moveRegard } from '../src/engine/exteri';
import { playerDies } from '../src/engine/family';

function game(scenario: string, year: number, seed = 5): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario, startAge: 25 } as never);
  s.year = year;
  s.month = 5;
  s.pending = [];
  s.player.money = 5000;
  return s;
}
const soldierIn = (s: GameState, province: string, rank = 1) => { s.player.soldier = { province, rank, regard: 50, bond: 50 } as never; s.player.inRome = false; };
const optionIndex = (id: string, label: RegExp) => EVENTS[id].options.findIndex((o) => label.test(o.label));

describe('R467: taken by the enemy', () => {
  it('every rout chapter is a real chapter of a great war with a captor', () => {
    for (const k of Object.keys(ROUT_CHAPTERS)) {
      const [hw, ch] = k.split('.');
      expect(HIST_BY_ID[hw]?.chapters.some((x) => x.id === ch), k).toBe(true);
      expect(CAPTORS[hw], k).toBeTruthy();
    }
    for (const id of ['capt_rout', 'capt_season', 'capt_home', 'capt_peril_cimbri', 'capt_peril_crixus', 'capt_peril_fire', 'capt_peril_longinus']) expect(EVENTS[id], id).toBeTruthy();
  });

  it('a lost chapter with the player in its ranks leaves word for the rout, and Cannae always reaches him', () => {
    let routed = 0;
    for (let seed = 1; seed <= 12 && !routed; seed++) {
      const s = game('hannibal', -216, seed);
      const def = HIST_BY_ID.hannibal;
      s.world.wars = s.world.wars.filter((w) => w.province !== def.province);
      const war = { id: 'w_h', name: def.name, province: def.province, enemyStrength: 60, startedYear: -218, progress: 30, severity: 3, hist: 'hannibal', chapter: 2, chapterAt: -1e6 } as War;
      s.world.wars.push(war);
      s.sflags.hw_hannibal = '-218';
      s.flags[counselKey('hannibal', 'cannae')] = -0.3; // the NPC general's odds at their floor
      soldierIn(s, def.province);
      for (let m = 0; m < 24 && !s.sflags.hwc_hannibal_cannae; m++) { s.month = (s.month + 1) % 12; s.pending = []; histWarsMonthly(s); }
      if (s.sflags.hwc_hannibal_cannae !== 'lost') continue;
      expect(s.sflags.hwLost).toBe('w_h|hannibal|cannae|ranks');
      s.pending = [];
      captivitasMonthly(s);
      expect(s.sflags.hwLost).toBeUndefined();
      expect(s.pending.map((p) => p.eventId)).toContain('capt_rout');
      routed++;
    }
    expect(routed).toBe(1);
  });

  it('the rout offers its odds, and a man who lays down his arms is taken: away from Rome, out of the ranks', () => {
    const s = game('hannibal', -216);
    soldierIn(s, 'italia', 3);
    s.pending = [{ eventId: 'capt_rout', ctx: { war: 'w_h', hw: 'hannibal', ch: 'cannae', seat: 'ranks' } }];
    const ev = EVENTS.capt_rout;
    const ctx = s.pending[0].ctx;
    expect(ev.text(s, ctx)).toMatch(/Tuditanus/);
    expect(ev.options[0].labelFn!(s, ctx)).toMatch(/Canusium/);
    for (const o of ev.options) expect(o.hint!(s, ctx)).toMatch(/\d/);
    expect(ev.options[2].hint!(s, ctx)).toMatch(/will not sell you back/);
    resolveEvent(s, 2);
    expect(captive(s)).toBe(true);
    expect(s.sflags.capt).toBe('hannibal');
    expect(s.player.inRome).toBe(false);
    expect(s.player.soldier).toBeUndefined();
    expect(s.flags.captPrice).toBe(600); // a centurion is worth twice a soldier
  });

  it('the Senate will not ransom the men of Cannae; Hannibal sells them into Greece, and the house may buy its man there', () => {
    const s = game('hannibal', -216);
    soldierIn(s, 'italia');
    takeCaptive(s, 'hannibal', 'ranks', 'cannae');
    const from = absMonth(s);
    s.month = (s.month + CAPT.season) % 12;
    if (s.month < 5) s.year++;
    captivitasMonthly(s);
    expect(s.pending[0]?.eventId).toBe('capt_season');
    const ransom = EVENTS.capt_season.options[0];
    expect(ransom.blocked!(s, {})).toMatch(/Senate has refused/);
    s.pending = [];
    // two years on: sold
    s.flags.captFrom = from - 24;
    s.flags.captNext = absMonth(s) - 1;
    captivitasMonthly(s);
    expect(s.flags.captSold).toBeDefined();
    expect(s.sflags.captAt).toMatch(/Achaea/);
    expect(s.flags.captPrice).toBe(500);
    expect(EVENTS.capt_season.text(s, {})).toMatch(/sold to a landowner of Achaea/);
    expect(ransom.blocked!(s, {})).toBeNull();
    const money = s.player.money;
    resolveEvent(s, 0);
    expect(s.player.money).toBe(money - 500);
    expect(captive(s)).toBe(false);
    expect(s.player.inRome).toBe(true);
  });

  it('a captive of Hannibal still held when the war ends comes home by its peace; one sold into Greece, in 194 BC', () => {
    const s = game('hannibal', -203);
    takeCaptive(s, 'hannibal', 'staff', 'zama');
    s.world.wars = s.world.wars.filter((w) => w.hist !== 'hannibal');
    expect(releaseOf(s)).toBe('peace');
    s.flags.captSold = absMonth(s);
    expect(releaseOf(s)).toBeUndefined();
    s.year = -194;
    expect(releaseOf(s)).toBe('dated');
    captivitasMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toEqual(['capt_home']);
    expect(EVENTS.capt_home.text(s, s.pending[0].ctx)).toMatch(/Flamininus/);
    resolveEvent(s, 0);
    expect(captive(s)).toBe(false);
    expect(s.player.inRome).toBe(true);
    expect(s.player.houseHistory.some((h) => /came home from captivity/.test(h))).toBe(true);
  });

  it('the men of Carrhae: no ransom, the King\'s service at Merv, and home in 20 BC', () => {
    const s = game('catiline', -53);
    takeCaptive(s, 'carrhae', 'ranks', 'carrhae');
    expect(s.sflags.captAt).toMatch(/Merv/);
    s.world.wars = s.world.wars.filter((w) => w.hist !== 'carrhae');
    expect(releaseOf(s)).toBeUndefined(); // no peace brings them home
    const serve = optionIndex('capt_season', /captor's service/);
    expect(EVENTS.capt_season.options[serve].hidden!(s, {})).toBe(false);
    expect(EVENTS.capt_season.options[serve].labelFn!(s, {})).toMatch(/Merv/);
    s.pending = [{ eventId: 'capt_season', ctx: {} }];
    resolveEvent(s, serve);
    expect(s.flags.captServed).toBe(1);
    expect(EVENTS.capt_season.options[serve].hidden!(s, {})).toBe(true);
    s.year = -20;
    expect(releaseOf(s)).toBe('dated');
    s.people[s.playerId].dignitas = 50;
    const dig = s.people[s.playerId].dignitas;
    s.pending = [{ eventId: 'capt_home', ctx: { how: 'dated' } }];
    expect(EVENTS.capt_home.text(s, { how: 'dated' })).toMatch(/Augustus/);
    resolveEvent(s, 0);
    expect(s.people[s.playerId].dignitas).toBe(dig + CAPT.servedHomeDig);
  });

  it('a friend of the house at the captor\'s court may win his release', () => {
    const s = game('catiline', -53);
    takeCaptive(s, 'carrhae', 'staff', 'carrhae');
    expect(friendAtCourt(s)).toBeUndefined();
    const x = knowExterus(s, 'parthia', 'Mithradates', 'friend');
    moveRegard(s, x, 60 - (x.regard ?? 30));
    expect(friendAtCourt(s)?.name).toBe('Mithradates');
    const i = optionIndex('capt_season', /friend of your house/);
    expect(EVENTS.capt_season.options[i].hidden!(s, {})).toBe(false);
    expect(EVENTS.capt_season.options[i].hint!(s, {})).toMatch(/50% he wins your release/);
    let freed = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const t = structuredClone(s);
      t.rng = seed * 7919;
      t.pending = [{ eventId: 'capt_season', ctx: {} }];
      resolveEvent(t, i);
      if (!captive(t)) freed++;
      else expect(friendAtCourt(t)).toBeUndefined(); // asked once in a captivity
    }
    expect(freed).toBeGreaterThan(4);
    expect(freed).toBeLessThan(16);
  });

  it('escape odds fall each time he is caught, and a captive dead in captivity leaves his heir free', () => {
    const s = game('gracchi', -105);
    takeCaptive(s, 'cimbri', 'ranks', 'arausio');
    const p0 = escapeOdds(s);
    s.flags.captTries = 2;
    expect(escapeOdds(s)).toBeLessThan(p0);
    const dead = s.playerId;
    playerDies(s, 'of a fever in the camp of the Cimbri');
    if (s.gameOver) return;
    expect(s.playerId).not.toBe(dead);
    expect(captive(s)).toBe(false);
    captivitasMonthly(s);
    expect(s.sflags.capt).toBeUndefined();
    expect(s.player.inRome).toBe(true);
  });

  it('the dangers of a place state the odds of death, and death passes the house to the heir', () => {
    let deaths = 0, survived = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const s = game('gracchi', -105, 7);
      takeCaptive(s, 'cimbri', 'ranks', 'arausio');
      const first = s.playerId;
      s.rng = seed * 104729;
      s.pending = [{ eventId: 'capt_peril_cimbri', ctx: {} }];
      expect(EVENTS.capt_peril_cimbri.options[0].hint!(s, {})).toMatch(/70% they pass you by/);
      resolveEvent(s, 0);
      if (s.playerId !== first || s.gameOver) { deaths++; expect(s.sflags.capt).toBeUndefined(); } else { survived++; expect(captive(s)).toBe(true); }
    }
    expect(deaths).toBeGreaterThan(2);
    expect(survived).toBeGreaterThan(12);
  });

  it('a captive\'s absence from Rome survives a save and a load', () => {
    const s = game('hannibal', -216);
    takeCaptive(s, 'hannibal', 'ranks', 'cannae');
    const t = migrate(JSON.parse(JSON.stringify(s)));
    expect(t.player.inRome).toBe(false);
    expect(captive(t)).toBe(true);
  });

  it('every scene of a captivity reads cleanly, and its hints carry their numbers', () => {
    for (const hw of Object.keys(CAPTORS)) {
      const s = game('gracchi', -100);
      takeCaptive(s, hw, 'staff');
      expect(captorOf(s.sflags.capt).who.length).toBeGreaterThan(2);
      expect(s.flags.captPrice).toBe(priceFor(s, CAPTORS[hw].price, 'staff'));
      for (const id of ['capt_season', 'capt_home']) {
        const ctx: Record<string, string | number> = id === 'capt_home' ? { how: 'peace' } : {};
        const text = EVENTS[id].text(s, ctx);
        expect(text, `${hw} ${id}`).not.toMatch(/undefined|NaN/);
        for (const o of EVENTS[id].options) {
          if (o.hidden?.(s, ctx)) { expect(o.blocked?.(s, ctx), `${hw} ${id} hidden must be blocked`).toBeTruthy(); continue; }
          const h = o.hint!(s, ctx);
          expect(h, `${hw} ${id} ${o.label}`).toMatch(/\d/);
          expect(h).not.toMatch(/undefined|NaN/);
        }
      }
    }
  });
});
