// Conquest: what you can see (R743). His next march is never shown: only where his armies stand that are a step from your
// towns or armies, and by which road they came. Of the others you know where they were seen last. On the easy level everybody
// is seen; on the hard one only what is near your armies, or before your gates. For a silver riders look at one place more.
import { shutRoad } from './boons';
import { armiesOf, armyAt, has, near, other, placeOf, type Army, type Conquest } from './state';

export interface Glimpse { at: string; turn: number; n: number }
export const RIDERS = 1;
/** Do your men look on this place now? */
export function sees(c: Conquest, at: string): boolean {
  if (c.level === 'easy' || c.show || c.phase === 'over') return true;
  const r = c.riders; if (r && r.turn === c.turn && (r.at === at || near(c, r.at).some((n) => n.to === at))) return true;
  const own = (k: string): boolean => c.towns[k].owner === c.me || !!armyAt(c, k, c.me);
  if (own(at)) return true;
  return near(c, at).some((n) => (c.level === 'hard' ? !!armyAt(c, n.to, c.me) || (c.towns[n.to].owner === c.me && !n.sea && placeOf(c, n.to).rank !== 'open') : own(n.to)));
}
/** An army of his that stands there and is seen. */
export const seenAt = (c: Conquest, at: string): Army | undefined => { const a = armyAt(c, at, other(c.me)); return a && sees(c, at) ? a : undefined; };
/** What is seen is remembered: where, when, and how many bands. Of an army that is gone nothing is kept. */
export function look(c: Conquest): void {
  const l = (c.seen ??= {}); for (const id of Object.keys(l)) if (!c.armies.some((a) => a.id === Number(id))) delete l[Number(id)];
  for (const a of armiesOf(c, other(c.me))) if (sees(c, a.at)) l[a.id] = { at: a.at, turn: c.turn, n: a.units.length };
}
/** Armies that are not in sight, where they were seen last. */
export const ghosts = (c: Conquest): (Glimpse & { a: Army })[] => armiesOf(c, other(c.me)).filter((a) => !sees(c, a.at) && c.seen?.[a.id]).map((a) => ({ a, ...c.seen![a.id] }));
/** Where an army can be when its next turn is over: that is a fact of roads and legs, and says nothing of what he has in mind. */
export function reach(c: Conquest, a: Army): string[] {
  const n = has(a, 'march') ? 2 : 1, out = new Set<string>(); let l = [a.at];
  for (let k = 0; k < n; k++) l = l.flatMap((at) => near(c, at).filter((x) => x.sea || !shutRoad(c, at, x.to, has(a, 'march'))).map((x) => x.to)).filter((x) => x !== a.at && !out.has(x) && (out.add(x), true));
  return [...out];
}
/** The strongest army of his in sight that can be there next turn. */
export const comes = (c: Conquest, at: string): Army | undefined => armiesOf(c, other(c.me)).filter((a) => a.at !== at && sees(c, a.at) && reach(c, a).includes(at)).sort((x, y) => y.units.length - x.units.length)[0];

/** Riders: once in a turn, to a place that is out of sight. They see what stands there and a step around it, and what trick he has ready. */
export const canRide = (c: Conquest, at: string): string | true | undefined => (c.phase !== 'mine' || c.fight || (sees(c, at) && near(c, at).every((n) => sees(c, n.to))) ? undefined : c.riders?.turn === c.turn ? 'Riders are out already' : c.silver[c.me] < RIDERS ? `${RIDERS} silver` : true);
export function ride(c: Conquest, at: string): Army[] {
  if (canRide(c, at) !== true) return []; c.silver[c.me] -= RIDERS; c.riders = { at, turn: c.turn }; look(c);
  return armiesOf(c, other(c.me)).filter((a) => a.at === at || near(c, at).some((n) => n.to === a.at));
}
/** Is his trick known? Only to riders, and on the easy level. */
export const trickSeen = (c: Conquest): boolean => c.level === 'easy' || !!c.show || c.riders?.turn === c.turn;
