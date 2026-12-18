import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import type { GameState } from '../src/engine/types';
import { absMonth } from '../src/engine/courts';
import { rel } from '../src/engine/religionState';
import {
  decumaHerculisMonthly, reckoning, windfallBar, tithe, feastCost, keepLoss, chargeOdds, pietasGain, nearElection,
  DECUMA_IDS, OPENINGS, QUIET_PIETAS, CHARGE_STRENGTH,
} from '../src/engine/decumaHerculis';

type Sc = 'hannibal' | 'gracchi' | 'social' | 'catiline' | 'constantine';
function man(scenario: Sc, seed: number): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario });
  s.pending = [];
  s.player.inRome = true;
  delete s.player.soldier; delete s.player.command; delete s.player.trial; delete s.player.candidacy;
  const p = s.people[s.playerId];
  p.birthYear = s.year - 30; p.exiled = false;
  for (const k of Object.keys(s.flags)) if (k.startsWith('wed_')) delete s.flags[k];
  s.sflags.decumaWho = s.playerId; // the hook has met this man before: no fresh start on its first call
  return s;
}
/** Run the month's hook until a scene is queued (the month itself does not move). */
function until(s: GameState, n = 400): void {
  for (let k = 0; k < n && !s.pending.length; k++) decumaHerculisMonthly(s);
}
/** A windfall the hook will notice: the first call takes the reckoning, the second sees the rise. */
function windfall(s: GameState, gain?: number): number {
  decumaHerculisMonthly(s);
  const g = gain ?? windfallBar(reckoning(s)) + 50_000;
  s.player.money += g;
  return g;
}

it('a windfall is noticed, and the tithe at the Greatest Altar costs the tenth and raises pietas', () => {
  const s = man('social', 11);
  const g = windfall(s);
  until(s);
  expect(s.pending[0]?.eventId).toBe('decuma_offer');
  const c = s.pending[0].ctx!;
  expect(c.gain).toBe(g);
  expect(s.flags.decumaGain).toBeUndefined(); // the windfall is spent on the scene
  const text = EVENTS.decuma_offer.text(s, c);
  expect(text).toMatch(/\d/);
  expect(text).not.toMatch(/undefined|NaN/);
  const money = s.player.money, piety = rel(s).pietas, gain = pietasGain(s, QUIET_PIETAS);
  expect(EVENTS.decuma_offer.options[0].hint!(s, c)).toContain(`pietas +${gain}`);
  EVENTS.decuma_offer.options[0].effect(s, c);
  expect(s.player.money).toBe(money - tithe(g));
  expect(rel(s).pietas).toBe(piety + gain);
});

it('the bar for a windfall grows with wealth; a loan or a dowry is not a windfall', () => {
  const s = man('social', 12);
  s.flags.decumaAt = s.stats.monthsPlayed; // no scene this year, so the gain stays on the books
  s.player.money = 2_000_000;
  decumaHerculisMonthly(s);
  s.player.money += 50_000;
  decumaHerculisMonthly(s);
  expect(s.flags.decumaGain).toBeUndefined();
  const bar = windfallBar(reckoning(s));
  expect(bar).toBeGreaterThanOrEqual(200_000);
  s.player.money += bar + 1_000;
  decumaHerculisMonthly(s);
  expect(s.flags.decumaGain).toBe(bar + 1_000);

  const t = man('social', 13);
  t.flags.decumaAt = t.stats.monthsPlayed;
  decumaHerculisMonthly(t);
  t.player.money += 300_000;
  (t.player.debts ??= []).push({ personId: 'x', amount: 300_000, due: absMonth(t) + 24 });
  decumaHerculisMonthly(t);
  expect(t.flags.decumaGain).toBeUndefined();
  t.flags.wed_test = absMonth(t);
  t.player.money += 300_000;
  decumaHerculisMonthly(t);
  expect(t.flags.decumaGain).toBeUndefined();
  expect(t.pending.length).toBe(0);
});

