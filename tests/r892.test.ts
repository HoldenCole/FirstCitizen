import { describe, expect, it } from 'vitest';
import { CAMP_DAYS, TARGETS } from '../src/data/castra';
import { RIVALS, STROKES } from '../src/data/palus';
import { ACTIONS, actionBlocked, performAction } from '../src/engine/actions';
import { amorOf } from '../src/engine/amorState';
import { BUYS, owed } from '../src/engine/castra';
import { isWard } from '../src/engine/childState';
import { edge, noteFight, RUNG } from '../src/engine/manus';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import * as N from '../src/engine/noti';
import * as P from '../src/engine/palus';
import { proci, whoAsks } from '../src/engine/proci';
import { monthGives } from '../src/engine/puncta';
import { payerOf } from '../src/engine/solusState';
import { SPENDS, tentOwed } from '../src/engine/tabernaculum';
import { giveName } from '../src/engine/soldierState';
import { endMonth } from '../src/engine/turn';
import type { GameState } from '../src/engine/types';
import { absMonth } from '../src/engine/courts';
import { age, player } from '../src/engine/util';
import * as V from '../src/engine/vicus';

// The legion, the staff, boyhood and marriage with something to do in them (R892)
const game = (o = {}) => createNewGame({ praenomen: 'Marcus', nomen: 'Gavius', background: 'plebs', scenario: 'hannibal', seed: 3, ...o } as never) as GameState;
const clean = (t: string) => { expect(t).not.toMatch(/undefined|NaN|[{}]|\.\.|  /); return t; };
const answer = (s: GameState, seen: string[] = [], pick = (_id: string) => 0) => { for (let k = 0; s.pending.length && k < 60; k++) { const pe = s.pending[0], d = EVENTS[pe.eventId]; if (d && (!d.valid || d.valid(s, pe.ctx))) { seen.push(pe.eventId); const open = d.options.map((o, i) => (!o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx) ? i : -1)).filter((i) => i >= 0); resolveEvent(s, open[pick(pe.eventId)] ?? open[0] ?? 0); } else s.pending.shift(); if (s.pending[0] === pe) s.pending.shift(); } return seen; };
/** a man in the ranks: with a war, or at a post where there is none */
const soldier = (war: boolean, seed = 3) => { const s = game({ seed, scenario: war ? 'hannibal' : 'gracchi' }); if (!war) s.world.wars = []; s.pending = []; s.player.money = 2000; giveName(s, war ? 'italia' : 'sicilia'); s.pending = []; return s; };

