import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { laudReturnMonthly } from '../src/engine/laudReturn';

it('the man who led your praisers asks the same of you years later', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 340, scenario: 'social' });
  s.pending = []; s.player.inRome = true;
  const p = Object.values(s.people).find((x) => x.alive && !x.exiled && x.id !== s.playerId && x.gender === 'm')!;
  s.sflags.laudBy = p.id; s.flags.laudAt = s.year - 5;
  for (let k = 0; k < 3000 && !s.pending.length; k++) laudReturnMonthly(s);
  expect(s.pending[0]?.eventId).toBe('laud_return');
  expect(s.sflags.laudBy).toBeUndefined();
  const o = p.opinion; EVENTS.laud_return.options[2].effect(s, s.pending[0].ctx);
  expect(p.opinion).toBe(Math.max(-100, o - 30));
});
