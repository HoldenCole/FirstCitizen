import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/dos';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { divorce, killPerson, marry, playerDies } from '../src/engine/family';
import { claimOf, dosMonthly, dowryEstimate, keepOf, oweDowry, payments, retentionShare, suitOf, DOS_LAW_YEAR } from '../src/engine/dos';
import type { GameState, Person } from '../src/engine/types';

const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s));

/** A married head of house whose bride's father is alive. */
function setup(seed = 7) {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'social' });
  s.pending = [];
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 30;
  pc.dignitas = 50;
  if (pc.spouseId) divorce(s, s.playerId, 'kept');
  const bride = Object.values(s.people).find((p) => p.alive && p.gender === 'f' && !p.spouseId && !p.vestal && !s.families[p.familyId].isPlayer
    && !!p.fatherId && s.people[p.fatherId]?.alive && s.people[p.fatherId].familyId === p.familyId)!;
  const father = s.people[bride.fatherId!];
  marry(s, pc, bride, 0);
  return { s, pc, bride, father, fam: father.familyId };
}
function child(s: GameState, pc: Person, mother: Person | undefined, born: number): Person {
  const k = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: born, nomen: pc.nomen, fatherId: pc.id, motherId: mother?.id });
  pc.childrenIds.push(k.id);
  mother?.childrenIds.push(k.id);
  return k;
}
/** Run the months until an event of this module is waiting. */
function until(s: GameState, id: string, months = 40): void {
  for (let k = 0; k < months && !s.pending.some((e) => e.eventId === id); k++) { s.stats.monthsPlayed++; dosMonthly(s); }
}
const opt = (id: string, i: number) => EVENTS[id].options[i];

it('a wife dies: her father wants the dowry back, less a fifth for each child; the rest comes in three yearly instalments', () => {
  const { s, pc, bride, father, fam } = setup();
  child(s, pc, bride, s.year - 3); child(s, pc, bride, s.year - 1);
  dosMonthly(s);
  expect(s.sflags.dosWife).toBe(bride.id);
  const sum = dowryEstimate(s, bride);
  expect(s.flags.dosSum).toBe(sum);
  expect(sum).toBe(Math.round(Math.max(2000, s.families[fam].wealth * 0.04) / 100) * 100);
  killPerson(s, bride);
  s.pending = [];
  until(s, 'dos_claim');
  expect(s.pending[0]?.eventId).toBe('dos_claim');
  const c = claimOf(s)!;
  expect(c.kind).toBe('death');
  expect(c.by).toBe(father.id);
  expect(c.kids).toBe(2);
  const keep = keepOf(s);
  expect(keep).toBe(Math.round(sum * 0.4 / 100) * 100);
  expect(opt('dos_claim', 2).blocked!(s, {})).toBeNull();
  const rel = s.families[fam].relation, op = father.opinion, money = s.player.money;
  const text = opt('dos_claim', 2).effect(s, {});
  expect(text).toContain('a fifth for each of 2 children');
  expect(s.families[fam].relation).toBe(rel - 10);
  expect(father.opinion).toBe(op - 15);
  expect(claimOf(s)).toBeUndefined();
  expect(s.flags.dosInstOwed).toBe(sum - keep);
  // the instalments fall due a year apart, whatever else the month holds
  const plan = payments(sum - keep, 3);
  expect(plan.reduce((a, b) => a + b, 0)).toBe(sum - keep);
  s.pending = [{ eventId: 'omen', ctx: {} }];
  for (let k = 0; k < 11; k++) { s.stats.monthsPlayed++; dosMonthly(s); }
  expect(s.player.money).toBe(money);
  s.stats.monthsPlayed++; dosMonthly(s);
  expect(s.player.money).toBe(money - plan[0]);
  expect(s.log.some((l) => l.text.includes('first instalment'))).toBe(true);
  for (let k = 0; k < 24; k++) { s.stats.monthsPlayed++; dosMonthly(s); }
  expect(s.player.money).toBe(money - (sum - keep));
  expect(s.log.some((l) => l.text.includes('repaid in full'))).toBe(true);
  expect(s.flags.dosInstLeft).toBeUndefined();
});

