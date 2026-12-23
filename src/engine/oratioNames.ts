// What a bench is called in the game of words (engine/oratio.ts): a bench of the House has the name of its side of opinion.
import { factionName } from './senate';
import type { GameState, OrBench } from './types';

export const benchName = (s: GameState, b: OrBench): string => (b.f ? `${factionName(s, b.f)}, ${b.name.endsWith('0') ? 'elders' : 'juniors'}` : b.name);
/** the same inside a sentence */
export const benchSaid = (s: GameState, b: OrBench): string => (b.f ? `the ${b.name.endsWith('0') ? 'elder' : 'junior'} ${factionName(s, b.f).replace(/^(the )/i, '')}` : b.name.replace(/^The /, 'the ').replace(/^His /, 'his '));
