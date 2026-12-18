import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/virgoSacra';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS, cleanPending, resolveEvent } from '../src/engine/events';
import { rel } from '../src/engine/religionState';
import { setStatus } from '../src/engine/faithState';
import { marry } from '../src/engine/family';
import { suitorsFor } from '../src/engine/nuptiae';
import {
  AT_HOME, BLESS, DUE_MAX, DUE_MIN, FLED, FLIGHT, FORBID, GAVE_WAY, GIVE, HALF, HOME, LETTER, MIN_PORTION, PAGAN_SHARE, SUE, VEILED, VOW_CHANCE,
  candidates, contestOdds, fleeOdds, halfOf, letterOdds, portionOf, veiled, virgoSacraMonthly,
} from '../src/engine/virgoSacra';
import type { GameState } from '../src/engine/types';

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** A senator of AD 383, forty-eight, with a daughter of sixteen and no other girl in the house. */
function house(seed = 71, christian = true) {
  const s = createNewGame({ praenomen: 'Sextus', nomen: 'Petronius', background: 'nobilis', seed, scenario: 'constantine', faith: christian ? 'christian' : 'pagan' });
  const pc = s.people[s.playerId];
  s.year = 383; s.month = 2; pc.birthYear = s.year - 48;
  s.pending = []; s.player.money = 100_000; s.player.inRome = true; s.player.diplomas = []; pc.exiled = false;
  rel(s).cults = christian ? ['christ'] : []; delete s.flags.catechumen;
  setStatus(s, 4);
  for (const p of Object.values(s.people)) if (p.familyId === s.playerFamilyId && p.gender === 'f' && p.id !== pc.spouseId) p.alive = false;
  const d = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 16, birthMonth: 0, nomen: 'Petronia', fatherId: pc.id, motherId: pc.spouseId, opinion: 0 });
  pc.childrenIds.push(d.id);
  return { s, pc, d };
}

/** Run the monthly hook until she comes to you. */
function ask(s: GameState) {
  for (let i = 0; i < 6000 && !s.pending.length; i++) { delete s.flags.virgoAt; virgoSacraMonthly(s); }
  return s.pending[0];
}

/** Bless her vow, and bring on the month her portion falls due. */
function blessed(seed: number) {
  const h = house(seed);
  ask(h.s); resolveEvent(h.s, 0);
  h.s.stats.monthsPlayed = h.s.flags[`virgoDue_${h.d.id}`];
  return h;
}

it('a daughter asks to take the veil; blessed, she is veiled, and a year to four on she asks for her portion', () => {
  const { s, d } = house();
  expect(candidates(s).map((p) => p.id)).toEqual([d.id]);
  const ev = ask(s);
  expect(ev?.eventId).toBe('virgo_vow');
  expect(ev.ctx.d).toBe(d.id);
  expect(EVENTS.virgo_vow.text(s, ev.ctx)).toContain('Bridegroom already');
  const piety = rel(s).pietas, trad = s.player.standing.optimates, dig = s.people[s.playerId].dignitas, prestige = s.families[s.playerFamilyId].prestige;
  const start = s.stats.monthsPlayed;
  const out = resolveEvent(s, 0);
  expect(s.flags[`virgo_${d.id}`]).toBe(VEILED);
  expect(veiled(s, d)).toBe(true);
  const due = s.flags[`virgoDue_${d.id}`];
  expect(due).toBeGreaterThanOrEqual(start + DUE_MIN);
  expect(due).toBeLessThanOrEqual(start + DUE_MAX);
  expect(d.opinion).toBe(BLESS.her);
  expect(rel(s).pietas).toBe(Math.min(100, piety + BLESS.pietas));
  expect(s.player.standing.optimates).toBe(trad + BLESS.trad);
  const letter = /letter comes for her/.test(out);
  expect(s.people[s.playerId].dignitas).toBe(dig + (letter ? LETTER.dignitas : 0));
  expect(s.families[s.playerFamilyId].prestige).toBe(prestige + (letter ? LETTER.prestige : 0));
  expect(s.player.houseHistory.some((h) => /took the veil/.test(h))).toBe(true);
  // she is asked once in her life, and her portion waits for its month
  expect(candidates(s)).toHaveLength(0);
  s.stats.monthsPlayed = due - 1;
  for (let i = 0; i < 200; i++) { delete s.flags.virgoAt; virgoSacraMonthly(s); }
  expect(s.pending).toHaveLength(0);
  // a house with too little to give makes her wait
  s.stats.monthsPlayed = due;
  s.player.money = MIN_PORTION * 5;
  virgoSacraMonthly(s);
  expect(s.pending).toHaveLength(0);
  s.player.money = 100_000;
  virgoSacraMonthly(s);
  expect(s.pending[0]?.eventId).toBe('virgo_dowry');
  // the money gone before she is answered: the scene drops, and comes back when the house has something to give
  s.player.money = 0;
  cleanPending(s);
  expect(s.pending).toHaveLength(0);
  s.player.money = 100_000;
  virgoSacraMonthly(s);
  const ask2 = s.pending[0];
  expect(ask2?.eventId).toBe('virgo_dowry');
  const money = s.player.money, x = portionOf(s);
  expect(x).toBe(10_000);
  expect(EVENTS.virgo_dowry.options[0].hint!(s, ask2.ctx)).toContain('−10,000 denarii');
  resolveEvent(s, 0);
  expect(s.player.money).toBe(money - x);
  expect(d.opinion).toBe(BLESS.her + GIVE.her);
  expect(s.flags[`virgoDue_${d.id}`]).toBeUndefined();
  expect(s.player.houseHistory.some((h) => /gave her portion of 10,000 denarii/.test(h))).toBe(true);
  // and that is the end of it
  for (let i = 0; i < 500; i++) { s.stats.monthsPlayed++; delete s.flags.virgoAt; virgoSacraMonthly(s); }
  expect(s.pending).toHaveLength(0);
});

