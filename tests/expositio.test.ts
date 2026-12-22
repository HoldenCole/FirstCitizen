import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/expositio';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { rel } from '../src/engine/religionState';
import { setStatus } from '../src/engine/faithState';
import {
  ACK, BACK_MAX, BACK_MIN, CHURCH, DENY, EXPOSE, FOSTER, FOUND_ODDS, GROWN, GROWN_MAX, GROWN_MIN, LAW, MEMORY_MAX, MEMORY_MIN, PAYOFF, RAISE,
  dueAt, expositioMonthly, kept, namingDay, newborn, pressureOf, ransom,
} from '../src/engine/expositio';
import type { GameState, Person } from '../src/engine/types';

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** A man of thirty-two with a wife, a daughter of four and (unless `son`) a second daughter born last month. */
function house(o: { seed?: number; son?: boolean; health?: number; scenario?: string; faith?: 'pagan' | 'christian'; year?: number } = {}) {
  const s = createNewGame({ praenomen: 'Lucius', nomen: 'Aemilius', background: 'nobilis', seed: o.seed ?? 11, scenario: o.scenario ?? 'social', faith: o.faith });
  s.people[s.playerId].traits = []; // a plain man: his temper would add its own stress to the choices (engine/nature.ts)
  const pc = s.people[s.playerId];
  if (o.year !== undefined) s.year = o.year;
  s.month = 5; pc.birthYear = s.year - 32; pc.exiled = false;
  s.pending = []; s.player.inRome = true; s.player.money = 50_000; s.player.stress = 30; s.player.clients = 10;
  delete s.sflags.ward; delete s.sflags.guardian; delete s.sflags.heirFather;
  for (const id of pc.childrenIds) { const k = s.people[id]; if (k) k.alive = false; }
  pc.childrenIds = [];
  let w = pc.spouseId ? s.people[pc.spouseId] : undefined;
  if (!w?.alive) { w = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 26, nomen: 'Papiria' }); pc.spouseId = w.id; w.spouseId = pc.id; }
  w.childrenIds = []; w.opinion = 40;
  if (!o.son) {
    const elder = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 4, birthMonth: 0, nomen: 'Aemilia', cognomen: 'Maior', fatherId: pc.id, motherId: w.id, health: 90 });
    pc.childrenIds.push(elder.id); w.childrenIds.push(elder.id);
  }
  const kid = makePerson(s, { familyId: s.playerFamilyId, gender: o.son ? 'm' : 'f', birthYear: s.year, birthMonth: 5, nomen: o.son ? 'Aemilius' : 'Aemilia', cognomen: o.son ? undefined : 'Minor', fatherId: pc.id, motherId: w.id, health: o.health ?? 90 });
  pc.childrenIds.push(kid.id); w.childrenIds.push(kid.id);
  s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
  return { s, pc, w, kid };
}

/** Run the monthly hook until a scene comes. */
function ask(s: GameState, tries = 3000) {
  for (let i = 0; i < tries && !s.pending.length; i++) { delete s.flags.expositioAt; namingDay(s); }
  return s.pending[0];
}

/** Expose a newborn daughter, trying seeds until she is taken up alive (so the tokens can come back). */
function exposedAndFound(): { s: GameState; pc: Person; w: Person; id: string } {
  for (let seed = 1; seed < 80; seed++) {
    const { s, pc, w, kid } = house({ seed });
    ask(s);
    resolveEvent(s, 2);
    if (kept(s, kid.id)) return { s, pc, w, id: kid.id };
  }
  throw new Error('no foundling was ever taken up');
}

