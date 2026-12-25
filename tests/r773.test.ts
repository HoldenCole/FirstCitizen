// R773: small faults that a buyer named. The evening of a battle is still his after he has left and come back, and the page does not say that a body had no order when the reserve was sent to it.
import { expect, it } from 'vitest';
import '../src/ui/conquest';
import '../src/engine/conquest/modules';
import { readFileSync } from 'node:fs';
import { march, newConquest, settleFight } from '../src/engine/conquest/rules';
import { aftermath, choicesAfter, nightfall } from '../src/engine/conquest/after';
import { pack, unpack } from '../src/engine/conquest/save';
import { laneName, ordersFor } from '../src/engine/acies';
import { playField } from '../src/engine/conquest/tale';
import { fieldTurn, newGreat, overOf } from '../src/engine/conquest/pugnae';

function won() { for (let s = 1; s < 40; s++) for (const k of Object.keys(newConquest('hannibal', 0, 'even', 1).towns)) { const c = newConquest('hannibal', 0, 'even', s), me = c.armies.find((a) => a.side === 0)!, he = c.armies.find((a) => a.side === 1)!; if (c.armies.some((a) => a.at === k)) continue; he.at = k; me.steps = 2; if (!march(c, me, k) || !c.fight) continue; const r = settleFight(c, 1)!; nightfall(c, r); if (c.eve) return { c, r }; } throw new Error('no such day'); }
it('his own war opened again asks for the evening once more, and gives the same for the same answer', () => {
  const { c, r } = won(), t = pack(c), a = unpack(t, true)!, b = unpack(t, true)!; expect(a.eve).toBeDefined(); expect(choicesAfter(a, a.eve!)).toEqual(choicesAfter(c, r));
  aftermath(a, a.eve!, 'chase'); aftermath(b, b.eve!, 'chase'); expect(a).toEqual(b); expect(a.eve).toBeUndefined(); expect(unpack(t)!.eve).toBeUndefined();
  expect(readFileSync('src/ui/conquestKeep.ts', 'utf8')).toContain('unpack(t, true)');
});
it('never "without an order" of a body that was sent the reserve in that turn', () => {
  let came = 0, none = 0; for (let s = 0; s < 80; s++) { const g = newGreat('cannae', (s % 2) as 0 | 1, 'hard', 5 + s * 31); while (!overOf(g)) {
    const a = g.a!, all = a.mine.flatMap((_b, i) => ordersFor(a, i).filter((o) => o.act === 'reserve')), o = a.turn > 1 && all.length ? all[s % all.length] : undefined, n = g.told?.length ?? 0, who = o && laneName(a, o.lane).replace(/^your /, ''); playField(g, g as never, a, o ? [o] : [], () => 0.5, () => { fieldTurn(g, o ? [o] : []); });
    for (const x of g.told?.[n]?.ill ?? []) { if (x.includes('though the reserve came')) { came++; expect(o).toBeDefined(); } if (x.includes('without an order')) { none++; if (who) expect(x.toLowerCase()).not.toContain(who.toLowerCase()); } } } }
  expect(came).toBeGreaterThan(0); expect(none).toBeGreaterThan(0);
});
