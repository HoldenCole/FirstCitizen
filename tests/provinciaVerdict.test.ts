import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { endCommand, giveCommand } from '../src/engine/military';
import { provState } from '../src/engine/provstate';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';
import {
  provinciaVerdictMonthly, DELAY, DROP_RISK, HEARING_DIGNITAS, MOTION_RISK, SALARY,
  brokerPrice, festName, giftCost, restitution, verdictOf,
} from '../src/engine/provinciaVerdict';

/** A governorship of Asia, squeezed this often, that has ended with the province's regard at `rep`. */
function governed(seed: number, rep: number, squeezes: number, scenario = 'social'): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario });
  s.pending = [];
  giveCommand(s, 'praetor', 'asia');
  s.pending = [];
  provinciaVerdictMonthly(s); // the hook notes the governorship
  s.player.command!.squeezes = squeezes; // no take, so the homecoming draws no charge of its own
  provinciaVerdictMonthly(s);
  endCommand(s);
  s.pending = [];
  provState(s, 'asia').rep = rep; // where the homecoming's own reckoning left it
  provinciaVerdictMonthly(s); // ... and notes that it is over
  return s;
}
/** Months pass until the envoys can come; then the hook runs until they do. */
function verdict(s: GameState) {
  s.stats.monthsPlayed += DELAY;
  for (let k = 0; k < 2000 && !s.pending.length; k++) provinciaVerdictMonthly(s);
  return s.pending.shift()!;
}

it('a just governor is thanked, once for each governorship, and not before the envoys can come', () => {
  const s = governed(901, 40, 0);
  expect(s.sflags.pvDue).toBeDefined();
  for (let k = 0; k < 500; k++) provinciaVerdictMonthly(s);
  expect(s.pending.length).toBe(0);
  const ev = verdict(s);
  expect(ev.eventId).toBe('pverdict_thanks');
  expect(EVENTS.pverdict_thanks.text(s, ev.ctx)).toMatch(/festival/);
  const pc = player(s);
  const [dig, cl] = [pc.dignitas, s.player.clients];
  EVENTS.pverdict_thanks.options[0].effect(s, ev.ctx);
  expect(pc.dignitas).toBe(dig + 6);
  expect(s.player.clients).toBe(cl + 5);
  expect(s.player.houseHistory.at(-1)).toMatch(/Plinia, a festival/);
  s.stats.monthsPlayed += 100;
  for (let k = 0; k < 2000; k++) provinciaVerdictMonthly(s);
  expect(s.pending.length).toBe(0);
});

it('a middling governor is offered the vote of thanks for a price', () => {
  const s = governed(902, 0, 0);
  const ev = verdict(s);
  expect(ev.eventId).toBe('pverdict_broker');
  expect(ev.ctx.cost).toBe(brokerPrice('asia'));
  s.player.money = 50_000;
  const out = EVENTS.pverdict_broker.options[0].effect(s, ev.ctx);
  expect(s.player.money).toBe(50_000 - brokerPrice('asia'));
  expect(out).toMatch(/Dignitas/);
  const rep = provState(s, 'asia').rep;
  EVENTS.pverdict_broker.options[2].effect(s, ev.ctx);
  expect(provState(s, 'asia').rep).toBe(rep - 3);
});

it('a greedy governor faces a motion to accuse him; if it carries, the extortion court takes him up', () => {
  const s = governed(903, -40, 2);
  const ev = verdict(s);
  expect(ev.eventId).toBe('pverdict_council');
  const risk = s.player.repetundaeRisk;
  EVENTS.pverdict_council.options[3].effect(s, ev.ctx);
  expect(s.pending.some((e) => e.eventId === 'prosecuted' && e.ctx.charge === 'repetundae')).toBe(true);
  expect(s.player.repetundaeRisk).toBe(risk + MOTION_RISK);
  // before there is an extortion court the Senate's judges hear it, and may make him repay
  s.pending = [];
  s.laws = s.laws.filter((l) => l.id !== 'lex_repetundae');
  const [m, d] = [s.player.money, player(s).dignitas];
  const out = EVENTS.pverdict_council.options[3].effect(s, ev.ctx);
  expect(s.pending.length).toBe(0);
  if (/find against you/.test(out)) {
    expect(s.player.money).toBe(m - restitution(0));
    expect(player(s).dignitas).toBe(Math.max(0, d - HEARING_DIGNITAS));
  } else expect(s.player.money).toBe(m);
});

