// Conquest: a march is taken back (R761). A press on a town of your own sends the army there at once, and whoever only wanted to
// look at the town had marched. It can be taken back while it has cost nothing and shown nothing: no dice, no battle, no news, and
// no place in sight that was not in sight before. Nobody scouts with it.
import { canGo } from './rules';
import { sees } from './sight';
import type { Army, Conquest } from './state';

export interface Regret { was: string; id: number }
interface Before extends Regret { to: string; rng: string; saw: string[] }
const dice = (c: Conquest): string => JSON.stringify(c.rng), sight = (c: Conquest): string[] => Object.keys(c.towns).filter((k) => sees(c, k));
/** What there was before a march, where it is one that could be taken back. */
export const before = (c: Conquest, a: Army, to: string): Before | undefined => (c.phase === 'mine' && !c.fight && canGo(c, a).some((g) => g.to === to && g.way === 'move') ? { was: JSON.stringify(c), id: a.id, to, rng: dice(c), saw: sight(c) } : undefined);
/** He has marched: can he be called back? `news`: something was said on the way. */
export const canRegret = (c: Conquest, r: Before | undefined, news: boolean): Regret | undefined => (r && !news && c.phase === 'mine' && !c.fight && dice(c) === r.rng && c.armies.find((x) => x.id === r.id)?.at === r.to && sight(c).every((k) => r.saw.includes(k)) ? { was: r.was, id: r.id } : undefined);
/** Everything as it was. The war stays the same object: the screen and a life hold on to it. */
export function regret(c: Conquest, r: Regret): void { for (const k of Object.keys(c)) delete (c as unknown as Record<string, unknown>)[k]; Object.assign(c, JSON.parse(r.was)); }
