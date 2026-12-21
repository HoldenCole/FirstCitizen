import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { birthTick, playerDies } from '../src/engine/family';
import { dosMonthly } from '../src/engine/dos';
import { player } from '../src/engine/util';
import type { GameState, Person } from '../src/engine/types';
import {
  senexNuptiaeMonthly, courtOdds, shareSum, HEIR_WED, HUMBLE_DOWRY, KIN_CLIENTS, SON_CLAUSE, LEGACY_SHARE, TRIENS_SHARE, NOV_WIFE, MARRY_HOUSE, HEIR_CONC,
} from '../src/engine/senexNuptiae';

const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s));

/** Cato at seventy: a widower in Rome with a grown son, his heir. */
function oldWidower(seed = 7) {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Porcius', background: 'nobilis', seed, scenario: 'social' });
  s.pending = [];
  const pc = player(s);
  pc.birthYear = s.year - 70; pc.birthMonth = 0; pc.health = 95; pc.spouseId = undefined;
  s.player.inRome = true;
  s.player.money = 80_000;
  const wife = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 66, nomen: 'Licinia' });
  wife.alive = false; wife.deathYear = s.year - 3;
  const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 35, nomen: pc.nomen, fatherId: pc.id, motherId: wife.id, opinion: 50 });
  pc.childrenIds.push(son.id); wife.childrenIds.push(son.id);
  s.player.heirId = son.id;
  return { s, son };
}

const clerk = (son: Person) => ({ kind: 'clerk', heir: son.id, nomen: 'Salonius', father: 'Lucius Salonius', bage: 19 });

/** Marry the clerk's daughter and wait for a son (family.ts#birthTick, the game's own births). */
function lateSon(s: GameState, son: Person): { w: Person; kid: Person } {
  EVENTS.senex_bride.options[0].effect(s, clerk(son));
  const w = s.people[player(s).spouseId!];
  s.flags[`wed_${w.id}`] = s.year * 12 + s.month - 12;
  // the births alone decide what follows, so the dice are set here: a son, and his mother alive, whatever the start rolled
  s.rng = 104729;
  let kid: Person | undefined;
  for (let k = 0; k < 600 && !kid; k++) {
    birthTick(s);
    s.pending = [];
    kid = player(s).childrenIds.map((id) => s.people[id]).find((x) => x?.alive && x.gender === 'm' && x.motherId === w.id);
    if (!kid) { s.month = (s.month + 1) % 12; if (s.month === 0) s.year++; }
  }
  expect(kid).toBeDefined();
  return { w, kid: kid! };
}

it('an old widower with a grown heir is offered a young bride; marrying her costs the heir\'s goodwill and dos.ts tracks her dowry', () => {
  const { s, son } = oldWidower();
  for (let k = 0; k < 3000 && !s.pending.length; k++) senexNuptiaeMonthly(s);
  expect(s.pending[0]?.eventId).toBe('senex_bride');
  expect(s.pending[0].ctx.heir).toBe(son.id);
  for (const o of EVENTS.senex_bride.options) expect(o.hint!(s, s.pending[0].ctx)).toMatch(/\d/);
  s.pending = [];
  const money = s.player.money; const clients = s.player.clients;
  const text = EVENTS.senex_bride.options[0].effect(s, clerk(son));
  const w = s.people[player(s).spouseId!];
  expect(w.nomen).toBe('Salonia');
  expect(w.spouseId).toBe(s.playerId);
  expect(w.familyId).toBe(s.playerFamilyId);
  expect(s.player.money).toBe(money + HUMBLE_DOWRY);
  expect(s.player.clients).toBe(clients + KIN_CLIENTS);
  expect(son.opinion).toBe(50 + HEIR_WED);
  expect(text).toContain('2,000');
  expect(s.flags[`wed_${w.id}`]).toBe(s.year * 12 + s.month);
  dosMonthly(s);
  expect(s.sflags.dosWife).toBe(w.id);
  expect(s.flags.dosSum).toBe(HUMBLE_DOWRY);
  // married now: no second offer
  s.pending = []; delete s.flags.senexAt;
  for (let k = 0; k < 1000; k++) senexNuptiaeMonthly(s);
  expect(s.pending.some((e) => e.eventId === 'senex_bride')).toBe(false);
});

it('a lesser house\'s daughter is married through family.ts#marry: her house is allied and rises', () => {
  const { s, son } = oldWidower(11);
  const fam = Object.values(s.families).find((f) => !f.isPlayer && f.headId && s.people[f.headId]?.alive)!;
  fam.prestige = 0; fam.relation = 0;
  const girl = makePerson(s, { familyId: fam.id, gender: 'f', birthYear: s.year - 18, nomen: 'Fabia' });
  const ctx = { kind: 'house', heir: son.id, bid: girl.id };
  expect(EVENTS.senex_bride.valid!(s, ctx)).toBe(true);
  expect(EVENTS.senex_bride.options[0].hint!(s, ctx)).toContain(`+${MARRY_HOUSE}`);
  EVENTS.senex_bride.options[0].effect(s, ctx);
  expect(player(s).spouseId).toBe(girl.id);
  expect(girl.familyId).toBe(s.playerFamilyId);
  expect(fam.relation).toBe(MARRY_HOUSE);
  expect(fam.alliance).toBe(true);
  expect(s.sflags.senexWife).toBe(girl.id);
});

