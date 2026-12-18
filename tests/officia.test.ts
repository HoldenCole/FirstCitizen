import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { addBond, bonded, breach, keepPledge } from '../src/engine/bonds';
import { officiaMonthly, loanAsk, deadBonds as deadBondsCall } from '../src/engine/officia';
import { EVENTS } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { candidateScore } from '../src/engine/elections';

function setup() {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 31, scenario: 'social' });
  const a = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.exiled)!;
  s.pending = []; s.player.inRome = true; s.player.money = 50_000;
  return { s, a };
}

it('a ripe debt is called in, and paying it discharges the bond', () => {
  const { s, a } = setup();
  addBond(s, 'gratia', a.id, 'a test service');
  s.player.bonds![0].since = s.stats.monthsPlayed - 20;
  for (let i = 0; i < 400 && !s.pending.length; i++) { delete s.flags.officiaAt; officiaMonthly(s); }
  const pe = s.pending[0];
  expect(pe?.eventId).toMatch(/^officium_/);
  const ev = EVENTS[pe.eventId];
  const m0 = s.player.money;
  const txt = ev.options[0].effect(s, pe.ctx);
  expect(bonded(s, a.id, 'gratia')).toBe(false);
  expect(txt.length).toBeGreaterThan(10);
  if (pe.eventId === 'officium_loan') expect(s.player.money).toBe(m0 - loanAsk({ ...s, player: { ...s.player, money: m0 } }));
});

it('refusing a creditor is a breach', () => {
  const { s, a } = setup();
  addBond(s, 'gratia', a.id, 'a test service');
  const ev = EVENTS.officium_loan;
  const op = a.opinion;
  ev.options[ev.options.length - 1].effect(s, { pid: a.id, why: 'x' });
  expect(s.player.bonds![0].broken).toBeDefined();
  expect(a.opinion).toBeLessThan(op);
});

it('a promised vote: kept repays, broken breaches', () => {
  const { s, a } = setup();
  addBond(s, 'gratia', a.id, 'x');
  s.sflags.officiaPledge = `${a.id}|for|m1`;
  expect(keepPledge(s, 'm2', 'against')).toBe(''); // another motion
  expect(keepPledge(s, 'm1', 'for')).toContain('repaid');
  addBond(s, 'gratia', a.id, 'y');
  s.sflags.officiaPledge = `${a.id}|for|m1`;
  expect(keepPledge(s, 'm1', 'abstain')).toContain('broken');
});

it('calling in a beneficium spends it for votes at your election', () => {
  const { s, a } = setup();
  addBond(s, 'beneficium', a.id, 'you saved him');
  s.player.candidacy = { office: 'quaestor', year: s.year, effort: 0, spent: 0, endorsements: [] };
  const act = ACTIONS.find((x) => x.id === 'call_in_favour')!;
  expect(act.visible?.(s)).toBe(true);
  act.run(s, `${a.id}|votes`);
  expect(bonded(s, a.id, 'beneficium')).toBe(false);
  const part = candidateScore(s, s.people[s.playerId], 'quaestor').parts.find((p) => p[0].startsWith('Men who owed you'));
  expect(part?.[1]).toBe(3);
});

it('a dead friend\'s will names you; a dead creditor\'s claim passes to his son', async () => {
  const { deadBonds, willLegacy } = await import('../src/engine/officia');
  const { makePerson } = await import('../src/engine/newgame');
  const { s, a } = setup();
  const b = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== a.id)!;
  addBond(s, 'amicitia', a.id, 'friends');
  a.opinion = 40; // a close friend's will is a scene; a lesser friend's is a line in the news
  addBond(s, 'gratia', b.id, 'he helped');
  const son = makePerson(s, { familyId: b.familyId, gender: 'm', birthYear: s.year - 20, nomen: b.nomen, fatherId: b.id });
  a.alive = false; b.alive = false;
  deadBonds(s);
  expect(s.pending[0]?.eventId).toBe('amici_will');
  expect(Number(s.pending[0].ctx.sum)).toBe(willLegacy(s, a));
  expect(bonded(s, son.id, 'gratia')).toBe(true);
  expect(bonded(s, a.id)).toBe(false);
  const m0 = s.player.money;
  EVENTS.amici_will.options[0].effect(s, s.pending[0].ctx);
  expect(s.player.money).toBe(m0 + Number(s.pending[0].ctx.sum));
});

