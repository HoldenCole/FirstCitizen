import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { resolveEvent } from '../src/engine/game';
import { CASES, courtDay, tenJudge } from '../src/engine/diesForensis';
import { stageAsk, stageEnd, stageView, digest } from '../src/engine/stage';
import type { GameState } from '../src/engine/types';

const life = (scenario: string, seed = 5): GameState => {
  const s = createNewGame({ seed, scenario, background: 'nobilis', praenomen: 'Marcus', nomen: 'Licinius' } as never);
  s.pending = []; s.player.money = 5000; s.flags.tiroTasks = 1;
  const man = Object.values(s.people).find((p) => p.alive && p.senator && p.id !== s.playerId)!;
  expect(courtDay(s, man)).toBe(true);
  return s;
};

describe('a day in court behind the great man (R580)', () => {
  it('is the first errand only, and once', () => {
    const s = life('gracchi'), man = s.people[String(s.pending[0].ctx.pid)];
    expect(courtDay(s, man)).toBe(false);
    delete s.flags.dayCourt; s.flags.tiroTasks = 2;
    expect(courtDay(s, man)).toBe(false);
  });
  for (const sc of ['gracchi', 'catiline', 'trajan']) it(`plays to its end on the stage in ${sc}, whatever is answered`, () => {
    const ends = new Set<number>();
    for (let seed = 1; seed <= 24; seed++) {
      const s = life(sc, seed);
      for (const id of ['day_court', 'day_court_claim', 'day_court_urn']) {
        const pe = s.pending[0], ev = EVENTS[pe.eventId];
        expect(pe.eventId).toBe(id);
        expect(stageAsk(s, pe)?.kind).toBe('trial');
        const v = stageView(s, pe)!, was = digest(s);
        expect(v.unit).toBe(tenJudge(s.year) ? 'votes' : 'mind');
        if (tenJudge(s.year)) expect(v.groups[0].n).toBe(10);
        if (id === 'day_court_urn') {
          ends.add(Number(pe.ctx.won));
          if (tenJudge(s.year)) expect(v.groups[0].yours).toBe(Number(pe.ctx.n));
          expect(Number(pe.ctx.n) > 5).toBe(!!Number(pe.ctx.won));
          expect(stageEnd(s, v, pe, was).won).toBe(Number(pe.ctx.won) ? 'won' : 'lost');
        }
        const text = ev.text(s, pe.ctx) + (typeof ev.title === 'function' ? ev.title(s, pe.ctx) : ev.title);
        expect(text).not.toMatch(/undefined|NaN|\bWHO\b|\bCLAIM\b/);
        const open = ev.options.map((o, i) => [o, i] as const).filter(([o]) => !o.hidden?.(s, pe.ctx));
        for (const [o] of open) expect(`${o.labelFn?.(s, pe.ctx) ?? o.label}${o.hint!(s, pe.ctx)}`).not.toMatch(/undefined|NaN|\bWHO\b|\bCLAIM\b/);
        resolveEvent(s, open[seed % open.length][1]);
      }
      const back = s.player.echoes!.find((e) => e.ev === 'day_court_after')!;
      expect(back.at - s.stats.monthsPlayed).toBeGreaterThanOrEqual(10);
      expect(back.at - s.stats.monthsPlayed).toBeLessThan(20);
    }
    expect(ends.size).toBe(2);
  });
  it('has a last word for each way it can end', () => {
    const s = life('gracchi');
    for (let k = 0; k < CASES.length; k++) for (const how of ['free', 'bought', 'lost']) {
      const ev = EVENTS.day_court_after, c = { k, how, pid: String(s.pending[0].ctx.pid) };
      expect(ev.text(s, c)).toContain(CASES[k].she);
      expect(ev.options.filter((o) => !o.hidden?.(s, c)).length).toBe(2);
    }
  });
});
