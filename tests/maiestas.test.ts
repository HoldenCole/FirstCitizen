import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { scheduleTrial } from '../src/engine/courts';
import { reigningPrinceps } from '../src/engine/court';
import {
  maiestasMonthly, temperOf, CAESAR, HOUSE_GRUDGE, ECHO_STRENGTH, OWN_EDGE, OWN_DIGNITAS, EXILE_YEARS, WON_DIGNITAS, LOST_DIGNITAS, walkedOut,
} from '../src/engine/maiestas';
import type { GameState } from '../src/engine/types';

const game = (scenario: string, seed: number): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario });
  s.pending = []; s.player.inRome = true; s.people[s.playerId].senator = true; s.people[s.playerId].currentOffice = undefined;
  s.electedNext = {}; s.player.trial = undefined;
  return s;
};
const drive = (s: GameState, id: string, n = 20000) => {
  for (let k = 0; k < n && !s.pending.length; k++) { maiestasMonthly(s); if (!s.pending.length) s.stats.monthsPlayed++; }
  expect(s.pending[0]?.eventId).toBe(id);
  return s.pending[0].ctx;
};

it('the Senate tries a man for treason under Nero; a vote for death kills him and makes his house your enemy', () => {
  const s = game('nero', 11);
  const pr = reigningPrinceps(s)!;
  expect(temperOf(pr)).toBe('harsh');
  const c = drive(s, 'maiestas_sententia');
  const a = s.people[String(c.aid)];
  expect(a.familyId).not.toBe(s.playerFamilyId);
  const rel = s.families[a.familyId].relation, op = pr.opinion;
  // every option states numbers
  for (const o of EVENTS.maiestas_sententia.options) expect(o.hint!(s, c)).toMatch(/\d/);
  resolveEvent(s, 0);
  expect(a.alive).toBe(false);
  expect(s.families[a.familyId].relation).toBe(Math.max(-100, rel + HOUSE_GRUDGE));
  expect(pr.opinion).toBe(Math.min(100, op + CAESAR.harsh.death));
  // the cooldown holds
  for (let k = 0; k < 40; k++) { maiestasMonthly(s); s.stats.monthsPlayed++; }
  expect(s.pending.length).toBe(0);
});

it('a motion for exile either saves the man (exiled, dignitas up) or fails (he dies), as the hint says', () => {
  for (const seed of [3, 4, 5, 6]) {
    const s = game('nero', seed);
    const pr = reigningPrinceps(s)!;
    const c = drive(s, 'maiestas_sententia');
    const a = s.people[String(c.aid)];
    const dig = s.people[s.playerId].dignitas, op = pr.opinion;
    resolveEvent(s, 1);
    if (a.alive) {
      expect(a.exiled).toBe(true);
      expect(a.exiledUntil).toBe(s.year + EXILE_YEARS);
      expect(s.people[s.playerId].dignitas).toBe(dig + WON_DIGNITAS);
      expect(pr.opinion).toBe(Math.max(-100, op + CAESAR.harsh.exileWon));
      expect(s.player.bonds?.some((b) => b.pid === a.id && b.kind === 'beneficium')).toBe(true);
    } else {
      expect(s.people[s.playerId].dignitas).toBe(dig + LOST_DIGNITAS);
      expect(pr.opinion).toBe(Math.max(-100, op + CAESAR.harsh.exileLost));
    }
  }
});

it('the walkout is recorded; when Caesar turns, an informer charges you with it, and a later treason trial cites it', () => {
  const s = game('nero', 21);
  const pr = reigningPrinceps(s)!;
  const c = drive(s, 'maiestas_sententia');
  const op = pr.opinion;
  resolveEvent(s, 2);
  expect(s.people[String(c.aid)].alive).toBe(false);
  expect(pr.opinion).toBe(Math.max(-100, op + CAESAR.harsh.walkout));
  expect(walkedOut(s)).toBe(true);
  expect(s.sflags.maiestasWalkoutOn).toBe(pr.id);

  // years later, Caesar has turned: the walkout becomes the charge
  s.year += 4; pr.opinion = -60; s.pending = [];
  s.flags.maiestasAt = s.stats.monthsPlayed + 1e6; // no fresh trial in the House meanwhile
  const e = drive(s, 'maiestas_echo');
  expect(EVENTS.maiestas_echo.text(s, e)).toContain(String(s.sflags.maiestasWalkoutOf));
  resolveEvent(s, 0);
  expect(s.player.trial?.charge).toBe('maiestas');
  expect(s.player.trial?.strength).toBe(ECHO_STRENGTH);
  expect(s.sflags.maiestasCited).toBe(s.player.trial?.id);
  maiestasMonthly(s);
  expect(s.pending.length).toBe(0); // already the heart of this charge: not cited twice

  // a treason charge from another path (courts.ts): the accuser reads the walkout back, ahead of the trial day
  const acc = s.people[s.player.trial!.prosecutorId];
  s.player.trial = undefined;
  scheduleTrial(s, { charge: 'maiestas', prosecutorId: acc.id, defendantId: s.playerId, playerRole: 'defendant', strength: 50 });
  s.pending.push({ eventId: 'trial_day', ctx: { charge: 'maiestas' } });
  maiestasMonthly(s);
  expect(s.pending[0].eventId).toBe('maiestas_cited');
  const dig = s.people[s.playerId].dignitas;
  resolveEvent(s, 0);
  const trial = () => s.player.trial; // read afresh: the event changed it
  expect(trial()?.edge).toBeCloseTo(OWN_EDGE);
  expect(s.people[s.playerId].dignitas).toBe(dig + OWN_DIGNITAS);
  s.pending = [];
  maiestasMonthly(s);
  expect(s.pending.length).toBe(0); // once per trial

  // the heir did not walk out
  s.playerId = 'p_heir';
  expect(walkedOut(s)).toBe(false);
});

it('under a mild Caesar (Trajan) the sentence is commuted to exile, and he dislikes a vote for death', () => {
  const s = game('trajan', 8);
  s.year = 100; // he was with the legions until the autumn of 99, and he presides here
  const pr = reigningPrinceps(s)!;
  expect(temperOf(pr)).toBe('mild');
  const c = drive(s, 'maiestas_sententia');
  const a = s.people[String(c.aid)];
  const op = pr.opinion;
  resolveEvent(s, 0);
  expect(a.alive).toBe(true);
  expect(a.exiled).toBe(true);
  expect(pr.opinion).toBe(Math.max(-100, op + CAESAR.mild.death));
});

it('never in the Republic, never out of the Senate, never when the player is Caesar', () => {
  const r = game('social', 2);
  for (let k = 0; k < 3000; k++) { maiestasMonthly(r); r.stats.monthsPlayed++; }
  expect(r.pending.length).toBe(0);
  const n = game('nero', 2);
  n.people[n.playerId].senator = false;
  for (let k = 0; k < 3000; k++) { maiestasMonthly(n); n.stats.monthsPlayed++; }
  expect(n.pending.length).toBe(0);
  const p = game('nero', 2);
  p.princepsId = p.playerId;
  for (let k = 0; k < 3000; k++) { maiestasMonthly(p); p.stats.monthsPlayed++; }
  expect(p.pending.length).toBe(0);
});
