// R907 to R909: a place on a general's staff with work of its own and a trouble of his every month; the general when both are home
// again; and the house that takes an orphan in, which is not in every life.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { ACTIONS, actionBlocked, actionShown, performAction } from '../src/engine/actions';
import { houseMay, houseNear } from '../src/engine/alumnus';
import { ASKS, askWays, duxAway, duxMonthly, duxSync, visitWays } from '../src/engine/dux';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { knotNow, knotWays, officiumMonthly, officiumSync, placeOf, roleWays, worksNow, workWays } from '../src/engine/officium';
import { duxOf, staffOf } from '../src/engine/officiumState';
import { inRomeNow } from '../src/engine/presence';
import { npcGovernors } from '../src/engine/provstate';
import { joinStaff } from '../src/engine/provinces';
import { leaveTent } from '../src/engine/tabernaculumState';
import { endMonth } from '../src/engine/turn';
import type { GameState, Person } from '../src/engine/types';
import { player } from '../src/engine/util';
import { KNOTS, ROLES } from '../src/data/officium';

const act = (id: string) => ACTIONS.find((a) => a.id === id)!;
const start = (age = 20, seed = 77, more = {}): GameState => { const s = createNewGame({ praenomen: 'Gaius', nomen: 'Duillius', background: 'plebs', scenario: 'gracchi', seed, startAge: age, ...more }); s.pending = []; player(s).birthYear = s.year - age; return s; };
const gov = (s: GameState): [string, Person] => Object.entries(npcGovernors(s)).filter(([, g]) => !g.hist)[0] ?? Object.entries(npcGovernors(s))[0];
const aide = (age = 20, seed = 77): GameState => { const s = start(age, seed), [prov, g] = gov(s); s.player.aide = { general: g.id, province: prov, since: s.year * 12 + s.month }; s.player.inRome = false; s.flags.tab_since = s.year * 12 + s.month; officiumSync(s); return s; };
const dayOn = (s: GameState): void => { if (++s.month > 11) { s.month = 0; s.year++; } };
/** He is home, and a general who is in Rome is the one whom he served under. */
const home = (b = 50, seed = 77, age = 26): GameState => {
  const s = start(age, seed), g = Object.values(s.people).filter((p) => p.alive && p.senator && !p.hist && p.familyId !== s.playerFamilyId && inRomeNow(s, p) && p.id !== s.princepsId && !p.currentOffice)[0];
  s.flags.tab_was = 1; s.dux = { who: s.playerId, id: g.id, prov: 'sicilia', from: s.year * 12 + s.month, b, did: [], last: 0, ask: {}, role: 'litterae', lv: 1 }; return s;
};

describe('a place on the staff (R908)', () => {
  it('there are eight, each with six pieces of work, and every trouble of the general has three ways out of it', () => {
    expect(ROLES.length).toBe(8); for (const r of ROLES) { expect(r.works.length).toBe(6); expect(r.steps.length).toBe(3); }
    expect(KNOTS.length).toBeGreaterThan(14); for (const k of KNOTS) expect(new Set(k.ways.map((w) => w.r)).size).toBe(3);
  });
  it('he has one from the first day, with two things to do and a trouble, and all of it changes with the month', () => {
    const s = aide(); expect(placeOf(s)).toBeTruthy(); expect(workWays(s).length).toBe(2); expect(knotWays(s).length).toBe(3);
    const was = [worksNow(s).map((w) => w.id).join(), knotNow(s)!.id]; dayOn(s); officiumMonthly(s); expect([worksNow(s).map((w) => w.id).join(), knotNow(s)!.id]).not.toEqual(was);
    const seen = new Set<string>(); for (let m = 0; m < 10; m++) { dayOn(s); officiumMonthly(s); const k = knotNow(s); if (k) { expect(seen.has(k.id)).toBe(false); seen.add(k.id); } }
    expect(seen.size).toBeGreaterThan(7);
  });
  it('work well done brings him on: pay at four, and at ten something for good', () => {
    const s = aide(), r = placeOf(s)!.role; let pay = 0;
    for (let m = 0; m < 60 && (s.flags[`tab_rl_${r}`] ?? 0) < 2; m++) { for (const w of workWays(s)) { s.player.actionsLeft = 6; const t = performAction(s, 'tent_work', w.id); expect(t.length).toBeGreaterThan(20); expect(t).not.toMatch(/undefined|NaN/); } dayOn(s); const c = s.player.money; officiumMonthly(s); pay = s.player.money - c; }
    expect(s.flags[`tab_rl_${r}`]).toBe(2); expect(pay).toBe(40);
  });
  it('the trouble is tried once, and his own work does better at it', () => {
    const s = aide(); const k = knotNow(s)!; s.player.officium!.role = k.ways[0].r; const own = knotWays(s)[0].p; s.player.officium!.role = ROLES.find((r) => !k.ways.some((w) => w.r === r.id))!.id; expect(own).toBeGreaterThan(knotWays(s)[0].p);
    s.player.actionsLeft = 6; expect(performAction(s, 'tent_knot', '0')).toMatch(/opinion/); expect(actionBlocked(s, act('tent_knot'))).toMatch(/over/);
  });
  it('he may take another place, at no cost, and not again for three months', () => {
    const s = aide(), to = roleWays(s).find((w) => !w.why)!, days = s.player.actionsLeft; performAction(s, 'tent_role', to.id); expect(placeOf(s)!.role).toBe(to.id); expect(s.player.actionsLeft).toBe(days); expect(actionBlocked(s, act('tent_role'))).toMatch(/3 months/);
  });
  it('an officer on a staff has a place too, and a quaestor the stores', () => {
    const s = start(30), [prov, g] = gov(s); joinStaff(s, g, prov, 'quaestor'); s.pending = []; officiumSync(s); expect(staffOf(s)!.officer).toBe(true); expect(placeOf(s)!.role).toBe('horrea'); expect(actionShown(s, act('tent_work'))).toBe(true);
  });
});

