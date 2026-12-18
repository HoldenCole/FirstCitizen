import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { performAction } from '../src/engine/actions';
import { creditorsMonthly, lenders } from '../src/engine/creditors';
import { giveCommand } from '../src/engine/military';
import { absMonth } from '../src/engine/courts';
import { EVENTS } from '../src/engine/events';
import { makePerson } from '../src/engine/newgame';
import { playerDies } from '../src/engine/family';
import { isWard } from '../src/engine/childState';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

/** The head of the house dies, and his son of `sonAge` takes it over (under sixteen, as a ward). */
function sonInherits(s: GameState, sonAge: number): void {
  const pc = player(s);
  pc.birthYear = s.year - 60;
  const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - sonAge, nomen: pc.nomen, fatherId: pc.id });
  pc.childrenIds.push(son.id);
  playerDies(s, 'of a fever');
  s.pending = []; s.player.inRome = true;
}

it('a boy heir\'s creditors wait for the toga; a grown heir is dunned for his father\'s loan', () => {
  for (const [age, dunned] of [[9, false], [30, true]] as const) {
    const s = borrower();
    const l = lenders(s)[0];
    performAction(s, 'borrow', `${l.id}:50000`);
    s.player.debts![0].due = absMonth(s);
    sonInherits(s, age);
    expect(isWard(s)).toBe(!dunned);
    creditorsMonthly(s);
    const ev = s.pending.find((e) => e.eventId === 'debt_due');
    expect(!!ev).toBe(dunned);
    if (ev) expect(EVENTS.debt_due.text(s, ev.ctx)).toContain('with the tablets of the loan he made your father:');
  }
});

function borrower() {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Iulius', background: 'patrician', seed: 91, scenario: 'social' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 38; pc.senator = true; pc.dignitas = 100;
  s.pending = []; s.player.money = 1000; s.player.inRome = true;
  return s;
}

it('a loan from a great man falls due; it can be repaid in votes', () => {
  const s = borrower();
  const l = lenders(s)[0];
  expect(l).toBeTruthy();
  performAction(s, 'borrow', `${l.id}:50000`);
  expect(s.player.money).toBe(51_000);
  expect(s.player.debts![0].amount).toBe(68_000);
  s.player.debts![0].due = absMonth(s);
  creditorsMonthly(s);
  expect(s.pending[0]?.eventId).toBe('debt_due');
  resolveEvent(s, 1);
  expect(s.player.debts!.length).toBe(0);
  expect(s.flags[`rivalConsul_${l.id}`]).toBe(s.year);
});

it('a great creditor stops you at the gate; fleeing by night brings a suit on your return', () => {
  const s = borrower();
  const l = lenders(s)[0];
  s.player.debts = [{ personId: l.id, amount: 200_000, due: absMonth(s) + 30 }];
  giveCommand(s, 'praetor', 'sicilia');
  const ev = s.pending.find((e) => e.eventId === 'debt_gate');
  expect(ev).toBeTruthy();
  s.pending = [ev!];
  resolveEvent(s, 2);
  s.player.command = undefined; s.player.inRome = true; s.pending = [];
  creditorsMonthly(s);
  expect(s.player.trial?.charge).toBe('civil');
});
