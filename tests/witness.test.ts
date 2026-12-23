import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { scheduleTrial } from '../src/engine/courts';
import {
  witnessMonthly, breakOdds, buyCost, scareOdds, slaveOdds, DIG_COST, BREAK_WIN, BREAK_LOSE, BUY_WIN, BUY_LOSE, BUY_EXPOSURE,
  SCARE_WIN, SCARE_LOSE, SLAVES_FREED, SLAVES_BREAK, SLAVES_HOLD, WITNESS_COOLDOWN,
  RETURN_MIN, RETURN_MAX, RETURN_AGAIN, returnPrice, exposeOdds, EXPOSE_DIG, EXPOSE_RISK, LEAVE_COST, leaveOdds,
} from '../src/engine/witness';
import type { GameState } from '../src/engine/types';

const pct = (p: number) => `${Math.round(p * 100)}%`;

function setup(role: 'defendant' | 'prosecutor', charge = 'repetundae'): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 52, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.player.money = 50_000;
  const opp = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.exiled)!;
  scheduleTrial(s, role === 'defendant'
    ? { charge, prosecutorId: opp.id, defendantId: s.playerId, playerRole: 'defendant', strength: 55 }
    : { charge, prosecutorId: s.playerId, defendantId: opp.id, playerRole: 'prosecutor', strength: 55 });
  s.pending = []; // the accused may be a kinsman of his wife, who speaks of it first (engine/domusIra.ts)
  return s;
}
function fire(s: GameState) {
  for (let k = 0; k < 200 && !s.pending.length; k++) witnessMonthly(s);
  expect(s.pending[0]?.eventId).toBe('witness_theirs');
  return s.pending.shift()!.ctx;
}
const ev = () => EVENTS.witness_theirs;
const edgeOf = (s: GameState) => s.player.trial?.edge ?? 0;

it('their witness appears before your trial, names what he will swear, and leaving him changes nothing', () => {
  const s = setup('defendant');
  const c = fire(s);
  expect(c.tid).toBe(s.player.trial!.id);
  expect(ev().valid!(s, c)).toBe(true);
  expect(ev().text(s, c)).toContain('accounts');
  const money = s.player.money;
  ev().options[4].effect(s, c);
  expect(edgeOf(s)).toBe(0);
  expect(s.player.money).toBe(money);
  // once the trial is over the scene has nothing to stand on
  delete s.player.trial;
  expect(ev().valid!(s, c)).toBe(false);
});

it('digging into his past costs the agents and moves the trial by the odds the hint shows', () => {
  const s = setup('defendant', 'ambitus');
  const c = fire(s);
  expect(ev().text(s, c)).toContain('divisor');
  expect(ev().options[0].hint!(s, c)).toContain(pct(breakOdds(s)));
  const money = s.player.money;
  ev().options[0].effect(s, c);
  expect(s.player.money).toBe(money - DIG_COST);
  expect([BREAK_WIN, BREAK_LOSE]).toContain(edgeOf(s));
  s.player.money = DIG_COST - 1;
  expect(ev().options[0].blocked!(s, c)).toBeTruthy();
});

it('the purse adds bribery exposure and either removes him or is shown to the jury', () => {
  for (let seed = 0; seed < 12; seed++) {
    const s = setup('defendant', 'vis');
    s.rng = seed * 7919;
    const c = fire(s);
    s.people[s.playerId].dignitas = 20;
    const cost = buyCost(s), money = s.player.money, risk = s.player.bribeRisk, dig = s.people[s.playerId].dignitas;
    expect(ev().options[1].hint!(s, c)).toContain(cost.toLocaleString());
    ev().options[1].effect(s, c);
    expect(s.player.money).toBe(money - cost);
    expect(s.player.bribeRisk).toBe(risk + BUY_EXPOSURE);
    if (edgeOf(s) === BUY_LOSE) expect(s.people[s.playerId].dignitas).toBe(dig - 3);
    else expect(edgeOf(s)).toBe(BUY_WIN);
  }
  const poor = setup('defendant');
  const c = fire(poor);
  poor.player.money = 100;
  expect(ev().options[1].blocked!(poor, c)).toBeTruthy();
});

