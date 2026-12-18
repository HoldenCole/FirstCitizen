import type { Faction } from './types';

// A leaf module (types only): elections.ts and events.ts need the bloc names, and importing senate.ts from them
// would close an import cycle that breaks module loading.
export const FACTION_NAMES: Record<Faction, string> = { optimates: 'Optimates', moderates: 'Moderates', populares: 'Populares' };
/** Under the emperors the old names fall out of use: the old senatorial houses against the emperor's men. */
export const IMPERIAL_FACTION_NAMES: Record<Faction, string> = { optimates: 'Traditionalists', moderates: 'Moderates', populares: 'Courtiers' };
export const factionName = (s: { era: string }, f: Faction): string => (s.era === 'principate' ? IMPERIAL_FACTION_NAMES : FACTION_NAMES)[f];

/** Under the emperors a hint written with the Republic's bloc names reads with the imperial ones ("Optimates +3" → "Traditionalists +3"). */
export function eraFactionWords(s: { era: string }, text: string): string {
  if (s.era !== 'principate' || !text) return text;
  return text
    .replace(/\b(O|o)ptimates\b/g, (_m, o: string) => (o === 'O' ? 'Traditionalists' : 'traditionalists'))
    .replace(/\b(P|p)opulares\b/g, (_m, p: string) => (p === 'P' ? 'Courtiers' : 'courtiers'));
}
