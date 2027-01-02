// R704: time that is asked to pass, passes. A story of the house or a letter waits until he looks up; three at the most, and
// what comes after them the house settles. A war, a trial, a death or a door that opens still stops the clock.
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { canWait, passBlocked, passTime } from '../src/engine/passtime';

describe('R704: passing the time', () => {
  it('lets small stories wait, and what stops the clock is worth it', () => {
    let presses = 0, months = 0;
    // twelve lives of each (R904). Over fifty-two lives the game stands at 3.2 to 3.3 before and after R904, so 3.3 over six lives was a matter of luck.
    // six lives of each and not one: seed 3 alone, the worst of twenty-four, stood at 3.1, and any new scene threw it (R798)
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) for (const [scenario, background] of [['gracchi', 'nobilis'], ['trajan', 'novus']] as const) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background, seed, scenario });
      while (s.pending.length) resolveEvent(s, 0);
      for (let p = 0; p < 14 && !s.gameOver && !passBlocked(s); p++) {
        const r = passTime(s, 24); presses++; months += r.months;
        const waiting = s.pending.filter((e) => canWait(e.eventId));
        expect(waiting.length).toBeLessThan(8);
        expect(new Set(s.pending.map((e) => e.eventId)).size).toBe(s.pending.length);
        if (r.months < 24 && r.stoppedBy && canWait(r.stoppedBy)) expect(s.pending.length > 0 || r.opened !== undefined).toBe(true);
        for (let g = 0; g < 40 && s.pending.length; g++) {
          const pe = s.pending[0], i = EVENTS[pe.eventId].options.findIndex((o) => !o.blocked?.(s, pe.ctx)), n = s.pending.length;
          if (i < 0) { s.pending.shift(); continue; }
          resolveEvent(s, i);
          if (s.pending.length === n && s.pending[0] === pe) s.pending.shift();
        }
      }
    }
    expect(months / presses).toBeGreaterThan(3); // 1.8 before
  }, 240_000);
  it('knows what cannot wait', () => {
    for (const id of ['han_trasimene', 'trial_day', 'succession', 'civil_war', 'staff_battle', 'plague_house']) expect(canWait(id), id).toBe(false);
    for (const id of ['tiro_t_law', 'letter', 'prim_paries', 'tie_letter']) expect(canWait(id), id).toBe(true);
  });
});