it('a concubine instead spares the heir a stepmother, and no bride is offered again', () => {
  const { s, son } = oldWidower(5);
  const money = s.player.money;
  EVENTS.senex_bride.options[1].effect(s, clerk(son));
  expect(player(s).spouseId).toBeUndefined();
  expect(son.opinion).toBe(50 + HEIR_CONC);
  expect(s.player.money).toBe(money - 1000);
  for (let k = 0; k < 2000; k++) senexNuptiaeMonthly(s);
  expect(s.pending.some((e) => e.eventId === 'senex_bride')).toBe(false);
});

it('no bride for a younger man, a married man, or a man with no grown son', () => {
  const young = oldWidower(3).s; player(young).birthYear = young.year - 50;
  const married = oldWidower(3).s; player(married).spouseId = makePerson(married, { familyId: married.playerFamilyId, gender: 'f', birthYear: married.year - 40, nomen: 'Aemilia' }).id;
  const childless = oldWidower(3); childless.son.birthYear = childless.s.year - 15;
  for (const s of [young, married, childless.s]) {
    for (let k = 0; k < 3000; k++) senexNuptiaeMonthly(s);
    expect(s.pending.length).toBe(0);
  }
});

it('a late son is born; cutting him out feeds the will, and after the old man dies his mother sues for him', () => {
  const { s, son } = oldWidower(21);
  const { w, kid } = lateSon(s, son);
  senexNuptiaeMonthly(s);
  expect(s.pending[0]?.eventId).toBe('senex_son');
  expect(kid.cognomen).toContain('Salonianus');
  const ctx = s.pending[0].ctx; s.pending = [];
  const ho = son.opinion; const wo = w.opinion;
  EVENTS.senex_son.options[2].effect(s, ctx);
  expect(s.sflags.willDisinherit?.split(',')).toContain(kid.id);
  expect(son.opinion).toBe(Math.min(100, ho + SON_CLAUSE.cut.heir));
  expect(w.opinion).toBe(Math.max(-100, wo + SON_CLAUSE.cut.mom));
  expect(s.sflags.senexClause).toBe('cut');

  playerDies(s, 'of old age');
  expect(s.playerId).toBe(son.id);
  expect(kid.opinion).toBeLessThanOrEqual(-40); // decisionState.ts#applyWill read him out of the will
  s.pending = [];
  const base = clone(s);
  let t: GameState | undefined;
  for (let k = 0; k < 40; k++) {
    const u = clone(base); u.rng = (base.rng + k * 7919) | 0;
    senexNuptiaeMonthly(u);
    if (u.pending[0]?.eventId === 'senex_querela') { t = u; break; }
  }
  expect(t).toBeDefined();
  const q = t!.pending[0].ctx;
  expect(q.sum).toBe(shareSum(t!, LEGACY_SHARE));
  expect(t!.sflags.senexOf).toBeUndefined(); // the module cleared its own keys at the succession
  // the court odds shown here are the ones will_contested rolls
  expect(EVENTS.will_contested.options[0].hint!(t!, { pid: kid.id })).toContain(`${Math.round(courtOdds(t!) * 100)}%`);
  const defend = clone(t!); defend.pending = [];
  EVENTS.senex_querela.options[1].effect(defend, q);
  expect(defend.pending[0]?.eventId).toBe('will_contested');
  t!.pending = [];
  const money = t!.player.money;
  EVENTS.senex_querela.options[0].effect(t!, q);
  expect(t!.player.money).toBe(money - Number(q.sum));
});

it('a legacy or a third is paid by the heir when the will is read', () => {
  for (const [opt, share] of [[0, LEGACY_SHARE], [1, TRIENS_SHARE]] as const) {
    const { s, son } = oldWidower(21);
    const { kid } = lateSon(s, son);
    senexNuptiaeMonthly(s);
    const ctx = s.pending[0].ctx; s.pending = [];
    EVENTS.senex_son.options[opt].effect(s, ctx);
    playerDies(s, 'of old age');
    s.pending = [];
    senexNuptiaeMonthly(s);
    expect(s.pending[0]?.eventId).toBe('senex_will');
    const c = s.pending[0].ctx;
    expect(c.sum).toBe(shareSum(s, share));
    expect(c.boy).toBe(kid.id);
    s.pending = [];
    const money = s.player.money; const bo = kid.opinion;
    EVENTS.senex_will.options[0].effect(s, c);
    expect(s.player.money).toBe(money - Number(c.sum));
    expect(kid.opinion).toBe(Math.min(100, bo + 20));
  }
});

it('the young stepmother and the grown son quarrel', () => {
  const { s, son } = oldWidower(9);
  EVENTS.senex_bride.options[0].effect(s, clerk(son));
  const w = s.people[player(s).spouseId!];
  s.flags[`wed_${w.id}`] = s.year * 12 + s.month - 13;
  s.sflags.senexSon = 'none'; // no late son yet: only the quarrel can come
  for (let k = 0; k < 3000 && !s.pending.length; k++) senexNuptiaeMonthly(s);
  expect(s.pending[0]?.eventId).toBe('noverca');
  const ctx = s.pending[0].ctx; s.pending = [];
  const wo = w.opinion; const ho = son.opinion;
  EVENTS.noverca.options[0].effect(s, ctx);
  expect(w.opinion).toBe(Math.min(100, wo + NOV_WIFE.wife));
  expect(son.opinion).toBe(ho + NOV_WIFE.heir);
});
