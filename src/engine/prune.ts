import type { GameState } from './types';

/**
 * Forget the long dead. A save gains about 40 KB of people a year; after seventy years it would no longer fit in
 * the browser's storage. Once a year, men and women dead for more than thirty years are dropped, unless they are
 * of the player's house, a man of the age, or still referred to by anything outside the register of people.
 */
export function pruneDead(s: GameState): number {
  const cutoff = s.year - 30;
  // every person id mentioned anywhere except in the register itself
  const held = new Set<string>();
  const walk = (v: unknown): void => {
    if (typeof v === 'string') {
      if (v.length > 1 && v[0] === 'p' && v.length < 12) held.add(v);
    } else if (Array.isArray(v)) for (const x of v) walk(x);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { held.add(k); walk(x); }
  };
  for (const [k, v] of Object.entries(s)) if (k !== 'people') walk(v);
  // the living keep their parents and spouses
  for (const p of Object.values(s.people)) {
    if (!p.alive) continue;
    if (p.fatherId) held.add(p.fatherId);
    if (p.motherId) held.add(p.motherId);
    if (p.spouseId) held.add(p.spouseId);
    if (p.betrothedTo) held.add(p.betrothedTo);
  }
  const gone = new Set<string>();
  for (const p of Object.values(s.people)) {
    if (p.alive || p.hist || p.familyId === s.playerFamilyId || held.has(p.id)) continue;
    if (p.deathYear === undefined || p.deathYear > cutoff) continue;
    gone.add(p.id);
  }
  if (!gone.size) return 0;
  for (const id of gone) delete s.people[id];
  for (const p of Object.values(s.people)) {
    if (p.childrenIds.some((c) => gone.has(c))) p.childrenIds = p.childrenIds.filter((c) => !gone.has(c));
    if (p.fatherId && gone.has(p.fatherId)) delete p.fatherId;
    if (p.motherId && gone.has(p.motherId)) delete p.motherId;
    if (p.spouseId && gone.has(p.spouseId)) delete p.spouseId;
  }
  return gone.size;
}