it('refused, her house goes to an arbiter: the alliance ends, and losing costs the whole dowry and dignitas', () => {
  const { s, bride, fam } = setup(11);
  dosMonthly(s);
  const sum = s.flags.dosSum;
  killPerson(s, bride);
  s.pending = [];
  until(s, 'dos_claim');
  expect(claimOf(s)?.kind).toBe('death');
  // no children: the law leaves nothing to keep back
  expect(opt('dos_claim', 2).blocked!(s, {})).toMatch(/no living children/);
  const rel = s.families[fam].relation;
  const marriageBond = (s.player.bonds ?? []).find((b) => b.why.startsWith('the marriage of'));
  opt('dos_claim', 3).effect(s, {});
  expect(s.families[fam].relation).toBeLessThanOrEqual(rel - 25);
  expect(s.families[fam].alliance).toBe(false);
  expect(s.flags[`alliance_${fam}`]).toBeUndefined();
  if (marriageBond) expect(marriageBond.broken).toBeDefined();
  expect(suitOf(s)).toMatchObject({ kind: 'refused', stake: sum });
  s.pending = [];
  until(s, 'dos_suit', 12);
  expect(s.pending[0]?.eventId).toBe('dos_suit');
  // the arbiter's verdict either way, each as its hint says
  s.people[s.playerId].stats.oratory = 8;
  let lost = 0, won = 0;
  for (let r = 1; r < 60 && (!lost || !won); r++) {
    const t = clone(s); t.rng = r;
    const money = t.player.money, dig = t.people[t.playerId].dignitas, rel2 = t.families[fam].relation;
    opt('dos_suit', 0).effect(t, {});
    expect(suitOf(t)).toBeUndefined();
    if (t.player.money === money - sum) { lost++; expect(t.people[t.playerId].dignitas).toBe(dig - 4); }
    else { won++; expect(t.player.money).toBe(money); expect(t.families[fam].relation).toBe(Math.max(-100, rel2 - 10)); }
  }
  expect(lost).toBeGreaterThan(0);
  expect(won).toBeGreaterThan(0);
});

it('her father dead: the dowry stays, unless her house took a promise of return, which comes back whole', () => {
  const { s, pc, bride, father, fam } = setup(5);
  child(s, pc, bride, s.year - 2);
  dosMonthly(s);
  killPerson(s, father);
  const f = s.families[fam];
  if (!f.headId || !s.people[f.headId]?.alive) f.headId = makePerson(s, { familyId: fam, gender: 'm', birthYear: s.year - 40, nomen: f.nomen }).id;
  killPerson(s, bride);
  s.pending = [];
  let stayed = 0, promised = 0;
  for (let r = 1; r < 80 && (!stayed || !promised); r++) {
    const t = clone(s); t.rng = r;
    dosMonthly(t);
    const c = claimOf(t);
    if (c) {
      promised++;
      expect(c.kind).toBe('stip');
      expect(c.by).toBe(f.headId);
      expect(keepOf(t)).toBe(0);
      expect(opt('dos_claim', 2).blocked!(t, {})).toMatch(/promised dowry comes back whole/);
    } else {
      stayed++;
      expect(t.log.some((l) => l.text.includes('stays with you'))).toBe(true);
    }
  }
  expect(stayed).toBeGreaterThan(0);
  expect(promised).toBeGreaterThan(0);
});

it('the husband dies: his widow asks his heir for her dowry after ten months, whole; an old mother stays with her son', () => {
  const { s, pc, bride, fam } = setup(9);
  const son = child(s, pc, undefined, s.year - 20); // a son by an earlier wife
  dosMonthly(s);
  const sum = s.flags.dosSum;
  playerDies(s, 'of a fever');
  expect(s.playerId).toBe(son.id);
  s.pending = [];
  s.stats.monthsPlayed++; dosMonthly(s);
  expect(claimOf(s)).toMatchObject({ kind: 'widow', wid: bride.id, sum });
  for (let k = 0; k < 8; k++) { s.stats.monthsPlayed++; dosMonthly(s); }
  expect(s.pending.length).toBe(0); // she mourns ten months first
  until(s, 'dos_claim', 4);
  expect(s.pending[0]?.eventId).toBe('dos_claim');
  expect(EVENTS.dos_claim.text(s, {})).toContain('widow');
  expect(opt('dos_claim', 2).blocked!(s, {})).toMatch(/widow/);
  const by = s.people[claimOf(s)!.by];
  s.player.money = sum + 1000;
  const rel = s.families[fam].relation, op = by.opinion;
  opt('dos_claim', 0).effect(s, {});
  expect(s.player.money).toBe(1000);
  expect(by.opinion).toBe(Math.min(100, op + 15));
  expect(s.families[fam].relation).toBe(Math.min(100, rel + 10));
  expect(claimOf(s)).toBeUndefined();

  // his mother, past forty-five, stays on in her son's house with her dowry
  const t = setup(9);
  t.bride.birthYear = t.s.year - 50;
  const heir = child(t.s, t.pc, t.bride, t.s.year - 20);
  dosMonthly(t.s);
  playerDies(t.s, 'of a fever');
  expect(t.s.playerId).toBe(heir.id);
  t.s.stats.monthsPlayed++; dosMonthly(t.s);
  expect(claimOf(t.s)).toBeUndefined();
  expect(t.s.log.some((l) => l.text.includes('stays on in your house as a widow'))).toBe(true);
});

