import { it, expect } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';

it('every option of a choice shows its effect before the player picks (a hint)', () => {
  const missing: string[] = [];
  for (const [id, e] of Object.entries(EVENTS)) {
    if (!Array.isArray(e.options) || e.options.length < 2) continue;
    for (const o of e.options) if (!o.hint) missing.push(`${id}: ${o.label}`);
  }
  expect(missing).toEqual([]);
});
