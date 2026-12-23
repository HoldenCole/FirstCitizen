import type { Faction } from './types';
import { dated, inUse } from '../data/datedThings';

// A leaf module (types and the dated words): elections.ts and events.ts need the bloc names, and importing senate.ts from them
// would close an import cycle that breaks module loading.
export const FACTION_NAMES: Record<Faction, string> = { optimates: 'Optimates', moderates: 'Silent Benches', populares: 'Populares' };
/** Under the emperors the old names fall out of use: the old senatorial houses against the emperor's men. */
export const IMPERIAL_FACTION_NAMES: Record<Faction, string> = { optimates: 'Traditionalists', moderates: 'Silent Benches', populares: 'Courtiers' };
/** Before the Gracchi nobody speaks of Optimates and Populares: the nobles of the great houses, and the people's men. */
export const EARLY_FACTION_NAMES: Record<Faction, string> = { optimates: 'Nobles', moderates: 'Silent Benches', populares: 'People\'s men' };
type Era = { era: string; year?: number; sflags?: Record<string, string> };
/** the imperial names hold under the emperors, and through a civil war fought for the throne (AD 69, 193, 312), not only for the Republic */
/** The men who gather what a province owes. Companies of tax-farmers held the great contracts until Caesar took the direct
 *  taxes from them (48/47 BC); under the emperors farmers still held the customs, until the later second century put
 *  Caesar's own collectors in their place. */
export const taxFarmers = (s: { era: string; year: number; sflags: Record<string, string> }): 'tax-farmers' | 'customs-farmers' | 'tax-collectors' =>
  (s.year < -47 ? 'tax-farmers' : s.year < 180 ? 'customs-farmers' : 'tax-collectors');
export const imperialNames = (s: Era): boolean => s.era === 'principate' || (s.era === 'civil_war' && (s.sflags?.cwFromPrincipate === '1' || (s.year ?? -1) > 14));
export const factionName = (s: Era, f: Faction): string => (imperialNames(s) ? IMPERIAL_FACTION_NAMES : s.year !== undefined && !inUse('optimates', s.year) ? EARLY_FACTION_NAMES : FACTION_NAMES)[f];

/** Under the emperors a hint written with the Republic's bloc names reads with the imperial ones ("Optimates +3" → "Traditionalists +3");
 *  before the Gracchi, with the earlier ones ("Nobles +3"). */
export function eraFactionWords(s: Era, text: string): string {
  if (!text) return text;
  if (!imperialNames(s)) return s.year === undefined ? text : dated(text, s.year);
  const out = text
    .replace(/\b(O|o)ptimates\b/g, (_m, o: string) => (o === 'O' ? 'Traditionalists' : 'traditionalists'))
    .replace(/\b(P|p)opulares\b/g, (_m, p: string) => (p === 'P' ? 'Courtiers' : 'courtiers'));
  return s.year === undefined ? out : dated(out, s.year);
}
