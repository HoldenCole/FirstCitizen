import { it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Modules register events with Object.assign(EVENTS, ...): a key defined in two modules silently replaces the
// earlier one. Every event key must be defined in exactly one place.
it('no event id is defined in two engine modules', () => {
  const dir = join(__dirname, '../src/engine');
  const seen = new Map<string, string[]>();
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts'))) {
    const src = readFileSync(join(dir, f), 'utf8');
    for (const m of src.matchAll(/^\s+([a-z0-9_]+): \{\s*\n\s+(?:[a-z]+: [^\n]*\n\s+)?id: '([a-z0-9_]+)', image/gm)) {
      if (m[1] !== m[2]) continue;
      seen.set(m[1], [...(seen.get(m[1]) ?? []), f]);
    }
  }
  const dupes = [...seen].filter(([, fs]) => new Set(fs).size > 1);
  expect(seen.size).toBeGreaterThan(100);
  expect(dupes).toEqual([]);
});
