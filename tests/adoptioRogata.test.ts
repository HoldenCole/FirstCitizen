import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/adoptioRogata';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { currentHeir, heirCandidates } from '../src/engine/family';
import { bonded } from '../src/engine/bonds';
import { fullName, shortName } from '../src/engine/util';
import {
  ECHO_MAX, ECHO_MIN, GIVE, NEPHEW, REFUSE, RISE, TURN, VACUA,
  adoptioRogataMonthly, agnomenOf, askingHouses, backOdds, echoAt, given, sonToAsk,
} from '../src/engine/adoptioRogata';
import type { Family, GameState, Person } from '../src/engine/types';

const pct = (x: number) => `${Math.round(x * 100)}%`;
const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s));

/** A patrician senator of 48, a wife, sons of the given ages (eldest first), and one great house whose head has no son. */
function house(o: { seed?: number; sons?: number[]; nephew?: boolean } = {}) {
  const s = createNewGame({ praenomen: 'Lucius', nomen: 'Aemilius', cognomen: 'Paullus', background: 'patrician', seed: o.seed ?? 7, scenario: 'social' });
  const pc = s.people[s.playerId];
  s.month = 5; pc.birthYear = s.year - 48; pc.exiled = false; pc.senator = true;
  s.pending = []; s.player.inRome = true; s.player.stress = 30; s.player.influence = 0; s.rivals = [];
  // the house is the man and his wife, and the sons made below
  for (const p of Object.values(s.people)) if (p.familyId === s.playerFamilyId && p.alive && p.id !== pc.id && p.id !== pc.spouseId) p.alive = false;
  delete s.sflags.ward; delete s.sflags.guardian; delete s.sflags.heirFather; delete s.sflags.nemesis;
  for (const id of pc.childrenIds) { const k = s.people[id]; if (k) k.alive = false; }
  pc.childrenIds = []; s.player.heirId = undefined;
  let w = pc.spouseId ? s.people[pc.spouseId] : undefined;
  if (!w?.alive) { w = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 40, nomen: 'Papiria' }); pc.spouseId = w.id; w.spouseId = pc.id; }
  w.childrenIds = []; w.opinion = 40;
  const names = ['Quintus', 'Publius', 'Marcus', 'Gnaeus'];
  const sons = (o.sons ?? [20, 16]).map((a, i) => {
    const p = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - a, birthMonth: 0, nomen: 'Aemilius', cognomen: 'Paullus', praenomen: names[i], fatherId: pc.id, motherId: w!.id, opinion: 30 });
    pc.childrenIds.push(p.id); w!.childrenIds.push(p.id);
    return p;
  });
  // one great house without a son asks; every other house is too small to
  const f: Family = Object.values(s.families).find((x) => !x.isPlayer)!;
  for (const x of Object.values(s.families)) if (!x.isPlayer && x !== f) x.prestige = 0;
  Object.assign(f, { nomen: 'Cornelius', cognomen: 'Scipio', prestige: 90, relation: 10, faction: pc.faction, alliance: false });
  const h = makePerson(s, { familyId: f.id, gender: 'm', birthYear: s.year - 60, nomen: 'Cornelius', cognomen: 'Scipio', praenomen: 'Publius', faction: f.faction, opinion: 10 });
  f.headId = h.id;
  let nephew: Person | undefined;
  if (o.nephew) {
    const grandfather = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 80, nomen: 'Aemilius' });
    grandfather.alive = false;
    pc.fatherId = grandfather.id;
    const brother = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 45, nomen: 'Aemilius', fatherId: grandfather.id });
    nephew = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 18, birthMonth: 0, nomen: 'Aemilius', praenomen: 'Manius', fatherId: brother.id, opinion: 20 });
    brother.childrenIds.push(nephew.id);
  }
  s.flags.famEpoch = (s.flags.famEpoch ?? 0) + 1;
  return { s, pc, w, sons, f, h, nephew };
}

/** Run the monthly hook until a scene comes. */
function ask(s: GameState, tries = 6000) {
  for (let i = 0; i < tries && !s.pending.length; i++) adoptioRogataMonthly(s);
  return s.pending[0];
}

