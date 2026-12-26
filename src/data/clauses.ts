// Clauses (capita) a proposer may write into a bill. Each changes how the factions and the
// people see it, and what it does once enacted.
import type { Faction, GameState } from '../engine/types';
import { LAWS } from './laws';

export interface ClauseDef {
  id: string;
  name: string;
  desc: string;
  /** which laws may carry it */
  applies: (lawId: string) => boolean;
  stance: Partial<Record<Faction, number>>;
  /** shift in the people's view, for the assembly vote */
  plebs?: number;
  effectsText: string;
  /** extra effect when the law passes; returns a log line */
  onEnact?: (s: GameState, byPlayer: boolean) => string | void;
}

const cat = (...c: string[]) => (id: string) => c.includes(LAWS[id]?.category);
const popular = (id: string) => (LAWS[id]?.stance.populares ?? 0) > 0.2;

export const CLAUSES: Record<string, ClauseDef> = {
  commission: {
    id: 'commission', name: 'A commission, with yourself at its head',
    desc: 'Three commissioners will carry out the law. You will be one of them — with patronage over every beneficiary.',
    applies: cat('land', 'grain', 'public_works'),
    stance: { optimates: -0.15, moderates: -0.05 }, plebs: -0.2, // before the tribes nobody asks the Optimates
    effectsText: 'If it passes: +40 clients, +15 dignitas, +10 influence for you. Men suspect a would-be king.',
    onEnact: (s, byPlayer) => {
      if (!byPlayer) return;
      s.player.clients += 40;
      s.player.influence += 10;
      const pc = s.people[s.playerId];
      pc.dignitas += 15;
      return 'As commissioner you hand out the benefits of your own law. Every grateful man is your client.';
    },
  },
  equites: {
    id: 'equites', name: 'A sweetener for the equites',
    desc: 'Contracts and exemptions for the knights and the tax companies.',
    applies: () => true,
    stance: { moderates: 0.14, populares: -0.04 },
    effectsText: 'Silent Benches warm to it. If it passes: treasury −500,000, corruption +2.',
    onEnact: (s) => {
      s.world.treasury -= 500_000;
      s.world.corruption = Math.min(100, s.world.corruption + 2);
    },
  },
  sanctio: {
    id: 'sanctio', name: 'An oath of obedience (sanctio)',
    desc: 'Every senator must swear to uphold the law within five days, or lose his seat and be fined.',
    applies: popular,
    stance: { populares: 0.1, optimates: -0.15 },
    plebs: 0.1,
    effectsText: 'The law will be far harder to repeal. Optimates are outraged.',
  },
  sunset: {
    id: 'sunset', name: 'A five-year term',
    desc: 'The law lapses after five years unless renewed. Cautious men like a way back.',
    applies: () => true,
    stance: { optimates: 0.08, moderates: 0.1 },
    effectsText: 'Easier to pass; the law expires after five years.',
  },
  large_allotments: {
    id: 'large_allotments', name: 'Generous allotments of 30 iugera',
    desc: 'Enough land for a family to live on, not merely to starve on.',
    applies: (id) => id === 'lex_agraria' || id === 'lex_coloniae',
    stance: { populares: 0.15, optimates: -0.15 },
    plebs: 0.2,
    effectsText: 'If it passes: plebeian unrest −6 more; stability −2 as the great estates are broken up.',
    onEnact: (s) => {
      s.world.plebUnrest = Math.max(0, s.world.plebUnrest - 6);
      s.world.stability = Math.max(0, s.world.stability - 2);
    },
  },
  exempt_allies: {
    id: 'exempt_allies', name: 'Exempt the land of the Italian allies',
    desc: 'Only Roman public land is redistributed; the allies keep what they hold.',
    applies: (id) => id === 'lex_agraria',
    stance: { moderates: 0.08, optimates: 0.04 },
    effectsText: 'If it passes: Italian allies’ discontent −6.',
    onEnact: (s) => {
      s.world.alliesDiscontent = Math.max(0, s.world.alliesDiscontent - 6);
    },
  },
  latins_only: {
    id: 'latins_only', name: 'Citizenship for the Latins only',
    desc: 'A half measure: the Latin colonies get the vote, the Italians wait.',
    applies: (id) => id === 'lex_civitate',
    stance: { optimates: 0.25, moderates: 0.08, populares: -0.05 },
    plebs: 0.15,
    effectsText: 'Much easier to pass, but the allies stay restless (their discontent settles at 35, not 10).',
  },
  cheap_grain: {
    id: 'cheap_grain', name: 'Sell at half the market price, not a fixed low price',
    desc: 'A smaller subsidy, linked to the harvest.',
    applies: (id) => id === 'lex_frumentaria',
    stance: { optimates: 0.12, moderates: 0.08, populares: -0.06 },
    plebs: -0.1,
    effectsText: 'Easier in the Senate. If it passes: treasury +1,000,000 saved, unrest falls a little less (+3).',
    onEnact: (s) => {
      s.world.treasury += 1_000_000;
      s.world.plebUnrest = Math.min(100, s.world.plebUnrest + 3);
    },
  },
};

export function clausesFor(lawId: string): ClauseDef[] {
  return Object.values(CLAUSES).filter((c) => c.applies(lawId));
}
