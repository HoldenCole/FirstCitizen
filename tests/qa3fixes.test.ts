// Third QA round: the fixes in soror, iter, episcopus, imperator, provinciaVerdict, virgoSacra, follis and faith.
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { marry } from '../src/engine/family';
import { femaleName } from '../src/data/names';
import { rel } from '../src/engine/religionState';
import { setStatus } from '../src/engine/faithState';
import { LATE_MAX, WAIT_YEARS, headsHouse, sororMonthly } from '../src/engine/soror';
import { HELP, INN, TEMPLES_SHUT, cargoLossOf, fareOf } from '../src/engine/iter';
import { courtFees, episcopusMonthly } from '../src/engine/episcopus';
import { imperatorMonthly, reignKey, seenKey } from '../src/engine/imperator';
import { HEARING_DIGNITAS, dropOf, giftCost, restitution, repaymentOf } from '../src/engine/provinciaVerdict';
import { churchmanSubject } from '../src/engine/virgoSacra';
import { follisMonthly, gradeOf, gradeTax, lowestGrade } from '../src/engine/follis';
import { favour } from '../src/engine/faith';
import type { GameState, Person } from '../src/engine/types';

type Ctx = Record<string, string | number>;
const den = (n: number) => n.toLocaleString('en-US');
/** Run an effect under successive dice until `want` holds of the result (the state restored between tries). */
function until(s: GameState, run: (t: GameState) => string, want: (out: string, t: GameState) => boolean, tries = 200): { t: GameState; out: string } {
  for (let k = 0; k < tries; k++) {
    const t: GameState = JSON.parse(JSON.stringify(s));
    t.rng = 1000 + k * 7919;
    const out = run(t);
    if (want(out, t)) return { t, out };
  }
  throw new Error('the dice never fell that way');
}

