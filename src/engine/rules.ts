// The rules of the world, chosen on the new-game screen beside Fortuna (the difficulty). Each dial moves one thing the
// game already does, by a stated factor, so a player can make Rome quieter or crueller without touching anything else:
// how often a scene interrupts the month, how quickly sickness takes people, how often the peoples beyond the frontier
// make war, and how hard rival houses press their plans. A save keeps its rules for life (and for its heirs); the pace
// alone can be changed later, in Settings (ui/settings.tsx, R532).
import type { GameRules, GameState, RuleLevel } from './types';
import type { Growth } from './usus';

export const RULE_KEYS = ['pace', 'mortality', 'frontiers', 'rivals', 'chance'] as const;
export type RuleKey = (typeof RULE_KEYS)[number];
export const RULE_LEVELS: RuleLevel[] = ['low', 'normal', 'high'];

export const DEFAULT_RULES: GameRules = { pace: 'normal', mortality: 'normal', frontiers: 'normal', rivals: 'normal' };

/** The factor each dial puts on the thing it moves: the chance of a random scene each month (0.3 at normal), each
 *  person's yearly chance of death, each frontier's yearly chance of war (and the foreign powers' raids), and the
 *  progress rival houses make on their plans; and how often an event comes by chance (engine/fortuna.ts). */
export const RULE_SCALE: Record<RuleKey, Record<RuleLevel, number>> = {
  pace: { low: 2 / 3, normal: 1, high: 4 / 3 },
  mortality: { low: 0.6, normal: 1, high: 1.5 },
  frontiers: { low: 0.6, normal: 1, high: 1.5 },
  rivals: { low: 0.6, normal: 1, high: 1.5 },
  chance: { low: 0.5, normal: 1, high: 1.8 },
};

/** The rules of this game (an old save without them plays by the ordinary ones). */
export const rulesOf = (s: GameState): GameRules => s.rules ?? DEFAULT_RULES;
/** The factor a dial puts on what it moves, for this game. */
export const ruleScale = (s: GameState, k: RuleKey): number => RULE_SCALE[k][rulesOf(s)[k] ?? 'normal'];
/** How fast war teaches the player in this game (engine/usus.ts, R885). */
export const growthOf = (s: GameState): Growth => rulesOf(s).usus ?? 1;
