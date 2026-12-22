import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/suffragium';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { holdElections, npcWinChance } from '../src/engine/elections';
import { ELECTION_MONTH } from '../src/data/offices';
import { PROPERTY_TYPES } from '../src/data/world';
import { bonded } from '../src/engine/bonds';
import {
  CANVASS_INFLUENCE, TABELLA, canvassBoost, canvassFriends, friendOdds, landPlan, suffragiumMonthly, tertia,
} from '../src/engine/suffragium';
import type { GameState } from '../src/engine/types';

/** A senator in Rome under Trajan, with younger friends in other houses. */
function setup(seed = 11): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario: 'trajan' });
  const pc = s.people[s.playerId];
  pc.senator = true; pc.offices.push({ office: 'quaestor', year: s.year - 6 });
  pc.birthYear = s.year - 45; pc.dignitas = 150;
  s.player.inRome = true; s.pending = []; s.player.candidacy = undefined;
  s.player.influence = 40;
  for (const p of Object.values(s.people)) if (p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.birthYear > pc.birthYear) p.opinion = 40;
  return s;
}
const drive = (s: GameState, n = 3000) => { for (let k = 0; k < n && !s.pending.length; k++) suffragiumMonthly(s); };

it('Trajan reigns in the scenario, and the canvass helpers use the election maths', () => {
  const s = setup();
  expect(s.people[s.princepsId!].hist).toBe('trajan_f');
  const fs = canvassFriends(s);
  expect(fs.length).toBeGreaterThan(0);
  const { p, office } = fs[0];
  expect(friendOdds(s, p, office, 'none')).toBe(npcWinChance(s, p, office, 0));
  expect(friendOdds(s, p, office, 'canvass')).toBe(npcWinChance(s, p, office, canvassBoost(s)));
  expect(friendOdds(s, p, office, 'canvass')).toBeGreaterThanOrEqual(friendOdds(s, p, office, 'letter'));
  expect(friendOdds(s, p, office, 'letter')).toBeGreaterThanOrEqual(friendOdds(s, p, office, 'none'));
});

it('a younger friend asks you to canvass the Senate for him; if he is chosen he owes you', () => {
  const s = setup();
  s.month = ELECTION_MONTH - 2;
  drive(s);
  expect(s.pending[0]?.eventId).toBe('suff_canvass');
  const ctx = s.pending[0].ctx;
  const p = s.people[String(ctx.pid)];
  const office = String(ctx.office);
  expect(p.familyId).not.toBe(s.playerFamilyId);
  expect(p.birthYear).toBeGreaterThan(s.people[s.playerId].birthYear);
  const ev = EVENTS.suff_canvass;
  for (const o of ev.options) expect(String(o.hint!(s, ctx))).toMatch(/\d/);
  expect(String(ev.options[0].hint!(s, ctx))).toContain(`${Math.round(friendOdds(s, p, office, 'canvass') * 100)}%`);
  const odds = friendOdds(s, p, office, 'canvass');
  const inf = s.player.influence;
  s.pending = [];
  ev.options[0].effect(s, ctx);
  expect(s.player.influence).toBe(inf - CANVASS_INFLUENCE);
  expect(s.flags.suffOdds).toBe(odds);
  expect(s.sflags.suffPid).toBe(p.id);
  // the Senate votes in the election month; the month after, the result
  s.month = ELECTION_MONTH;
  holdElections(s);
  s.month = ELECTION_MONTH + 1;
  s.flags.suffOdds = 1; // he wins
  suffragiumMonthly(s);
  expect(s.pending[0]?.eventId).toBe('suff_canvass_result');
  expect(s.pending[0].ctx.won).toBe(1);
  expect(s.electedNext[office]).toContain(p.id);
  expect(Object.entries(s.electedNext).filter(([, ids]) => ids.includes(p.id)).length).toBe(1);
  expect(s.sflags.suffPid).toBeUndefined();
  for (const won of [0, 1]) for (const how of ['canvass', 'letter']) expect(String(EVENTS.suff_canvass_result.options[0].hint!(s, { ...ctx, won, how }))).toMatch(/\d/);
  const op = p.opinion;
  const dig = s.people[s.playerId].dignitas;
  EVENTS.suff_canvass_result.options[0].effect(s, s.pending[0].ctx);
  expect(bonded(s, p.id, 'beneficium')).toBe(true);
  expect(p.opinion).toBe(Math.min(100, op + 15));
  expect(s.people[s.playerId].dignitas).toBe(dig + 2);
});

it('if the Senate passes him over, the canvasser feels it, and he loses any seat he had', () => {
  const s = setup(12);
  s.month = ELECTION_MONTH - 2;
  drive(s);
  const ctx = s.pending[0].ctx;
  const p = s.people[String(ctx.pid)];
  const office = String(ctx.office);
  s.pending = [];
  EVENTS.suff_canvass.options[0].effect(s, ctx);
  s.month = ELECTION_MONTH;
  holdElections(s);
  // put him on the list, then let the roll go against him
  if (!s.electedNext[office].includes(p.id)) s.electedNext[office][0] = p.id;
  s.month = ELECTION_MONTH + 1;
  s.flags.suffOdds = 0;
  suffragiumMonthly(s);
  expect(s.pending[0]?.eventId).toBe('suff_canvass_result');
  expect(s.pending[0].ctx.won).toBe(0);
  expect(s.electedNext[office]).not.toContain(p.id);
  const stress = s.player.stress;
  EVENTS.suff_canvass_result.options[0].effect(s, s.pending[0].ctx);
  expect(s.player.stress).toBeGreaterThan(stress);
  expect(bonded(s, p.id, 'beneficium')).toBe(false);
});