// ————— 1, 8, 9: the sister —————
describe('soror', () => {
  /** A grown head of a house in 91 BC, his father dead, with one sister of the given age. */
  function house(sisterAge = 16) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Octavius', background: 'nobilis', seed: 71, scenario: 'social' });
    const pc = s.people[s.playerId];
    pc.birthYear = s.year - 30; pc.dignitas = 50;
    s.pending = []; s.player.money = 100_000; s.player.inRome = true; s.player.influence = 10; s.player.popularity = 40;
    const mother = s.people[pc.motherId!];
    for (const id of mother.childrenIds) { const p = s.people[id]; if (p && p.id !== pc.id && p.gender === 'f') p.alive = false; }
    const w = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - sisterAge, birthMonth: 0, nomen: femaleName(pc.nomen), cognomen: 'Minor', motherId: mother.id, opinion: 60 });
    mother.childrenIds.push(w.id);
    return { s, w };
  }
  const drive = (s: GameState, id: string) => {
    for (let i = 0; i < 4000 && !s.pending.some((e) => e.eventId === id); i++) { s.pending = []; delete s.flags.sororAt; sororMonthly(s); }
    return s.pending.find((e) => e.eventId === id);
  };

  it('"Not yet" puts the go-betweens off for two years, not for good; only a last refusal says it is final', () => {
    const { s, w } = house(19);
    const ev = drive(s, 'soror_sponsalia')!;
    expect(optionLabel(s, EVENTS.soror_sponsalia.options[4], ev.ctx)).toMatch(/^Not yet/);
    s.pending = [ev];
    resolveEvent(s, 4);
    expect(w.spouseId).toBeUndefined();
    s.pending = [];
    for (let i = 0; i < 300; i++) { delete s.flags.sororAt; sororMonthly(s); expect(s.pending.some((e) => e.eventId === 'soror_sponsalia')).toBe(false); s.pending = []; }
    s.stats.monthsPlayed += WAIT_YEARS * 12;
    expect(drive(s, 'soror_sponsalia')?.ctx.sid).toBe(w.id);
    // at 23 the houses could not send again before she is past 24: the answer is a refusal, and says so
    const old = house(LATE_MAX - 1);
    old.s.flags[`sororWait_${old.w.id}`] = 0; // kept at home once already, so she may still be asked for
    const e2 = drive(old.s, 'soror_sponsalia')!;
    expect(optionLabel(old.s, EVENTS.soror_sponsalia.options[4], e2.ctx)).toMatch(/^Refuse them all/);
    expect(EVENTS.soror_sponsalia.options[4].hint!(old.s, e2.ctx)).toContain(`past ${LATE_MAX}`);
  });

  it('a wife between two houses: her own freedmen, opinions named as opinions, children only when she has them', () => {
    const { s, w } = house(20);
    expect(headsHouse(s)).toBe(true);
    const f = Object.values(s.families).find((x) => !x.isPlayer && x.id !== s.sflags.nemesis && Object.values(s.people).some((p) => p.alive && p.familyId === x.id && p.gender === 'm' && !p.spouseId && !p.betrothedTo && !p.hist && p.id !== x.headId && s.year - p.birthYear >= 22 && s.year - p.birthYear <= 50))!;
    const h = Object.values(s.people).find((p) => p.alive && p.familyId === f.id && p.gender === 'm' && !p.spouseId && !p.betrothedTo && !p.hist && p.id !== f.headId && s.year - p.birthYear >= 22 && s.year - p.birthYear <= 50)!;
    marry(s, w, h, 0);
    f.relation = -40;
    const ctx: Ctx = { sid: w.id, hid: h.id };
    const ev = EVENTS.soror_internuntia;
    expect(ev.text(s, ctx)).toContain('without her freedmen');
    const [between, , leave] = ev.options;
    // a childless wife: nothing said of children
    expect(leave.hint!(s, ctx)).not.toMatch(/children/);
    const t: GameState = JSON.parse(JSON.stringify(s));
    expect(leave.effect(t, ctx)).not.toMatch(/children/);
    // a mother: they stay with their father
    const kid = makePerson(s, { familyId: h.familyId, gender: 'm', birthYear: s.year - 3, nomen: h.nomen, fatherId: h.id, motherId: w.id });
    w.childrenIds.push(kid.id); h.childrenIds.push(kid.id);
    expect(leave.hint!(s, ctx)).toContain('her children stay with their father');
    const u: GameState = JSON.parse(JSON.stringify(s));
    expect(leave.effect(u, ctx)).toContain('Her children stay in their father\'s house');
    // the go-between's errand, done or failed: "X's opinion +N", not "X's +N"
    const med = until(s, (x) => between.effect(x, ctx), () => true).out;
    expect(med).toMatch(/'s opinion [+−]\d/);
    expect(med).not.toMatch(/'s [+−]\d/);
  });

  it('her name in the Forum: the jurors enjoyed the speech, or the verses; the slanderer\'s opinion is named', () => {
    const { s, w } = house(25);
    const a = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.hist)!;
    const opt = EVENTS.soror_fama.options[0];
    for (const kind of ['prosecutor', 'poet']) {
      const ctx: Ctx = { sid: w.id, aid: a.id, kind };
      const lost = until(s, (x) => opt.effect(x, ctx), (out) => /jurors have heard/.test(out)).out;
      expect(lost).toContain(kind === 'prosecutor' ? 'heard the speech and enjoyed it too much' : 'heard the verses and enjoyed them too much');
      const won = until(s, (x) => opt.effect(x, ctx), (out) => !/jurors have heard/.test(out)).out;
      expect(won).toContain(`'s opinion −`);
      expect(opt.hint!(s, ctx)).toMatch(/'s opinion −\d+, and his house will remember it/);
    }
  });
});

