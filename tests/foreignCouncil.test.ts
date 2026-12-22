import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { COUNCIL, foreignMonthly, leanOf } from '../src/engine/foreign';
import { foreignView } from '../src/engine/foreignState';
import { EVENTS, resolveEvent } from '../src/engine/events';
import type { GameState } from '../src/engine/types';

function senatorUnderTrajan(seed: number): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'trajan' });
  s.year = 100; // Trajan came home from the frontier in the autumn of 99
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 45; pc.senator = true;
  pc.offices.push({ office: 'praetor', year: s.year - 5 } as never);
  s.player.inRome = true;
  s.people[s.princepsId!].opinion = 30;
  return s;
}

/** Envoys until Caesar calls his council (each try a fresh month for the envoys' clock). */
function councilScene(s: GameState) {
  for (let i = 0; i < 2000 && !s.pending.some((p) => p.eventId === 'foreign_consilium'); i++) {
    s.pending = [];
    delete s.flags.fenvYear; s.flags.fenvAt = -1e6;
    foreignMonthly(s);
  }
  return s.pending.find((p) => p.eventId === 'foreign_consilium');
}

describe("Caesar's council", () => {
  it('calls a praetorian senator Caesar regards well, and tells him which way Caesar leans', () => {
    const s = senatorUnderTrajan(4);
    const pe = councilScene(s);
    expect(pe).toBeTruthy();
    expect(pe!.ctx.lean).toBe('war'); // Trajan
    const ev = EVENTS.foreign_consilium;
    expect(ev.valid!(s, pe!.ctx)).toBe(true);
    expect(ev.text(s, pe!.ctx)).toMatch(/Caesar wants a war/);
    expect(ev.options[1].hint!(s, pe!.ctx)).toMatch(new RegExp(`Caesar's opinion \\+${COUNCIL.agree} \\(he leans to war\\)`));
    expect(ev.options[0].hint!(s, pe!.ctx)).toMatch(new RegExp(`Caesar's opinion −${COUNCIL.agree} \\(he leans to war\\)`));
  });

  it('moves the court and Caesar as the hint says', () => {
    const s = senatorUnderTrajan(6);
    const pe = councilScene(s)!;
    const id = String(pe.ctx.power);
    const pr = s.people[s.princepsId!];
    const att = foreignView(s, id)!.attitude, op = pr.opinion;
    s.pending = [pe];
    resolveEvent(s, 1); // firmness, as Trajan wants
    expect(pr.opinion).toBe(op + COUNCIL.agree);
    expect(foreignView(s, id)!.attitude).toBe(Math.max(-100, att - COUNCIL.att));
  });

  it('does not call a man Caesar does not know, nor anyone before AD 14', () => {
    const s = senatorUnderTrajan(8);
    s.people[s.princepsId!].opinion = 0;
    expect(councilScene(s)).toBeUndefined();
    const r = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 9, scenario: 'catiline' });
    for (let i = 0; i < 300; i++) { r.pending = []; delete r.flags.fenvYear; r.flags.fenvAt = -1e6; foreignMonthly(r); }
    expect(r.pending.some((p) => p.eventId === 'foreign_consilium')).toBe(false);
  });

  it('reads the Caesars: Tiberius and Hadrian lean to peace, Claudius and Trajan to war', () => {
    const p = (hist: string, traits: string[] = []) => ({ hist, traits } as never);
    expect(leanOf(p('tiberius_c'))).toBe('peace');
    expect(leanOf(p('hadrian'))).toBe('peace');
    expect(leanOf(p('claudius_e'))).toBe('war');
    expect(leanOf(p('trajan_f'))).toBe('war');
    expect(leanOf(p('', ['brave']))).toBe('war');
    expect(leanOf(p('', ['calm']))).toBe('peace');
  });
});
