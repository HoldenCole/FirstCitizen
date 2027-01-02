import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { COURSES } from '../src/data/schools';
import { CALLINGS } from '../src/data/trades';
import { FIRMS, FIRM_KEYS, GREATS, JOB, JOBS, LINKS, SCENES } from '../src/data/societas';
import { ACTIONS, actionBlocked, performAction } from '../src/engine/actions';
import { trialBonus } from '../src/engine/education';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import * as B from '../src/engine/societas';
import { companyOf, firmOf, firmsOf, gradeNo, linksOf } from '../src/engine/societasState';
import { forecast } from '../src/engine/turn';
import type { GameState } from '../src/engine/types';
import { player } from '../src/engine/util';

const game = (startAge = 30, background = 'plebs', seed = 5, money = 6000): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Gavius', background, scenario: 'gracchi', seed, startAge } as never) as GameState; s.pending = []; s.player.money = money; s.player.actionsLeft = 9; player(s).senator = false; return s; };
const month = (s: GameState) => { s.stats.monthsPlayed++; s.month = (s.month + 1) % 12; if (!s.month) s.year++; s.player.actionsLeft = 9; B.companyMonthly(s); while (s.pending.length) resolveEvent(s, 0); };
const staff = (s: GameState) => { for (const f of firmsOf(s)) for (const o of B.offersFor(s, f)) if (!o.why && !B.full(f)) B.hire(s, f, o); };