// ————— 2, 4, 5, 11: the road and the sea —————
describe('iter', () => {
  function setup(scenario = 'social'): GameState {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 7, scenario });
    s.pending = []; s.player.inRome = false; s.player.money = 10_000; s.player.stress = 20;
    s.people[s.playerId].exiled = false;
    return s;
  }
  const sea = (long = 0): Ctx => ({ who: '', dir: 'home', prov: 'macedonia', what: 'staff', season: 'closed', long, port: 'Dyrrachium' });

  it('the winter captain names his price, takes it, and is not offered to a man who cannot pay', () => {
    const s = setup();
    const c = { ...sea(), who: s.playerId };
    const sail = EVENTS.iter_mare_clausum.options[1];
    const fare = fareOf('closed', false);
    expect(optionLabel(s, sail, c)).toBe(`Sail now, for ${den(fare)} denarii.`);
    expect(sail.hint!(s, c)).toContain(`The captain's price, −${den(fare)} denarii`);
    expect(sail.hint!(s, c)).toContain(`throw ${den(cargoLossOf(10_000 - fare))} denarii of baggage`);
    expect(sail.blocked!(s, c)).toBeNull();
    sail.effect(s, c);
    expect(s.player.money).toBe(10_000 - fare);
    expect(fareOf('closed', true)).toBeGreaterThan(fare);
    s.player.money = fare - 1;
    expect(sail.blocked!(s, c)).toBe(`You need ${den(fare)} denarii for the passage.`);
    expect(EVENTS.iter_mare_clausum.options[0].blocked).toBeUndefined(); // waiting costs nothing
  });

  it('nothing on the road takes more money than you carry, and the hints say so', () => {
    const s = setup();
    s.player.money = 0;
    const c: Ctx = { ...sea(), who: s.playerId, season: 'doubtful' };
    for (const o of EVENTS.iter_tempestas.options) {
      expect(String(o.hint!(s, c))).not.toMatch(/undefined|NaN/);
      for (let k = 0; k < 20; k++) { const t: GameState = JSON.parse(JSON.stringify(s)); t.rng = 50 + k * 31; o.effect(t, c); expect(t.player.money).toBe(0); }
    }
    expect(EVENTS.iter_tempestas.options[0].hint!(s, c)).toContain('0 denarii');
    const inn: Ctx = { who: s.playerId, dir: 'out', prov: 'gallia_cisalpina', what: 'staff', season: 'open', long: 0, road: 'flaminia', town: 'Narnia', days: 9 };
    const [bed, cart, ride] = EVENTS.iter_caupona.options;
    expect(bed.blocked!(s, inn)).toBe(`You need ${INN} denarii.`);
    for (let k = 0; k < 20; k++) { const t: GameState = JSON.parse(JSON.stringify(s)); t.rng = 70 + k * 37; ride.effect(t, inn); expect(t.player.money).toBe(0); }
    expect(ride.hint!(s, inn)).toMatch(/0 denarii/);
    s.player.money = INN; // the bed, and a thief who finds the purse empty
    for (let k = 0; k < 20; k++) { const t: GameState = JSON.parse(JSON.stringify(s)); t.rng = 90 + k * 41; bed.effect(t, inn); expect(t.player.money).toBe(0); }
    s.player.money = HELP - 1;
    expect(EVENTS.iter_viator.options[0].blocked!(s, inn)).toBe(`You need ${HELP} denarii.`);
    // the weather of a night in the carriage follows the season
    s.player.money = 1000;
    const summer = cart.effect(JSON.parse(JSON.stringify(s)), inn);
    const winter = cart.effect(JSON.parse(JSON.stringify(s)), { ...inn, season: 'closed' });
    expect(summer).not.toMatch(/frost/);
    expect(cart.hint!(s, inn)).not.toMatch(/frost|cold/);
    expect(winter).toMatch(/frost/);
  });

  it('a guest-friend is offered only on his own road: none at Luna on the Aurelian Way for a host at Brundisium or Capua', () => {
    const s = setup();
    const host = EVENTS.iter_caupona.options[3];
    s.sflags.hospes = 'Gnaeus Lollius'; s.flags.hospesBond = 1;
    for (const at of ['Brundisium', 'Capua', 'Ariminum']) {
      s.sflags.hospesAt = at;
      const c: Ctx = { who: s.playerId, dir: 'out', prov: 'hispania_citerior', what: 'staff', season: 'open', long: 0, road: 'aurelia', town: 'Luna', days: 9 };
      expect(host.hidden!(s, c), at).toBe(true);
      expect(host.blocked!(s, c), at).toBeTruthy();
    }
    s.sflags.hospesAt = 'Puteoli'; // a short ride from Capua, on the Appian Way and the road to Rhegium
    expect(host.hidden!(s, { road: 'appia', town: 'Capua' })).toBe(false);
    expect(host.hidden!(s, { road: 'rhegium', town: 'Capua' })).toBe(false);
    expect(host.hidden!(s, { road: 'appia', town: 'Beneventum' })).toBe(true);
    expect(optionLabel(s, host, { road: 'appia', town: 'Capua' })).toContain('at Puteoli');
  });

  it('after Theodosius shut the temples, a pagan pays his vow in a back room, not on the temple steps', () => {
    const s = setup('constantine');
    rel(s).cults = []; delete s.flags.catechumen;
    s.flags.iterVow = 1000; s.sflags.iterVowGod = 'Neptune'; s.player.money = 5000;
    s.year = TEMPLES_SHUT + 3;
    const late = EVENTS.iter_votum;
    expect(late.text(s, {})).toContain('back room');
    expect(late.text(s, {})).not.toMatch(/temple steps|door of his temple/);
    const paid = late.options[0].effect(JSON.parse(JSON.stringify(s)), {});
    expect(paid).toContain('back room');
    expect(paid).not.toContain('temple steps');
    s.year = 300;
    expect(late.text(s, {})).toContain('door of his temple');
    expect(late.options[0].effect(JSON.parse(JSON.stringify(s)), {})).toContain('temple steps');
  });
});