it('forbidden the veil, she runs to the altar or gives way; giving way sends for a suitor through the wedding scenes', () => {
  const seen = new Set<string>();
  for (let seed = 1; seed <= 80 && seen.size < 2; seed++) {
    const { s, d } = house(seed);
    const ev = ask(s);
    expect(ev?.eventId).toBe('virgo_vow');
    expect(EVENTS.virgo_vow.options[1].hint!(s, ev.ctx)).toContain(pct(fleeOdds(s, d)));
    const stress = s.player.stress, dig = s.people[s.playerId].dignitas;
    const suitors = suitorsFor(s, d).length;
    const out = resolveEvent(s, 1);
    expect(s.player.stress).toBe(Math.min(100, stress + FORBID.stress));
    if (s.flags[`virgo_${d.id}`] === FLED) {
      seen.add('fled');
      expect(out).toMatch(/altar/);
      expect(veiled(s, d)).toBe(true);
      expect(d.opinion).toBe(FORBID.her + FLIGHT.her);
      expect(s.people[s.playerId].dignitas).toBe(Math.max(0, dig + FLIGHT.dignitas));
      // a girl who defied you asks no portion of you
      expect(s.flags[`virgoDue_${d.id}`]).toBeUndefined();
      expect(s.pending).toHaveLength(0);
    } else {
      seen.add('gave way');
      expect(s.flags[`virgo_${d.id}`]).toBe(GAVE_WAY);
      expect(veiled(s, d)).toBe(false);
      expect(d.opinion).toBe(FORBID.her);
      if (suitors) {
        expect(s.pending[0]?.eventId).toBe('nuptiae_petitio');
        expect(s.pending[0].ctx.d).toBe(d.id);
        // the wedding machinery takes it from here: agreeing betroths her, and this arc never comes back to her
        resolveEvent(s, 0);
        expect(d.betrothedTo).toBeTruthy();
      } else expect(s.pending).toHaveLength(0);
      for (let i = 0; i < 200; i++) { delete s.flags.virgoAt; virgoSacraMonthly(s); }
      expect(s.pending.some((e) => e.eventId.startsWith('virgo_'))).toBe(false);
    }
  }
  expect([...seen].sort()).toEqual(['fled', 'gave way']);
});

it('kept at home, as Marcella kept hers, she never marries and never asks for a portion', () => {
  const { s, d } = house(72);
  ask(s);
  const money = s.player.money;
  resolveEvent(s, 2);
  expect(s.flags[`virgo_${d.id}`]).toBe(AT_HOME);
  expect(veiled(s, d)).toBe(true);
  expect(d.opinion).toBe(HOME.her);
  expect(s.flags[`virgoDue_${d.id}`]).toBeUndefined();
  for (let i = 0; i < 100; i++) { s.stats.monthsPlayed++; delete s.flags.virgoAt; virgoSacraMonthly(s); }
  expect(s.pending).toHaveLength(0);
  expect(s.player.money).toBe(money);
});

it('her portion can be fought in the prefect\'s court, on odds her age and a Christian court move, or halved', () => {
  const { s, d } = blessed(73);
  virgoSacraMonthly(s);
  const ev = s.pending[0];
  expect(ev?.eventId).toBe('virgo_dowry');
  // the praetor undoes a minor's gift more readily; a court that leans to the Church makes it harder
  const odds = contestOdds(s, d);
  d.birthYear = s.year - 30;
  expect(contestOdds(s, d)).toBeLessThan(odds);
  d.birthYear = s.year - 16;
  setStatus(s, 2);
  expect(contestOdds(s, d)).toBeGreaterThan(odds);
  setStatus(s, 4);
  expect(EVENTS.virgo_dowry.options[1].hint!(s, ev.ctx)).toContain(pct(odds));
  const money = s.player.money, x = portionOf(s), trad = s.player.standing.optimates, opinion = d.opinion;
  const out = resolveEvent(s, 1);
  expect(d.opinion).toBe(opinion + SUE.her);
  expect(s.player.standing.optimates).toBe(trad + SUE.trad);
  expect(s.player.money).toBe(/money stays in the house/.test(out) ? money : money - x);
  expect(s.flags[`virgoDue_${d.id}`]).toBeUndefined();

  const h = blessed(74);
  virgoSacraMonthly(h.s);
  expect(h.s.pending[0]?.eventId).toBe('virgo_dowry');
  const m2 = h.s.player.money, half = halfOf(h.s), op2 = h.d.opinion;
  expect(half).toBe(5000);
  resolveEvent(h.s, 2);
  expect(h.s.player.money).toBe(m2 - half);
  expect(h.d.opinion).toBe(op2 + HALF.her);
});

