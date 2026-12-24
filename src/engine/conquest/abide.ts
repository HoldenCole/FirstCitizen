// One press that waits on (R744): before a wall until their corn is gone, or behind one until help comes, and over the map while
// hunger works on a town. It stops as soon as something has happened, and says what. The turns are the same turns, one after
// another, with the men on their guard: nothing is given for it, and nothing taken.
import { BREACH, cornFor, isReady, officers, rounds, type Move, type Obsidio } from '../obsidio';
import { asked } from './ask';
import { reachOf, short } from './read';
import { oneMore } from './rules';
import { eats, other, placeOf, type Army, type Conquest } from './state';


// —— in a siege ——
/** Whether there is something to wait for: corn that ends before he must go; for the town, the day of help. */
export const canAbide = (o: Obsidio): boolean => !o.over && o.fate !== 'lost' && (o.side === 'out' ? o.food > 0 && cornFor(o) >= 2 && cornFor(o) <= o.of - o.turn && o.out.heart >= 35 : o.of - o.turn >= 2 && !o.posts.some((p) => p.wall <= BREACH));
/** The orders while he waits: outside, the works are guarded, or the gate; inside, the officers see to it. */
export const watch = (o: Obsidio): Move[] => (o.side === 'in' ? [officers(o, [{ at: -1, act: 'scout' }])].filter((m): m is Move => !!m) /* one of them, and the officers' second beside it, as for whoever gives one order: they stood idle (R747) */ : [0, 1, 2].filter((i) => o.posts[i].work).concat([1, 0, 2].filter((i) => !o.posts[i].work)).slice(0, 2).map((at) => ({ at, act: 'guard' as const })));
/** Waits on: plays turn after turn by `turn`, until something has happened. How many went by, and what it was. */
export function abide(o: Obsidio, turn: (moves: Move[]) => void): { n: number; why: string } {
  for (let n = 1; ; n++) {
    const fell = o.posts.map((p) => p.wall <= BREACH), up = o.posts.map((_p, i) => isReady(o, i)), corn = o.food, own = o.side === 'out' ? o.out : o.in, heart = own.heart; turn(watch(o));
    const b = o.last!, says = b.says.filter((t) => !/^The ring/.test(t));
    const why = o.over ? '' : corn > 0 && o.food <= 0 ? `${o.side === 'out' ? 'Their' : 'Your'} corn is gone` : o.posts.some((p, i) => p.wall <= BREACH && !fell[i]) || o.posts.some((_p, i) => isReady(o, i) && !up[i]) || b.burnt.length || b.stormed.length ? says[0] ?? 'Something stirs at the wall' : says.find((t) => /sally|starv|breach|burnt|flooded/.test(t)) ?? (own.heart < 35 && heart >= 35 ? 'Your men begin to lose heart' : o.turn >= o.of ? 'This is the last round' : undefined);
    if (why !== undefined) return { n, why };
  }
}
export const abideSays = (x: { n: number; why: string }): string => `${x.n === 1 ? 'You wait' : `You wait ${rounds(x.n)}`}. ${x.why ? `${x.why}.` : ''}`.trim();

// —— over the map ——
export interface Watch { army: number; at: string; /** those of his who were a step away when it began */ near: number[] }
const close = (c: Conquest, at: string): number[] => { const seat = oneMore(c, other(c.me)), l = [at, ...(typeof seat === 'string' ? [seat] : [])].map((k) => reachOf(c, k)?.id); return l.filter((x): x is number => x !== undefined); };
/** An army before walls whose people are eating: how many turns hunger still wants. */
export const hungerIn = (c: Conquest, a: Army | undefined): number | undefined => (a && c.phase === 'mine' && !c.fight && !c.two && a.side === c.me && a.camped && c.towns[a.at].owner !== c.me && c.towns[a.at].garr > 0 && eats(c, a) ? c.towns[a.at].garr : undefined);
export const beginWatch = (c: Conquest, a: Army): Watch => ({ army: a.id, at: a.at, near: close(c, a.at) });
/** Why the waiting is over; undefined: it goes on. `bad`: something was lost while he waited, and the news tell it. */
export function endWatch(c: Conquest, w: Watch, bad: boolean): string | undefined {
  const a = c.armies.find((x) => x.id === w.army); if (bad || !a || a.at !== w.at || hungerIn(c, a) === undefined || asked(c)) return '';
  const him = close(c, w.at).find((id) => !w.near.includes(id)); if (him !== undefined) return `${short(c.armies.find((x) => x.id === him)!.chief.name)} is a step away`;
  return c.turn >= c.of ? `This is the last turn, and ${placeOf(c, w.at).name} still holds` : undefined;
}