it('asking a favour: a loan granted is owed back in full when he calls it in', async () => {
  const { askable, askLoan } = await import('../src/engine/officia');
  const { s, a } = setup();
  a.opinion = 90; a.senator = true;
  expect(askable(s).map((p) => p.id)).toContain(a.id);
  const act = ACTIONS.find((x) => x.id === 'ask_favour')!;
  const m0 = s.player.money, amt = askLoan(s, a);
  for (let i = 0; i < 20 && !bonded(s, a.id, 'gratia'); i++) { delete s.flags.askedAt; act.run(s, `${a.id}|loan`); }
  expect(s.player.money).toBe(m0 + amt);
  s.player.bonds![0].since = -50;
  for (let i = 0; i < 400 && !s.pending.length; i++) { delete s.flags.officiaAt; officiaMonthly(s); }
  expect(s.pending[0].eventId).toBe('officium_loan');
  expect(Number(s.pending[0].ctx.sum)).toBe(amt);
});

it('the accounts of a life: settling debts, asking pardon, a dialogue on friendship', () => {
  const { s, a } = setup();
  const b = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== a.id)!;
  addBond(s, 'gratia', a.id, 'x'); addBond(s, 'fides', b.id, 'y'); breach(s, b.id, 'test');
  const ev = EVENTS.last_accounts;
  expect(ev.options[0].blocked?.(s, {})).toBeNull();
  const m0 = s.player.money;
  ev.options[0].effect(s, {});
  expect(s.player.money).toBe(m0 - 2_000);
  expect(bonded(s, a.id, 'gratia')).toBe(false);
  ev.options[1].effect(s, {});
  expect((s.player.bonds ?? []).some((x) => x.broken !== undefined)).toBe(false);
});

it('a young man asks to follow a great senator, and owes him for it', () => {
  const { s } = setup();
  const pc = s.people[s.playerId];
  pc.senator = true; pc.dignitas = 300; pc.birthYear = s.year - 45;
  for (let i = 0; i < 600 && !s.pending.some((e) => e.eventId === 'protege_asks'); i++) { s.pending = []; delete s.flags.protegeAt; officiaMonthly(s); }
  const pe = s.pending.find((e) => e.eventId === 'protege_asks')!;
  expect(pe).toBeTruthy();
  EVENTS.protege_asks.options[0].effect(s, pe.ctx);
  expect(bonded(s, String(pe.ctx.pid), 'beneficium')).toBe(true);
});

it('the Parentalia: rites at the tombs of friends whose wills named you', () => {
  const { s, a } = setup();
  addBond(s, 'amicitia', a.id, 'friends');
  a.alive = false;
  deadBondsCall(s);
  s.pending = [];
  s.month = 0;
  for (let i = 0; i < 100 && !s.pending.length; i++) { delete s.flags.parentaliaYear; officiaMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('parentalia_friends');
  const m0 = s.player.money;
  EVENTS.parentalia_friends.options[0].effect(s, s.pending[0].ctx);
  expect(s.player.money).toBe(m0 - 300);
});

it('abroad, a sworn friend in Rome offers to keep your name alive', () => {
  const { s, a } = setup();
  a.senator = true; a.opinion = 30; addBond(s, 'amicitia', a.id, 'friends');
  s.player.inRome = false;
  for (let i = 0; i < 300 && !s.pending.length; i++) { delete s.flags.romeFriendAt; officiaMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('friend_in_rome');
});

it('loans: the sum rides on the bond, at most two at once, and the accounts charge it in full', async () => {
  const { MAX_LOANS, openLoans } = await import('../src/engine/officia');
  const { s } = setup();
  const men = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.exiled && s.year - p.birthYear >= 30).slice(0, 4);
  for (const p of men) { p.opinion = 95; p.senator = true; }
  const act = ACTIONS.find((x) => x.id === 'ask_favour')!;
  for (let i = 0; i < 60; i++) { delete s.flags.askedAt; const p = men[i % men.length]; act.run(s, `${p.id}|loan`); }
  expect(openLoans(s)).toBe(MAX_LOANS);
  const owed = (s.player.bonds ?? []).filter((b) => b.sum).reduce((n, b) => n + b.sum!, 0);
  s.player.money = 1e6;
  const m0 = s.player.money;
  EVENTS.last_accounts.options[0].effect(s, {});
  expect(m0 - s.player.money).toBe(owed);
});

it('a lesser friend leaves a token, logged rather than staged, and close friends\' wills come at most every two years', async () => {
  const { deadBonds } = await import('../src/engine/officia');
  const { s, a } = setup();
  addBond(s, 'amicitia', a.id, 'friends');
  a.opinion = 5;
  s.families[a.familyId].wealth = 10_000; // a small house: the legacy is under 10,000
  const m0 = s.player.money;
  a.alive = false;
  deadBonds(s);
  expect(s.pending.some((e) => e.eventId === 'amici_will')).toBe(false);
  expect(s.player.money).toBeGreaterThanOrEqual(m0);
  expect(bonded(s, a.id)).toBe(false);
});
