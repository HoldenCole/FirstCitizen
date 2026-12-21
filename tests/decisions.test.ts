import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { DECISIONS, MOVED_ACTIONS, decisionVisible, decisionsMonthly, gateFails, otherLives, decisionBlocked, decisionReqs, takeDecision, visibleDecisions } from '../src/engine/decisions';
import { eligibility, candidateScore } from '../src/engine/elections';
import { currentHeir, playerDies } from '../src/engine/family';
import { moreDecisionsMonthly } from '../src/engine/decisionsMore';
import { createNewGame as cng } from '../src/engine/newgame';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const game = (scenario = 'gracchi', background = 'nobilis') => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: background as never, seed: 11, scenario });
function clear(s: GameState): void { for (let i = 0; i < 10 && s.pending.length; i++) { const n = s.pending.length; resolveEvent(s, 0); if (s.pending.length === n) s.pending.shift(); } }
const D = (id: string) => DECISIONS.find((d) => d.id === id)!;
function makeSon(s: GameState, age: number) {
  const pc = player(s);
  const id = `son${age}`;
  s.people[id] = { ...pc, id, praenomen: 'Lucius', birthYear: s.year - age, childrenIds: [], offices: [], spouseId: undefined, fatherId: pc.id, currentOffice: undefined, senator: false, opinion: 50 };
  pc.childrenIds.push(id);
  return s.people[id];
}