it('a divorce left to this module: sixths for the children only if it was her fault, a sixth more for adultery (Ulpian, Tituli 6.10, 6.12)', () => {
  expect(retentionShare('divorce', 4, true)).toBeCloseTo(0.5);
  expect(retentionShare('divorce', 2, false)).toBe(0);
  expect(retentionShare('divorce', 2, false, 'adultery')).toBeCloseTo(1 / 6);
  expect(retentionShare('divorce', 1, true, 'lesser')).toBeCloseTo(1 / 6 + 1 / 8);
  expect(retentionShare('death', 3)).toBeCloseTo(0.6);
  expect(retentionShare('death', 7)).toBe(1);
  expect(retentionShare('widow', 3)).toBe(0);
  expect(payments(10_000, 3)).toEqual([3300, 3400, 3300]);

  const { s, pc, bride } = setup(13);
  child(s, pc, bride, s.year - 2);
  dosMonthly(s);
  const sum = s.flags.dosSum;
  divorce(s, s.playerId, 'returned');
  expect(oweDowry(s, bride, { fault: true, mores: 'adultery' })).toBe(true);
  const c = claimOf(s)!;
  expect(c).toMatchObject({ kind: 'divorce', sum, kids: 1, fault: true, mores: 'adultery' });
  expect(keepOf(s)).toBe(Math.round(sum * (2 / 6) / 100) * 100);
  expect(oweDowry(s, bride)).toBe(false); // one claim at a time
  s.pending = [];
  until(s, 'dos_claim', 6);
  expect(s.pending[0]?.eventId).toBe('dos_claim');
  expect(claimOf(s)?.kind).toBe('divorce'); // the watch saw the divorce and did not count it twice
  expect(EVENTS.dos_claim.text(s, {})).toContain('her doing');
});

it('a plain divorce is settled where it happens; before Carvilius Ruga no dowry was ever claimed', () => {
  const a = setup(3);
  dosMonthly(a.s);
  divorce(a.s, a.s.playerId);
  for (let k = 0; k < 24; k++) { a.s.stats.monthsPlayed++; dosMonthly(a.s); }
  expect(claimOf(a.s)).toBeUndefined();
  expect(a.s.sflags.dosWife).toBeUndefined();

  const b = setup(3);
  b.s.year = DOS_LAW_YEAR - 10;
  dosMonthly(b.s);
  killPerson(b.s, b.bride);
  b.s.pending = [];
  for (let k = 0; k < 24; k++) { b.s.stats.monthsPlayed++; dosMonthly(b.s); }
  expect(claimOf(b.s)).toBeUndefined();
  expect(b.s.pending.length).toBe(0);
});

it('her father dies before he can ask: the claim lapses; a ward\'s guardian keeps what the law allows and pays by instalments', () => {
  const a = setup(17);
  dosMonthly(a.s);
  killPerson(a.s, a.bride);
  a.s.pending = [];
  a.s.stats.monthsPlayed++; dosMonthly(a.s);
  expect(claimOf(a.s)?.kind).toBe('death');
  killPerson(a.s, a.father);
  a.s.pending = [];
  for (let k = 0; k < 6; k++) { a.s.stats.monthsPlayed++; dosMonthly(a.s); }
  expect(claimOf(a.s)).toBeUndefined();
  expect(a.s.pending.some((e) => e.eventId === 'dos_claim')).toBe(false);
  expect(a.s.log.some((l) => l.text.includes('has died before he could ask'))).toBe(true);

  const b = setup(17);
  child(b.s, b.pc, b.bride, b.s.year - 1);
  dosMonthly(b.s);
  killPerson(b.s, b.bride);
  b.s.pending = [];
  b.s.stats.monthsPlayed++; dosMonthly(b.s);
  const sum = claimOf(b.s)!.sum;
  const keep = keepOf(b.s);
  b.s.sflags.ward = b.s.playerId;
  for (let k = 0; k < 6; k++) { b.s.stats.monthsPlayed++; dosMonthly(b.s); }
  expect(claimOf(b.s)).toBeUndefined();
  expect(b.s.pending.length).toBe(0);
  expect(b.s.flags.dosInstOwed).toBe(sum - keep);
});

it('every option states its numbers, the hints hold with no claim in hand, and one option is always open', () => {
  const { s, bride } = setup(21);
  dosMonthly(s);
  killPerson(s, bride);
  s.pending = [];
  until(s, 'dos_claim');
  s.player.money = 0;
  const open = EVENTS.dos_claim.options.filter((o) => !o.blocked || !o.blocked(s, {}));
  expect(open.length).toBeGreaterThan(0);
  expect(opt('dos_claim', 1).blocked).toBeUndefined(); // instalments are never refused
  for (const o of EVENTS.dos_claim.options) expect(o.hint!(s, {})).toMatch(/\d/);
  opt('dos_claim', 3).effect(s, {});
  for (const o of EVENTS.dos_suit.options) expect(o.hint!(s, {})).toMatch(/\d/);
  expect(EVENTS.dos_suit.options.some((o) => !o.blocked || !o.blocked(s, {}))).toBe(true);
  const fresh = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 1, scenario: 'social' });
  for (const id of ['dos_claim', 'dos_suit']) for (const o of EVENTS[id].options) expect(String(o.hint!(fresh, {}))).toMatch(/\d/);
});
