import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';

it('the levies swear the oath; only after Marius may they swear to a man', () => {
  const s = createNewGame({ praenomen: 'Lucius', nomen: 'Cornelius', background: 'nobilis', seed: 230, scenario: 'social' });
  s.player.command = { province: 'italia', legions: 2, loyalty: 50, untilYear: s.year + 1, extorted: 0 } as unknown as typeof s.player.command;
  const ev = EVENTS.sacramentum;
  s.year = -200; expect(ev.options[1].blocked!(s, {})).toBeTruthy();
  s.year = -88; expect(ev.options[1].blocked!(s, {})).toBeNull();
  ev.options[1].effect(s, {});
  expect(s.player.command!.loyalty).toBe(62);
});

import { sacramentumMonthly } from '../src/engine/sacramentum';
it('the oath comes early in a war command, once a year', () => {
  const s = createNewGame({ praenomen: 'Lucius', nomen: 'Cornelius', background: 'nobilis', seed: 231, scenario: 'social' });
  s.pending = [];
  s.player.command = { province: 'italia', legions: 2, loyalty: 50, untilYear: s.year + 1, extorted: 0, war: 'w1', months: 0 } as unknown as typeof s.player.command;
  for (let k = 0; k < 200 && !s.pending.length; k++) sacramentumMonthly(s);
  expect(s.pending[0]?.eventId).toBe('sacramentum');
  s.pending = []; sacramentumMonthly(s); expect(s.pending.length).toBe(0);
});
