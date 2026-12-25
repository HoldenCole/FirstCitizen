// The great moments of a battle, called out while they happen (R788). One buyer closed the trap at Cannae and nobody said so: it was told on the
// last page, among the sums. Each is said once in a day, before anything else that the turn has to tell.
import { inside } from '../ductus';
import type { Acies, Order } from '../acies';

export const GREATS = {
  pocket: 'The pocket closes on them, from both sides.', jaws: 'The hollow closes on them.', hook: 'Your wing comes in behind them.',
  cut: 'Their middle is gone: you have cut their army in two.', wings: 'Both their wings are gone. Their middle stands alone.', lone: 'One of theirs still stands. The rest are running.',
} as const;
export type Great = keyof typeof GREATS;
export const isGreat = (t: string | undefined): boolean => !!t && Object.values(GREATS).some((g) => t.startsWith(g));
/** What this turn was, if it was one of those. `was`: who stood before it. */
export function greatOf(a: Acies, orders: readonly Order[], was: { mine: readonly boolean[]; foe: readonly boolean[] }): Great | undefined {
  const x = a.last; if (!x || a.over) return undefined; const n = a.foe.length, mid = n >> 1, up = a.foe.map((b) => b.up), fell = up.some((u, i) => was.foe[i] && !u), left = up.filter(Boolean).length, gain = x.foe.reduce((p, v) => p + v, 0) - x.mine.reduce((p, v) => p + v, 0);
  const turned = orders.filter((o) => o.act === 'wheel' && o.to === mid && Math.abs(o.lane - mid) === 1 && was.mine[o.lane]).length, m = a.man;
  if (n === 5 && gain > 0 && was.foe[mid] && x.foe[mid] >= 20) { if (a.rule === 'cannae1' && turned > 1) return 'pocket'; if (m?.k === 'jaws' && inside(a)) return 'jaws'; }
  if (fell && left === 1 && n >= 3) return 'lone';
  if (was.foe[mid] && !up[mid] && up.slice(0, mid).some(Boolean) && up.slice(mid + 1).some(Boolean)) return 'cut';
  if (n === 5 && fell && up[mid] && !up[0] && !up[4] && (was.foe[0] || was.foe[4])) return 'wings';
  if (n === 5 && gain > 0 && m && (m.k === 'hook0' || m.k === 'hook4') && m.on < a.turn - 1) return 'hook';
  return undefined;
}
