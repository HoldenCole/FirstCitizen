// What is told of a commander (R743): one memory of his ways, for the field, for walls, for the sea, and for how he draws up a line.
// Conquest keeps it for a war (engine/conquest/wits.ts) and a life for its own commander, as long as he lives (engine/pugna.ts).
import type { Acies } from './acies';
import { learn, shown, type Ways } from './mens';
import { shown as shownSea } from './mensMaris';
import { shown as shownWall } from './mensMuri';
import type { Navalia } from './navalia';
import type { Obsidio } from './obsidio';

export interface Fame { field?: Ways; siege?: Ways; sea?: Ways; /** how he has drawn up his last lines */ stood?: string[] }
export function taught(had: Fame | undefined, kind: 'field' | 'siege' | 'sea', x: Acies | Obsidio | Navalia): Fame {
  const m = x.mind; if (!m) return had ?? {}; const turns = m.hist.length || x.turn;
  return { ...had, [kind]: learn(had?.[kind], kind === 'field' ? shown(m, turns) : kind === 'siege' ? shownWall(x as Obsidio, m) : shownSea(m, turns)) };
}
/** What is known of this man: another man's ways are not his. */
export function famed(kept: string | undefined, of: string): Fame | undefined { if (!kept) return undefined; try { const x = JSON.parse(kept) as Fame & { of?: string }; if (x.of !== of) return undefined; const { of: _of, ...f } = x; return f; } catch { return undefined; } }
