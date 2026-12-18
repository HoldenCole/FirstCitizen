import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { usuraMonthly, HIGH } from '../src/engine/usura';

it('a loan at 48% to a provincial city: default, and collecting it by the law', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 2, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.senator = true; s.player.money = 200_000;
  let e;
  for (let k = 0; k < 3000 && !e; k++) { s.pending = []; s.stats.monthsPlayed += 1; usuraMonthly(s); e = s.pending.find((p) => p.eventId === 'usura_ask'); }
  expect(e).toBeTruthy();
  const sum = Number(e!.ctx.sum);
  EVENTS.usura_ask.options[0].effect(s, e!.ctx);
  expect(JSON.parse(s.sflags.usura!).rate).toBe(HIGH);
  const after = s.player.money;
  // run Januaries until it defaults or is repaid
  let d;
  for (let y = 1; y <= 3 && !d && s.sflags.usura; y++) { s.year += 1; s.month = 0; s.pending = []; usuraMonthly(s); d = s.pending.find((p) => p.eventId === 'usura_default'); }
  if (d) {
    EVENTS.usura_default.options[1].effect(s, d.ctx);
    expect(s.player.money).toBeGreaterThan(after + sum);
  } else expect(s.player.money).toBeGreaterThan(after + sum * 2);
  expect(s.sflags.usura).toBeUndefined();
});
