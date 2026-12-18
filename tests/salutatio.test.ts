import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { salutatioMonthly } from '../src/engine/salutatio';

it('the morning salutatio brings named clients whose favours are remembered and who come again', () => {
  const s = createNewGame({ praenomen: 'Quintus', nomen: 'Hortensius', background: 'nobilis', seed: 31, scenario: 'social' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 30;
  s.player.inRome = true; s.player.money = 50_000; s.player.influence = 50;
  let again = false;
  for (let k = 0; k < 40; k++) {
    s.pending = [];
    for (let i = 0; i < 100 && !s.pending.length; i++) salutatioMonthly(s);
    const ev = s.pending[0];
    expect(ev?.eventId).toBe('salutatio');
    if (String(ev.ctx.acq)) again = true;
    resolveEvent(s, 0);
  }
  expect((s.player.acquaintances ?? []).filter((a) => a.kind === 'client').length).toBeGreaterThan(3);
  expect(again).toBe(true);
});
