// A scene that has been read before in this life is told in other words (R542b; the words are in data/retold.ts). The way
// is chosen when the scene comes to the front of the queue and kept in its ctx (`rt`), so it does not change while it is
// open: the scene's own words the first time, then each of the others in turn. No dice.
import type { GameState, PendingEvent } from './types';
import type { EventDef } from './events';
import { RETOLD } from '../data/retold';

const wrapped = new WeakSet<EventDef>();

/** The text of a scene in the words of way `n` (0: its own). */
export function retoldText(id: string, text: string, n: number): string {
  const r = RETOLD[id], way = r && n > 0 ? r.ways[(n - 1) % r.ways.length] : undefined;
  return way ? r.of.reduce((t, re, i) => (way[i] ? t.replace(re, way[i]) : t), text) : text;
}

/** Choose the words of the scene now shown. */
export function retell(s: GameState, pe: PendingEvent | undefined, ev: EventDef | undefined): void {
  const r = pe && RETOLD[pe.eventId];
  if (!pe || !ev || !r) return;
  if (!wrapped.has(ev)) {
    wrapped.add(ev);
    const own = ev.text, id = pe.eventId;
    ev.text = (g, c) => retoldText(id, own(g, c), Number(c.rt ?? 0));
  }
  if (pe.ctx.rt !== undefined || (r.home && !s.player.inRome)) return;
  const key = `rt_${pe.eventId}${r.by ? `_${pe.ctx[r.by] ?? ''}` : ''}`, n = s.flags[key] ?? 0;
  pe.ctx = { ...pe.ctx, rt: n % (r.ways.length + 1) };
  s.flags[key] = n + 1;
}
