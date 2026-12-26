// "First command" (R733): how the other side plays the small war that teaches. He thinks with the head of foe.ts, and here is
// what is laid on top of it: he has one army at a time and never a large one, he leaves you two turns to look about, and then he
// comes to you, so that there is a battle to be fought before the walls. Every other war is played without this file.
import { FIRST, type Kind } from '../../data/conquest';
import { grudge } from './duxWar';
import { leaveHim } from './legatus';
import { missing, musters, seatOf, whyNot, buy, type Buy } from './rules';
import { armiesOf, armyAt, near, type Army, type Conquest, type Who } from './state';

export const isFirst = (c: Conquest): boolean => c.war === FIRST.id;
/** The turn on which he stops waiting at Castulo. */
export const WAKES = 3;
/** What he would rather do in this war than his head tells him: a sum added to what a step is worth to him. */
export function urge(c: Conquest, a: Army, to: string | undefined): number {
  if (!isFirst(c) || a.side === c.me) return grudge(c, a, to) + leaveHim(c, a, to);
  if (c.turn < WAKES) return to ? -30 : 0;
  // while you stand on the road to New Carthage he throws himself into it: there is an army to be beaten before the walls, and
  // the walls are still there when it is beaten (lesson.ts 'hold')
  const seat = seatOf(c, a.side); if (c.turn >= WAKES && c.towns[seat].owner === a.side && !armyAt(c, seat, c.me) && c.turn <= WAKES + 3 && armiesOf(c, c.me).some((x) => near(c, seat).some((n) => n.to === x.at && !n.sea))) return a.at === seat ? (to ? -30 : 20) : to === seat ? 40 : 0;
  // he goes for the army that is in his country, if he is beside it, and only then for anything else
  const mine = armiesOf(c, c.me).find((x) => near(c, a.at).some((n) => n.to === x.at && !n.sea));
  // beaten twice by one who sits where he is, he comes again only when the odds are worth it (R831): he threw himself at the same town seven times and more
  if (mine && c.tally.won >= 2 && (mine.sat ?? 0) >= 2) return 0;
  if (mine && c.turn >= WAKES + 1) return to === mine.at ? 40 : 0;
  return to && armyAt(c, to, c.me) ? 0 : to ? -4 : 0;
}
/** His silver: his ranks filled, a band more when the war grows long, and another army only when he has none. True: it is done here. */
export function spendLittle(c: Conquest, side: Who): boolean {
  if (!isFirst(c) || side === c.me) return false;
  const put = (b: Buy, a?: Army): boolean => !whyNot(c, side, b, a) && buy(c, side, b, a), a = armiesOf(c, side)[0];
  if (!a) { const at = musters(c, side)[0]; if (at) put({ what: 'army', at }); return true; }
  if (missing(a) >= 60) put({ what: 'fill' }, a);
  const want: Kind = a.units.some((u) => u.k === 'horse') ? 'foot' : 'horse';
  if (a.units.length < (c.turn > WAKES + 3 ? 4 : 3)) put({ what: 'band', kind: want }, a);
  return true;
}
/** "Show the enemy's next move": off, on the map and in every battle. The one place that a setting has to turn (R743). */
export const NEXT = { always: false }; // the setting (ui/playTable.tsx) sets it, when a war is opened
/** Is his next move on the page? In the small war until the first battle is over; then never again, in any war. */
export const showsNext = (c: Conquest): boolean => !c.two && NEXT.always || (isFirst(c) && c.tally.won + c.tally.lost === 0);