it('a second daughter brings the naming-day question; raised, she is named and stays, and her mother is glad', () => {
  const { s, w, kid } = house();
  expect(newborn(s)?.id).toBe(kid.id);
  expect(pressureOf(s, kid)).toBe('daughter');
  const ev = ask(s);
  expect(ev?.eventId).toBe('expositio_dies');
  expect(ev.ctx).toMatchObject({ kid: kid.id, why: 'daughter' });
  expect(EVENTS.expositio_dies.title(s, ev.ctx)).toBe('The Eighth Day');
  const text = EVENTS.expositio_dies.text(s, ev.ctx);
  expect(text).toContain('Romulus');
  expect(text).toContain('if it is a girl, cast it out');
  expect(text).toContain('milk column'); // a pagan of the Republic: no law, no Church
  // raising is the first choice, and says what it will cost one day
  expect(EVENTS.expositio_dies.options[0].hint!(s, ev.ctx)).toContain('dowry');
  const stress = s.player.stress, op = w.opinion;
  const out = resolveEvent(s, 0);
  expect(s.people[kid.id]?.alive).toBe(true);
  expect(s.people[s.playerId].childrenIds).toContain(kid.id);
  expect(w.opinion).toBe(op + RAISE.mother);
  expect(s.player.stress).toBe(stress + RAISE.stress);
  expect(out).toContain('lunula');
});

it('exposed, the child leaves the house and the register; taken up, she comes back with the tokens and can be acknowledged', () => {
  const { s, pc, w, id } = exposedAndFound();
  expect(s.people[id]).toBeUndefined();
  expect(pc.childrenIds).not.toContain(id);
  expect(w.childrenIds).not.toContain(id);
  const r = kept(s, id)!;
  expect(r).toMatchObject({ kind: 'x', sex: 'f', father: pc.id, mother: w.id });
  expect(dueAt(s, id)! - s.stats.monthsPlayed).toBeGreaterThanOrEqual(BACK_MIN);
  expect(dueAt(s, id)! - s.stats.monthsPlayed).toBeLessThanOrEqual(BACK_MAX);
  // years later
  s.stats.monthsPlayed = dueAt(s, id)!; s.year += 15; s.pending = []; s.player.money = 20_000;
  expositioMonthly(s);
  const ev = s.pending[0];
  expect(ev?.eventId).toBe('expositio_reditus');
  expect(EVENTS.expositio_reditus.text(s, ev.ctx)).toContain('tokens');
  expect(EVENTS.expositio_reditus.text(s, ev.ctx)).toContain('your daughter');
  expect(ransom(s)).toBe(1500); // before Constantine, the law is on her side: her keeper wants only his costs
  expect(EVENTS.expositio_reditus.options[0].hint!(s, ev.ctx)).toContain(`−${ransom(s).toLocaleString('en-US')} denarii`);
  const money = s.player.money, op = w.opinion, kids = pc.childrenIds.length;
  resolveEvent(s, 0);
  expect(s.player.money).toBe(money - ransom(s));
  expect(w.opinion).toBe(op + ACK.mother);
  expect(pc.childrenIds.length).toBe(kids + 1);
  const back = s.people[pc.childrenIds[pc.childrenIds.length - 1]];
  expect(back).toMatchObject({ alive: true, gender: 'f', familyId: s.playerFamilyId, fatherId: pc.id, motherId: w.id, opinion: ACK.opinion });
  expect(w.childrenIds).toContain(back.id);
  expect(kept(s, id)).toBeUndefined();
  expect(dueAt(s, id)).toBeUndefined();
  expect(s.player.houseHistory.some((h) => h.includes('exposed at birth'))).toBe(true);
});

it('denied, she remembers: violets on the family tomb a few years on', () => {
  const { s, w, id } = exposedAndFound();
  s.stats.monthsPlayed = dueAt(s, id)!; s.pending = [];
  expositioMonthly(s);
  expect(s.pending[0]?.eventId).toBe('expositio_reditus');
  const stress = s.player.stress, op = w.opinion, money = s.player.money;
  resolveEvent(s, 2);
  expect(s.player.money).toBe(money);
  expect(s.player.stress).toBe(stress + DENY.stress);
  expect(w.opinion).toBe(op + DENY.mother);
  expect(kept(s, id)?.kind).toBe('d');
  const wait = dueAt(s, id)! - s.stats.monthsPlayed;
  expect(wait).toBeGreaterThanOrEqual(MEMORY_MIN);
  expect(wait).toBeLessThanOrEqual(MEMORY_MAX);
  s.stats.monthsPlayed += wait; s.month = 1; // the violets are laid at the Parentalia, in February
  expositioMonthly(s);
  expect(s.pending[0]?.eventId).toBe('expositio_memoria');
  expect(EVENTS.expositio_memoria.text(s, s.pending[0].ctx)).toContain('WHO DID NOT KNOW ME');
  resolveEvent(s, 0);
  expect(kept(s, id)).toBeUndefined();
});

