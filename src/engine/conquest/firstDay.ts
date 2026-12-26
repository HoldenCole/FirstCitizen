// The first battle of the first war (R744) is fought with three orders: hold, press, give ground. The reserve and the wheel come to
// them when there is something to do with them, and only then: a body that wavers or is gone, a body that nobody stands before any
// more. Everything else there is on a field waits for the second battle. No rule is another: these are fewer buttons, not fewer men.
import { giveOrder, ordersFor, ordersLeft, worth, type Acies, type Order } from '../acies';
import { isFirst } from './first';
import { green, greenAt, type Conquest } from './state';

export const firstDay = (c: Conquest): boolean => (isFirst(c) && c.tally.won + c.tally.lost === 0) || green(c);
/** ...and the one after it (R789): the signs are new there, and the great things (a move of the whole line, a spell in the front rank) wait one battle more. Six orders became twelve overnight. */
export const learning = (c: Conquest): boolean => (isFirst(c) && c.tally.won + c.tally.lost < 2) || (!!greenAt(c) && (c.column ?? c.tally).won + (c.column ?? c.tally).lost < 2);
/** what has a place among the orders on that day, though it may be empty (ui/orderSlots.ts) */
export const FEW: readonly string[] = ['hold', 'press', 'give', 'reserve', 'wheel<', 'wheel>'];
/** Their hearts at which the reserve is wanted: lesson.ts 'reserve' says it at the same. */
export const WAVERS = 32;
/** The orders of that day for one body. */
export const fewOrders = (a: Acies, i: number): Order[] => ordersFor(a, i).filter((o) => o.act === 'hold' || o.act === 'press' || o.act === 'give' || (o.act === 'wheel' ? a.mine[i].up && !a.foe[i].up && a.foe[o.to!]?.up && Math.abs(o.to! - i) === 1 : o.act === 'reserve' && (!a.mine[i].up || a.mine[i].nerve < WAVERS)));
/** The best of them, for the hand that teaches: as acies.ts wiseOrders, among these only. */
export function wiseFew(a: Acies): Order[] {
  const all = a.mine.flatMap((_b, i) => fewOrders(a, i)); let best: Order[] = [], top = worth(a, []);
  const see = (o: Order[]): void => { const v = worth(a, o); if (v > top + 1e-9) { top = v; best = o; } };
  all.forEach((o, i) => { see([o]); if (ordersLeft(a, [o]) > 0) for (const q of all.slice(i + 1)) { const two = giveOrder(a, [o], q); if (two.length === 2) see(two); } });
  return best;
}
