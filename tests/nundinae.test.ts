import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { nundinaeMonthly, EVERY } from '../src/engine/nundinae';

it('market day comes round every few months, each time a different errand, each with an open choice', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 28, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 30; s.player.inRome = true; delete s.sflags.ward;
  const kinds: string[] = [];
  for (let m = 0; m < EVERY * 4; m++) {
    s.stats.monthsPlayed++; s.pending = []; nundinaeMonthly(s);
    const e = s.pending.find((p) => p.eventId === 'nundinae');
    if (e) {
      kinds.push(String(e.ctx.kind));
      expect(EVENTS.nundinae.text(s, e.ctx).length).toBeGreaterThan(20);
      const opts = EVENTS.nundinae.options.filter((o) => !o.blocked?.(s, e.ctx));
      expect(opts.length).toBe(2);
      expect(typeof opts[0].effect(s, e.ctx)).toBe('string');
    }
  }
  expect(new Set(kinds).size).toBe(4);
});
