import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/nuptiae';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { dowryOf } from '../src/engine/rivalDeals';
import { killPerson } from '../src/engine/family';
import { NO_WEDDING_MONTHS, PROXY, betrothal, brides, feastCost, nuptiaeMonthly, suitorsFor, weddingDelay } from '../src/engine/nuptiae';
import type { GameState, Person } from '../src/engine/types';

function house(seed = 61, background: 'patrician' | 'nobilis' = 'patrician') {
  const s = createNewGame({ praenomen: 'Appius', nomen: 'Claudius', background, seed, scenario: 'social' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 48;
  s.pending = []; s.player.money = 200_000; s.player.inRome = true;
  // only the daughter we make is of an age to marry
  for (const p of Object.values(s.people)) if (p.familyId === s.playerFamilyId && p.gender === 'f' && p.id !== pc.spouseId) p.alive = false;
  const d = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 20, birthMonth: 0, nomen: 'Claudia', fatherId: pc.id, motherId: pc.spouseId });
  pc.childrenIds.push(d.id);
  return { s, pc, d };
}

/** Run the monthly hook until a house asks for her. */
function ask(s: GameState) {
  for (let i = 0; i < 3000 && !s.pending.length; i++) { delete s.flags.nuptAt; nuptiaeMonthly(s); }
  return s.pending[0];
}

/** Move the calendar to the wedding day, in a month a Roman may marry in. */
function toTheDay(s: GameState) {
  s.stats.monthsPlayed = s.flags.nuptDay!;
  if (NO_WEDDING_MONTHS.includes(s.month)) s.month = 5;
}

it('a house asks for a daughter of age, and a betrothal holds both of them out of other matches', () => {
  const { s, d } = house();
  expect(brides(s).map((p) => p.id)).toContain(d.id);
  const ev = ask(s);
  expect(ev?.eventId).toBe('nuptiae_petitio');
  expect(ev.ctx.d).toBe(d.id);
  const g = s.people[String(ev.ctx.g)];
  expect(g.gender).toBe('m');
  expect(g.familyId).not.toBe(s.playerFamilyId);
  const rel = s.families[g.familyId].relation;
  const op = d.opinion;
  const k = weddingDelay(s);
  const start = s.stats.monthsPlayed;
  resolveEvent(s, 0);
  expect(d.betrothedTo).toBe(g.id);
  expect(g.betrothedTo).toBe(d.id);
  expect(s.flags.nuptDay).toBe(start + k);
  expect(s.families[g.familyId].relation).toBe(Math.min(100, rel + 10));
  expect(d.opinion).toBe(op - 5);
  // she is no longer anyone else's match, and no second house comes asking while she is promised
  expect(brides(s)).toHaveLength(0);
  s.pending = [];
  for (let i = 0; i < 500; i++) { delete s.flags.nuptAt; nuptiaeMonthly(s); }
  expect(s.pending).toHaveLength(0);
});

it('the wedding comes on the day, never in May, and the feast, the dowry and the torches follow', () => {
  const { s, pc, d } = house();
  ask(s); resolveEvent(s, 0);
  const g = s.people[d.betrothedTo!];
  s.stats.monthsPlayed = s.flags.nuptDay! - 1;
  nuptiaeMonthly(s);
  expect(s.pending).toHaveLength(0);
  s.stats.monthsPlayed = s.flags.nuptDay!; s.month = 4; // May
  nuptiaeMonthly(s);
  expect(s.pending).toHaveLength(0);
  s.month = 5; // June
  nuptiaeMonthly(s);
  expect(s.pending[0]?.eventId).toBe('nuptiae_dies');
  const money = s.player.money;
  const owed = feastCost(s) + dowryOf(s);
  const rel = s.families[g.familyId].relation;
  const mother = pc.spouseId ? s.people[pc.spouseId] : undefined;
  const mop = mother?.opinion ?? 0;
  resolveEvent(s, 0);
  expect(s.player.money).toBe(money - owed);
  expect(d.spouseId).toBe(g.id);
  expect(d.familyId).toBe(g.familyId);
  expect(d.betrothedTo).toBeUndefined();
  expect(g.betrothedTo).toBeUndefined();
  expect(betrothal(s)).toBeUndefined();
  expect(s.families[g.familyId].relation).toBe(Math.min(100, rel + 40));
  if (mother?.alive) expect(mother.opinion).toBe(Math.min(100, mop + 5));
  // the procession is the same evening
  expect(s.pending[0]?.eventId).toBe('nuptiae_deductio');
  const her = d.opinion; const his = g.opinion;
  resolveEvent(s, 1);
  expect(d.opinion).toBe(Math.min(100, her + 15));
  expect(g.opinion).toBe(his - 5);
});

it('the spelt-bread rite is only for two patrician houses', () => {
  const { s, d } = house();
  ask(s); resolveEvent(s, 0);
  const g = s.people[d.betrothedTo!];
  toTheDay(s); nuptiaeMonthly(s);
  const ctx = s.pending[0].ctx;
  const farreum = EVENTS.nuptiae_dies.options[1];
  s.families[g.familyId].patrician = true;
  expect(farreum.blocked!(s, ctx)).toBeNull();
  s.families[g.familyId].patrician = false;
  expect(farreum.blocked!(s, ctx)).not.toBeNull();
  expect(farreum.hidden!(s, ctx)).toBe(true);
  // the plain wedding is always open, and costs nothing but the dowry
  s.player.money = 0;
  expect(EVENTS.nuptiae_dies.options[0].blocked!(s, ctx)).not.toBeNull();
  s.player.money = 50_000;
  const due = dowryOf(s);
  resolveEvent(s, 2);
  expect(s.player.money).toBe(50_000 - due);
  expect(d.spouseId).toBe(g.id);
});