it('men at his door: more clients, better odds; failure costs popularity', () => {
  const s = setup('defendant', 'maiestas');
  const c = fire(s);
  s.player.clients = 0;
  const low = scareOdds(s);
  s.player.clients = 200;
  expect(scareOdds(s)).toBeGreaterThan(low);
  s.player.popularity = 50;
  ev().options[2].effect(s, c);
  if (edgeOf(s) === SCARE_LOSE) expect(s.player.popularity).toBe(47);
  else { expect(edgeOf(s)).toBe(SCARE_WIN); expect(s.player.popularity).toBe(50); }
});

it('only a prosecutor may demand the slaves of the accused; Milo\'s way out closes once the state buys them', () => {
  const d = setup('defendant');
  const cd = fire(d);
  expect(ev().options[3].hidden!(d, cd)).toBe(true);
  expect(ev().options[3].blocked!(d, cd)).toBeTruthy();

  const s = setup('prosecutor');
  const c = fire(s);
  const y = s.year;
  s.year = -65; expect(ev().text(s, c)).toContain('Messana'); // Verres' delegation, 70 BC
  s.year = -130; expect(ev().text(s, c)).not.toContain('Verres');
  s.year = y;
  expect(ev().options[3].hidden!(s, c)).toBe(false);
  expect(ev().options[3].blocked!(s, c)).toBeNull();
  const o = slaveOdds(s);
  expect(o.frees + o.breaks + o.holds).toBeCloseTo(1);
  expect(ev().options[3].hint!(s, c)).toContain(pct(o.frees));
  ev().options[3].effect(s, c);
  expect([SLAVES_FREED, SLAVES_BREAK, SLAVES_HOLD]).toContain(edgeOf(s));

  s.year = 16;
  expect(slaveOdds(s).frees).toBe(0);
  expect(ev().options[3].hint!(s, c)).not.toContain('Milo');
});

it('a prosecutor meets an alibi witness on other charges; never without a trial, and not again within the cooldown', () => {
  const s = setup('prosecutor', 'ambitus');
  const c = fire(s);
  expect(ev().text(s, c)).toContain('villa');
  // the same trial does not bring a second witness scene
  for (let k = 0; k < 200; k++) witnessMonthly(s);
  expect(s.pending.length).toBe(0);
  s.stats.monthsPlayed += WITNESS_COOLDOWN;
  delete s.player.trial;
  for (let k = 0; k < 200; k++) witnessMonthly(s);
  expect(s.pending.length).toBe(0);
  // away from Rome nothing happens either
  const away = setup('defendant');
  away.player.inRome = false;
  for (let k = 0; k < 200; k++) witnessMonthly(away);
  expect(away.pending.length).toBe(0);
});

/** Buy their witness until he takes ship (the purse works), and return the state with his return armed. */
function bought(): { s: GameState; name: string; paid: number } {
  for (let seed = 0; seed < 40; seed++) {
    const s = setup('defendant', 'vis');
    s.rng = seed * 7919 + 1;
    const c = fire(s);
    const paid = buyCost(s);
    ev().options[1].effect(s, c);
    if (edgeOf(s) === BUY_WIN) return { s, name: String(c.witness), paid };
    // the purse shown to the jury: he will not be back for more
    expect(s.flags.witnessBackAt).toBeUndefined();
  }
  throw new Error('the purse never worked');
}
function returns(s: GameState) {
  delete s.player.trial; // he comes back whether or not you are in court
  s.stats.monthsPlayed = s.flags.witnessBackAt!;
  witnessMonthly(s);
  expect(s.pending[0]?.eventId).toBe('witness_returns');
  return s.pending.shift()!.ctx;
}
const back = () => EVENTS.witness_returns;