/** The same month with other dice, until the hook brings the scene wanted. */
function withScene(s: GameState, want: string): GameState {
  for (let r = 1; r < 400; r++) {
    const c = clone(s);
    c.rng = r;
    adoptioRogataMonthly(c);
    if (c.pending[0]?.eventId === want) return c;
  }
  throw new Error(`the hook never brought ${want}`);
}

/** Resolve an option with other dice until the outcome wanted comes up. */
function withOutcome(s: GameState, i: number, ok: (c: GameState) => boolean): { c: GameState; out: string } {
  for (let r = 1; r < 400; r++) {
    const c = clone(s);
    c.rng = r;
    const out = resolveEvent(c, i);
    if (ok(c)) return { c, out };
  }
  throw new Error('the outcome never came');
}

/** A house that has given its second son to the Cornelii (and the name he was born with). */
function gaveSon() {
  const h0 = house();
  expect(ask(h0.s)?.eventId).toBe('adoptio_rogata');
  const born = fullName(h0.sons[1]);
  resolveEvent(h0.s, 0);
  return { ...h0, born };
}

it('a great house with no son asks for the second son: given, he takes its names, leaves your house, and the eldest stays heir', () => {
  const { s, pc, w, sons, f, h } = house();
  const [eldest, second] = sons;
  expect(askingHouses(s).map((x) => x.id)).toEqual([f.id]);
  expect(sonToAsk(s)?.id).toBe(second.id);
  const ev = ask(s);
  expect(ev?.eventId).toBe('adoptio_rogata');
  expect(ev.ctx).toMatchObject({ son: second.id, fam: f.id, head: h.id });
  expect(EVENTS.adoptio_rogata.title(s, ev.ctx)).toBe('The Cornelii Ask for a Son');
  const text = EVENTS.adoptio_rogata.text(s, ev.ctx);
  expect(text).toContain('five witnesses');
  expect(text).toContain('Scipio Aemilianus');
  expect(text).toContain(`${h.praenomen} Cornelius Scipio Aemilianus`);
  expect(text).toContain('three days after');
  // the gift is the first choice, and its hint states the alliance, the price and the risk
  const hint = EVENTS.adoptio_rogata.options[0].hint!(s, ev.ctx);
  for (const x of ['+25', '+20', '+3', '+5', '+10', '−10', 'beneficium', 'stays your heir', 'your house has none']) expect(hint).toContain(x);
  // no nephew at home: the third choice is hidden and blocked
  expect(EVENTS.adoptio_rogata.options[2].hidden!(s, ev.ctx)).toBe(true);
  expect(EVENTS.adoptio_rogata.options[2].blocked!(s, ev.ctx)).toBeTruthy();

  const before = { head: h.opinion, house: f.relation, son: second.opinion, mother: w.opinion, standing: s.player.standing[f.faction], now: s.stats.monthsPlayed, praenomen: second.praenomen };
  const out = resolveEvent(s, 0);
  expect(second.familyId).toBe(f.id);
  expect(second.nomen).toBe('Cornelius');
  expect(second.praenomen).toBe(h.praenomen);
  expect(second.cognomen).toBe('Scipio Aemilianus');
  expect(fullName(second)).toBe(`${h.praenomen} Cornelius Scipio Aemilianus`);
  expect(second.faction).toBe(f.faction);
  // out of his father's power and list of children, but his father and mother by blood still
  expect(pc.childrenIds).not.toContain(second.id);
  expect(second.fatherId).toBe(pc.id);
  expect(w.childrenIds).toContain(second.id);
  expect(h.childrenIds).toContain(second.id);
  expect(currentHeir(s)?.id).toBe(eldest.id);
  expect(heirCandidates(s).map((p) => p.id)).not.toContain(second.id);
  expect(h.opinion).toBe(before.head + GIVE.head);
  expect(f.relation).toBe(before.house + GIVE.house);
  expect(second.opinion).toBe(before.son + GIVE.son);
  expect(w.opinion).toBe(before.mother + GIVE.mother);
  expect(s.player.standing[f.faction]).toBe(before.standing + GIVE.standing);
  expect(s.player.influence).toBe(GIVE.influence);
  expect(bonded(s, h.id, 'beneficium')).toBe(true);
  expect(out).toContain('Scipio Aemilianus');
  expect(given(s, second.id)).toEqual({ house: f.id, by: pc.id, kin: 's', praenomen: before.praenomen, nomen: 'Aemilius', cognomen: 'Paullus' });
  const due = echoAt(s, second.id)!;
  expect(due).toBeGreaterThanOrEqual(before.now + ECHO_MIN);
  expect(due).toBeLessThanOrEqual(before.now + ECHO_MAX);
  expect(s.flags[`beard_${second.id}`]).toBe(1); // his first beard is his new father's feast
  expect(s.player.houseHistory.some((x) => x.includes('given in adoption'))).toBe(true);
});

