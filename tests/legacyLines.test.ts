import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { legacyLines } from '../src/engine/legacyLines';

it('the last screen lists what the life built', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 331, scenario: 'social' });
  s.flags.libraryVols = 1200; s.sflags.hospes = 'Dion'; s.sflags.hospesAt = 'Rhodes'; s.flags.tribeFavor = 6;
  const l = legacyLines(s).join(' ');
  expect(l).toContain('1,200 rolls');
  expect(l).toContain('Rhodes');
  expect(l).toContain('6/10');
});
