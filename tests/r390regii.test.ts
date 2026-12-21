import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/regii';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { DEBTS, KEEP_COST, REGII, REMEMBER, regiiMonthly } from '../src/engine/regii';
import { foreignView, rulerNow } from '../src/engine/foreignState';
import { POWER_DEFS } from '../src/data/powers';
import type { GameState } from '../src/engine/types';

const senator = (seed: number, year: number): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Aemilius', background: 'nobilis', seed, scenario: 'hannibal' });
  s.pending = [];
  s.year = year;
  const pc = s.people[s.playerId];
  pc.senator = true;
  pc.offices.push({ office: 'praetor', year: year - 3 } as never);
  s.player.inRome = true; s.player.command = undefined; s.player.money = 100_000;
  return s;
};
const run = (s: GameState, until: (s: GameState) => boolean, n = 3000) => { for (let i = 0; i < n && !until(s); i++) { s.stats.monthsPlayed++; regiiMonthly(s); } };

describe('R390: kings’ sons raised in Roman houses', () => {
  it('every prince reigns in the powers list after the year he leaves Rome, under the name he is given here', () => {
    for (const d of REGII.filter((x) => !x.never)) {
      const p = POWER_DEFS[d.power];
      const r = p.rulers.find((x) => x.name === d.ruler);
      expect(r, d.id).toBeTruthy();
      expect(r!.from, d.id).toBeGreaterThanOrEqual(d.to);
      expect(d.from).toBeLessThan(d.to);
    }
    // R484: a prince who never reigned (Demetrius of Macedon) is in no ruler list, and his end comes after he went home
    for (const d of REGII.filter((x) => x.never)) {
      expect(POWER_DEFS[d.power].rulers.some((x) => x.name === d.ruler), d.id).toBe(false);
      expect(d.end!.year, d.id).toBeGreaterThan(d.to);
      expect(d.from).toBeLessThan(d.to);
    }
  });

  it('Demetrius is lodged with a praetorian senator in Rome, and when he flees with your help and reigns, his court remembers', () => {
    const s = senator(4, -176);
    run(s, (t) => t.pending.length > 0);
    expect(s.pending[0]?.eventId).toBe('regius_arrives');
    expect(s.pending[0].ctx.id).toBe('demetrius');
    const arrive = s.pending.shift()!;
    expect(EVENTS.regius_arrives.options[0].hint!(s, arrive.ctx)).toContain(`+${REMEMBER.regard}`);
    EVENTS.regius_arrives.options[0].effect(s, arrive.ctx);
    expect(s.player.money).toBe(100_000 - KEEP_COST);
    expect(s.sflags.regius).toBe('demetrius');
    // his years in your house
    for (let y = 0; y < 3; y++) { s.year++; run(s, (t) => t.pending.length > 0, 60); if (s.pending.length) { const p = s.pending.shift()!; EVENTS[p.eventId].options[0].effect(s, p.ctx); } }
    s.year = -162;
    run(s, (t) => t.pending.length > 0, 5);
    expect(s.pending[0]?.eventId).toBe('regius_plot');
    const plot = s.pending.shift()!;
    expect(EVENTS.regius_plot.text(s, plot.ctx)).toContain('Polybius');
    EVENTS.regius_plot.options[0].effect(s, plot.ctx);
    expect(s.sflags.regius).toBeUndefined();
    expect(s.sflags.regiusGone).toBe('demetrius');
    expect(rulerNow(s, 'seleucids')).toBe('Demetrius I');
    const y0 = foreignView(s, 'seleucids')?.you ?? 0;
    const a0 = foreignView(s, 'seleucids')!.attitude;
    delete s.foreign?.seleucids?.friend;
    regiiMonthly(s);
    expect(s.sflags.regiusGone).toBeUndefined();
    expect(foreignView(s, 'seleucids')?.you).toBe(Math.min(100, y0 + REMEMBER.regard));
    expect(foreignView(s, 'seleucids')?.attitude).toBe(Math.min(100, a0 + REMEMBER.attitude));
    expect(foreignView(s, 'seleucids')?.friend).toBe('King Demetrius I');
    expect(s.log.at(-1)?.text).toContain('remembers it');
  });

  it('a prince betrayed to the Senate still goes, and his court remembers that too', () => {
    const s = senator(5, -164);
    s.sflags.regius = 'demetrius'; s.flags.regiusFrom = -170; s.flags.regiusBond = 0; s.flags.regiusStage = 2;
    s.year = -162;
    regiiMonthly(s);
    const p = s.pending.shift()!;
    EVENTS.regius_plot.options[1].effect(s, p.ctx);
    expect(s.flags.regiusBond).toBe(-3);
    const y0 = foreignView(s, 'seleucids')?.you ?? 0;
    regiiMonthly(s);
    expect(foreignView(s, 'seleucids')?.you).toBe(Math.max(-100, y0 + REMEMBER.badRegard));
  });

  it('Agrippa’s debts; and no prince comes to a man who is no senator of rank', () => {
    const s = senator(6, 10);
    s.sflags.regius = 'agrippa'; s.flags.regiusFrom = 5; s.flags.regiusBond = 0;
    const ctx = { id: 'agrippa' };
    expect(EVENTS.regius_debts.options[0].hint!(s, ctx)).toContain('8,000');
    EVENTS.regius_debts.options[0].effect(s, ctx);
    expect(s.player.money).toBe(100_000 - DEBTS);
    expect(s.flags.regiusBond).toBe(2);
    const t = senator(7, -176);
    t.people[t.playerId].offices = [];
    t.people[t.playerId].senator = false;
    run(t, (x) => x.pending.length > 0, 600);
    expect(t.pending.length).toBe(0);
  });
});
