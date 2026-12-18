import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';

it('under the Republic, a general who kills the king may carry the spolia opima up the Capitol', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 36, scenario: 'social' });
  s.player.command = { province: 'gallia_cisalpina', legions: 2, loyalty: 50, untilYear: s.year + 1, extorted: 0 } as never;
  const d0 = s.people[s.playerId].dignitas;
  const opt = EVENTS.spolia_claim.options.find((o) => !o.blocked?.(s, {}))!;
  opt.effect(s, {});
  expect(s.people[s.playerId].dignitas).toBeGreaterThan(d0);
  expect(s.player.houseHistory.some((h) => h.includes('spolia opima'))).toBe(true);
});