// ————— 3, 10: the bishop's court —————
describe('episcopus', () => {
  function game(year = 350): GameState {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 402, scenario: 'constantine', faith: 'pagan' });
    s.pending = []; s.year = year; s.month = 5;
    setStatus(s, year >= 380 ? 4 : 3);
    s.people[s.playerId].exiled = false;
    s.player.money = 50_000;
    return s;
  }
  const hearing: Ctx = { who: 'tenant', name: 'Felix', claim: 1600, rural: 1 };

  it('a lost suit takes the money you have, never more: land-rich and cash-poor is not 200 → −1,600', () => {
    const s = game();
    s.player.money = 200;
    const bishop = EVENTS.episc_hearing.options[0];
    expect(bishop.blocked).toBeUndefined();
    expect(bishop.hint!(s, hearing)).toContain('all the money you have left (200 of the 1,600 denarii he claims)');
    const { t, out } = until(s, (x) => bishop.effect(x, hearing), (_o, x) => x.player.money !== 200);
    expect(t.player.money).toBe(0);
    expect(out).toContain('−200 denarii');
    // the governor's court: the fees first, then what is left
    const court = EVENTS.episc_hearing.options[1];
    s.player.money = courtFees(1600) + 200;
    expect(court.hint!(s, hearing)).toContain('all the money you have left after the fees (200 of the 1,600 denarii he claims)');
    const lost = until(s, (x) => court.effect(x, hearing), (o) => /after all/.test(o)).t;
    expect(lost.player.money).toBe(0);
    // with money enough, the hint and the loss are the whole claim
    s.player.money = 50_000;
    expect(bishop.hint!(s, hearing)).toContain('you pay Felix 1,600 denarii');
  });

  it('only a man with land in the country has a neighbour to sue him over the boundary', () => {
    const s = game();
    s.player.properties = [];
    const who = new Set<string>();
    for (let k = 0; k < 6000; k++) { s.pending = []; delete s.flags.episcopusAt; episcopusMonthly(s); const e = s.pending[0]; if (e?.eventId === 'episc_hearing') who.add(String(e.ctx.who)); }
    expect(who.has('neighbour')).toBe(false);
    expect(who.has('tenant')).toBe(false);
    s.player.properties = [{ id: 'pr_farm', type: 'farm', name: '', condition: 85, boughtYear: s.year, labour: 'tenants' }];
    for (let k = 0; k < 6000 && !who.has('neighbour'); k++) { s.pending = []; delete s.flags.episcopusAt; episcopusMonthly(s); const e = s.pending[0]; if (e?.eventId === 'episc_hearing') who.add(String(e.ctx.who)); }
    expect(who.has('neighbour')).toBe(true);
  });

  it('the penance: a bishop, not yours, once did it to an emperor', () => {
    const s = game(395);
    expect(EVENTS.episc_penance.text(s, {})).toContain('A bishop has done it to an emperor: after the massacre at Thessalonica, Ambrose');
    expect(EVENTS.episc_penance.text(s, {})).not.toContain('He has done it');
  });
});