describe('in the ranks', () => {
  it('a fight of his own comes every three months in a war, and every four where there is none', () => {
    for (const war of [true, false]) { let whole = 0; for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) { // a man taken prisoner at Trasimene has no more fights, so those who serve the whole time are counted
      const s = soldier(war, seed); let last = absMonth(s), n = 0;
      for (let m = 0; m < 30 && s.player.soldier && !s.gameOver; m++) {
        if (!war) s.world.wars = [];
        player(s).health = 100; const sum = s.month >= 2 && s.month <= 9; if (!sum) last = absMonth(s);
        endMonth(s); const fight = s.pending.find((e) => e.eventId === 'soldier_fight'); if (fight) { n++; last = absMonth(s); if (war === false) expect(fight.ctx?.raid).toBeDefined(); clean(EVENTS.soldier_fight.text(s, fight.ctx ?? {})); }
        if (s.pending.some((e) => e.eventId === 'contub_fallen')) last++; // the death of a man of his tent has that month to itself
        answer(s); if (!s.player.soldier) break; expect(absMonth(s) - last, `${war} ${seed} ${s.month}`).toBeLessThanOrEqual(war ? 5 : 6);
      }
      if (s.player.soldier && !s.gameOver) { whole++; expect(n, `${war} ${seed}`).toBeGreaterThan(4); }
    } expect(whole, `${war}`).toBeGreaterThan(0); }
  }, 60000);
  it('a year of peace with fights in it counts as a campaign, so that he can rise', () => {
    const s = soldier(false); for (let m = 0; m < 14; m++) { s.world.wars = []; player(s).health = 100; endMonth(s); answer(s); } expect(s.player.soldier!.campaigns).toBeGreaterThan(0);
  });
  it('has a day to decide something in most months that have no fight, and no day twice', () => {
    const s = soldier(false, 5), seen: string[] = []; for (let m = 0; m < 24 && s.player.soldier; m++) { s.world.wars = []; player(s).health = 100; endMonth(s); answer(s, seen); }
    const cas = seen.filter((x) => x.startsWith('cas_') && x !== 'cas_raid'); expect(cas.length).toBeGreaterThan(6); expect(new Set(cas).size).toBe(cas.length); expect(CAMP_DAYS.length).toBeGreaterThan(18);
  });
  it('grants what he asks when they think enough of him, takes nothing from it, and makes him wait before he asks again', () => {
    for (const b of BUYS) {
      const s = soldier(b.id !== 'war'), sol = s.player.soldier!; s.month = 5; Object.assign(sol, { regard: 100, bond: 100, renown: 120, campaigns: 3 });
      if (b.id === 'war') { const h = game({ seed: 3 }); s.world.wars = h.world.wars; s.year = h.year; sol.province = 'sardinia'; }
      const w = owed(s).find((x) => x.id === b.id); if (!w || w.why) { expect(['tribune', 'war'], `${b.id} ${w?.why}`).toContain(b.id); continue; }
      clean(`${w.name} ${w.gives} ${w.cost}`); const was = sol[b.of], act = ACTIONS.find((a) => a.id === 'camp_ask')!; expect(actionBlocked(s, act)).toBeNull();
      const t = clean(performAction(s, 'camp_ask', b.id) as string); expect(t.length, b.id).toBeGreaterThan(20); if (s.player.soldier) { expect(sol[b.of], b.id).toBeGreaterThanOrEqual(was); const o = owed(s).find((x) => x.id === b.id); expect(!o || !!o.why, b.id).toBe(true); sol[b.of] = b.need - 1; s.flags = {}; const low = owed(s).find((x) => x.id === b.id); if (low) expect(low.why).toMatch(/It wants/); sol[b.of] = was; }
      if (b.id === 'roll') expect(sol.campaigns).toBe(4); if (b.id === 'cover') { s.flags.casCover = 1; const e = edge(s); noteFight(s, true); expect(edge(s)).toBeLessThan(e); } if (b.id === 'raid') expect(s.pending[0].eventId).toBe('cas_raid');
    }
  });
  it('a raid that he leads is played in three steps and pays by how it went', () => {
    for (const [i, x] of TARGETS.entries()) { const s = soldier(true, 20 + i), sol = s.player.soldier!; s.pending = [{ eventId: 'cas_raid', ctx: { step: 0, v: 1 } }]; const m = s.player.money, r = sol.renown, seen = answer(s, [], () => i).filter((e) => e === 'cas_raid'); expect(seen.length).toBe(3); expect(s.player.money - m).toBeGreaterThan(0); expect(sol.renown - r).toBeLessThanOrEqual(x.renown + 3); }
  });
  it('a plain man can give his name in the Republic', () => {
    const s = game({ seed: 4 }); player(s).birthYear = s.year - 20; const a = ACTIONS.find((x) => x.id === 'enlist_ranks')!; s.pending = []; expect(a.visible!(s)).toBe(true); expect(actionBlocked(s, a)).toBeNull(); expect(a.descNow!(s)).toMatch(/Capitol/); performAction(s, 'enlist_ranks'); expect(s.player.soldier).toBeDefined(); expect(s.world.wars.some((w) => w.province === s.player.soldier!.province)).toBe(true);
  });
});
describe('with wooden swords', () => {
  it('is played from seven, once a month, and each man beaten is worth something for life', () => {
    const s = game({ startAge: 7 }); s.pending = []; expect(P.mayFight(s)).toBe(true); const was = edge(s);
    for (let m = 0; m < 400 && (s.player.palus?.n ?? 0) < RIVALS.length; m++) { s.stats.monthsPlayed++; if (m % 12 === 11) player(s).birthYear--; player(s).stats.martial = Math.min(25, 5 + m / 10); player(s).health = 90; s.player.actionsLeft = 5; if (P.boutShut(s)) continue; expect(P.startBout(s)).toBe(true); expect(P.startBout(s)).toBe(false); const g = P.atPalus(s)!; for (let k = 0; k < 200 && !g.over; k++) P.cross(s, STROKES.find((x) => P.beats(x, g.sign))!); clean(g.came!); P.endBout(s); }
    expect(s.player.palus!.n).toBe(RIVALS.length); const m = game(); player(m).birthYear = m.year - 20; expect(P.rivalNow(m)!.n).not.toMatch(/boy/); expect(P.rivalNow(m)!.m).toBe(RIVALS[0].m); expect(edge(s) - was).toBeCloseTo(RIVALS.length * RUNG, 5); expect(P.rivalNow(s)).toBeUndefined();
  });
});
describe('a boy', () => {
  const boy = (seed: number, o = {}) => game({ seed, startAge: 7, boyhood: true, ...o });
  it('has days to decide something, a great man at eight if he is good, and a school that somebody pays for', () => {
    let wing = 0, paid = 0, days = 0;
    for (const seed of [3, 9]) { const s = boy(seed), seen: string[] = []; let at = 0; player(s).stats.martial = 7; for (let m = 0; m < 40; m++) { answer(s, seen); const v = V.openStreet(s); if (!v) break; N.dealDays(s); V.passMonth(s); if (seen.includes('al_ala') && !at) at = age(s, player(s)); } expect(at, `${seed}`).toBeLessThanOrEqual(9); { } wing += Number(seen.includes('al_ala')); paid += Number(!!payerOf(s)); days += seen.filter((x) => x.startsWith('pur_')).length; }
    expect(wing).toBe(2); expect(paid).toBeGreaterThan(0); expect(days).toBeGreaterThan(5);
  });
  it('who is king of a street has a point a month more for it, and his boys when he is a man', () => {
    const s = boy(21); answer(s); const v = V.openStreet(s)!, was = monthGives(s, 0); v.crowns = [0, 1]; v.won = 5; v.band = [{ n: 'Nothus', gift: 'strong' }, { n: 'Mus', gift: 'sly' }]; expect(monthGives(s, 0)).toBe(was + 1);
    player(s).birthYear -= 10; delete s.sflags.ward; expect(isWard(s)).toBe(false); V.streetEnds(s); expect(s.sflags.vicusMen).toBe('Nothus|Mus'); s.pending = []; s.player.actionsLeft = 5; const a = ACTIONS.find((x) => x.id === 'vicus_men')!; expect(a.visible!(s)).toBe(true); const p = s.player.popularity; clean(performAction(s, 'vicus_men', 'crowd') as string); expect(s.player.popularity).toBeGreaterThan(p); expect(actionBlocked(s, a)).toMatch(/again in 6 months/);
  });
});
describe('on a general\'s staff', () => {
  it('can ask for what his name is worth, and it stays as it was', () => {
    for (const b of SPENDS) { const s = game({ seed: 6 }), g = Object.values(s.people).find((x) => x.alive && x.senator && x.id !== s.playerId)!; s.pending = []; s.player.inRome = false; s.player.aide = { general: g.id, province: 'italia', since: absMonth(s) - 12 } as never; s.flags.tab_name = 60; s.month = 5; const w = tentOwed(s).find((x) => x.id === b.id); if (!w || w.why) continue; clean(`${w.name} ${w.gives} ${w.cost}`); clean(performAction(s, 'tent_spend', b.id) as string); expect(s.flags.tab_name, b.id).toBeGreaterThanOrEqual(60); }
  });
});
describe('a house that asks for him', () => {
  const free = (seed: number, far = false) => { const s = game({ seed }); player(s).birthYear = s.year - 20; s.pending = []; for (let k = 0; k < 60 && !s.pending.length; k++) { s.stats.monthsPlayed++; if (far && !s.player.soldier) { s.player.money = 2000; giveName(s, 'italia'); s.pending = []; } proci(s); } return s; };
  const at = (s: GameState, i: number) => { const pe = s.pending[0], d = EVENTS.pro_venit; expect(pe?.eventId).toBe('pro_venit'); clean(d.text(s, pe.ctx)); for (const o of d.options) if (!o.hidden?.(s, pe.ctx)) clean(String(typeof o.label === 'function' ? (o.label as (s: GameState, c: unknown) => string)(s, pe.ctx) : o.label)); const open = d.options.map((o, k) => (o.hidden?.(s, pe.ctx) ? -1 : k)).filter((k) => k >= 0); resolveEvent(s, open[i]); return open.length; };
  it('comes at eighteen or after, with a bride who is of age, at home and by letter', () => {
    for (const far of [false, true]) for (const seed of [3, 5]) { const s = free(seed, far), id = String(s.pending[0]?.ctx?.id); expect(age(s, s.people[id] ?? whoAsks(s)!.person)).toBeGreaterThanOrEqual(18); expect(at(s, 0)).toBe(far ? 3 : 4); expect(amorOf(s)?.yes, `${far} ${seed}`).toBeDefined(); }
  });
  it('can be met first, refused, or asked for more', () => {
    const a = free(7); at(a, 2); expect(amorOf(a)).toBeTruthy(); const b = free(7); at(b, 3); expect(amorOf(b)).toBeFalsy(); b.stats.monthsPlayed += 3; proci(b); expect(b.pending.length).toBe(0);
    let yes = 0; for (let k = 0; k < 8; k++) { const c = free(7); c.rng = (c.rng + k * 7919) >>> 0; at(c, 1); yes += Number(amorOf(c)?.yes !== undefined); } expect(yes).toBeGreaterThan(0);
  });
  it('does not come to a boy', () => { const s = game({ startAge: 15 }); s.pending = []; for (let k = 0; k < 30; k++) { s.stats.monthsPlayed++; proci(s); } expect(s.pending.length).toBe(0); });
});