it('the record belongs to the house: after the father, his son meets the foundling as his sister, and may pay her off', () => {
  const { s, pc, w, id } = exposedAndFound();
  // the father is dead, and his son by another birth heads the house
  const heir = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 3, nomen: 'Aemilius', fatherId: pc.id, motherId: w.id });
  pc.childrenIds.push(heir.id); w.childrenIds.push(heir.id);
  pc.alive = false; s.playerId = heir.id;
  s.stats.monthsPlayed = dueAt(s, id)!; s.year += 18; s.pending = []; s.player.money = 20_000;
  expositioMonthly(s);
  const ev = s.pending[0];
  expect(ev?.eventId).toBe('expositio_reditus');
  expect(EVENTS.expositio_reditus.text(s, ev.ctx)).toContain('your sister');
  const cost = ransom(s) + PAYOFF.purse;
  expect(EVENTS.expositio_reditus.options[1].hint!(s, ev.ctx)).toContain(`−${cost.toLocaleString('en-US')} denarii`);
  const money = s.player.money, op = w.opinion, stress = s.player.stress, kids = heir.childrenIds.length;
  resolveEvent(s, 1);
  expect(s.player.money).toBe(money - cost);
  expect(w.opinion).toBe(op + PAYOFF.mother);
  expect(s.player.stress).toBe(stress + PAYOFF.stress);
  expect(heir.childrenIds.length).toBe(kids); // she goes free, not into the house
  expect(kept(s, id)).toBeUndefined();
  expect(dueAt(s, id)).toBeUndefined();
});

it('given to a childless freedman, the child grows up a client of the house and comes to the salutation grown', () => {
  const { s, w, kid } = house({ seed: 23 });
  s.player.household = [{ id: 'sv1', name: 'Hermes', role: 'dispensator', skill: 5, loyalty: 50, freed: true, since: 0 }];
  const ev = ask(s);
  expect(ev?.eventId).toBe('expositio_dies');
  expect(ev.ctx).toMatchObject({ fid: 'sv1', foster: 'Hermes', fsex: 'm' });
  expect(EVENTS.expositio_dies.options[1].labelFn!(s, ev.ctx)).toContain('Hermes');
  const hint = EVENTS.expositio_dies.options[1].hint!(s, ev.ctx);
  expect(hint).toContain(`−${FOSTER.cost} denarii`);
  expect(hint).toContain(`Hermes's loyalty +${FOSTER.loyalty}`);
  const money = s.player.money, clients = s.player.clients, stress = s.player.stress, op = w.opinion;
  resolveEvent(s, 1);
  expect(s.people[kid.id]).toBeUndefined();
  expect(s.player.money).toBe(money - FOSTER.cost);
  expect(s.player.clients).toBe(clients + FOSTER.clients);
  expect(s.player.stress).toBe(stress + FOSTER.stress);
  expect(w.opinion).toBe(op + FOSTER.mother);
  expect(s.player.household![0].loyalty).toBe(50 + FOSTER.loyalty);
  const r = kept(s, kid.id)!;
  expect(r.kind).toBe('a');
  expect(r.name.startsWith('Aemilia ')).toBe(true); // a freedman's house carries its patron's name
  const wait = dueAt(s, kid.id)! - s.stats.monthsPlayed;
  expect(wait).toBeGreaterThanOrEqual(GROWN_MIN);
  expect(wait).toBeLessThanOrEqual(GROWN_MAX);
  s.stats.monthsPlayed += wait; s.year += 17;
  expositioMonthly(s);
  expect(s.pending[0]?.eventId).toBe('expositio_alumnus');
  expect(EVENTS.expositio_alumnus.text(s, s.pending[0].ctx)).toContain('Hermes');
  const m2 = s.player.money, c2 = s.player.clients;
  resolveEvent(s, 0);
  expect(s.player.money).toBe(m2 - GROWN.cost);
  expect(s.player.clients).toBe(c2 + GROWN.clients);
  expect(kept(s, kid.id)).toBeUndefined();
});