// ————— 6: the emperor's cases —————
describe('imperator', () => {
  function caesar(year: number, scenario = 'trajan'): GameState {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Ulpius', background: 'patrician', seed: 7, scenario });
    s.year = year; s.era = 'principate'; s.princepsId = s.playerId; s.player.money = 500_000; s.pending = [];
    delete s.sflags.ward;
    return s;
  }
  /** cases brought over many months, the reign's cap lifted; `forget` lifts its memory too */
  function cases(s: GameState, n: number, forget = false) {
    const out: { eventId: string; ctx: Ctx }[] = [];
    for (let i = 0; i < n; i++) {
      s.stats.monthsPlayed++; s.flags[reignKey(s)] = 0;
      if (forget) delete s.sflags[seenKey(s)];
      imperatorMonthly(s);
      out.push(...s.pending); s.pending = [];
    }
    return out;
  }

  it('"Then stop being emperor!" once a reign, however long it lasts', () => {
    const s = caesar(130);
    expect(cases(s, 8000).filter((e) => e.eventId === 'imper_road').length).toBe(1);
  });

  it('a master of Rome before 27 BC is no emperor: the woman shouts at the ruler, and the governor cites the Senate', () => {
    const s = caesar(-40, 'catiline');
    expect(EVENTS.imper_road.text(s, { v: 0 })).toContain('"Then stop ruling us!"');
    expect(EVENTS.imper_road.text(s, { v: 0 })).not.toContain('emperor');
    expect(EVENTS.imper_foundling.text(s, { named: 0, name: 0 })).toContain('rulings of the Senate and of earlier governors');
    const t = caesar(130);
    expect(EVENTS.imper_road.text(t, { v: 0 })).toContain('"Then stop being emperor!"');
    expect(EVENTS.imper_foundling.text(t, { named: 0, name: 0 })).toContain('rulings of earlier emperors');
  });

  it('Florus\' verse on a Caesar among the Britons is not told before Britain is taken (AD 43)', () => {
    const early = cases(caesar(20, 'catiline'), 6000, true).filter((e) => e.eventId === 'imper_joke'); // old senators, still in the House
    expect(early.length).toBeGreaterThan(0);
    expect(early.some((e) => Number(e.ctx.v) === 3)).toBe(false);
    const late = cases(caesar(120), 6000, true).filter((e) => e.eventId === 'imper_joke');
    expect(late.some((e) => Number(e.ctx.v) === 3)).toBe(true);
  });
});