it('asked first, she may refuse him; and a father away from Rome finds her married without him', () => {
  // over a few seeds she both accepts and refuses
  const seen = new Set<string>();
  for (let seed = 1; seed < 40 && seen.size < 2; seed++) {
    const { s, d } = house(seed, 'nobilis');
    if (ask(s)?.eventId !== 'nuptiae_petitio') continue;
    resolveEvent(s, 1);
    seen.add(d.betrothedTo ? 'yes' : 'no');
  }
  expect(seen).toEqual(new Set(['yes', 'no']));
  const { s, d } = house();
  ask(s); resolveEvent(s, 0);
  const g = s.people[d.betrothedTo!];
  s.player.inRome = false;
  toTheDay(s); nuptiaeMonthly(s);
  expect(s.pending).toHaveLength(0);
  expect(d.spouseId).toBeUndefined();
  s.stats.monthsPlayed += PROXY;
  const money = s.player.money; const due = dowryOf(s);
  nuptiaeMonthly(s);
  expect(d.spouseId).toBe(g.id);
  expect(s.player.money).toBe(money - due);
  expect(s.pending).toHaveLength(0);
});

it('a match that cannot be kept is ended: his death, or giving her to another man', () => {
  const { s, d } = house();
  ask(s); resolveEvent(s, 0);
  const g = s.people[d.betrothedTo!];
  killPerson(s, g, '', true);
  s.pending = [];
  nuptiaeMonthly(s);
  expect(betrothal(s)).toBeUndefined();
  expect(d.betrothedTo).toBeUndefined();
  // a second suitor, and the father gives her elsewhere: the jilted house takes it as an insult
  s.pending = [];
  ask(s); resolveEvent(s, 0);
  const g2 = s.people[d.betrothedTo!];
  const other: Person = suitorsFor(s, d).find((p) => p.id !== g2.id)!;
  const rel = s.families[g2.familyId].relation;
  d.spouseId = other.id; other.spouseId = d.id;
  s.pending = [];
  nuptiaeMonthly(s);
  expect(betrothal(s)).toBeUndefined();
  expect(g2.betrothedTo).toBeUndefined();
  expect(s.families[g2.familyId].relation).toBe(rel - 10);
});

it('the promise lapses with the father, even if its record is wiped at the succession', () => {
  const { s, d } = house();
  ask(s); resolveEvent(s, 0);
  const g = s.people[d.betrothedTo!];
  // the record is cleared (as a succession might), but the promise marks remain: they are undone, both sides
  delete s.sflags.nuptBride; delete s.sflags.nuptGroom; delete s.flags.nuptDay;
  nuptiaeMonthly(s);
  expect(d.betrothedTo).toBeUndefined();
  expect(g.betrothedTo).toBeUndefined();
  // and a promise standing when her father dies ends with him
  s.pending = [];
  ask(s); resolveEvent(s, 0);
  const g2 = s.people[d.betrothedTo!];
  d.fatherId = 'someone-else';
  s.pending = [];
  nuptiaeMonthly(s);
  expect(betrothal(s)).toBeUndefined();
  expect(d.betrothedTo).toBeUndefined();
  expect(g2.betrothedTo).toBeUndefined();
  expect(s.log.at(-1)?.text).toContain('lapses');
});

it('two patrician houses marry by the spelt bread, and its hint is what it does', () => {
  const { s, d } = house();
  ask(s); resolveEvent(s, 0);
  const g = s.people[d.betrothedTo!];
  s.families[g.familyId].patrician = true;
  toTheDay(s); nuptiaeMonthly(s);
  const ctx = s.pending[0].ctx;
  const hint = EVENTS.nuptiae_dies.options[1].hint!(s, ctx);
  const due = dowryOf(s);
  expect(hint).toContain(`dowry −${due.toLocaleString('en-US')} denarii`);
  expect(hint).toContain('Optimates +3');
  const money = s.player.money; const opt = s.player.standing.optimates; const her = d.opinion;
  resolveEvent(s, 1);
  expect(s.player.money).toBe(money - 800 - due);
  expect(s.player.standing.optimates).toBe(Math.min(100, opt + 3));
  expect(d.opinion).toBe(her - 5);
  expect(s.pending[0]?.eventId).toBe('nuptiae_deductio');
  expect(s.pending[0].ctx.rite).toBe('farreum');
});

it('no one asks for the daughter of a man in exile or away from Rome', () => {
  const { s } = house();
  s.player.inRome = false;
  for (let i = 0; i < 1000; i++) { delete s.flags.nuptAt; nuptiaeMonthly(s); }
  expect(s.pending).toHaveLength(0);
  s.player.inRome = true; s.people[s.playerId].exiled = true;
  for (let i = 0; i < 1000; i++) { delete s.flags.nuptAt; nuptiaeMonthly(s); }
  expect(s.pending).toHaveLength(0);
});
