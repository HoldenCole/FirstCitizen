import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { evocatioMonthly, GAIN, VOW } from '../src/engine/evocatio';

it('a general halfway through a siege may call out the city\'s god', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Furius', background: 'nobilis', seed: 32, scenario: 'social' });
  s.player.money = 20000;
  s.player.command = { loyalty: 50, campaign: { supply: 60, advance: 60, siege: { town: 'Veii', progress: 40 } } } as unknown as typeof s.player.command;
  let e;
  for (let k = 0; k < 200 && !e; k++) { s.pending = []; delete s.sflags.evocatioTown; evocatioMonthly(s); e = s.pending.find((p) => p.eventId === 'evocatio'); }
  expect(e).toBeTruthy();
  EVENTS.evocatio.options[0].effect(s, e!.ctx);
  expect(s.player.command!.campaign!.siege!.progress).toBe(40 + GAIN);
  expect(s.player.money).toBe(20000 - VOW);
  s.pending = []; for (let k = 0; k < 200; k++) evocatioMonthly(s);
  expect(s.pending.length).toBe(0);
});
