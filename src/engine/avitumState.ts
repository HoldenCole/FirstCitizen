// The war that a house brings with it out of Conquest (R790): what is kept of it, and how it begins. A leaf, because the making of
// a new life asks it before there are any scenes; what comes of it is told in avitum.ts.
import type { FoeLook } from './stage';
import type { GameState } from './types';
import { absMonth } from './courts';
import { player, shortName, yearLabel } from './util';

export interface Avitum {
  /** the war: its name in a sentence, its year, and how many generations lie between him and the first man of this life */
  war: string; year: number; gens: number;
  /** what he was there: "legate to Publius Scipio"; his own name where the player gave him one; and the place where he fell, if he did */
  role: string; name?: string; fell?: string;
  /** what he took; the best of his bands; and the people that he took it from, with one of them by name */
  place: string; band: string; people: FoeLook; foe: string;
  /** the scene that is to come, and its month; what the player has in his hand; how it stands */
  next: number; at: number; man?: 1 | 2; foeSaw?: 1; picture?: 1; book?: 'burnt' | 'kept' | 'told'; end?: 'won' | 'lost' | 'let' | 'both';
}
export type Legacy = Omit<Avitum, 'next' | 'at'>;
/** The births that have a commander among their fathers. */
export const HEIRS = ['nobilis', 'patrician'] as const;
/** What the winner of that war was to the man who plays now. */
export const kinOf = (s: GameState, n = s.avitum ? s.avitum.gens + s.player.generation - 1 : 0): string => ['', 'father', 'grandfather', 'great-grandfather'][n] ?? 'ancestor';
export const beginAvitum = (s: GameState, a: Legacy): void => {
  s.avitum = { ...a, next: 1, at: absMonth(s) + 2 };
  s.families[s.playerFamilyId].prestige += 5;
  s.player.houseHistory.push(`${yearLabel(a.year)}: ${a.name ?? `The ${kinOf(s)} of ${shortName(player(s))}`}, ${a.role}, took ${a.place}${a.fell ? `, and fell at ${a.fell}` : ''}`);
};