// ————— 7: the province's verdict —————
describe('provinciaVerdict', () => {
  function republic(): GameState {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 903, scenario: 'social' });
    s.pending = []; s.laws = s.laws.filter((l) => l.id !== 'lex_repetundae');
    s.people[s.playerId].dignitas = 100;
    return s;
  }
  const council = (ext: number): Ctx => ({ prov: 'asia', city: 'Smyrna', cost: giftCost('asia'), ext });
  const farm = { id: 'pr_a', type: 'farm', name: '', condition: 85, boughtYear: -100 };
  const vineyard = { id: 'pr_b', type: 'vineyard', name: '', condition: 85, boughtYear: -100 };

  it('the Senate\'s judges take your strongbox, then your estates, and write off the rest: 40,000 never becomes −83,500', () => {
    const s = republic();
    s.player.money = 40_000; s.player.properties = [{ ...farm }, { ...vineyard }];
    const vote = EVENTS.pverdict_council.options[3];
    const owed = restitution(123_500);
    const r = repaymentOf(s, owed);
    expect(r.cash).toBe(40_000);
    expect(r.sold.length).toBe(2);
    expect(r.unpaid).toBe(owed - 40_000 - r.worth);
    expect(vote.hint!(s, council(123_500))).toContain(`they take all you have, 40,000 denarii from your strongbox and`);
    expect(vote.hint!(s, council(123_500))).toContain(`write off the other ${den(r.unpaid)}`);
    expect(vote.hint!(s, council(123_500))).toContain(`dignitas −${HEARING_DIGNITAS + r.dignitas}`);
    const { t, out } = until(s, (x) => vote.effect(x, council(123_500)), (o) => /find against you/.test(o));
    expect(t.player.money).toBe(0);
    expect(t.player.properties).toEqual([]);
    expect(out).toContain('written off');
    expect(t.people[t.playerId].dignitas).toBe(100 - HEARING_DIGNITAS - r.dignitas);
  });

  it('a short strongbox sells the cheapest estate that covers the sum, and what is over comes back', () => {
    const s = republic();
    s.player.money = 1000; s.player.properties = [{ ...farm }, { ...vineyard }];
    const owed = restitution(0);
    const r = repaymentOf(s, owed);
    expect(r.sold.map((p) => p.type)).toEqual(['farm']);
    const vote = EVENTS.pverdict_council.options[3];
    expect(vote.hint!(s, council(0))).toContain('1,000 denarii from your strongbox and the sale of your farmstead');
    const { t } = until(s, (x) => vote.effect(x, council(0)), (o) => /find against you/.test(o));
    expect(t.player.money).toBe(1000 - owed + r.worth);
    expect(t.player.properties.map((p) => p.type)).toEqual(['vineyard']);
    // the gift's cost is gone before the vote, and the hint reckons without it
    s.player.money = giftCost('asia') + 1000;
    expect(EVENTS.pverdict_council.options[0].hint!(s, council(0))).toContain('1,000 denarii from your strongbox and the sale of your farmstead');
  });

  it('a fallen motion says what it took off your extortion risk, and nothing when there was none', () => {
    const s = republic();
    s.player.repetundaeRisk = 0;
    const friends = EVENTS.pverdict_council.options[1];
    expect(dropOf(s)).toBe(0);
    expect(friends.hint!(s, council(0))).toContain('your extortion risk is 0 already');
    const fell = until(s, (x) => friends.effect(x, council(0)), (o) => /nothing done|motion falls/.test(o)).out;
    expect(fell).not.toMatch(/extortion risk/i);
    s.player.repetundaeRisk = 4;
    expect(friends.hint!(s, council(0))).toContain('extortion risk −4');
    const t = until(s, (x) => friends.effect(x, council(0)), (o) => /nothing done|motion falls/.test(o));
    expect(t.out).toContain('Extortion risk −4');
    expect(t.t.player.repetundaeRisk).toBe(0);
  });
});

