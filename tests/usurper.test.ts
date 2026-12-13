import { it, expect } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { runCheat } from '../src/engine/cheats';
import { resolveEvent } from '../src/engine/events';
it('a Princeps whose legions stop loving him faces a usurper', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 5, scenario: 'catiline' } as never);
  for (let i = 0; i < 20; i++) { runCheat(s, 'younger'); }
  runCheat(s, 'princeps');
  while (s.pending.length) resolveEvent(s, 0);
  expect(s.princepsId).toBe(s.playerId);
  let saw = false;
  for (let m = 0; m < 240 && !s.gameOver; m++) {
    s.flags.legionLoyalty = 0;
    endMonth(s);
    while (s.pending.length && !s.gameOver) { if (s.pending[0].eventId === 'usurper') saw = true; resolveEvent(s, s.pending[0].eventId === 'usurper' ? 2 : 0); }
    if (saw && s.era === 'principate') break;
  }
  expect(saw).toBe(true);
  expect(s.era).toBe('principate');
}, 120000);
