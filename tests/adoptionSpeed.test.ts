// Who may be adopted: counting each father's sons once gives the same answer as asking man by man.
import { expect, it } from 'vitest';
import '../src/engine/game';
import { givable, livingSons } from '../src/engine/family';
import { createNewGame } from '../src/engine/newgame';
import { botMonth } from '../src/sim/bots';

it('gives the same men either way, over forty years', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 501 });
  let men = 0;
  for (let m = 0; m < 480 && !s.gameOver; m++) {
    botMonth(s, 'careerist');
    if (m % 60) continue;
    const sons = livingSons(s);
    for (const p of Object.values(s.people)) if (p.alive && p.gender === 'm') { men++; expect(givable(s, p, sons)).toBe(givable(s, p)); }
  }
  expect(men).toBeGreaterThan(1000);
}, 180_000);
