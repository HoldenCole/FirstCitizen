// The words the court, the House and the Rostra share (engine/oratio.ts, ui/oratio.tsx): labels and single lines, twelve words at the most.
import type { OrMan } from '../engine/types';

/** How a man may be won, when you have seen it. */
export const WAY: Record<OrMan['way'], string> = { debt: 'owes you a favour', fear: 'has a secret', point: 'hears only argument', proud: 'must be flattered', price: 'wants a favour', clause: 'wants a clause changed', hush: 'wants something left unsaid' };
/** What it costs to win him. */
export const COST: Record<OrMan['way'], string> = { debt: 'his debt is paid', fear: 'he will hate you', point: '', proud: 'dignitas −2', price: 'you will owe him', clause: 'the other side minds', hush: 'the people mind' };
export const SETTLE = 'Settle it quickly';
/** the bench, for one judge or adviser: how he looks */
export const leaning = (x: number): string => (x > 0.72 ? 'with you' : x > 0.56 ? 'leans to you' : x > 0.44 ? 'undecided' : x > 0.28 ? 'leans away' : 'against you');
