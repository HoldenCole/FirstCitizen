// Where a siege and a sea fight plug in (R732). A module is a battle of its own with a chance to begin from, exactly as the
// field is (engine/acies.ts): Conquest asks it to begin, asks whether it is over and what it cost, and draws its window by
// `kind` (ui/conquestFight.tsx, FIGHTS). modules.ts gives both. Without them walls are stormed on the field, over broken ground,
// and a landing against a stronger fleet is fought in the shallows.
import type { GameState } from '../types';
import type { Cost } from './proelium';
import type { Conquest, Fight } from './state';

export interface BattleModule {
  begin(s: GameState, c: Conquest, f: Fight): unknown;
  over(x: unknown): 'won' | 'lost' | undefined;
  /** the share of the ends from here that are his (augur.ts), and its turn out of how many: the odds of leaving the rest to the staff come from it */
  at(x: unknown): { tide: number; turn: number; of: number };
  /** a sound general plays it out, for the scripts */
  playOut(s: GameState, x: unknown): void;
  cost(x: unknown): { mine: Cost; foe: Cost };
}
export const MODULES: { siege?: BattleModule; sea?: BattleModule } = {};
