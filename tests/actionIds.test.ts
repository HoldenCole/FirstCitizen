import { it, expect } from 'vitest';
import '../src/engine/game';
import { ACTIONS } from '../src/engine/actions';

it('every action id is unique', () => {
  const seen = new Map<string, number>();
  for (const a of ACTIONS) seen.set(a.id, (seen.get(a.id) ?? 0) + 1);
  expect([...seen].filter(([, n]) => n > 1).map(([id]) => id)).toEqual([]);
});
