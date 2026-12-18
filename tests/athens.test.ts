import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { athensMonthly, startAthens, LETTERS, GAP } from '../src/engine/athens';

it('a son sent to Athens writes letters home, then comes back', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 23, scenario: 'social' });
  const son = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId)!;
  startAthens(s, son);
  const seen: string[] = [];
  for (let m = 0; m < (LETTERS + 2) * GAP + 2; m++) {
    s.stats.monthsPlayed++; s.pending = []; athensMonthly(s);
    for (const e of s.pending) {
      seen.push(e.eventId);
      if (e.eventId === 'athens_letter') {
        const opt = EVENTS.athens_letter.options.find((o) => !o.blocked?.(s, e.ctx));
        expect(opt).toBeTruthy();
        expect(typeof opt!.effect(s, e.ctx)).toBe('string');
      }
    }
  }
  expect(seen.includes('athens_letter')).toBe(true);
  expect(seen.includes('athens_home') || !s.sflags.athensSon).toBe(true);
  expect(s.sflags.athensSon).toBeUndefined();
});