it('refused, the house and its head cool, remember it, and the son stays at home', () => {
  const { s, pc, w, sons, f, h } = house();
  const ev = ask(s);
  expect(ev?.eventId).toBe('adoptio_rogata');
  const hint = EVENTS.adoptio_rogata.options[1].hint!(s, ev.ctx);
  expect(hint).toContain('−20');
  expect(hint).toContain('−15');
  const before = { head: h.opinion, house: f.relation, mother: w.opinion };
  resolveEvent(s, 1);
  expect(h.opinion).toBe(before.head + REFUSE.head);
  expect(f.relation).toBe(before.house + REFUSE.house);
  expect(w.opinion).toBe(before.mother + REFUSE.mother);
  expect(s.sflags[`grudge_${f.id}`]).toContain('refused');
  expect(sons[1].familyId).toBe(s.playerFamilyId);
  expect(pc.childrenIds).toContain(sons[1].id);
  expect(given(s, sons[1].id)).toBeUndefined();
  // the house is not asked again for ten years
  expect(ask(clone(s), 3000)).toBeUndefined();
});

it('a nephew may be offered instead: taken, he goes in your son\'s place; declined, the son stays and the head is put out', () => {
  const { s, sons, f, h, nephew } = house({ nephew: true });
  const ev = ask(s);
  expect(ev?.eventId).toBe('adoptio_rogata');
  const opt = EVENTS.adoptio_rogata.options[2];
  expect(opt.hidden!(s, ev.ctx)).toBe(false);
  expect(opt.blocked!(s, ev.ctx)).toBeNull();
  expect(opt.labelFn!(s, ev.ctx)).toContain(shortName(nephew!));
  expect(opt.hint!(s, ev.ctx)).toContain(pct(NEPHEW.odds));
  const taken = withOutcome(s, 2, (c) => c.people[nephew!.id].familyId === f.id);
  const n = taken.c.people[nephew!.id];
  expect(n.nomen).toBe('Cornelius');
  expect(n.cognomen).toBe('Scipio Aemilianus');
  expect(taken.c.people[h.id].opinion).toBe(h.opinion + NEPHEW.head);
  expect(taken.c.families[f.id].relation).toBe(f.relation + NEPHEW.house);
  expect(taken.c.people[sons[1].id].familyId).toBe(s.playerFamilyId);
  expect(given(taken.c, n.id)?.kin).toBe('n');
  const declined = withOutcome(s, 2, (c) => c.people[nephew!.id].familyId === s.playerFamilyId);
  expect(declined.c.people[h.id].opinion).toBe(h.opinion + NEPHEW.declined);
  expect(declined.c.people[sons[1].id].familyId).toBe(s.playerFamilyId);
  expect(declined.out).toContain('I asked for your son');
});

