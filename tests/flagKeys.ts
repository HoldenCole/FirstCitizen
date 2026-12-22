import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** Every key of GameState.flags and .sflags the engine names in its source: written out, or as a prefix with a name filled
 *  in after it (listed with a star). A key held in a constant (flags[K.iter]) is not seen. */
export function flagKeys(dir = join(__dirname, '../src/engine')): { flags: string[]; sflags: string[] } {
  const out = { flags: new Set<string>(), sflags: new Set<string>() };
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts'))) {
    const t = readFileSync(join(dir, f), 'utf8');
    for (const m of t.matchAll(/\bs\.(s?flags)(?:\.([A-Za-z_]\w*)|\[(['"])([^'"]+)\3\]|\[`([^`$]+)(\$\{)?[^\]]*\])/g)) {
      out[m[1] as 'flags' | 'sflags'].add(m[2] ?? m[4] ?? (m[6] ? `${m[5]}*` : m[5]));
    }
  }
  return { flags: [...out.flags].sort(), sflags: [...out.sflags].sort() };
}