// ————— 11: the sacred virgin, the follis —————
describe('virgoSacra and follis', () => {
  function late(year: number, christian = true) {
    const s = createNewGame({ praenomen: 'Sextus', nomen: 'Petronius', background: 'nobilis', seed: 71, scenario: 'constantine', faith: christian ? 'christian' : 'pagan' });
    const pc = s.people[s.playerId];
    s.year = year; s.month = 2; pc.birthYear = year - 48;
    s.pending = []; s.player.money = 100_000; s.player.inRome = true; pc.exiled = false;
    setStatus(s, 4);
    return { s, pc };
  }
  const daughter = (s: GameState, pc: Person, age: number) => {
    const d = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - age, birthMonth: 0, nomen: 'Petronia', fatherId: pc.id, motherId: pc.spouseId, opinion: 0 });
    pc.childrenIds.push(d.id);
    return d;
  };

  it('the old senators\' talk of the courts is its own sentence; a churchman\'s title is set off by commas', () => {
    const { s, pc } = late(383);
    const young = daughter(s, pc, 19), old = daughter(s, pc, 29);
    const txt = (d: Person) => EVENTS.virgo_dowry.text(s, { d: d.id });
    expect(txt(young)).toContain('The old senators talk of the courts. She is 19, and the praetor can undo');
    expect(txt(old)).toContain('The old senators talk of the courts. But she is 29, past the age');
    expect(txt(old)).not.toMatch(/courts: but/);
    expect(churchmanSubject(380)).toBe('Ambrose, bishop of Milan,');
    expect(churchmanSubject(370)).toBe('Damasus, bishop of Rome,');
    expect(churchmanSubject(425)).toBe('Augustine, bishop of Hippo,');
    expect(churchmanSubject(400)).toBe('the priest Jerome');
    s.year = 380;
    expect(EVENTS.virgo_vow.options[0].hint!(s, { d: young.id })).toContain('Ambrose, bishop of Milan, writes to her');
  });

  it('the follis: a senator of the lowest grade is entered too, and January takes no more than his strongbox holds', () => {
    const { s, pc } = late(350, false);
    pc.senator = true; s.player.money = 2000; s.player.properties = [];
    expect(gradeOf(s)).toBe(lowestGrade(s));
    let census = false;
    for (let k = 0; k < 6000 && !census; k++) {
      s.pending = []; delete s.flags.follisAt; s.month = 5;
      follisMonthly(s);
      census = s.pending.some((e) => e.eventId === 'follis_census');
    }
    expect(census).toBe(true);
    const txt = EVENTS.follis_census.text(s, {});
    expect(txt).toContain('lowest grade already');
    expect(txt).not.toContain('often entered lower');
    s.pending = s.pending.filter((e) => e.eventId === 'follis_census');
    resolveEvent(s, 0);
    expect(s.sflags.follisGrade).toBe('f2');
    // January, with less in the strongbox than two folles
    s.player.money = 300; s.month = 0; s.year = 351; delete s.flags.follisPaid;
    follisMonthly(s);
    expect(s.player.money).toBe(0);
    expect(s.log.at(-1)?.text).toContain(`${den(gradeTax('f2'))} nummi. Your strongbox holds only 300`);
    s.year = 352; delete s.flags.follisPaid; s.player.money = 0;
    follisMonthly(s);
    expect(s.player.money).toBe(0);
    expect(s.log.at(-1)?.text).toContain('0 nummi');
  });
});

// ————— 12, and the anachronism audit: faith —————
describe('faith', () => {
  it('the Christians\' regard falls with a true minus sign', () => {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 5, scenario: 'trajan' });
    rel(s).favour = 0;
    expect(favour(s, -8)).toBe('The Christians\' regard for you −8');
    expect(favour(s, 3)).toBe('The Christians\' regard for you +3');
  });

  it('the religion actions read true in every age they are shown: no saints in 218 BC, no Constantine or Unconquered Sun in AD 96', () => {
    const desc = (id: string) => ACTIONS.find((a) => a.id === id)!.desc;
    expect(desc('choose_patron')).not.toMatch(/saint/i);
    expect(desc('religious_edict')).not.toMatch(/Constantine/);
    expect(desc('religious_edict')).toMatch(/Great Mother|Bacchanalia/);
    expect(desc('state_cult')).not.toMatch(/Unconquered Sun|Sol/);
  });
});
