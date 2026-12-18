import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { performAction } from '../src/engine/actions';
import { playerDies } from '../src/engine/family';

it('memoirs written in old age are read at the funeral, and the house inherits them', () => {
  const s = createNewGame({ praenomen: 'Lucius', nomen: 'Cornelius', background: 'patrician', seed: 18, scenario: 'social' });
  s.pending = []; s.player.actionsLeft = 3;
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 60;
  s.rivals = [];
  performAction(s, 'write_memoirs', 'glory');
  expect(s.flags.memoirPrestige).toBe(5);
  const pre = s.families[s.playerFamilyId].prestige;
  playerDies(s, 'of old age');
  if (!s.gameOver) {
    expect(s.families[s.playerFamilyId].prestige).toBeGreaterThanOrEqual(pre + 5);
    expect(s.player.houseHistory.some((h) => h.includes('memoir of glory'))).toBe(true);
  }
});