it('the witness you bought comes back in 1-4 years for half as much again, and the hint says so', () => {
  const { s, name, paid } = bought();
  expect(ev().options[1].hint!(s, {})).toContain('1–4 years');
  expect(s.sflags.witnessBought).toBe(name);
  expect(s.flags.witnessPaid).toBe(paid);
  const wait = s.flags.witnessBackAt! - s.stats.monthsPlayed;
  expect(wait).toBeGreaterThanOrEqual(RETURN_MIN);
  expect(wait).toBeLessThanOrEqual(RETURN_MAX);
  // not before his time
  s.stats.monthsPlayed += RETURN_MIN - 1;
  if (s.stats.monthsPlayed < s.flags.witnessBackAt!) { delete s.player.trial; witnessMonthly(s); expect(s.pending.length).toBe(0); }
  const c = returns(s);
  expect(c.witness).toBe(name);
  expect(back().title(s, c)).toContain(name);
  expect(back().text(s, c)).toContain(returnPrice(paid).toLocaleString());
  expect(s.flags.witnessBackAt).toBeUndefined();
  // paying him again costs the price the hint shows, and 30% of the time he will be back once more
  const price = returnPrice(paid);
  expect(back().options[0].hint!(s, c)).toContain(price.toLocaleString());
  expect(back().options[0].hint!(s, c)).toContain(`${Math.round(RETURN_AGAIN * 100)}%`);
  const money = s.player.money;
  back().options[0].effect(s, c);
  expect(s.player.money).toBe(money - price);
  if (s.flags.witnessBackAt !== undefined) expect(s.flags.witnessPaid).toBe(price);
  s.player.money = price - 1;
  expect(back().options[0].blocked!(s, c)).toBeTruthy();
});

it('refusing the witness risks exposure at the odds the hint shows; a great name makes it less likely', () => {
  const { s } = bought();
  const c = returns(s);
  s.people[s.playerId].dignitas = 0;
  const low = exposeOdds(s);
  s.people[s.playerId].dignitas = 60;
  expect(exposeOdds(s)).toBeLessThan(low);
  expect(back().options[1].hint!(s, c)).toContain(`${Math.round(exposeOdds(s) * 100)}%`);
  let exposedSeen = false, quietSeen = false;
  for (let seed = 0; seed < 40 && !(exposedSeen && quietSeen); seed++) {
    s.rng = seed * 104729 + 3; s.people[s.playerId].dignitas = 60;
    const risk = s.player.bribeRisk;
    back().options[1].effect(s, c);
    if (s.player.bribeRisk === risk + EXPOSE_RISK) { exposedSeen = true; expect(s.people[s.playerId].dignitas).toBe(60 - EXPOSE_DIG); }
    else { quietSeen = true; expect(s.player.bribeRisk).toBe(risk); expect(s.people[s.playerId].dignitas).toBe(60); }
  }
  expect(exposedSeen && quietSeen).toBe(true);
});

it('putting the witness on a ship costs the passage, and an intrigue check decides whether he talks anyway', () => {
  const { s } = bought();
  const c = returns(s);
  expect(back().options[2].hint!(s, c)).toContain(`${Math.round(leaveOdds(s) * 100)}%`);
  s.people[s.playerId].dignitas = 30;
  const money = s.player.money, risk = s.player.bribeRisk;
  back().options[2].effect(s, c);
  expect(s.player.money).toBe(money - LEAVE_COST);
  if (s.player.bribeRisk !== risk) { expect(s.player.bribeRisk).toBe(risk + EXPOSE_RISK); expect(s.people[s.playerId].dignitas).toBe(30 - EXPOSE_DIG); }
  expect(s.flags.witnessBackAt).toBeUndefined();
  s.player.money = LEAVE_COST - 1;
  expect(back().options[2].blocked!(s, c)).toBeTruthy();
});

it('an heir is not visited by the man his father bought', () => {
  const { s } = bought();
  const heir = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.gender === 'm')!;
  s.playerId = heir.id;
  s.player.inRome = true; delete s.player.trial; heir.exiled = false;
  s.stats.monthsPlayed = s.flags.witnessBackAt! + 1;
  witnessMonthly(s);
  expect(s.pending.length).toBe(0);
  expect(s.flags.witnessBackAt).toBeUndefined();
  expect(s.sflags.witnessBought).toBeUndefined();
});
