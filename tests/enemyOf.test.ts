import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { enemyOf, headOf } from '../src/engine/rivalState';

it('your real rival is usually the man who moves against you', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 8, scenario: 'social' });
  const fam = Object.values(s.families).find((f) => f.id !== s.playerFamilyId && headOf(s, f)?.senator)!;
  const head = headOf(s, fam)!;
  s.rivals = [{ famId: fam.id, plan: (s.rivals?.[0]?.plan ?? 'prosecute') as never, progress: 0, since: 0, memory: [], tags: [] }];
  let hits = 0;
  for (let k = 0; k < 100; k++) if (enemyOf(s)?.id === head.id) hits++;
  expect(hits).toBeGreaterThan(50);
  expect(enemyOf(s, (p) => p.id !== head.id)?.id).not.toBe(head.id);
});
