// What the battles of a war teach whoever leads in it (R885): the tally of the war, and what his own commander fought before it.
// A war that was begun without a pace teaches nothing: the older ones, a road of wars, two at one table, a war inside a life.
import { GROWTHS, PER, clearOf, nextStep, pointsOf, stepAt, type Growth } from '../usus';
import { type Army, type Conquest } from './state';

const fought = (c: Conquest): [number, number] => { const [w, l] = c.dux?.battles ?? [0, 0]; return [w + l + c.tally.won + c.tally.lost, w + c.tally.won]; };
export const skilled = (c: Conquest): number => (c.usus && !c.two ? stepAt(pointsOf(...fought(c), c.usus)) : 0);
export const nextSkill = (c: Conquest): { wins: number; name: string } | undefined => (c.usus && !c.two ? nextStep(...fought(c), c.usus) : undefined);
/** In log odds, for the one who comes on. */
export const taughtLean = (c: Conquest, a: Army | undefined, foe: Army | undefined, at: string): number => { const n = skilled(c); return !n ? 0 : a?.side === c.me ? n * PER.lean : (foe ? foe.side : c.towns[at].owner) === c.me ? -n * PER.lean : 0; };
export const taughtSea = (c: Conquest, side: 0 | 1): number => skilled(c) * PER.odds * (side === c.me ? 1 : -1);
export const clearer = (c: Conquest): number => clearOf(skilled(c));
/** The pace, for a war that is beginning. */
export const atPace = (c: Conquest, by: Growth | undefined): Conquest => { if (by && !c.two) c.usus = by; else delete c.usus; return c; };
export const isPace = (x: unknown): boolean => GROWTHS.includes(x as Growth);