it('a veiled girl married off by another scene drops out of the arc', () => {
  const { s, d } = blessed(75);
  virgoSacraMonthly(s);
  expect(s.pending[0]?.eventId).toBe('virgo_dowry');
  const g = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && !p.spouseId && !p.betrothedTo && !p.hist && p.familyId !== s.playerFamilyId)!;
  marry(s, d, g, 0);
  cleanPending(s);
  expect(s.pending).toHaveLength(0);
  virgoSacraMonthly(s);
  expect(s.flags[`virgoDue_${d.id}`]).toBeUndefined();
  expect(s.pending).toHaveLength(0);
});

it('only from AD 340 to 430, in a house of standing, rarer in a pagan one, and only for a girl in your charge', () => {
  for (const y of [339, 431]) {
    const { s, pc, d } = house(76);
    s.year = y; pc.birthYear = y - 48; d.birthYear = y - 16;
    expect(candidates(s)).toHaveLength(1);
    for (let i = 0; i < 3000; i++) { delete s.flags.virgoAt; virgoSacraMonthly(s); }
    expect(s.pending).toHaveLength(0);
  }
  // a humble house: no knight's fortune, no seat in the Senate
  const poor = house(81);
  poor.s.player.money = 500; poor.s.player.properties = []; delete poor.s.flags.equestrian; poor.pc.senator = false;
  expect(candidates(poor.s)).toHaveLength(1);
  for (let i = 0; i < 3000; i++) { delete poor.s.flags.virgoAt; virgoSacraMonthly(poor.s); }
  expect(poor.s.pending).toHaveLength(0);
  // a pagan father meets it too, bewildered, and less often
  const p = house(77, false);
  const ev = ask(p.s);
  expect(ev?.eventId).toBe('virgo_vow');
  expect(EVENTS.virgo_vow.text(p.s, ev.ctx)).toMatch(/You do not understand it/);
  const count = (s: GameState) => { let n = 0; for (let i = 0; i < 20_000; i++) { s.pending = []; delete s.flags.virgoAt; virgoSacraMonthly(s); if (s.pending.length) n++; } return n; };
  const christian = count(house(78).s), pagan = count(house(78, false).s);
  expect(christian).toBeGreaterThan(20_000 * VOW_CHANCE * 0.6);
  expect(pagan).toBeLessThan(christian);
  expect(pagan).toBeLessThan(20_000 * VOW_CHANCE * PAGAN_SHARE * 1.6);
  // a sister is yours to answer only once your father is dead and the house is yours
  const { s, pc, d } = house(79);
  d.alive = false;
  const father = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 75, nomen: 'Petronius' });
  const sis = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 18, birthMonth: 0, nomen: 'Petronia', fatherId: father.id });
  pc.fatherId = father.id; father.childrenIds.push(pc.id, sis.id);
  expect(candidates(s)).toHaveLength(0);
  father.alive = false;
  expect(candidates(s).map((x) => x.id)).toEqual([sis.id]);
  const ev2 = ask(s);
  expect(EVENTS.virgo_vow.text(s, ev2.ctx)).toContain('your sister');
  resolveEvent(s, 0);
  expect(s.player.houseHistory.some((h) => /with her brother's blessing/.test(h))).toBe(true);
});

it('every choice states its numbers, and reading a scene draws no dice', () => {
  const { s, d } = house(80);
  const DICE = /(?:^|[^\w.])(?:fx\.)?(pick|rand|chance|randInt|shuffle|weightedPick|gauss|roll)\(s\b/;
  const ctxs: Record<string, string | number>[] = [{ d: d.id }, {}];
  const r = s.rng;
  for (const id of ['virgo_vow', 'virgo_dowry']) {
    const ev = EVENTS[id];
    expect(DICE.test(String(ev.title)) || DICE.test(String(ev.text))).toBe(false);
    ev.title(s, { d: d.id }); ev.text(s, { d: d.id });
    for (const o of ev.options) {
      expect(o.hint).toBeTruthy();
      expect(DICE.test(String(o.hint))).toBe(false);
      for (const c of ctxs) expect(String(o.hint!(s, c))).toMatch(/\d/);
    }
  }
  expect(s.rng).toBe(r);
  expect(EVENTS.virgo_vow.options[0].hint!(s, { d: d.id })).toContain(pct(letterOdds(s)));
});
