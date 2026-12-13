import { it, expect } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { eligibility } from '../src/engine/elections';
import { CHEATS, CHEAT_OFFICES, cheatsUsed, grantOffice, runCheat } from '../src/engine/cheats';

const clear = (s: ReturnType<typeof createNewGame>) => { for (let k = 0; k < 30 && s.pending.length; k++) resolveEvent(s, 0); };

it('every cheat runs, reports a result and marks the save', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'novus', seed: 5 });
  clear(s);
  const money = s.player.money;
  expect(runCheat(s, 'money_small')).toMatch(/100/);
  expect(s.player.money).toBe(money + 100_000);
  for (const c of CHEATS) {
    if (c.id === 'princeps' || c.id === 'skip_year') continue;
    const out = runCheat(s, c.id);
    expect(typeof out).toBe('string');
    expect(out.length).toBeGreaterThan(0);
  }
  expect(cheatsUsed(s)).toBeGreaterThan(5);
  expect(JSON.parse(JSON.stringify(s)).flags.cheats).toBe(cheatsUsed(s));
});

it('a granted office opens the next step of the ladder', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 6 });
  clear(s);
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 43;
  expect(eligibility(s, pc, 'consul').ok).toBe(false);
  for (const o of CHEAT_OFFICES.slice(0, 4)) grantOffice(s, o);
  expect(pc.senator).toBe(true);
  expect(eligibility(s, pc, 'consul').ok).toBe(true);
});

it('become princeps in the Republic and under an emperor; skip ahead stops at events', () => {
  for (const scenario of [undefined, 'trajan']) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'patrician', seed: 7, scenario });
    clear(s);
    const old = s.princepsId;
    runCheat(s, 'princeps');
    expect(s.era).toBe('principate');
    expect(s.princepsId).toBe(s.playerId);
    expect(s.people[s.playerId].currentOffice).toBe('princeps');
    if (old) expect(s.people[old].currentOffice).not.toBe('princeps');
    clear(s);
    for (let m = 0; m < 3; m++) { endMonth(s); clear(s); }
    expect(s.princepsId).toBe(s.playerId);
  }
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'patrician', seed: 8 });
  clear(s);
  const before = s.stats.monthsPlayed;
  const out = runCheat(s, 'skip_year');
  expect(s.stats.monthsPlayed).toBeGreaterThan(before);
  expect(s.stats.monthsPlayed - before).toBeLessThanOrEqual(12);
  expect(out).toMatch(/month/);
  if (s.stats.monthsPlayed - before < 12) expect(s.pending.length).toBeGreaterThan(0);
  expect(runCheat(s, 'skip_year')).toMatch(s.pending.length ? /Answer the events/ : /month/);
});