it('the delegate won with a promise blocks the motion, and comes for his post when you govern again', () => {
  let s: GameState | undefined;
  for (let seed = 910; seed < 940; seed++) {
    const t = governed(seed, -40, 2);
    const ev = verdict(t);
    expect(ev.eventId).toBe('pverdict_council');
    player(t).dignitas = 1000;
    t.player.repetundaeRisk = 30;
    EVENTS.pverdict_council.options[2].effect(t, ev.ctx);
    if (t.sflags.pvOwed) { expect(t.player.repetundaeRisk).toBe(30 - DROP_RISK); expect(t.pending.length).toBe(0); s = t; break; }
  }
  expect(s).toBeDefined();
  giveCommand(s!, 'praetor', 'sicilia');
  s!.pending = [];
  s!.player.command!.months = 2;
  for (let k = 0; k < 500 && !s!.pending.length; k++) provinciaVerdictMonthly(s!);
  const ev = s!.pending.shift()!;
  expect(ev.eventId).toBe('pverdict_promise');
  expect(s!.sflags.pvOwed).toBeUndefined();
  s!.player.money = 20_000;
  EVENTS.pverdict_promise.options[0].effect(s!, ev.ctx);
  expect(s!.player.money).toBe(20_000 - SALARY);
});

it('under the emperors the council speaks: thanks before Thrasea\'s decree, a statue after it, and no festival', () => {
  const s = governed(904, 40, 0, 'trajan');
  const ev = verdict(s);
  expect(ev.eventId).toBe('pverdict_thanks');
  expect(EVENTS.pverdict_thanks.title(s, ev.ctx)).toMatch(/koinon of Asia/);
  expect(EVENTS.pverdict_thanks.text(s, ev.ctx)).toMatch(/Thrasea/);
  expect(EVENTS.pverdict_thanks.options[0].labelFn!(s, ev.ctx)).not.toMatch(/festival/);
  const [dig, cl] = [player(s).dignitas, s.player.clients];
  EVENTS.pverdict_thanks.options[0].effect(s, ev.ctx);
  expect(player(s).dignitas).toBe(dig + 5);
  expect(s.player.clients).toBe(cl + 4);
});

it('the province stays silent when the courts have taken him up by another road, and a dead man\'s verdict is not his heir\'s', () => {
  const s = governed(906, -40, 2);
  s.pending.push({ eventId: 'prosecuted', ctx: { charge: 'repetundae' } });
  provinciaVerdictMonthly(s);
  expect(s.sflags.pvDue).toBeUndefined();
  s.pending = [];
  s.stats.monthsPlayed += DELAY;
  for (let k = 0; k < 2000; k++) provinciaVerdictMonthly(s);
  expect(s.pending.length).toBe(0);
  const t = governed(907, 40, 0);
  t.sflags.pvDue = t.sflags.pvDue.replace(t.playerId, 'p_dead_father');
  provinciaVerdictMonthly(t);
  expect(t.sflags.pvDue).toBeUndefined();
});

it('the verdict follows the province\'s regard less its squeezes; festivals are named the Greek way', () => {
  expect(verdictOf(15)).toBe('thanks');
  expect(verdictOf(0)).toBe('price');
  expect(verdictOf(-15)).toBe('accuse');
  expect(['Mucius', 'Marcellus', 'Verres', 'Sulla', 'Cicero'].map(festName)).toEqual(['Mucia', 'Marcellia', 'Verria', 'Sulleia', 'Ciceronia']);
  expect(giftCost('asia')).toBeGreaterThanOrEqual(2000);
});

it('every choice states its numbers, keeps a way out, and reading a scene draws no dice', () => {
  const s = governed(905, 0, 0);
  s.player.command = undefined;
  const ctxs: Record<string, Record<string, string | number>> = {
    pverdict_thanks: { prov: 'asia', city: 'Smyrna' },
    pverdict_broker: { prov: 'asia', city: 'Smyrna', cost: brokerPrice('asia') },
    pverdict_council: { prov: 'asia', city: 'Smyrna', cost: giftCost('asia'), ext: 30_000 },
    pverdict_promise: { prov: 'asia', city: 'Smyrna', at: 'sicilia' },
  };
  const DICE = /(?:^|[^\w.])(?:fx\.)?(pick|rand|chance|randInt|shuffle|weightedPick|gauss|roll)\(s\b/;
  const fresh = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 1, scenario: 'social' });
  for (const [id, c] of Object.entries(ctxs)) {
    const ev = EVENTS[id];
    const rng = JSON.stringify(s.rng);
    for (const t of [ev.title(s, c), ev.text(s, c)]) expect(t).not.toMatch(/undefined|NaN/);
    expect(DICE.test(String(ev.title)) || DICE.test(String(ev.text))).toBe(false);
    for (const o of ev.options) {
      expect(o.hint, `${id}: ${o.label}`).toBeDefined();
      expect(o.hint!(s, c)).toMatch(/\d/);
      expect(o.hint!(s, c)).not.toMatch(/undefined|NaN/);
      expect(String(o.hint!(fresh, {}))).toMatch(/\d/); // as tests/hintNumbers.test.ts reads it
      if (o.labelFn) expect(o.labelFn(s, c)).not.toMatch(/undefined|NaN/);
      for (const fn of [o.hint, o.labelFn, o.blocked, o.hidden]) if (fn) expect(DICE.test(String(fn))).toBe(false);
      if (o.hidden) expect(o.blocked).toBeDefined();
    }
    expect(JSON.stringify(s.rng)).toBe(rng);
    s.player.money = 0;
    expect(ev.options.some((o) => !o.blocked?.(s, c))).toBe(true);
  }
});