it('a feast near an election can be charged as bribery from 63 BC, through the courts', () => {
  let s: GameState | undefined;
  for (let seed = 1; seed < 300 && !s; seed++) {
    const t = man('catiline', seed);
    t.player.candidacy = { office: 'praetor', year: t.year, effort: 0, spent: 0, endorsements: [] };
    t.player.money = 5_000_000;
    if (seed === 1) {
      expect(nearElection(t)).toBe(true);
      expect(EVENTS.decuma_offer.options[1].hint!(t, { gain: 100_000 })).toContain(`${Math.round(chargeOdds(t) * 100)}%`);
    }
    EVENTS.decuma_offer.options[1].effect(t, { gain: 100_000, op: 0 });
    expect(t.player.money).toBe(5_000_000 - feastCost({ gain: 100_000 }));
    if (t.flags.decumaTaint !== undefined) s = t;
  }
  expect(s).toBeDefined();
  const g = s!;
  const rival = Object.values(g.people).find((p) => p.alive && !p.exiled && p.gender === 'm' && p.familyId !== g.playerFamilyId && p.id !== g.princepsId && p.id !== g.playerId)!;
  const ey = g.month <= 6 ? g.year : g.year + 1;
  g.player.lastElection = { office: 'praetor', year: ey, seats: 1, rows: [{ id: g.playerId, score: 10 }, { id: rival.id, score: 5 }] };
  delete g.player.candidacy;
  until(g, 5);
  expect(g.pending[0]?.eventId).toBe('decuma_charge');
  const c = g.pending[0].ctx!;
  expect(c.pid).toBe(rival.id);
  expect(c.beaten).toBe(1);
  expect(g.flags.decumaTaint).toBeUndefined();
  expect(EVENTS.decuma_charge.text(g, c)).not.toMatch(/undefined|NaN/);
  EVENTS.decuma_charge.options[0].effect(g, c);
  expect(g.player.trial?.charge).toBe('ambitus');
  expect(g.player.trial?.defendantId).toBe(g.playerId);
  expect(g.player.trial?.prosecutorId).toBe(rival.id);
  expect(g.player.trial?.strength).toBe(CHARGE_STRENGTH);

  // before the Senate's ruling there is no charge to fear
  const old = man('social', 5);
  old.player.candidacy = { office: 'praetor', year: old.year, effort: 0, spent: 0, endorsements: [] };
  old.player.money = 5_000_000;
  expect(EVENTS.decuma_offer.options[1].hint!(old, { gain: 100_000 })).not.toContain('%');
  for (let k = 0; k < 30; k++) EVENTS.decuma_offer.options[1].effect(old, { gain: 100_000, op: 0 });
  expect(old.flags.decumaTaint).toBeUndefined();
});

it('Tubero is named only from 129 BC, Crassus only after his feast', () => {
  const lab = (s: GameState, i: number) => EVENTS.decuma_offer.options[i].labelFn!(s, {});
  expect(lab(man('hannibal', 3), 2)).not.toContain('Tubero');
  expect(lab(man('gracchi', 3), 2)).not.toContain('Tubero');
  expect(lab(man('social', 3), 2)).toContain('Tubero');
  expect(lab(man('social', 3), 1)).not.toContain('Crassus');
  expect(lab(man('catiline', 3), 1)).toContain('Crassus');
});