describe('the general at home (R907)', () => {
  it('is kept when he leaves the staff, and the place there is over', () => {
    const s = aide(), g = s.player.aide!.general; dayOn(s); leaveTent(s, true); duxSync(s); expect(duxOf(s)).toMatchObject({ id: g, prov: gov(s)[0] }); expect(s.player.officium).toBeUndefined(); expect(duxOf(s)!.b).toBeGreaterThan(9);
  });
  it('an old save has the last whom he served under', () => {
    const s = start(26), g = Object.values(s.people).find((p) => p.alive && p.senator && !p.hist)!; s.sflags[`served_${s.playerId}`] = `gone,${g.id}`; duxSync(s); expect(duxOf(s)?.id).toBe(g.id); delete s.dux; duxSync(s); expect(s.dux).toBeUndefined();
  });
  it('he goes to him once a month, and it brings them nearer', () => {
    const s = home(); expect(duxAway(s)).toBeUndefined(); expect(visitWays(s).length).toBe(4); const b = duxOf(s)!.b; s.player.actionsLeft = 6; expect(performAction(s, 'dux_visit', 'vesper')).toMatch(/\+3/); expect(duxOf(s)!.b).toBe(b + 3); expect(actionBlocked(s, act('dux_visit'))).toMatch(/this month/); dayOn(s); expect(actionBlocked(s, act('dux_visit'))).toBeNull();
  });
  it('he can ask him for what there is enough between them for, and asking takes nothing', () => {
    const s = home(30); s.player.actionsLeft = 20; expect(askWays(s).find((w) => w.id === 'money')!.why).toMatch(/35/);
    duxOf(s)!.b = 90; s.player.candidacy = { office: 'quaestor', effort: 0, bribes: 0, endorsements: [] } as unknown as GameState['player']['candidacy']; for (const w of askWays(s)) if (!w.why) { const b = duxOf(s)!.b, t = performAction(s, 'dux_ask', w.id); expect(t).not.toMatch(/undefined|NaN/); if (duxOf(s)) expect(duxOf(s)!.b).toBe(b); }
    expect(s.player.candidacy!.endorsements).toContain(s.people[duxOf(s)!.id].familyId); expect(s.player.candidacy!.effort).toBe(3);
  });
  it('sits beside him in court, and finds him a place under the next man', () => {
    const s = home(90); s.player.trial = { id: 't', playerRole: 'defendant', strength: 60 } as unknown as GameState['player']['trial']; s.player.actionsLeft = 9; performAction(s, 'dux_ask', 'court'); expect(s.player.trial!.strength).toBe(48); delete s.player.trial;
    let went = false; for (let k = 0; k < 12 && !went; k++) { duxOf(s)!.ask = {}; s.player.actionsLeft = 9; performAction(s, 'dux_ask', 'place'); went = !!s.player.staffPost; } expect(went).toBe(true); expect(s.player.inRome).toBe(false);
  });
  it('every asking has a price in closeness', () => { for (const a of ASKS) expect(a.need).toBeGreaterThanOrEqual(20); });
  it('every scene of his reads well and ends, whatever is chosen', () => {
    for (const id of ['dux_domi', 'dux_litterae', 'dux_reus', 'dux_hostis', 'dux_filius', 'dux_cena', 'dux_mors']) for (let i = 0; i < 3; i++) for (const seed of [77, 78, 79]) {
      const s = home(70, seed), g = s.people[duxOf(s)!.id], foe = Object.values(s.people).find((p) => p.alive && p.senator && !p.hist && p.familyId !== g.familyId && p.familyId !== s.playerFamilyId)!; s.people.son1 = { ...structuredClone(player(s)), id: 'son1', praenomen: 'Lucius', nomen: g.nomen, familyId: g.familyId, childrenIds: [] };
      const ctx = { foe: foe.id, son: 'son1' }; expect(EVENTS[id].valid!(s, ctx), id).toBe(true); s.pending = [{ eventId: id, ctx }]; const e = EVENTS[id], words = (typeof e.text === 'function' ? e.text(s, ctx) : e.text) + resolveEvent(s, i); expect(words).not.toMatch(/undefined|NaN|[—–]|\.\./); expect(s.pending.filter((p) => p.eventId === id)).toEqual([]);
      if (id === 'dux_mors') expect(s.dux).toBeUndefined(); else expect(duxOf(s)!.did.length).toBe(1);
    }
  });
  it('he sends for him first; the rest is by lot, and never two within half a year', () => {
    const firsts: string[] = [], n = new Map<string, number>();
    for (let seed = 1; seed <= 24; seed++) {
      const s = home(70, seed * 7), at: number[] = [], got: string[] = [];
      for (let m = 0; m < 48 && s.dux; m++) { s.pending = []; duxMonthly(s); const e = s.pending[0]; if (e) { got.push(e.eventId); at.push(m); resolveEvent(s, 0); if (s.player.staffPost) break; } dayOn(s); }
      if (got[0]) firsts.push(got[0]); got.forEach((x) => n.set(x, (n.get(x) ?? 0) + 1)); at.forEach((m, i) => { if (i && got[i] !== 'dux_iterum' && got[i] !== 'dux_mors') expect(m - at[i - 1]).toBeGreaterThan(6); });
    }
    expect(firsts.filter((f) => f === 'dux_domi').length).toBeGreaterThan(18); for (const id of ['dux_reus', 'dux_hostis']) { expect(n.get(id) ?? 0).toBeGreaterThan(2); expect(n.get(id) ?? 0).toBeLessThan(18); }
  });
  it('comes for him when he has a province again', () => {
    const s = start(26), [prov, g] = gov(s); s.month = 2; s.flags.tab_was = 1; s.dux = { who: s.playerId, id: g.id, prov: 'sicilia', from: s.year * 12 - 30, b: 60, did: ['domi:you'], last: 0, ask: {} };
    duxMonthly(s); expect(s.pending.map((e) => e.eventId)).toEqual(['dux_iterum']); resolveEvent(s, 0); expect(s.player.staffPost).toMatchObject({ governorId: g.id, province: prov });
  });
  it('a life with a general in it runs for years without a fault', () => {
    for (const seed of [5, 6, 7]) { const s = aide(17, seed); for (let m = 0; m < 70 && !s.gameOver; m++) { while (s.pending.length) { const e = s.pending[0], o = EVENTS[e.eventId].options; const i = o.findIndex((x) => !x.hidden?.(s, e.ctx)); resolveEvent(s, Math.max(0, i)); if (s.pending[0] === e) s.pending.shift(); } for (const id of ['tent_work', 'tent_knot', 'dux_visit', 'dux_ask']) if (actionShown(s, act(id)) && !actionBlocked(s, act(id))) { const o = act(id).arg!.options(s).find((x) => !x.disabled); if (o) performAction(s, id, o.value); } endMonth(s, 'abstain'); } expect(s.sflags.tab_knots ?? '').not.toBe(''); }
  }, 60_000);
});

describe('a house that takes the boy in (R909)', () => {
  const orphan = (seed: number, age = 9): GameState => { const s = start(age, seed, { origin: { alone: 'fever', by: 'street' } }); s.flags.solSeen = 90; return s; };
  it('is in about one life in three', () => { let n = 0; for (let k = 1; k <= 60; k++) if (houseMay(orphan(k * 13))) n++; expect(n).toBeGreaterThan(9); expect(n).toBeLessThan(33); });
  it('never for a boy who is nearly a man, or who has been in a general\'s tent', () => {
    const seed = Array.from({ length: 30 }, (_, k) => (k + 1) * 13).find((k) => houseMay(orphan(k)))!; for (const a of [13, 14, 15]) { const s = orphan(seed, a); expect(houseNear(s)).toBeUndefined(); } const s = orphan(seed); s.flags.tab_since = 1; expect(houseMay(s)).toBe(false);
  });
});
