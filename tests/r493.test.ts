// R493: the merchant's roads. A man who is not a senator goes abroad with a cargo of his own (engine/mercator.ts, the
// roads in data/trades.ts MERCHANT_ROADS): each road only in its years and only while no war shuts it, the action's
// months and odds, the senator's bar (the lex Claudia), every choice of the journey with the effect its hint states,
// the war that shuts the road on the way, the homecoming, the partner who joins the house's list abroad and writes,
// his son who comes to learn the trade and goes home, and whole journeys on every road read for broken text.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { ACTIONS, actionBlocked, performAction } from '../src/engine/actions';
import type { GameState, PendingEvent, War } from '../src/engine/types';
import { addYears, fmtMoney, player } from '../src/engine/util';
import { LEX_CLAUDIA, MERC, mercatorMonthly, tripOdds, tripReturn } from '../src/engine/mercator';
import { TRIP, TRIP_MOMENT, onTrip, roadClosed, roadYears, tripPlace, tripVenture } from '../src/engine/mercatorState';
import { MERCHANT_ROADS, VENTURES } from '../src/data/trades';
import { exterKey, exterus, regardOf } from '../src/engine/exteri';
import { MAX_VENTURES, SAILING_CLOSED, venturesMonthly } from '../src/engine/commerce';

const SCENARIO_BY_YEAR: [number, string][] = [[-218, 'hannibal'], [-140, 'gracchi'], [-91, 'social'], [-63, 'catiline'], [68, 'nero'], [98, 'trajan'], [250, 'decius']];
const scenarioFor = (year: number): string => { let sc = 'hannibal'; for (const [y, id] of SCENARIO_BY_YEAR) if (y <= year) sc = id; return sc; };