it('years later, news of the son: he rises, or he and his new house turn against you', () => {
  const { s, f, born } = gaveSon();
  const id = Object.keys(s.sflags).find((k) => k.startsWith('adoptio_'))!.slice('adoptio_'.length);
  const son = s.people[id];
  s.stats.monthsPlayed = echoAt(s, id)!;
  son.birthYear = s.year - 23;
  son.offices.push({ office: 'quaestor', year: s.year - 1 });
  son.senator = true;

  const up = withScene(s, 'adoptio_ortus');
  const ctx = up.pending[0].ctx;
  const text = EVENTS.adoptio_ortus.text(up, ctx);
  expect(text).toContain('your son by blood');
  expect(text).toContain('He has been quaestor');
  expect(text).toContain(born); // the name he was born with
  const dig = up.people[up.playerId].dignitas, op = up.people[id].opinion;
  resolveEvent(up, 0);
  expect(up.people[up.playerId].dignitas).toBe(dig + RISE.dignitas);
  expect(up.people[id].opinion).toBe(op + RISE.son);
  expect(echoAt(up, id)).toBeUndefined();
  expect(given(up, id)).toBeDefined(); // the record stays while he lives

  const down = withScene(s, 'adoptio_aversus');
  expect(EVENTS.adoptio_aversus.text(down, down.pending[0].ctx)).toContain('rose in the Senate');
  const rel = down.families[f.id].relation, stress = down.player.stress;
  resolveEvent(down, 1);
  expect(down.families[f.id].relation).toBe(rel + TURN.letGo);
  expect(down.player.stress).toBe(stress + TURN.stress);
  expect(echoAt(down, id)).toBeUndefined();

  // reminding him of his blood: an oratory check, either way as the hint says
  const again = withScene(s, 'adoptio_aversus');
  expect(EVENTS.adoptio_aversus.options[0].hint!(again, again.pending[0].ctx)).toMatch(/\d+% \(oratory\)/);
  const op2 = again.people[id].opinion, rel2 = again.families[f.id].relation;
  resolveEvent(again, 0);
  const won = again.people[id].opinion === op2 + TURN.won;
  expect(again.people[id].opinion).toBe(op2 + (won ? TURN.won : TURN.lost));
  expect(again.families[f.id].relation).toBe(rel2 + (won ? TURN.wonHouse : TURN.lostHouse));

  // a boy given young: the news waits until he is a man
  const young = clone(s);
  young.people[id].birthYear = young.year - 15;
  adoptioRogataMonthly(young);
  expect(young.pending).toEqual([]);
  expect(echoAt(young, id)).toBe(young.stats.monthsPlayed + 12);
});

it('the house left with no son while the given one lives: told once, it may ask for him back or bear it as Paullus did', () => {
  const { s, pc, sons, f, h, born } = gaveSon();
  const [eldest, second] = sons;
  eldest.alive = false;
  adoptioRogataMonthly(s);
  expect(s.pending[0]?.eventId).toBe('adoptio_vacua');
  const ctx = s.pending[0].ctx;
  expect(EVENTS.adoptio_vacua.text(s, ctx)).toContain('Paullus');
  expect(EVENTS.adoptio_vacua.options[0].blocked!(s, ctx)).toBeNull();
  expect(EVENTS.adoptio_vacua.options[0].hint!(s, ctx)).toContain(pct(backOdds(s, f)));

  const back = withOutcome(s, 0, (c) => c.people[second.id].familyId === s.playerFamilyId);
  const b = back.c.people[second.id];
  expect(fullName(b)).toBe(born);
  expect(back.c.people[pc.id].childrenIds).toContain(b.id);
  expect(back.c.people[h.id].childrenIds).not.toContain(b.id);
  expect(back.c.player.heirId).toBe(b.id);
  expect(currentHeir(back.c)?.id).toBe(b.id);
  expect(back.c.families[f.id].relation).toBe(f.relation + VACUA.house);
  expect(given(back.c, b.id)).toBeUndefined();

  const no = withOutcome(s, 0, (c) => c.people[second.id].familyId === f.id);
  expect(no.c.families[f.id].relation).toBe(f.relation + VACUA.refused);
  expect(no.c.player.stress).toBe(s.player.stress + VACUA.stress);
  expect(given(no.c, second.id)).toBeDefined();
  adoptioRogataMonthly(no.c);
  expect(no.c.pending.map((x) => x.eventId)).not.toContain('adoptio_vacua'); // told once

  const bear = clone(s);
  const dig = bear.people[bear.playerId].dignitas;
  resolveEvent(bear, 1);
  expect(bear.people[bear.playerId].dignitas).toBe(dig + VACUA.dignitas);
  expect(bear.player.stress).toBe(s.player.stress + VACUA.grief);

  // his own house's head: no one can give him back
  const headed = clone(s);
  headed.families[f.id].headId = second.id;
  expect(EVENTS.adoptio_vacua.options[0].blocked!(headed, ctx)).toBeTruthy();
});