it('no canvass scene before AD 14, when the people still voted', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 5, scenario: 'social' });
  s.people[s.playerId].senator = true; s.player.inRome = true; s.pending = []; s.month = ELECTION_MONTH - 2;
  for (let k = 0; k < 2000; k++) suffragiumMonthly(s);
  expect(s.pending.length).toBe(0);
});

it('the secret ballot comes back defaced under Trajan, once, and naming you', () => {
  const s = setup();
  s.year = 105; s.month = ELECTION_MONTH - 1;
  drive(s);
  expect(s.pending[0]?.eventId).toBe('suff_tabella');
  const ctx = s.pending[0].ctx;
  const ev = EVENTS.suff_tabella;
  for (const o of ev.options) expect(String(o.hint!(s, ctx))).toMatch(/\d/);
  const stress = s.player.stress = 30;
  const dig = s.people[s.playerId].dignitas;
  ev.options[0].effect(s, ctx);
  expect(s.player.stress).toBe(stress + TABELLA.laughStress);
  expect(s.people[s.playerId].dignitas).toBe(dig + TABELLA.laughDignitas);
  // finding the hand: either the writer is shamed and his house remembers, or you are seen asking
  const a = s.people[String(ctx.aid)];
  const before = { his: a.dignitas, mine: s.people[s.playerId].dignitas };
  ev.options[2].effect(s, ctx);
  const found = a.dignitas < before.his;
  if (found) expect(s.people[s.playerId].dignitas).toBe(before.mine + TABELLA.hand.dignitas);
  else expect(s.people[s.playerId].dignitas).toBe(before.mine + TABELLA.handFail.dignitas);
  // once in a life
  s.pending = [];
  for (let k = 0; k < 500; k++) suffragiumMonthly(s);
  expect(s.pending.some((e) => e.eventId === 'suff_tabella')).toBe(false);
});

it('no defaced ballot before the Senate took up the tablet, nor after Trajan', () => {
  for (const year of [100, 120]) {
    const s = setup();
    s.year = year; s.month = ELECTION_MONTH - 1;
    for (let k = 0; k < 500; k++) { suffragiumMonthly(s); s.pending = s.pending.filter((e) => e.eventId !== 'suff_canvass'); }
    expect(s.pending.some((e) => e.eventId === 'suff_tabella')).toBe(false);
  }
});

it("Trajan's rule: a candidate short of a third in Italian land buys it, or stands down", () => {
  const s = setup();
  s.year = 107; s.month = 3;
  s.player.properties = s.player.properties.filter((pr) => !PROPERTY_TYPES[pr.type].rural);
  s.player.money = 400_000;
  s.player.candidacy = { office: 'praetor', year: s.year, effort: 0, spent: 0, endorsements: [] };
  drive(s);
  expect(s.pending[0]?.eventId).toBe('suff_tertia');
  const ctx = s.pending[0].ctx;
  const ev = EVENTS.suff_tertia;
  for (const o of ev.options) expect(String(o.hint!(s, ctx))).toMatch(/\d/);
  const plan = landPlan(s);
  expect(plan.lots.length).toBeGreaterThan(0);
  expect(ev.options[0].blocked!(s, ctx)).toBeNull();
  const money = s.player.money;
  const dig = s.people[s.playerId].dignitas;
  ev.options[0].effect(s, ctx);
  expect(s.player.money).toBe(money - plan.cost);
  expect(s.people[s.playerId].dignitas).toBe(dig + plan.dignitas);
  const t = tertia(s);
  expect(t.short).toBe(0);
  expect(t.land).toBeGreaterThanOrEqual(t.fortune / 3);
  // standing down instead
  const s2 = setup();
  s2.year = 107; s2.month = 3; s2.player.money = 400_000;
  s2.player.properties = s2.player.properties.filter((pr) => !PROPERTY_TYPES[pr.type].rural);
  s2.player.candidacy = { office: 'praetor', year: s2.year, effort: 0, spent: 0, endorsements: [] };
  drive(s2);
  expect(s2.pending[0]?.eventId).toBe('suff_tertia');
  ev.options[2].effect(s2, s2.pending[0].ctx);
  expect(s2.player.candidacy).toBeUndefined();
});

it("no land rule before Trajan made it", () => {
  const s = setup();
  s.year = 100; s.month = 3; s.player.money = 400_000;
  s.player.properties = s.player.properties.filter((pr) => !PROPERTY_TYPES[pr.type].rural);
  s.player.candidacy = { office: 'praetor', year: s.year, effort: 0, spent: 0, endorsements: [] };
  for (let k = 0; k < 500; k++) suffragiumMonthly(s);
  expect(s.pending.some((e) => e.eventId === 'suff_tertia')).toBe(false);
});