/** A grown man of the equestrian order with money, in Rome, at the date given, at peace. */
function setup(year: number, month = 3, seed = 1): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed, scenario: scenarioFor(year) } as never);
  s.pending = [];
  const pc = player(s);
  pc.birthYear = year - 35;
  pc.exiled = false;
  pc.senator = false;
  pc.currentOffice = undefined;
  s.year = year; s.month = month;
  s.player.money = 500_000;
  s.player.actionsLeft = 3;
  s.player.inRome = true;
  s.player.ventures = [];
  for (const k of ['command', 'staffPost', 'post', 'soldier', 'candidacy', 'trial'] as const) delete (s.player as unknown as Record<string, unknown>)[k];
  s.electedNext = {} as never;
  s.world.wars = [];
  s.foreignWars = [];
  return s;
}
const war = (name: string, province: string): War => ({ id: `w_${name}`, name, province, enemyStrength: 50, startedYear: 0, progress: 0, severity: 2 });
const go = ACTIONS.find((a) => a.id === 'mercator_go')!;
const choices = (s: GameState) => go.arg!.options(s);
const den = (n: number): string => `${fmtMoney(n)} denarii`;
const now = (s: GameState): number => s.year * 12 + s.month;
const BROKEN = /undefined|NaN|null|Infinity|\[object/;

/** The trip's month, as engine/turn.ts runs it, then the calendar. */
function tick(s: GameState): void {
  mercatorMonthly(s);
  s.month++;
  if (s.month > 11) { s.month = 0; s.year = addYears(s.year, 1); }
}
/** Everything a scene shows, checked: no broken values, a hint with a number on every option. */
function shown(s: GameState, pe: PendingEvent): string {
  const ev = EVENTS[pe.eventId];
  const parts = [ev.title(s, pe.ctx), ev.text(s, pe.ctx)];
  for (const o of ev.options) {
    const label = o.labelFn ? o.labelFn(s, pe.ctx) : o.label;
    const hint = o.hint?.(s, pe.ctx) ?? '';
    expect(hint, `${pe.eventId}: "${label}" has a hint with a number`).toMatch(/\d/);
    parts.push(label, hint, o.blocked?.(s, pe.ctx) ?? '');
  }
  const all = parts.join(' | ');
  expect(all, pe.eventId).not.toMatch(BROKEN);
  return all;
}
/** Run the journey month by month until a scene of this id is queued (answering the trip's other scenes with their
 *  first option, and setting the sea raiders' scenes aside: engine/praedones.ts tests them). */
function until(s: GameState, id: string, max = 30): PendingEvent {
  for (let i = 0; i < max; i++) {
    s.pending = s.pending.filter((p) => p.eventId.startsWith('merc_'));
    const pe = s.pending.find((p) => p.eventId === id);
    if (pe) { s.pending = [pe, ...s.pending.filter((p) => p !== pe)]; return pe; }
    if (s.pending.length) { shown(s, s.pending[0]); resolveEvent(s, 0); continue; }
    tick(s);
  }
  throw new Error(`${id} never came`);
}
/** Run the journey home, answering each scene with the option given for it (or the first). */
function travel(s: GameState, answer: Record<string, number> = {}, max = 40): string[] {
  const out: string[] = [];
  for (let i = 0; i < max; i++) {
    s.pending = s.pending.filter((p) => p.eventId.startsWith('merc_'));
    while (s.pending.length) {
      const pe = s.pending[0];
      out.push(shown(s, pe));
      out.push(resolveEvent(s, answer[pe.eventId] ?? 0));
    }
    if (!onTrip(s)) break;
    tick(s);
  }
  return out;
}

describe('the roads and their years', () => {
  it('each road runs only in its years', () => {
    const R = MERCHANT_ROADS;
    expect([roadYears(R.gallia, -180), roadYears(R.gallia, -59), roadYears(R.gallia, -58)]).toEqual([true, true, false]); // Caesar's war ends the free wine trade
    expect([roadYears(R.muziris, -26), roadYears(R.muziris, -25), roadYears(R.muziris, 250)]).toEqual([false, true, true]); // the India ships from Augustus
    expect([roadYears(R.palmyra, 18), roadYears(R.palmyra, 19), roadYears(R.palmyra, 272), roadYears(R.palmyra, 273)]).toEqual([false, true, true, false]); // Aurelian takes the city
    expect([roadYears(R.amber, 53), roadYears(R.amber, 54)]).toEqual([false, true]);
    expect([roadYears(R.euxine, -64), roadYears(R.euxine, -63), roadYears(R.euxine, 330)]).toEqual([false, true, true]);
    for (const r of Object.values(R)) expect(VENTURES[r.venture], r.id).toBeTruthy();
  });

  it('the action offers only the roads that run in the year, and is hidden when none does', () => {
    const want: [number, string[]][] = [[-150, ['gallia']], [-60, ['euxine', 'gallia']], [-50, ['euxine']], [60, ['amber', 'euxine', 'muziris', 'palmyra']], [280, ['euxine']]];
    for (const [year, roads] of want) {
      const s = setup(year);
      expect(choices(s).map((o) => o.value).sort(), String(year)).toEqual(roads);
      expect(go.visible!(s)).toBe(true);
    }
    expect(go.visible!(setup(-200))).toBe(false);
  });

  it('every road states its stake, months away and odds; the action\'s odds and run text agree', () => {
    const s = setup(100);
    for (const o of choices(s)) {
      const r = MERCHANT_ROADS[o.value];
      expect(o.label).toContain(`stake ${fmtMoney(VENTURES[r.venture].stake)}`);
      expect(o.label).toContain(`about ${r.months} months away`);
      expect(o.label).toContain(`${Math.round(tripOdds(s, r) * 100)}% the cargo comes home with you`);
      expect(o.label).toContain(`worth ~${fmtMoney(tripReturn(s, r))}`);
      expect(go.odds!(s, o.value)).toBeCloseTo(tripOdds(s, r), 6);
      expect(`${o.label} ${o.detail}`).not.toMatch(BROKEN);
    }
    expect(go.gain!(s)).toMatch(/\d+%/);
    const m0 = s.player.money;
    const odds = tripOdds(s, MERCHANT_ROADS.euxine);
    const t = performAction(s, 'mercator_go', 'euxine');
    expect(t).toContain('You will be away about 7 months');
    expect(t).toContain(`${Math.round(odds * 100)}% likely to come home with you`);
    expect(t).toContain(`−${den(VENTURES.grain_euxine.stake)}`);
    expect(s.player.money).toBe(m0 - VENTURES.grain_euxine.stake);
    expect(onTrip(s)).toBe(true);
    expect(s.player.inRome).toBe(false);
    const x = tripVenture(s)!;
    expect(x.moment).toBe(TRIP_MOMENT);
    expect(x.odds).toBeCloseTo(odds, 6);
    expect(x.due).toBe(now(s) + 7);
    expect(s.player.journeys?.some((j) => j.place === 'Panticapaeum' && j.what === 'season')).toBe(true);
    const p = tripPlace(s)!;
    expect(p.kind).toBe('season');
    expect(p.at).toBe('Panticapaeum');
    expect(p.home).toBe(false);
  });
});

describe('who may go', () => {
  it('a senator may not: the lex Claudia', () => {
    const s = setup(100);
    player(s).senator = true;
    expect(actionBlocked(s, go)).toBe(LEX_CLAUDIA);
    expect(LEX_CLAUDIA).toMatch(/lex Claudia/);
    expect(LEX_CLAUDIA).toMatch(/three hundred amphorae/);
    const m0 = s.player.money;
    expect(performAction(s, 'mercator_go', 'euxine')).toBe(LEX_CLAUDIA);
    expect(s.player.money).toBe(m0);
    expect(onTrip(s)).toBe(false);
  });

  it('the other bars: too young, an office, on the road already, a year between journeys, too many ventures', () => {
    const young = setup(100);
    player(young).birthYear = 100 - 17;
    expect(go.visible!(young)).toBe(false);
    const office = setup(100);
    player(office).currentOffice = 'quaestor' as never;
    expect(actionBlocked(office, go)).toMatch(/office/);
    const away = setup(100);
    performAction(away, 'mercator_go', 'euxine');
    expect(actionBlocked(away, go)).toMatch(/on the road with your cargo/);
    travel(away);
    expect(onTrip(away)).toBe(false);
    expect(away.player.inRome).toBe(true);
    expect(actionBlocked(away, go)).toMatch(/wait \d+ more month/);
    away.flags['merc:last'] = now(away) - TRIP.gap;
    away.player.ventures = []; away.player.actionsLeft = 3;
    expect(actionBlocked(away, go)).toBeNull();
    const full = setup(100);
    full.player.ventures = Array.from({ length: MAX_VENTURES }, () => ({ kind: 'grain_egypt', stake: 1000, due: now(full) + 5, odds: 0.5 }));
    expect(actionBlocked(full, go)).toMatch(new RegExp(`${MAX_VENTURES} ventures`));
  });
});

describe('a war shuts the road', () => {
  it('Rome at war with a people the road crosses', () => {
    const s = setup(140);
    s.world.wars = [war('Parthian raiders', 'syria')];
    const why = roadClosed(s, MERCHANT_ROADS.palmyra)!;
    expect(why).toMatch(/Parthians are at war with Rome/);
    expect(choices(s).find((o) => o.value === 'palmyra')!.disabled).toBe(why);
    const m0 = s.player.money;
    expect(performAction(s, 'mercator_go', 'palmyra')).toBe(why);
    expect(s.player.money).toBe(m0);
    expect(roadClosed(s, MERCHANT_ROADS.muziris)).toBeNull();
  });

  it('a war of Rome\'s on the way, by its name, and a war between the peoples on the way', () => {
    const s = setup(100);
    s.world.wars = [war('the Blemmyes', 'aegyptus')];
    expect(roadClosed(s, MERCHANT_ROADS.muziris)).toMatch(/war with the Blemmyes has shut the road/);
    const g = setup(-65);
    expect(roadClosed(g, MERCHANT_ROADS.gallia)).toBeNull();
    g.foreignWars = [{ id: 'germans_gauls', by: 'germans', on: 'gauls', started: -66, score: 0 }];
    expect(roadClosed(g, MERCHANT_ROADS.gallia)).toMatch(/Germans are at war with the Gauls/);
    const b = setup(190);
    b.foreignWars = [{ id: 'bosporus_x', by: 'bosporus', on: 'germans', started: 189, score: 0 }];
    expect(roadClosed(b, MERCHANT_ROADS.euxine)).toMatch(/Bosporans are at war with/);
  });

  it('a war that breaks out on the way: wait, sell where you are, or go round, each as its hint says', () => {
    for (const opt of [0, 1, 2]) {
      const s = setup(100, 3, 10 + opt);
      performAction(s, 'mercator_go', 'muziris');
      until(s, 'merc_merx');
      resolveEvent(s, 1);
      s.world.wars = [war('the Blemmyes', 'aegyptus')];
      const pe = until(s, 'merc_bellum');
      const all = shown(s, pe);
      expect(all).toMatch(/war with the Blemmyes has shut the road/);
      expect(all).toMatch(/Korran|Kannan|Cattan|Nakan/); // he has met his partner at the market
      const x = tripVenture(s)!;
      const before = { odds: x.odds, due: x.due, money: s.player.money, worth: MERC.worth(s, pe.ctx), months: s.flags['merc:months']! };
      const n = now(s) - s.flags['merc:from']!;
      const r = resolveEvent(s, opt);
      expect(r).not.toMatch(BROKEN);
      if (opt === 0) {
        expect(x.odds).toBeCloseTo(before.odds - TRIP.waitOdds, 6);
        expect(x.due).toBe(before.due + TRIP.waitMonths);
      } else if (opt === 1) {
        expect(x.odds).toBeCloseTo(Math.min(0.95, before.odds + TRIP.sellOdds), 6);
        expect(MERC.worth(s, pe.ctx)).toBeCloseTo(before.worth * TRIP.sellMult, -3);
        expect(s.flags['merc:months']).toBe(n + TRIP.sellMonths);
        expect(s.flags['merc:stage']).toBeGreaterThanOrEqual(2);
      } else {
        const cost = Math.round((x.stake * TRIP.roundCost) / 100) * 100;
        expect(s.player.money).toBe(before.money - cost);
        expect(r).toContain(`−${den(cost)}`);
        expect(x.odds).toBeCloseTo(before.odds - TRIP.roundOdds, 6);
        expect(x.due).toBe(before.due + TRIP.roundMonths);
      }
      s.world.wars = [];
      travel(s);
      expect(onTrip(s)).toBe(false);
      expect(s.player.inRome).toBe(true);
    }
  });
});

describe('the journey\'s choices', () => {
  it('the market: a cargo he was not sent for, bought or left', () => {
    const s = setup(100);
    performAction(s, 'mercator_go', 'muziris');
    const pe = until(s, 'merc_merx');
    const c = pe.ctx;
    const all = shown(s, pe);
    expect(all).toContain(`−${den(Number(c.cost))}`);
    const m0 = s.player.money;
    const r = resolveEvent(s, 0);
    expect(s.player.money).toBe(m0 - Number(c.cost));
    expect(r).toContain(`−${den(Number(c.cost))}`);
    expect(s.flags['merc:xBack']).toBe(Number(c.back));
    expect(s.flags['merc:xOdds']).toBe(Number(c.odds));
    // his partner is on the house's list of people abroad from the day they meet
    const partner = String(c.p);
    const rec = exterus(s, MERCHANT_ROADS.muziris.people, partner)!;
    expect(rec.role).toBe('met');
    expect(rec.notes.some((n) => /traded with you at Muziris/.test(n.t))).toBe(true);
    expect(regardOf(s, rec)).toBe(TRIP.regardMet);

    const t = setup(100, 3, 2);
    performAction(t, 'mercator_go', 'muziris');
    until(t, 'merc_merx');
    const m1 = t.player.money;
    expect(resolveEvent(t, 1)).toMatch(/keep to your own cargo/);
    expect(t.player.money).toBe(m1);
    expect(t.flags['merc:xBack']).toBeUndefined();
  });

  it('the partner\'s son: taken home to learn the trade, or refused', () => {
    const s = setup(140);
    performAction(s, 'mercator_go', 'palmyra');
    const pe = until(s, 'merc_filius');
    shown(s, pe);
    const father = String(pe.ctx.p), son = String(pe.ctx.son);
    const f = exterus(s, MERCHANT_ROADS.palmyra.people, father)!;
    const g0 = regardOf(s, f), m0 = s.player.money, o0 = tripOdds(s, MERCHANT_ROADS.palmyra);
    const r = resolveEvent(s, 0);
    expect(s.player.money).toBe(m0 - TRIP.sonKeep);
    expect(r).toContain(`−${den(TRIP.sonKeep)}`);
    expect(regardOf(s, f)).toBe(g0 + TRIP.regardSon);
    const boy = exterus(s, MERCHANT_ROADS.palmyra.people, son)!;
    expect(boy.role).toBe('boy');
    expect(boy.at).toBe('house');
    expect(boy.of).toBe(exterKey(MERCHANT_ROADS.palmyra.people, father));
    expect(s.flags['merc:palmyra:sonHome']).toBe(now(s) + 12 * TRIP.sonYears);
    // his father sees to your cargoes on this road while he lives
    expect(tripOdds(s, MERCHANT_ROADS.palmyra)).toBeCloseTo(Math.min(0.95, o0 + TRIP.sonEdge), 6);
    travel(s);
    // three years on, he goes home a merchant
    s.flags['merc:palmyra:sonHome'] = now(s);
    const before = s.log.length;
    tick(s);
    expect(exterus(s, MERCHANT_ROADS.palmyra.people, son)!.at).toBeUndefined(); // at home among his people
    const line = s.log.slice(before).find((l) => l.text.includes(son.split(' son of ')[0]) && /goes home/.test(l.text));
    expect(line?.text).toMatch(/after three years in your counting-house/);

    const t = setup(140, 3, 3);
    performAction(t, 'mercator_go', 'palmyra');
    const q = until(t, 'merc_filius');
    const tf = exterus(t, MERCHANT_ROADS.palmyra.people, String(q.ctx.p))!;
    const t0 = regardOf(t, tf), tm = t.player.money;
    expect(resolveEvent(t, 1)).toContain(`−${TRIP.regardRefuse}`);
    expect(regardOf(t, tf)).toBe(t0 - TRIP.regardRefuse);
    expect(t.player.money).toBe(tm);
    expect(exterus(t, MERCHANT_ROADS.palmyra.people, String(q.ctx.son))).toBeUndefined();
  });

  it('the customs: paid in full', () => {
    const s = setup(-60);
    performAction(s, 'mercator_go', 'euxine');
    const pe = until(s, 'merc_portorium');
    const all = shown(s, pe);
    const w = MERC.worth(s, pe.ctx), share = MERCHANT_ROADS.euxine.duty.share;
    expect(all).toContain(den(Math.round(w * share)));
    expect(all).toContain(`${Math.round(share * 100)}% of what you carry`);
    resolveEvent(s, 0);
    expect(MERC.worth(s, pe.ctx)).toBeCloseTo(w * (1 - share), -2);
    expect(s.flags['merc:caught']).toBeUndefined();
  });

  it('the customs: cheated, with the odds stated; caught, the hidden part is forfeit, Dignitas and stress as stated', () => {
    const seen = { ok: 0, caught: 0 };
    for (let seed = 1; seed <= 40 && (!seen.ok || !seen.caught); seed++) {
      const s = setup(-90, 3, seed);
      performAction(s, 'mercator_go', 'gallia');
      const pe = until(s, 'merc_portorium');
      const hint = EVENTS.merc_portorium.options[1].hint!(s, pe.ctx);
      expect(hint).toMatch(/Intrigue check \d+%/);
      const w = MERC.worth(s, pe.ctx);
      const pc = player(s);
      pc.dignitas = Math.max(pc.dignitas, 10);
      const stress = s.player.stress;
      const r = resolveEvent(s, 1);
      expect(r).not.toMatch(BROKEN);
      if (s.flags['merc:caught']) {
        seen.caught++;
        const forfeit = Math.min(0.6, Math.max(TRIP.forfeitMin, MERCHANT_ROADS.gallia.duty.share * 2));
        expect(MERC.worth(s, pe.ctx)).toBeCloseTo(w * (1 - forfeit), -2);
        expect(r).toContain(`${TRIP.caughtDig} Dignitas`);
        expect(s.player.stress - stress).toBeLessThanOrEqual(TRIP.caughtStress);
      } else {
        seen.ok++;
        expect(MERC.worth(s, pe.ctx)).toBe(w);
        expect(r).toContain(den(w));
      }
    }
    expect(seen.ok).toBeGreaterThan(0);
    expect(seen.caught).toBeGreaterThan(0);
  });
});

describe('the homecoming and the partner\'s letter', () => {
  it('the cargo comes home with him and is not settled by the venture month meanwhile', () => {
    const s = setup(-60);
    performAction(s, 'mercator_go', 'euxine');
    const x = tripVenture(s)!;
    x.due = now(s);
    venturesMonthly(s, []);
    expect(s.player.ventures).toContain(x);
    x.due = now(s) + 7;
    const before = s.log.length;
    travel(s);
    expect(onTrip(s)).toBe(false);
    expect(s.player.ventures).not.toContain(x);
    expect(s.player.inRome).toBe(true);
    expect(tripPlace(s)).toBeUndefined();
    const home = s.log.slice(before).find((l) => /You are home from Panticapaeum after \d+ months/.test(l.text))!;
    expect(home).toBeTruthy();
    expect(home.text).toMatch(/the cargo (sells for [+][\d,]+k? denarii|is lost)/);
    expect(s.flags['merc:euxine:n']).toBe(1);
  });

  it('the partner writes after the homecoming: send silver for his cargo, a gift, or thanks, each as stated', () => {
    for (const opt of [0, 1, 2]) {
      const s = setup(100, 3, 20 + opt);
      performAction(s, 'mercator_go', 'amber');
      travel(s);
      const pe = until(s, 'merc_epistula', 20);
      const all = shown(s, pe);
      const partner = String(pe.ctx.p);
      expect(all).toContain(`A Letter from ${partner}`);
      const f = exterus(s, MERCHANT_ROADS.amber.people, partner)!;
      const g0 = regardOf(s, f), m0 = s.player.money, v0 = s.player.ventures?.length ?? 0;
      const o = MERC.offerOf(s, pe.ctx);
      const r = resolveEvent(s, opt);
      expect(r).not.toMatch(BROKEN);
      if (opt === 0) {
        expect(o.stake).toBe(Math.round((VENTURES.amber.stake * TRIP.letterStake) / 100) * 100);
        expect(s.player.money).toBe(m0 - o.stake);
        expect(s.player.ventures!.length).toBe(v0 + 1);
        const nx = s.player.ventures![v0];
        expect(nx.kind).toBe('amber');
        expect(nx.odds).toBeCloseTo(o.odds, 6);
        expect(regardOf(s, f)).toBe(g0 + TRIP.tradeRegard);
      } else if (opt === 1) {
        expect(s.player.money).toBe(m0 - TRIP.gift);
        expect(regardOf(s, f)).toBe(g0 + TRIP.giftRegard);
        expect(r).toContain(`+${TRIP.giftRegard}`);
      } else {
        expect(s.player.money).toBe(m0);
        expect(regardOf(s, f)).toBe(g0 + TRIP.thanksRegard);
        expect(r).toContain(`+${TRIP.thanksRegard}`);
      }
    }
  });

  it('the letter goes only to the man who traded with him, and a second journey finds the same partner', () => {
    const s = setup(100, 3, 30);
    performAction(s, 'mercator_go', 'amber');
    travel(s);
    const partner = s.sflags['merc:amber:partner'];
    s.sflags['merc:letterBy'] = 'someone_else';
    for (let i = 0; i < 16; i++) tick(s);
    expect(s.pending.some((p) => p.eventId === 'merc_epistula')).toBe(false);
    s.flags['merc:last'] = now(s) - TRIP.gap;
    s.player.ventures = []; s.player.actionsLeft = 3;
    expect(actionBlocked(s, go)).toBeNull();
    expect(performAction(s, 'mercator_go', 'amber')).toContain(`${partner} will be waiting for you`);
    const pe = until(s, 'merc_merx');
    expect(Number(pe.ctx.again)).toBe(1);
    expect(EVENTS.merc_merx.text(s, pe.ctx)).toContain(`${partner} is waiting on the shore`);
    resolveEvent(s, 1);
    // his son was asked for on the first journey: not again
    const out = travel(s);
    expect(out.join(' ')).not.toMatch(/has a favour to ask/);
  });

  it('Rome\'s service or exile ends the journey: the cargo comes home as any venture does, and he is told', () => {
    const s = setup(100, 3, 40);
    performAction(s, 'mercator_go', 'amber');
    tick(s);
    s.player.post = { id: 'praef_coh' } as never;
    const before = s.log.length;
    tick(s);
    expect(onTrip(s)).toBe(false);
    const line = s.log.slice(before).find((l) => /service calls you away/.test(l.text))!;
    expect(line.text).toMatch(/\d+% likely, in about \d+ months?/);
    const x = s.player.ventures!.find((v) => v.kind === 'amber')!;
    expect(x.moment).toBe(1);
    x.due = now(s);
    venturesMonthly(s, []);
    expect(s.player.ventures!.includes(x)).toBe(false);
  });
});

describe('a trader who keeps going back', () => {
  it('later journeys on the same road open with other words, never the same twice running', () => {
    const s = setup(-60, 4, 50);
    const opening = { merx: [] as string[], customs: [] as string[], letter: [] as string[] };
    for (let trip = 0; trip < 5; trip++) {
      while (SAILING_CLOSED.has(s.month)) tick(s);
      s.flags['merc:last'] = now(s) - TRIP.gap;
      s.player.ventures = [];
      s.player.actionsLeft = 3;
      expect(performAction(s, 'mercator_go', 'euxine'), `trip ${trip}`).toMatch(/You set out/);
      for (let i = 0; i < 40 && (onTrip(s) || s.pending.length); i++) {
        s.pending = s.pending.filter((p) => p.eventId.startsWith('merc_'));
        while (s.pending.length) {
          const pe = s.pending[0];
          const text = EVENTS[pe.eventId].text(s, pe.ctx).slice(0, 160);
          if (pe.eventId === 'merc_merx') opening.merx.push(text);
          if (pe.eventId === 'merc_portorium') opening.customs.push(text);
          resolveEvent(s, 0);
        }
        if (onTrip(s)) tick(s);
        else break;
      }
      const pe = until(s, 'merc_epistula', 20);
      opening.letter.push(EVENTS.merc_epistula.text(s, pe.ctx).slice(0, 160));
      resolveEvent(s, 2);
    }
    expect(opening.customs.length).toBe(5);
    expect(opening.customs[0]).toMatch(/since Leucon's day/); // the full scene the first time
    for (const xs of [opening.merx.slice(1), opening.customs.slice(1), opening.letter]) {
      for (let i = 1; i < xs.length; i++) expect(xs[i], `${i}`).not.toBe(xs[i - 1]);
    }
    expect(new Set(opening.customs).size).toBeGreaterThanOrEqual(3);
  });
});

describe('whole journeys on every road, read for broken text', () => {
  const YEARS: Record<string, number[]> = { gallia: [-170, -110, -60], euxine: [-60, 40, 200, 300], palmyra: [20, 140, 230, 270], amber: [60, 150, 240], muziris: [-20, 100, 240] };
  it('no broken values, no doubled words, no small letter after a full stop, and nothing before its day', () => {
    let journeys = 0;
    for (const [road, years] of Object.entries(YEARS)) {
      for (const [i, year] of years.entries()) {
        const answers: Record<string, number>[] = [{}, { merc_merx: 1, merc_filius: 1, merc_portorium: 1, merc_epistula: 2 }];
        for (const answer of answers) {
          const s = setup(year, 4, 100 + i);
          const before = s.log.length;
          const texts = [performAction(s, 'mercator_go', road)];
          if (i === 1) s.world.wars = [war(MERCHANT_ROADS[road].foes[0], 'x')];
          texts.push(...travel(s, answer));
          s.world.wars = [];
          for (let m = 0; m < 16 && !s.pending.some((p) => p.eventId === 'merc_epistula'); m++) tick(s);
          texts.push(...travel(s, answer));
          texts.push(...s.log.slice(before).map((l) => l.text));
          const all = texts.join('\n');
          journeys++;
          expect(all, `${road} ${year}`).not.toMatch(BROKEN);
          expect(all, `${road} ${year}`).not.toMatch(/\b(\w{3,}) \1\b/i);
          expect(all, `${road} ${year}`).not.toMatch(/[.!?] [a-z]/);
          if (year < -31) expect(all).not.toMatch(/emperor/i);
          if (year < 54) expect(all).not.toMatch(/Nero/);
          if (year < 137) expect(all).not.toMatch(/cut in stone/);
          expect(all, `${road} ${year}: the journey ends`).toMatch(/You are home from|service calls/);
          expect(all, `${road} ${year}: the partner writes`).toMatch(/A letter has come from|News from .*: a letter from|brings you a letter from/);
          if (i === 1) expect(all, `${road} ${year}: the war on the road`).toMatch(/War on the Road/);
        }
      }
    }
    expect(journeys).toBe(34);
  });
});
