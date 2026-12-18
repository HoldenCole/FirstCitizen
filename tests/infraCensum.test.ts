import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import type { GameState, PendingEvent } from '../src/engine/types';
import {
  infraCensumMonthly, censusFor, censusGap, silverSum, SILVER_DIGNITAS, strikeRisk, friendRisk, friendCensor, generosity,
  petitionOdds, grantSum, hortalusSum, PER_SON, HUMBLED, REFUSED, SCRUTINY, fallenNoble, NOB, loanSum, loanDue,
} from '../src/engine/infraCensum';
import { bonded } from '../src/engine/bonds';

/** a grown senator, poor: 10,000 denarii and no land */
function poorSenator(scenario: string, seed: number, year?: number): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Hortensius', background: 'nobilis', seed, scenario });
  if (year !== undefined) s.year = year;
  s.pending = []; s.month = 5; s.player.inRome = true;
  const pc = s.people[s.playerId];
  pc.senator = true; pc.exiled = false; pc.birthYear = s.year - 40; pc.dignitas = 60;
  s.player.money = 10_000; s.player.properties = []; s.player.ventures = []; s.player.debts = [];
  delete s.sflags.ward;
  return s;
}
/** run the months until the scene comes; other scenes are set aside unanswered */
function drive(s: GameState, id: string, months = 20000): PendingEvent | undefined {
  for (let k = 0; k < months; k++) {
    s.stats.monthsPlayed++;
    infraCensumMonthly(s);
    const pe = s.pending.shift();
    if (pe?.eventId === id) return pe;
    s.pending = [];
  }
  return undefined;
}

it('the steward finds the house below the census; the silver goes once; the censors read the roll', () => {
  const s = poorSenator('social', 357);
  s.magistrates.censor = [];
  expect(censusFor(s)).toBe(100_000);
  expect(censusGap(s)).toBe(90_000);
  const ev = drive(s, 'infra_accounts')!;
  expect(ev).toBeDefined();
  expect(EVENTS.infra_accounts.text(s, ev.ctx)).toContain('90,000 denarii short');
  // no Caesar in the Republic: the petition is hidden
  expect(EVENTS.infra_accounts.options[3].hidden!(s, ev.ctx)).toBe(true);
  const m0 = s.player.money, d0 = s.people[s.playerId].dignitas, sum = silverSum(s);
  EVENTS.infra_accounts.options[0].effect(s, ev.ctx);
  expect(s.player.money).toBe(m0 + sum);
  expect(s.people[s.playerId].dignitas).toBe(d0 + SILVER_DIGNITAS);
  expect(EVENTS.infra_accounts.options[0].blocked!(s, ev.ctx)).toBeTruthy();
  // borrowing: the lender's sum comes in, and a third more falls due in three years
  const lent = loanSum(s);
  if (lent > 0) {
    const m1 = s.player.money;
    EVENTS.infra_accounts.options[1].effect(s, ev.ctx);
    expect(s.player.money).toBe(m1 + lent);
    expect(s.player.debts![0].amount).toBe(loanDue(lent));
    s.player.money = m1; s.player.debts = [];
  }
  // the censors: two men in office, neither a friend
  const men = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.hist).slice(0, 2);
  for (const p of men) { p.opinion = 0; p.exiled = false; }
  s.magistrates.censor = men.map((p) => p.id);
  s.flags.lastCensorElection = s.year - 1;
  const lec = drive(s, 'infra_lectio')!;
  expect(lec).toBeDefined();
  expect(EVENTS.infra_lectio.options[2].blocked!(s, lec.ctx)).toBeTruthy();
  men[0].opinion = 60;
  expect(friendCensor(s)?.id).toBe(men[0].id);
  expect(friendRisk(s)).toBeCloseTo(strikeRisk(s) / 3);
  const out = EVENTS.infra_lectio.options[3].effect(s, lec.ctx);
  if (s.pending[0]?.eventId === 'nota_given') {
    EVENTS.nota_given.options[1].effect(s, {});
    expect(s.people[s.playerId].senator).toBe(false);
  } else expect(out).toMatch(/remain on the roll/);
  // once in each censorship
  s.people[s.playerId].senator = true; s.pending = [];
  for (let k = 0; k < 300; k++) { s.stats.monthsPlayed++; infraCensumMonthly(s); if (s.pending[0]?.eventId === 'infra_lectio') break; s.pending = []; }
  expect(s.pending[0]?.eventId).not.toBe('infra_lectio');
});

it('under Tiberius the petition is grudging: the letter costs dignitas either way, the sons get the Hortalus sum', () => {
  const s = poorSenator('trajan', 358, 16);
  const e = s.people[s.princepsId!];
  e.hist = 'tiberius_c'; e.opinion = 60; e.alive = true;
  expect(censusFor(s)).toBe(250_000);
  expect(generosity(e)).toBeLessThan(0);
  const ev = drive(s, 'infra_accounts')!;
  expect(ev).toBeDefined();
  expect(EVENTS.infra_accounts.options[3].hidden!(s, ev.ctx)).toBe(false);
  EVENTS.infra_accounts.options[3].effect(s, ev.ctx);
  const pet = s.pending.shift()!;
  expect(pet.eventId).toBe('infra_caesar');
  const d0 = s.people[s.playerId].dignitas, m0 = s.player.money, g = grantSum(s);
  EVENTS.infra_caesar.options[0].effect(s, pet.ctx);
  expect(s.people[s.playerId].dignitas).toBe(d0 + (s.player.money > m0 ? SCRUTINY : REFUSED));
  expect([m0, m0 + g]).toContain(s.player.money);
  // two sons at the Senate door: better odds, and a public humiliation whatever he answers
  const pc = s.people[s.playerId];
  for (const k of [0, 1]) { const b = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 16 - k, nomen: pc.nomen, fatherId: pc.id }); pc.childrenIds.push(b.id); }
  expect(petitionOdds(s, true)).toBeGreaterThan(petitionOdds(s, false));
  expect(hortalusSum(s)).toBe(2 * PER_SON);
  const d1 = pc.dignitas, m1 = s.player.money;
  EVENTS.infra_caesar.options[1].effect(s, pet.ctx);
  expect(pc.dignitas).toBe(d1 + HUMBLED + (s.player.money > m1 ? 0 : REFUSED));
  expect([m1, m1 + 2 * PER_SON]).toContain(s.player.money);
});

it('a fallen noble asks; a gift keeps his house in the Senate and binds him to you', () => {
  const s = poorSenator('social', 359);
  s.magistrates.censor = []; s.player.money = 200_000;
  const men = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.hist && s.year - p.birthYear >= 35);
  const p = men[0];
  p.senator = true; p.exiled = false;
  s.families[p.familyId].prestige = 50; s.families[p.familyId].wealth = 20_000;
  expect(fallenNoble(s)).toBeDefined();
  const ev = drive(s, 'infra_nobilis')!;
  expect(ev).toBeDefined();
  const who = s.people[String(ev.ctx.pid)], sum = Number(ev.ctx.sum);
  const w0 = s.families[who.familyId].wealth, op0 = who.opinion, m0 = s.player.money;
  EVENTS.infra_nobilis.options[1].effect(s, ev.ctx);
  expect(s.player.money).toBe(m0 - sum);
  expect(s.families[who.familyId].wealth).toBe(w0 + sum);
  expect(who.opinion).toBe(Math.min(100, op0 + NOB.giftOpinion));
  expect(bonded(s, who.id, 'beneficium')).toBe(true);
});