describe('decisions', () => {
  it('every decision has a name, a group and a description, and none breaks when listed', () => {
    for (const d of DECISIONS) { expect(d.name).toBeTruthy(); expect(d.desc).toBeTruthy(); expect(['major', 'personal', 'regular']).toContain(d.group); }
    for (const sc of ['hannibal', 'gracchi', 'catiline', 'trajan', 'diocletian']) {
      const s = game(sc); clear(s);
      for (const d of visibleDecisions(s)) decisionReqs(s, d);
    }
    expect(MOVED_ACTIONS.has('cross_rubicon')).toBe(true);
  });

  it('a decision costs no action, and its cooldown holds', () => {
    const s = game(); clear(s);
    while (s.month !== 1) { s.month = (s.month + 1) % 12; }
    const before = s.player.actionsLeft;
    expect(decisionBlocked(s, D('parentalia'))).toBeNull();
    takeDecision(s, 'parentalia');
    expect(s.player.actionsLeft).toBe(before);
    expect(decisionBlocked(s, D('parentalia'))).toMatch(/Again in/);
  });

  it('an earned name needs a deed, and comes once in a life', () => {
    const s = game(); clear(s);
    const pc = player(s);
    s.year += 12; // aged 28
    expect(decisionBlocked(s, D('agnomen'))).toMatch(/deed/);
    s.player.triumphs = 2; s.flags[`triumphs_${s.playerId}`] = 2; pc.dignitas = 450;
    expect(decisionBlocked(s, D('agnomen'))).toBeNull();
    takeDecision(s, 'agnomen', 'Magnus');
    expect(pc.cognomen).toMatch(/Magnus$/);
    expect(decisionBlocked(s, D('agnomen'))).toMatch(/Once in a lifetime/);
  });

  it('a will is carried out at death', () => {
    const s = game(); clear(s);
    s.year += 4;
    makeSon(s, 20);
    s.player.money = 100_000;
    expect(takeDecision(s, 'make_will', 'people')).toMatch(/Roman people/);
    const popBefore = s.player.popularity;
    playerDies(s, 'of old age');
    expect(s.player.popularity).toBeGreaterThanOrEqual(Math.round(popBefore * 0.5 + 5) + 15 - 1);
    expect(s.player.money).toBeLessThan(80_000);
    expect(s.flags.will_people).toBeUndefined();
  });

  it('a patrician who goes over to the plebs may be tribune', () => {
    const s = game('gracchi', 'patrician'); clear(s);
    s.year += 14;
    expect(eligibility(s, player(s), 'tribune_plebs').reasons.join(' ')).toMatch(/Patricians/);
    expect(decisionVisible(s, D('transitio'))).toBe(true);
    s.player.influence = 30;
    takeDecision(s, 'transitio');
    expect(s.player.influence).toBe(15);
    expect(eligibility(s, player(s), 'tribune_plebs').reasons.join(' ')).not.toMatch(/Patricians/);
  });

  it('an emancipated son no longer inherits', () => {
    const s = game(); clear(s);
    const son = makeSon(s, 18);
    // a younger son still in his power, so the house has an heir by law once the elder is free (with no one else left,
    // only a will names the emancipated son: willHeir); the seed's own brothers come and go as the world is drawn
    const younger = makeSon(s, 16);
    expect(currentHeir(s)?.id).toBe(son.id);
    takeDecision(s, 'emancipate', son.id);
    expect(currentHeir(s)?.id).not.toBe(son.id);
    expect(currentHeir(s)?.id).toBe(younger.id);
  });

  it('the pact of three needs two friendly consulars, and wins votes', () => {
    const s = game('catiline'); clear(s);
    const pc = player(s);
    pc.offices.push({ office: 'praetor', year: s.year - 2 }); pc.senator = true; pc.dignitas = 300; s.player.influence = 50;
    const consulars = Object.values(s.people).filter((p) => p.alive && p.familyId !== s.playerFamilyId && p.offices.some((o) => o.office === 'consul'));
    for (const p of consulars) p.opinion = -20;
    expect(decisionBlocked(s, D('triumvirate'))).toMatch(/consulars/);
    for (const p of consulars.slice(0, 2)) p.opinion = 40;
    if (decisionBlocked(s, D('triumvirate'))) console.log(decisionReqs(s, D('triumvirate')));
    expect(decisionBlocked(s, D('triumvirate'))).toBeNull();
    const before = candidateScore(s, pc, 'consul').parts.reduce((a, [, v]) => a + v, 0);
    takeDecision(s, 'triumvirate');
    const after = candidateScore(s, pc, 'consul').parts.reduce((a, [, v]) => a + v, 0);
    expect(after - before).toBe(8);
    expect(s.player.influence).toBe(10);
  });

  it('a Princeps can restore the Republic, and the Republic goes on', () => {
    const s = game('trajan'); clear(s);
    const pc = player(s);
    s.princepsId = pc.id; pc.offices.push({ office: 'princeps', year: s.year - 6 }); pc.currentOffice = 'princeps';
    s.year += 30; // aged 46
    s.world.stability = 60;
    expect(decisionVisible(s, D('restore_republic'))).toBe(true);
    expect(decisionBlocked(s, D('restore_republic'))).toBeNull();
    takeDecision(s, 'restore_republic');
    expect(s.era).toBe('republic');
    expect(s.princepsId).toBeUndefined();
    for (let m = 0; m < 30 && !s.gameOver; m++) { clear(s); endMonth(s); }
    expect(s.magistrates.consul?.length).toBeGreaterThan(0);
  });

  it('major decisions show their requirements before they open', () => {
    const s = game('trajan'); clear(s);
    const pc = player(s);
    s.princepsId = pc.id; pc.offices.push({ office: 'princeps', year: s.year }); pc.currentOffice = 'princeps';
    for (const id of ['pater_patriae', 'new_capital', 'divide_empire', 'divine_life']) { // (the dictatorship for life closes in 44 BC: tests/qa25history.test.ts)
      expect(decisionVisible(s, D(id))).toBe(true);
      expect(decisionReqs(s, D(id)).some((r) => !r.ok)).toBe(true);
    }
  });

  it('a Roman death passes the estate to the heir', () => {
    const s = game('trajan'); clear(s);
    const son = makeSon(s, 20);
    s.player.trial = { id: 't1', charge: 'maiestas', prosecutorId: son.id, defendantId: s.playerId, month: s.month, year: s.year, playerRole: 'defendant', strength: 60, prepared: 0 };
    expect(decisionVisible(s, D('roman_death'))).toBe(true);
    takeDecision(s, 'roman_death');
    expect(s.playerId).toBe(son.id);
    expect(s.gameOver).toBeUndefined();
  });

  it('who you are decides which decisions you see', () => {
    const ids = (s: GameState) => visibleDecisions(s).map((d) => d.id);
    const soldier = cng({ praenomen: 'Gaius', nomen: 'Vibius', background: 'miles', seed: 5, scenario: 'gracchi' }); clear(soldier);
    const civ = game(); clear(civ);
    expect(ids(soldier)).toContain('burial_club');
    expect(ids(civ)).not.toContain('burial_club');
    expect(ids(soldier)).not.toContain('cross_rubicon');
    expect(otherLives(civ).map((d) => d.id)).toContain('burial_club');
    expect(gateFails(civ, DECISIONS.find((d) => d.id === 'burial_club')!.gate).join(' ')).toMatch(/soldiers/i);
    const xian = cng({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 5, scenario: 'diocletian', faith: 'christian' }); clear(xian);
    const pagan = cng({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 5, scenario: 'diocletian', faith: 'pagan' }); clear(pagan);
    expect(ids(xian)).toContain('give_to_poor');
    expect(ids(pagan)).not.toContain('give_to_poor');
    expect(ids(pagan)).toContain('delphi');
    expect(ids(xian)).not.toContain('delphi');
    expect(ids(xian)).toContain('house_church'); // persecution: the Church is not yet favoured
    const pat = game('gracchi', 'patrician'); clear(pat);
    expect(ids(pat)).toContain('transitio');
    expect(ids(civ)).not.toContain('transitio');
    for (const sc of ['hannibal', 'nero', 'decius', 'constantine']) { const s = game(sc); clear(s); for (const d of otherLives(s)) gateFails(s, d.gate); }
  });

  it('a King of the Sacred Rites, or a man in retirement, stands for nothing', () => {
    const s = game('gracchi', 'patrician'); clear(s);
    s.year += 30;
    expect(decisionVisible(s, D('rex_sacrorum'))).toBe(true);
    takeDecision(s, 'rex_sacrorum');
    expect(eligibility(s, player(s), 'quaestor').reasons.join(' ')).toMatch(/Sacred Rites/);
    const r = game(); clear(r);
    r.year += 45; player(r).senator = true;
    takeDecision(r, 'otium');
    expect(eligibility(r, player(r), 'quaestor').reasons.join(' ')).toMatch(/withdrawn/);
    takeDecision(r, 'return_negotium');
    expect(eligibility(r, player(r), 'quaestor').reasons.join(' ')).not.toMatch(/withdrawn/);
  });

  it('a knight\'s shares pay out in a year; a soldier\'s savings on discharge', () => {
    const s = game('gracchi', 'novus'); clear(s);
    s.flags.equestrian = 1; s.player.money = 30_000;
    expect(decisionVisible(s, D('publicani'))).toBe(true);
    takeDecision(s, 'publicani', '20000');
    expect(s.player.money).toBe(10_000);
    s.year += 1; moreDecisionsMonthly(s);
    expect([20_000, 42_000]).toContain(s.player.money);
    const sol = cng({ praenomen: 'Gaius', nomen: 'Vibius', background: 'miles', seed: 5, scenario: 'gracchi' }); clear(sol);
    sol.player.money = 1000;
    takeDecision(sol, 'signa_savings');
    expect(sol.player.money).toBe(500);
    sol.player.soldier = undefined; moreDecisionsMonthly(sol);
    expect(sol.player.money).toBe(1100);
  });

  it('review fixes: a dead man\'s pact and godhood die with him; pagans earn no Church standing; small doles still move', () => {
    const s = game('catiline'); clear(s);
    makeSon(s, 20);
    s.flags.pactUntil = s.year * 12 + s.month + 40; s.sflags.pactWith = 'x,y'; s.flags.divineLife = 1;
    playerDies(s, 'of a fever');
    expect(s.flags.pactUntil).toBeUndefined();
    expect(s.flags.divineLife).toBeUndefined();
    const pg = cng({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 5, scenario: 'diocletian', faith: 'pagan' }); clear(pg);
    expect(decisionVisible(pg, D('hide_bishop'))).toBe(true);
    for (let i = 0; i < 6; i++) { pg.player.decisions = {}; takeDecision(pg, 'hide_bishop'); }
    expect(pg.flags.churchMerit ?? 0).toBe(0);
    const d = game(); clear(d);
    d.player.clients = 10; d.sflags.sportula = 'lavish'; d.player.money = 50_000;
    for (let m = 0; m < 12; m++) decisionsMonthly(d);
    expect(d.player.clients).toBeGreaterThanOrEqual(12);
    expect(d.player.clients).toBeLessThanOrEqual(13);
    // a man in retirement who has lost his seat can still come back
    d.flags.otium = 1; player(d).senator = false;
    expect(decisionVisible(d, D('return_negotium'))).toBe(true);
  });
});
