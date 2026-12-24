// "First command" (R733): how the other side plays the small war that teaches. He thinks with the head of foe.ts, and here is
// what is laid on top of it: he has one army at a time and never a large one, he leaves you two turns to look about, and then he
// comes to you, so that there is a battle to be fought before the walls. Every other war is played without this file.
import { FIRST, type Kind } from '../../data/conquest';
import { missing, musters, whyNot, buy, type Buy } from './rules';
import { armiesOf, armyAt, near, other, type Army, type Conquest, type Who } from './state';

export const isFirst = (c: Conquest): boolean => c.war === FIRST.id;
/** The turn on which he stops waiting at Castulo. */
export const WAKES = 3;
/** What he would rather do in this war than his head tells him: a sum added to what a step is worth to him. */
export function urge(c: Conquest, a: Army, to: string | undefined): number {
  if (!isFirst(c) || a.side === c.me) return 0;
  if (c.turn < WAKES) return to ? -30 : 0;
  // he goes for the army that is in his country, if he is beside it, and only then for anything else
  const mine = armiesOf(c, c.me).find((x) => near(c, a.at).some((n) => n.to === x.at && !n.sea));
  if (mine && c.turn >= WAKES + 1) return to === mine.at ? 40 : 0;
  return to && armyAt(c, to, c.me) ? 0 : to ? -4 : 0;
}
/** His silver: his ranks filled, a few men more, and another army only when he has none. True: it is done here. */
export function spendLittle(c: Conquest, side: Who): boolean {
  if (!isFirst(c) || side === c.me) return false;
  const put = (b: Buy, a?: Army): boolean => !whyNot(c, side, b, a) && buy(c, side, b, a), a = armiesOf(c, side)[0];
  if (!a) { const at = musters(c, side)[0]; if (at) put({ what: 'army', at }); return true; }
  if (missing(a) >= 60) put({ what: 'fill' }, a);
  const want: Kind = a.units.some((u) => u.k === 'horse') ? 'foot' : 'horse';
  if (a.units.length < (c.turn < WAKES ? 4 : 6)) put({ what: 'band', kind: want }, a);
  return true;
}
/** the army of the other side, for the words of the lessons */
export const hisArmy = (c: Conquest): Army | undefined => armiesOf(c, other(c.me))[0];
