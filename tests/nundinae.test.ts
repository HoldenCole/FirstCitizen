import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { nundinaeMonthly, EVERY, SHOWN, gapAfter } from '../src/engine/nundinae';
import { performAction } from '../src/engine/actions';

it('market day comes round every few months while it is new, each time a different errand, and then when you go down to it', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 28, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 30; s.player.inRome = true; delete s.sflags.ward;
  const kinds: string[] = [];
  for (let m = 0; m < EVERY * SHOWN; m++) {
    s.stats.monthsPlayed++; s.pending = []; nundinaeMonthly(s);
    const e = s.pending.find((p) => p.eventId === 'nundinae');
    if (e) {
      kinds.push(String(e.ctx.kind));
      expect(EVENTS.nundinae.text(s, e.ctx).length).toBeGreaterThan(20);
      const opts = EVENTS.nundinae.options.filter((o) => !o.blocked?.(s, e.ctx));
      expect(opts.length).toBe(e.ctx.day ? 3 : 2); // a market of its age has three answers (R538c)
      expect(typeof opts[0].effect(s, e.ctx)).toBe('string');
    }
  }
  expect(new Set(kinds).size).toBe(SHOWN);
  // the fourth errand comes when you choose to go (R531), and the next unbidden market day waits two years
  s.stats.monthsPlayed += 2; s.pending = []; s.player.actionsLeft = 3;
  performAction(s, 'market_day');
  expect(s.pending[0]?.eventId).toBe('nundinae');
  kinds.push(String(s.pending[0].ctx.kind));
  expect(new Set(kinds).size).toBe(4);
  expect(gapAfter(SHOWN)).toBe(24);
});
