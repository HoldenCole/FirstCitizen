import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { legatioMonthly, TAKE, UNREST } from '../src/engine/legatio';
import { provState } from '../src/engine/provstate';

it('a free embassy: back it, oppose it, or take one yourself at the provincials\' cost', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 54, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.senator = true; s.player.inRome = true; s.pending = [];
  for (let k = 0; k < 5000 && !s.pending.length; k++) { delete s.flags.legatioAt; legatioMonthly(s); }
  const e = s.pending[0];
  expect(e?.eventId).toBe('legatio_libera');
  const prov = String(e.ctx.prov);
  const u0 = provState(s, prov).unrest; const m0 = s.player.money;
  EVENTS.legatio_libera.options[2].effect(s, e.ctx);
  expect(s.player.money).toBe(m0 + TAKE);
  expect(provState(s, prov).unrest).toBe(Math.min(100, u0 + UNREST));
});
