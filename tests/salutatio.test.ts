import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { salutatioMonthly, SALUT_SHOWN } from '../src/engine/salutatio';
import { performAction } from '../src/engine/actions';

it('the morning salutatio brings named clients whose favours are remembered and who come again', () => {
  const s = createNewGame({ praenomen: 'Quintus', nomen: 'Hortensius', background: 'nobilis', seed: 31, scenario: 'social' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 30;
  s.player.inRome = true; s.player.money = 50_000; s.player.influence = 50;
  let again = false;
  for (let k = 0; k < 40; k++) {
    s.pending = [];
    // the first mornings come on their own; after that the asks come when you open your doors (R531)
    if (k < SALUT_SHOWN) { s.stats.monthsPlayed += 6; for (let i = 0; i < 100 && !s.pending.length; i++) salutatioMonthly(s); } // half a year apart (R800)
    else { s.stats.monthsPlayed += 2; s.player.actionsLeft = 3; performAction(s, 'receive_callers'); }
    const ev = s.pending[0];
    expect(ev?.eventId).toBe('salutatio');
    if (String(ev.ctx.acq)) again = true;
    resolveEvent(s, 0);
  }
  expect((s.player.acquaintances ?? []).filter((a) => a.kind === 'client').length).toBeGreaterThan(3);
  expect(again).toBe(true);
});

it('does not come twice in half a year, and never with the errand that the last man had (R800)', () => {
  for (let seed = 1; seed < 9; seed++) {
    const s = createNewGame({ praenomen: 'Quintus', nomen: 'Hortensius', background: 'nobilis', seed, scenario: 'social' });
    s.people[s.playerId].birthYear = s.year - 30; s.player.inRome = true; s.player.money = 50_000;
    let last = -99, ask = '';
    for (let m = 0; m < 60; m++) {
      s.stats.monthsPlayed++; s.pending = []; salutatioMonthly(s); const e = s.pending[0]; if (e?.eventId !== 'salutatio') continue;
      expect(m - last).toBeGreaterThanOrEqual(6); expect(e.ctx.ask).not.toBe(ask); last = m; ask = String(e.ctx.ask);
    }
  }
});

it('after the first mornings the salutatio rarely comes unbidden, and never twice within a year', () => {
  const s = createNewGame({ praenomen: 'Quintus', nomen: 'Hortensius', background: 'nobilis', seed: 33, scenario: 'social' });
  s.people[s.playerId].birthYear = s.year - 30;
  s.player.inRome = true; s.player.money = 50_000; s.player.influence = 50;
  s.flags.salutatioSeen = SALUT_SHOWN;
  let n = 0;
  for (let m = 0; m < 240; m++) { s.stats.monthsPlayed++; s.pending = []; salutatioMonthly(s); if (s.pending[0]?.eventId === 'salutatio') n++; }
  expect(n).toBeLessThanOrEqual(10); // twenty years: a handful at most (it was one month in seven)
  // and the action is refused within two months of the last ask
  s.flags.salutatioAt = s.stats.monthsPlayed; s.pending = []; s.player.actionsLeft = 3;
  expect(performAction(s, 'receive_callers')).toMatch(/last month/);
  expect(s.pending.length).toBe(0);
});
