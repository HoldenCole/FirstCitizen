import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent, EVENTS } from '../src/engine/events';
import { performAction, styleCost, upkeepPerMonth } from '../src/engine/actions';
import { economy, expectedIncome, forecast } from '../src/engine/turn';
import { financeVenture, marketMonthly, propertyRisk, venturesMonthly } from '../src/engine/commerce';
import { borrowers, callLoan, fortuneYearly, loanSize } from '../src/engine/fortune';
import { auditBailiff } from '../src/engine/householdState';
import { absMonth } from '../src/engine/courts';
import { debtorSenators } from '../src/engine/util';
import type { GameState, Property } from '../src/engine/types';

function game(seed = 5, bg: 'nobilis' | 'plebs' = 'nobilis'): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: bg, seed, scenario: 'gracchi' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 35;
  s.pending = [];
  s.player.inRome = true;
  delete s.player.calling;
  return s;
}
const prop = (s: GameState, type: string) => {
  const pr: Property = { id: `t${s.player.properties.length}${type}`, type, name: type, condition: 100, boughtYear: s.year };
  s.player.properties.push(pr);
  return pr;
};

it('the forecast is what the month really brings in, on average', () => {
  const s = game();
  s.player.properties = [];
  prop(s, 'farm'); prop(s, 'insula'); prop(s, 'vineyard');
  const fc = forecast(s);
  const expected = fc.income.reduce((a, x) => a + x[1], 0);
  const flags = { ...s.flags };
  let sum = 0;
  const N = 400;
  for (let i = 0; i < N; i++) {
    for (const pr of s.player.properties) pr.condition = 100;
    s.flags = { ...flags };
    s.month = 4;
    sum += economy(s).income;
  }
  expect(Math.abs(sum / N - expected) / expected).toBeLessThan(0.08);
});

it('a household lives frugally, fittingly or splendidly, and men notice', () => {
  const s = game();
  s.player.money = 500_000;
  expect(styleCost(s, 'frugal')).toBeLessThan(styleCost(s, 'fitting'));
  expect(styleCost(s, 'fitting')).toBeLessThan(styleCost(s, 'splendid'));
  performAction(s, 'household_style', 'splendid');
  expect(upkeepPerMonth(s)).toBe(styleCost(s, 'splendid'));
  const pc = s.people[s.playerId];
  const d0 = pc.dignitas;
  // a style tells only on men who have watched it for most of a year
  fortuneYearly(s, []);
  expect(pc.dignitas).toBe(d0);
  s.flags.styleMonths = 12;
  fortuneYearly(s, []);
  expect(pc.dignitas).toBeGreaterThan(d0);
  s.player.style = 'frugal';
  s.flags.styleMonths = 12;
  const d1 = pc.dignitas;
  fortuneYearly(s, []);
  expect(pc.dignitas).toBeLessThan(d1);
});

it('a senator in your debt votes with you, and a called loan can ruin him', () => {
  let ruined = 0;
  let paid = 0;
  for (let seed = 1; seed <= 30 && !(ruined && paid); seed++) {
    const s = game(seed);
    s.player.money = 1_000_000;
    const p = borrowers(s)[0];
    expect(p).toBeTruthy();
    const before = debtorSenators(s);
    performAction(s, 'lend_to_senator', p.id);
    expect(s.player.money).toBe(1_000_000 - loanSize(s, p));
    expect(debtorSenators(s)).toBe(before + 1);
    delete p.currentOffice;
    callLoan(s, p.id);
    if (p.senator) paid++; else ruined++;
    expect(s.player.loans?.length ?? 0).toBe(0);
  }
  expect(ruined).toBeGreaterThan(0);
  expect(paid).toBeGreaterThan(0);
});

it('a venture has a moment halfway home, and the choice changes its odds', () => {
  let seen = false;
  for (let seed = 1; seed <= 40 && !seen; seed++) {
    const s = game(seed);
    s.player.money = 200_000;
    s.month = 4;
    financeVenture(s, 'tin_britain');
    const v = s.player.ventures![0];
    expect(v.ship).toBeTruthy();
    expect(v.partner).toBeTruthy();
    s.year += 1; // well past halfway
    s.month = 4;
    v.due = absMonth(s) + 3;
    venturesMonthly(s, []);
    const pe = s.pending.find((e) => e.eventId === 'venture_moment');
    if (!pe) continue;
    seen = true;
    const opts = EVENTS.venture_moment.options;
    const i = opts.findIndex((o) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx));
    expect(i).toBeGreaterThanOrEqual(0);
    const before = { odds: v.odds, mult: v.mult ?? 1, due: v.due };
    s.pending = [pe];
    resolveEvent(s, i);
    expect(v.odds !== before.odds || (v.mult ?? 1) !== before.mult || v.due !== before.due || pe.ctx.kind === 'partner').toBe(true);
  }
  expect(seen).toBe(true);
});

it('estates: a replanted farm earns half until the crop comes in; a guard cuts the risk', () => {
  const s = game();
  s.player.properties = [];
  const pr = prop(s, 'farm');
  s.player.money = 100_000;
  const base = expectedIncome(s, pr);
  performAction(s, 'estate_orders', `${pr.id}|crop|pasture`);
  expect(pr.crop).toBe('pasture');
  expect(expectedIncome(s, pr)).toBeLessThan(base * 0.6);
  const r0 = propertyRisk(pr);
  s.player.actionsLeft = 3;
  performAction(s, 'estate_orders', `${pr.id}|guard|on`);
  expect(propertyRisk(pr)).toBeLessThan(r0 * 0.5);
});

it('a thieving bailiff skims the estates until the accounts catch him', () => {
  const s = game();
  s.player.properties = [];
  prop(s, 'latifundium');
  s.player.household = [{ id: 'b1', name: 'Syrus', role: 'vilicus', skill: 6, loyalty: 50, freed: false, since: 0, thief: true }];
  for (let i = 0; i < 6; i++) economy(s);
  expect(s.flags.skimmed ?? 0).toBeGreaterThan(500);
  for (let i = 0; i < 30 && !s.pending.length; i++) auditBailiff(s);
  expect(s.pending[0]?.eventId).toBe('bailiff_caught');
  resolveEvent(s, 1);
  expect(s.player.household?.length).toBe(0);
});

it('a famine with grain in your barns asks what you will do with it', () => {
  const s = game();
  s.player.properties = [];
  prop(s, 'latifundium');
  s.flags.mkt_grain = 190;
  s.world.grain = 5;
  marketMonthly(s, []);
  expect(s.pending.some((e) => e.eventId === 'grain_famine')).toBe(true);
  const m0 = s.player.money;
  s.pending = s.pending.filter((e) => e.eventId === 'grain_famine');
  resolveEvent(s, 1);
  expect(s.player.money).toBeGreaterThan(m0);
});

it('great works keep paying in dignitas and popularity', () => {
  const s = game();
  s.player.works = [{ kind: 'basilica', name: 'Basilica Vibia', year: s.year }];
  const pc = s.people[s.playerId];
  const d0 = pc.dignitas;
  const p0 = s.player.popularity;
  fortuneYearly(s, []);
  expect(pc.dignitas).toBeGreaterThan(d0);
  expect(s.player.popularity).toBeGreaterThan(p0);
});