it('the death of the son given away is told, and the record lapses; the heir hears of his brother', () => {
  const { s, sons, born } = gaveSon();
  const second = sons[1];
  const heirView = clone(s);
  heirView.playerId = sons[0].id; // the eldest at the head of the house, after his father
  heirView.people[second.id].birthYear = heirView.year - 25;
  heirView.stats.monthsPlayed = echoAt(heirView, second.id)!;
  const up = withScene(heirView, 'adoptio_ortus');
  expect(EVENTS.adoptio_ortus.text(up, up.pending[0].ctx)).toContain('your brother by blood');

  second.alive = false;
  adoptioRogataMonthly(s);
  expect(given(s, second.id)).toBeUndefined();
  expect(s.log.some((l) => l.text.includes(`has died: born ${born}`) && l.text.includes('the Cornelii'))).toBe(true);
});

it('gates: one son, the eldest, the heir, a married son, a small house, exile, a ward, a living father, and a vanished premise', () => {
  const none = (s: GameState) => { ask(s, 3000); return s.pending.length === 0; };
  expect(none(house({ sons: [20] }).s)).toBe(true);
  // a married second son, or one past thirty, is not asked for
  const married = house();
  married.sons[1].spouseId = married.w.id; // (any spouse will do)
  expect(sonToAsk(married.s)).toBeUndefined();
  expect(none(house({ sons: [34, 31] }).s)).toBe(true);
  // the designated heir is kept back too: the next son is asked for
  const heir = house({ sons: [24, 20, 12] });
  heir.s.player.heirId = heir.sons[1].id;
  expect(sonToAsk(heir.s)?.id).toBe(heir.sons[2].id);
  // a small house that sits in no Senate is not asked
  const small = house();
  small.s.families[small.s.playerFamilyId].prestige = 10;
  small.pc.senator = false;
  expect(none(small.s)).toBe(true);
  // no great house without a son
  const full = house();
  const boy = makePerson(full.s, { familyId: full.f.id, gender: 'm', birthYear: full.s.year - 25, nomen: 'Cornelius', fatherId: full.h.id });
  full.h.childrenIds.push(boy.id);
  expect(askingHouses(full.s)).toEqual([]);
  expect(none(full.s)).toBe(true);
  // a hostile house does not ask, nor one of your own name, nor a famous man's (his house goes as history had it)
  const cold = house();
  cold.f.relation = -40;
  expect(none(cold.s)).toBe(true);
  const kin = house();
  kin.f.nomen = 'Aemilius';
  expect(askingHouses(kin.s)).toEqual([]);
  const famous = house();
  famous.h.hist = 'scipio_africanus_minor';
  expect(askingHouses(famous.s)).toEqual([]);
  const exiled = house();
  exiled.pc.exiled = true;
  expect(none(exiled.s)).toBe(true);
  const ward = house();
  ward.s.sflags.ward = ward.s.playerId;
  expect(none(ward.s)).toBe(true);
  const father = house();
  const gf = makePerson(father.s, { familyId: father.s.playerFamilyId, gender: 'm', birthYear: father.s.year - 75, nomen: 'Aemilius' });
  father.s.sflags.heirFather = gf.id;
  expect(none(father.s)).toBe(true);
  // the premise vanishes: the eldest dies while the request waits, and the second son is now the heir
  const v = house({ sons: [20, 16] });
  const ev = ask(v.s);
  expect(ev?.eventId).toBe('adoptio_rogata');
  v.sons[0].alive = false;
  v.s.flags.famEpoch = (v.s.flags.famEpoch ?? 0) + 1;
  expect(EVENTS.adoptio_rogata.valid!(v.s, ev.ctx)).toBe(false);
});

it('the agnomen follows the old house\'s name', () => {
  expect(agnomenOf('Aemilius')).toBe('Aemilianus');
  expect(agnomenOf('Octavius')).toBe('Octavianus');
  expect(agnomenOf('Annaeus')).toBe('Annaeanus');
  expect(agnomenOf('Perperna')).toBe('Perpernanus');
});