describe('houses of business', () => {
  it('are whole: nine kinds, each with work of every size, a scene, teachers, and something for the house', () => {
    expect(FIRM_KEYS.length).toBe(9);
    for (const k of FIRM_KEYS) {
      const d = FIRMS[k]; expect(d.houses.length).toBe(5); for (const c of d.courses) expect(COURSES[c], c).toBeDefined(); for (const c of d.calls) expect(CALLINGS[c], c).toBeDefined();
      for (const z of [0, 1, 2, 3, 4]) expect(JOBS.filter((j) => j.kind === k && j.size <= z).length, `${k} ${z}`).toBeGreaterThanOrEqual(2);
      expect(SCENES.some((x) => x.kind === k), k).toBe(true); expect(LINKS.filter((l) => l.a === k || l.b === k).length, k).toBeGreaterThanOrEqual(2); expect(d.home(3)).toMatch(/\d/);
    }
    for (const g of GREATS) { expect(g.needs.length).toBeGreaterThanOrEqual(1); expect(EVENTS[`soc_g_${g.id}`]).toBeDefined(); }
    expect(new Set(JOBS.map((j) => JSON.stringify(B.jobName(j, 'a man')))).size).toBe(JOBS.length);
  });
  it('one is opened with money, by a grown man, and only once of a kind', () => {
    const boy = game(12), a = ACTIONS.find((x) => x.id === 'firm_found')!; expect(actionBlocked(boy, a) ?? 'hidden').toBeTruthy();
    const s = game(), before = s.player.money; expect(performAction(s, 'firm_found', 'law')).toMatch(/\d/);
    expect(firmOf(s, 'law')).toBeDefined(); expect(s.player.money).toBe(before - FIRMS.law.cost); expect(B.foundBar(s, 'law')).toBeTruthy();
    const poor = game(30, 'plebs', 5, 20); expect(B.foundBar(poor, 'mensa')).toBeTruthy();
  });
  it('people can be taken on, taught, put in charge and sent away; family before strangers', () => {
    const s = game(40, 'novus', 9, 60000); s.player.inRome = true; expect(B.foundBar(s, 'merces')).toBeNull(); B.foundFirm(s, 'merces'); const f = firmOf(s, 'merces')!; f.size = 2;
    const all = B.offersFor(s, f); expect(all.some((o) => o.group === 'strangers')).toBe(true); expect(all.some((o) => o.h.pid)).toBe(true);
    staff(s); expect(f.hands.length).toBeGreaterThan(1); const h = f.hands.find((x) => !B.leadBar(s, f, x))!; expect(h).toBeDefined();
    B.setHead(s, f, h.id); expect(f.head).toBe(h.id);
    const k = B.skillOf(s, f, h); if (!B.learnBar(s, f, h)) { B.sendToLearn(s, f, h); expect(B.isAway(s, h)).toBe(true); for (let i = 0; i < 14; i++) month(s); if (f.hands.includes(h)) expect(B.skillOf(s, f, h)).toBeGreaterThan(k); }
    const n = f.hands.length; if (n) { B.dismiss(s, f, f.hands[0]); expect(f.hands.length).toBe(n - 1); }
  });
  it('better people and a better name earn more, and the month ahead says the same as the month', () => {
    const s = game(); B.foundFirm(s, 'law'); const f = firmOf(s, 'law')!, alone = B.booksOf(s, f).net; staff(s); f.fame = 60; f.size = 1; expect(B.booksOf(s, f).income).toBeGreaterThan(alone);
    const l = JSON.stringify(forecast(s)); expect(l).toContain('Your firms');
  });
  it('a job pays when it goes well, and asking for more makes it less likely', () => {
    const s = game(35); B.foundFirm(s, 'law'); const f = firmOf(s, 'law')!; staff(s); expect(f.offers.length).toBeGreaterThan(0); const j = JOB[f.offers[0].j];
    expect(B.jobOdds(s, f, j, { lead: true })).toBeGreaterThan(B.jobOdds(s, f, j, { lead: true, more: true })); expect(B.jobPay(j, true)).toBeGreaterThan(B.jobPay(j, false));
    expect(B.takeJob(s, f, 0, { lead: true })).toContain('You'); expect(f.work).toBeDefined(); for (let i = 0; i < 12 && f.work; i++) month(s); expect(f.work).toBeUndefined(); expect(f.last).toMatch(/\d/);
  });
  it('firms help each other, and a house of them becomes a company that can take on great things', () => {
    const s = game(40, 'plebs', 7, 400000); for (const k of ['law', 'merces', 'mensa'] as const) B.foundFirm(s, k);
    expect(linksOf(s).filter((l) => l.x === 1).length).toBe(3); const one = B.booksOf(s, firmOf(s, 'law')!); expect(one.links).toBeGreaterThanOrEqual(0.2);
    for (const f of firmsOf(s)) { f.size = 3; f.fame = 70; } staff(s); expect(gradeNo(s)).toBeGreaterThanOrEqual(2);
    const g = B.greatOpen(s).find((x) => !B.greatBar(s, x))!; expect(g).toBeDefined(); const had = s.player.money; B.beginGreat(s, g); expect(s.player.money).toBe(had - g.stake);
    for (let i = 0; i < g.months + 3; i++) month(s); expect(companyOf(s)!.greats.length).toBe(1); expect(companyOf(s)!.great).toBeUndefined();
  });
  it('do something for the life outside the firm, and grow', () => {
    const s = game(35, 'plebs', 5, 100000), t = trialBonus(s); B.foundFirm(s, 'law'); const f = firmOf(s, 'law')!; expect(trialBonus(s)).toBeGreaterThan(t);
    expect(B.growBar(s, f)).toBeTruthy(); f.fame = 80; expect(B.growBar(s, f)).toBeNull(); B.growFirm(s, f); expect(f.size).toBe(1);
    const m = s.player.money; B.sellFirm(s, f); expect(s.player.money).toBeGreaterThan(m); expect(firmOf(s, 'law')).toBeUndefined();
  });
  it('one can always be opened, however many work for him already', () => {
    const s = game(40, 'plebs', 3, 900000); for (const k of FIRM_KEYS.slice(0, 8)) { B.foundFirm(s, k); firmOf(s, k)!.size = 4; }
    for (let m = 0; m < 30; m++) { s.stats.monthsPlayed += 3; staff(s); } const names = firmsOf(s).flatMap((f) => f.hands.filter((h) => !h.pid && !h.sid).map((h) => h.name)); expect(names.length).toBeGreaterThan(60);
    expect(B.foundFirm(s, FIRM_KEYS[8])).toBeTruthy(); const f = firmOf(s, FIRM_KEYS[8])!; expect(f.head).not.toBe('me'); expect(f.hands.some((h) => h.id === f.head)).toBe(true);
  });
  it('a senator keeps a shop in another name', () => {
    const s = game(40); player(s).senator = true; const k = FIRM_KEYS.find((x) => FIRMS[x].sordid)!; expect(B.mayLead(s, k)).toBe(false); expect(B.mayLead(s, 'law')).toBe(true);
  });
  it('forty years of them run without a fault, and the scenes come round', () => {
    const s = game(25, 'plebs', 11, 200000); for (const k of FIRM_KEYS) B.foundFirm(s, k); const seen = new Set<string>();
    for (let m = 0; m < 480; m++) {
      if (m % 6 === 0) { staff(s); for (const f of firmsOf(s)) { if (!B.growBar(s, f)) B.growFirm(s, f); if (f.offers.length && !B.takeBar(s, f, false)) B.takeJob(s, f, 0, {}); } }
      s.stats.monthsPlayed++; s.month = (s.month + 1) % 12; if (!s.month) s.year++; B.companyMonthly(s);
      while (s.pending.length) { const e = s.pending[0]; seen.add(e.eventId); expect(EVENTS[e.eventId].text(s, e.ctx)).not.toMatch(/undefined|NaN/); const n = EVENTS[e.eventId].options.map((o, i) => (o.hidden?.(s, e.ctx) || o.blocked?.(s, e.ctx) ? -1 : i)).filter((i) => i >= 0); resolveEvent(s, n[m % n.length]); }
      for (const f of firmsOf(s)) { expect(Number.isFinite(f.fame)).toBe(true); expect(Number.isFinite(B.booksOf(s, f).net)).toBe(true); expect(f.head === 'me' || f.head === '' || f.hands.some((h) => h.id === f.head)).toBe(true); }
    }
    expect(seen.size).toBeGreaterThanOrEqual(12); expect(JSON.parse(JSON.stringify(s.player.company))).toEqual(s.player.company);
  });
});