it('no tithe to Hercules from 391 or in New Rome; a Christian gives to the poor through the Church', () => {
  const s = man('constantine', 21);
  rel(s).cults = rel(s).cults.filter((c) => c !== 'christ');
  s.year = 392;
  windfall(s);
  until(s, 200);
  expect(s.pending.length).toBe(0);
  expect(s.flags.decumaGain).toBeUndefined();

  const r = man('constantine', 22);
  rel(r).cults = rel(r).cults.filter((c) => c !== 'christ');
  r.year = 335; r.sflags.novaRoma = 'went';
  windfall(r);
  until(r, 200);
  expect(r.pending.length).toBe(0);

  const x = man('constantine', 23);
  if (!rel(x).cults.includes('christ')) rel(x).cults.push('christ');
  const g = windfall(x);
  until(x);
  expect(x.pending[0]?.eventId).toBe('decuma_alms');
  const c = x.pending[0].ctx!;
  expect(EVENTS.decuma_alms.text(x, c)).not.toMatch(/undefined|NaN/);
  const money = x.player.money, m = x.flags.churchMerit ?? 0;
  const out = EVENTS.decuma_alms.options[0].effect(x, c);
  expect(x.player.money).toBe(money - tithe(g));
  expect(x.flags.churchMerit ?? 0).toBeGreaterThan(m);
  expect(out).toContain('Standing in the Church');
});

it('keeping the tenth: Hercules remembers, the next scene says so and keeping again costs more', () => {
  const s = man('social', 31);
  s.player.money = 1_000_000;
  const before = keepLoss(s);
  EVENTS.decuma_offer.options[3].effect(s, { gain: 100_000, op: 0 });
  expect(s.flags.decumaKept).toBe(1);
  expect(keepLoss(s)).toBe(before * 2);
  windfall(s);
  until(s);
  expect(s.pending[0]?.eventId).toBe('decuma_offer');
  const op = Number(s.pending[0].ctx!.op);
  expect(OPENINGS[op].stake).toBe(true);
  EVENTS.decuma_offer.options[0].effect(s, s.pending[0].ctx!);
  expect(s.flags.decumaKept).toBeUndefined();
});

it('openings never repeat twice running, and a new head of the house starts a fresh reckoning', () => {
  const s = man('catiline', 41);
  s.player.money = 1_000_000;
  const ops: number[] = [];
  for (let i = 0; i < 12; i++) {
    s.pending = []; delete s.flags.decumaAt;
    windfall(s);
    until(s);
    expect(s.pending[0]?.eventId).toBe('decuma_offer');
    ops.push(Number(s.pending[0].ctx!.op));
  }
  for (let i = 1; i < ops.length; i++) expect(ops[i]).not.toBe(ops[i - 1]);
  expect(new Set(ops).size).toBeGreaterThanOrEqual(3);

  s.pending = [];
  s.flags.decumaKept = 2; s.flags.decumaGain = 50_000; s.flags.decumaTaint = absMonth(s);
  s.sflags.decumaWho = 'his father';
  decumaHerculisMonthly(s);
  expect(s.flags.decumaKept).toBeUndefined();
  expect(s.flags.decumaGain).toBeUndefined();
  expect(s.flags.decumaTaint).toBeUndefined();
  expect(s.sflags.decumaWho).toBe(s.playerId);
});

it('the scenes keep the house rules: hints with numbers, no dice in text, a way out of every scene', () => {
  const fresh = man('social', 51);
  const dice = /\b(pick|rand|chance|randInt|shuffle|weightedPick|gauss|roll)\(s/;
  for (const id of DECUMA_IDS) {
    const ev = EVENTS[id];
    expect(ev.id).toBe(id);
    for (const f of [ev.title, ev.text]) expect(f.toString()).not.toMatch(dice);
    expect(ev.options.some((o) => !o.blocked || !o.blocked(fresh, { gain: 0 }))).toBe(true);
    for (const o of ev.options) {
      for (const f of [o.hint, o.labelFn, o.blocked, o.hidden]) if (f) expect(f.toString()).not.toMatch(dice);
      if (ev.options.length >= 2) expect(o.hint).toBeDefined();
      const h = o.hint ? o.hint(fresh, {}) : '';
      expect(h).not.toMatch(/undefined|NaN|null|Infinity/);
      if (id === 'decuma_offer') expect(h).toMatch(/\d/);
      if (o.hidden) expect(o.blocked).toBeDefined();
    }
  }
});
