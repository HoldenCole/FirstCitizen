import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { kingsMonthly } from '../src/engine/kings';
import { playerArmyStrength } from '../src/engine/era';

it('a great man may take a king as client: tribute, cavalry, and a debt of patronage', () => {
  const s = createNewGame({ praenomen: 'Gnaeus', nomen: 'Pompeius', background: 'nobilis', seed: 9, scenario: 'social' });
  s.pending = []; s.player.triumphs = 2; s.flags[`triumphs_${s.playerId}`] = 2;
  for (let i = 0; i < 3000 && !s.pending.length; i++) { s.stats.monthsPlayed++; kingsMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('king_offer');
  const str = playerArmyStrength(s);
  resolveEvent(s, 0);
  expect(s.sflags.kingClient).toBeTruthy();
  expect(playerArmyStrength(s)).toBe(str + 4);
  s.pending = [{ eventId: 'king_needs', ctx: { kind: 'debt' } }];
  resolveEvent(s, 2);
  expect(s.sflags.kingClient).toBeUndefined();
});
