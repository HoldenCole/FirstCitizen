import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import type { GameState, Person } from '../src/engine/types';
import { booksTerms, chestTerms, quaestorPaterMonthly, DESERT_EDGE, DESERT_DIGNITAS, OLD_TERMS } from '../src/engine/quaestorPater';

function setup(seed: number): { s: GameState; g: Person } {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario: 'social' });
  s.pending = [];
  const g = Object.values(s.people).find((p) => p.alive && !p.exiled && p.gender === 'm' && p.senator && p.id !== s.playerId && p.familyId !== s.playerFamilyId)!;
  s.people[s.playerId].birthYear = s.year - 31; // a quaestor's age
  s.player.staffPost = { governorId: g.id, province: 'sicilia', role: 'quaestor', untilYear: s.year };
  s.player.inRome = false;
  return { s, g };
}
const drive = (s: GameState, id: string, n = 3000) => { for (let k = 0; k < n && !s.pending.length; k++) { quaestorPaterMonthly(s); if (!s.pending.length) s.month = (s.month + 1) % 12; } return s.pending[0]?.eventId === id; };

it('the governor\'s books: falsified, they come out at the term\'s end as a charge of extortion', () => {
  const { s, g } = setup(370);
  expect(drive(s, 'qp_books')).toBe(true);
  const c = s.pending[0].ctx;
  expect(c.gid).toBe(g.id);
  const t = booksTerms(s);
  const money = s.player.money; const op = g.opinion;
  EVENTS.qp_books.options[1].effect(s, c);
  expect(s.player.money).toBe(money + t.falseMoney);
  expect(g.opinion).toBe(Math.min(100, op + t.falseOpinion));
  expect(s.flags.qpFalse).toBe(1);
  // the term ends; force the exposure the hint's odds allow
  s.pending = []; delete s.player.staffPost; s.player.inRome = true; delete s.player.trial;
  s.flags.qpExposeEnd = 100;
  quaestorPaterMonthly(s);
  const trial = (x: GameState) => x.player.trial; // read afresh: the hook has scheduled it
  expect(trial(s)?.charge).toBe('repetundae');
  expect(trial(s)?.defendantId).toBe(s.playerId);
  expect(s.flags.qpFalse).toBe(3);
});

it('an honest term: years on the old governor asks you to speak for him', () => {
  const { s, g } = setup(371);
  expect(drive(s, 'qp_books')).toBe(true);
  const d0 = s.people[s.playerId].dignitas;
  EVENTS.qp_books.options[0].effect(s, s.pending[0].ctx);
  expect(s.people[s.playerId].dignitas).toBe(d0 + booksTerms(s).honestDignitas);
  expect(s.sflags.qpHonestGov).toBe(g.id);
  s.pending = []; delete s.player.staffPost; s.player.inRome = true; s.player.command = undefined;
  quaestorPaterMonthly(s); // the term is over: the bond is remembered from this year
  expect(s.flags.qpHonestYear).toBe(s.year);
  s.year += 4;
  expect(drive(s, 'qp_old_governor')).toBe(true);
  const rel = s.families[g.familyId].relation;
  EVENTS.qp_old_governor.options[0].effect(s, s.pending[0].ctx);
  expect(s.families[g.familyId].relation).toBe(Math.min(100, rel + OLD_TERMS.speakRelation));
});

it('in a civil war the quaestor may desert with the war chest, and prosecuting the governor later reads as impiety', () => {
  const { s, g } = setup(372);
  s.era = 'civil_war';
  s.flags.qpTerm = s.player.staffPost!.untilYear; s.flags.qpBooks = 2; // the books have had their scenes this term
  expect(drive(s, 'qp_chest')).toBe(true);
  const c = s.pending[0].ctx;
  const t = chestTerms(s);
  const money = s.player.money;
  EVENTS.qp_chest.options[1].effect(s, c);
  expect(s.player.money).toBe(money + t.desertMoney);
  expect(s.player.staffPost).toBeUndefined();
  expect(s.sflags.qpDesertGov).toBe(g.id);
  // years later he prosecutes his old governor
  s.pending = []; s.year += 6;
  s.player.trial = { id: 't_x', charge: 'repetundae', prosecutorId: s.playerId, defendantId: g.id, month: s.month, year: s.year, playerRole: 'prosecutor', strength: 50, prepared: 0 };
  const d0 = s.people[s.playerId].dignitas;
  quaestorPaterMonthly(s);
  expect(s.player.trial.edge).toBeCloseTo(-DESERT_EDGE);
  expect(s.people[s.playerId].dignitas).toBe(Math.max(0, d0 - DESERT_DIGNITAS));
  expect(s.log.some((l) => l.text.includes('impiety'))).toBe(true);
  quaestorPaterMonthly(s); // once a trial
  expect(s.player.trial.edge).toBeCloseTo(-DESERT_EDGE);
});

it('under the emperors the books come once a term and there is no war chest; after AD 284, nothing', () => {
  const { s } = setup(373);
  s.year = 60; s.era = 'principate';
  s.player.staffPost!.untilYear = s.year;
  let books = 0;
  for (let k = 0; k < 400; k++) { quaestorPaterMonthly(s); if (s.pending.length) { expect(s.pending[0].eventId).toBe('qp_books'); books++; s.pending = []; } s.month = (s.month + 1) % 12; }
  expect(books).toBe(1);
  const t = setup(374).s;
  t.year = 300; t.era = 'principate'; t.player.staffPost!.untilYear = t.year;
  for (let k = 0; k < 400; k++) quaestorPaterMonthly(t);
  expect(t.pending.length).toBe(0);
});
