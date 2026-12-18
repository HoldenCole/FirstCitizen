import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { applyWill } from '../src/engine/decisionState';

it('the will can leave a legacy to your tribe and renew a guest-friendship for the heir', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 328, scenario: 'social' });
  s.player.money = 100_000; s.flags.tribeFavor = 4; s.sflags.hospes = 'Dion'; s.sflags.hospesAt = 'Rhodes'; s.flags.hospesBond = 2;
  s.flags.will_tribe = 1; s.flags.will_hospes = 1;
  const lines = applyWill(s, 'nobody', 100_000);
  expect(s.player.money).toBe(100_000 - 5_000 - 2_000);
  expect(s.flags.tribeFavor).toBe(7);
  expect(s.flags.hospesBond).toBe(4);
  expect(lines.join(' ')).toContain('Rhodes');
  expect(s.flags.will_tribe).toBeUndefined();
});