it('no question without a hard reason, nor for an exile, a ward, or a child past the naming day; a frail son is asked about', () => {
  const healthy = house({ son: true });
  expect(pressureOf(healthy.s, healthy.kid)).toBeUndefined();
  expect(ask(healthy.s, 600)).toBeUndefined();
  const frail = house({ son: true, health: 72 });
  expect(pressureOf(frail.s, frail.kid)).toBe('weak');
  const ev = ask(frail.s);
  expect(ev?.eventId).toBe('expositio_dies');
  expect(EVENTS.expositio_dies.title(frail.s, ev.ctx)).toBe('The Ninth Day');
  expect(EVENTS.expositio_dies.text(frail.s, ev.ctx)).toContain('Twelve Tables');
  const exile = house();
  exile.pc.exiled = true;
  expect(ask(exile.s, 600)).toBeUndefined();
  const ward = house();
  ward.s.sflags.ward = ward.s.playerId;
  expect(ask(ward.s, 600)).toBeUndefined();
  const late = house();
  late.kid.birthMonth = 1; // four months old: named long ago
  expect(newborn(late.s)).toBeUndefined();
  expect(ask(late.s, 600)).toBeUndefined();
  // away from Rome, the question comes by letter
  const away = house();
  away.s.player.inRome = false;
  const ev2 = ask(away.s);
  expect(EVENTS.expositio_dies.text(away.s, ev2.ctx)).toContain('letter');
});

it('a Christian after 374 hears the Church and the law: the hint states both, and the exposure costs his standing', () => {
  const { s, w, kid } = house({ scenario: 'constantine', faith: 'christian', year: 380 });
  rel(s).cults = ['christ']; setStatus(s, 4);
  s.flags.churchMerit = 50; rel(s).favour = 20;
  const ev = ask(s);
  expect(ev?.eventId).toBe('expositio_dies');
  const text = EVENTS.expositio_dies.text(s, ev.ctx);
  expect(text).toContain('let every man nourish his own offspring');
  expect(text).toContain('bishop');
  const hint = EVENTS.expositio_dies.options[2].hint!(s, ev.ctx);
  expect(hint).toContain(`${pct(FOUND_ODDS)} someone takes her up`);
  expect(hint).toContain(`the Christians' regard −${-CHURCH.favour}`);
  expect(hint).toContain(`standing in the Church −${-CHURCH.merit}`);
  expect(hint).toContain(`${pct(LAW.odds)} it comes out`);
  expect(hint).toContain('3,000 denarii');
  expect(ransom(s)).toBe(4000); // Constantine's law: the finder owns her, and names his price
  const stress = s.player.stress, op = w.opinion, dig = s.people[s.playerId].dignitas, money = s.player.money;
  resolveEvent(s, 2);
  expect(s.people[kid.id]).toBeUndefined();
  expect(s.player.stress).toBe(stress + EXPOSE.stress);
  expect(w.opinion).toBe(op + EXPOSE.mother);
  expect(rel(s).favour).toBe(20 + CHURCH.favour);
  expect(s.flags.churchMerit).toBe(50 + CHURCH.merit);
  // the law: either it came out (dignitas and the fine) or it did not
  const caught = s.player.money !== money;
  expect(s.people[s.playerId].dignitas).toBe(caught ? Math.max(0, dig + LAW.dignitas) : dig);
  expect(s.player.money).toBe(caught ? money - LAW.fine : money);
});
