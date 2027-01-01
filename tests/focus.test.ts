import { it, expect } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { FOCI, focusAction, runFocus } from '../src/engine/focus';
import { passBlocked, passTime } from '../src/engine/passtime';
import { absMonth } from '../src/engine/courts';
import type { GameState } from '../src/engine/types';

function adult(seed = 3): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' });
  s.people[s.playerId].birthYear = s.year - 25;
  s.pending = [];
  s.player.actionsLeft = 3;
  return s;
}

it('a focus spends the actions left at the month\'s end, as if clicked', () => {
  const s = adult();
  s.player.focus = 'courts';
  expect(focusAction(s, 'courts')).toBe('plead_case');
  const before = s.log.length;
  endMonth(s);
  expect(s.log.slice(before).filter((l) => l.text.startsWith('Plead a Case')).length).toBeGreaterThanOrEqual(1);
});

it('no focus, no change: unused actions are simply lost', () => {
  const s = adult();
  expect(runFocus(s)).toBe(0);
  expect(s.player.actionsLeft).toBe(3);
});

it('every focus names real actions', async () => {
  const { ACTIONS } = await import('../src/engine/actions');
  for (const f of FOCI) for (const id of f.actions) expect(ACTIONS.some((a) => a.id === id)).toBe(true);
});

it('passing time needs no focus, lets months go by quietly, and stops at an event', () => {
  const s = adult(5);
  expect(passBlocked(s)).toBeNull();
  s.player.focus = 'clients';
  const start = absMonth(s);
  const sum = passTime(s, 12);
  expect(sum.months).toBeGreaterThan(0);
  expect(absMonth(s) - start).toBe(sum.months);
  if (sum.months < 12 && !s.gameOver) expect(s.pending.length > 0 || !!sum.opened || !!s.player.candidacy || !!s.player.trial).toBe(true);
  expect(s.player.quietUntil).toBeUndefined();
});

it('quiet months bring far fewer chance events', async () => {
  const { EVENTS } = await import('../src/engine/events');
  const count = (quiet: boolean) => {
    let n = 0;
    // sixteen lives, so the count measures the rule and not one run of the dice (about 45% of free months bring one)
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) {
      const s = adult(seed);
      s.stats.monthsPlayed = 60; s.sflags.primHold = ''; // past the first two years, whose scenes are his own (R575, R585, R597)
      for (let m = 0; m < 24 && !s.gameOver; m++) {
        if (quiet) s.player.quietUntil = absMonth(s) + 2;
        endMonth(s);
        n += s.pending.filter((p) => EVENTS[p.eventId]?.weight).length;
        s.pending = [];
      }
    }
    return n;
  };
  const loud = count(false);
  expect(loud).toBeGreaterThan(5);
  expect(count(true)).toBeLessThan(loud / 3);
});
