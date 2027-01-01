// "Ask your officers" (R880): they fill in the orders that plain sense would give, from what can be seen, and say why in a line. He can
// change them before the trumpet. They see no more than he does, and nobody tells him what the enemy will really do (R743).
import { useState } from 'preact/hooks';
import { laneName, type Acies, type Order } from '../engine/acies';
import { plainMoves, plainOrders, plainSignals } from '../engine/conquest/augur';
import type { Move, Obsidio } from '../engine/obsidio';
import type { Navalia, Signal } from '../engine/navalia';

/** why, by what stands over them */
const FOR: Record<string, string> = { still: 'they stand and wait', loose: 'they are at ease', column: 'they are in column', gaps: 'there are gaps in their line', stir: 'they will likely come on', close: 'they are closing up to charge' };
/** The reason for the first order on the field. */
export function whyField(a: Acies, o: Order): string {
  const e = a.foe[o.to ?? o.lane], b = a.mine[o.lane], sign = a.mind?.sign[o.lane] ?? '';
  if (o.act === 'reserve') return b.up ? 'they are near breaking' : 'the line is open there';
  if (o.act === 'ride') return 'they lose heart there';
  if (o.act === 'wheel') return !a.foe[o.lane].up ? 'nobody is left before them' : 'it takes the next ones in the side';
  if (o.act === 'press' && e && e.nerve < 36) return 'the men there are shaken';
  if (o.act === 'press' && e && e.tired > 45) return 'the men there are tired';
  if (o.act === 'hold' && sign === 'close') return b.nerve < 45 ? 'your men there are too shaken to step back' : 'a charge may break on them';
  if (o.act === 'hold' && sign !== 'stir') return 'that is safest there';
  return FOR[sign] ?? 'the men there look weak';
}
type Of = { k: 'field'; x: Acies; set: (l: Order[]) => void; say: (o: Order) => string } | { k: 'siege'; x: Obsidio; set: (l: Move[]) => void; say: (o: Move) => string } | { k: 'sea'; x: Navalia; set: (l: Signal[]) => void; say: (o: Signal) => string };
const low = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);
export function Counsel(q: Of) {
  const [said, setSaid] = useState<{ t: number; line: string }>();
  const tell = (l: string[], why?: string) => setSaid({ t: q.x.turn, line: l.length ? l.map((t, i) => `${low(t)}${!i && why ? `, for ${why}` : ''}`).join('; ') : 'wait this turn' });
  const ask = () => { if (q.k === 'field') { const l = plainOrders(q.x); q.set(l); tell(l.map(q.say), l[0] && whyField(q.x, l[0])); } else if (q.k === 'siege') { const l = plainMoves(q.x); q.set(l); tell(l.map(q.say)); } else { const l = plainSignals(q.x); q.set(l); tell(l.map(q.say)); } };
  return said?.t === q.x.turn ? <span class="fg-counsel" role="status">Your officers: {said.line}.</span> : <button type="button" class="linkish fg-counsel" data-counsel onClick={ask}>Ask your officers</button>;
}
/** "press, your middle": an order as they would say it */
export const spoken = (a: Acies, verb: string, o: Order): string => (o.lane >= 0 ? `${verb}, ${laneName(a, o.lane)}` : verb);
