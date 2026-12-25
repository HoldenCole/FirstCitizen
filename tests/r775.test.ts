// R775: "What is this?" answers on the map of the known world too: for every country, short, true, and never what anyone means to do.
import { expect, it } from 'vitest';
import '../src/ui/conquest';
import '../src/engine/conquest/modules';
import { ERAS } from '../src/data/conquest/orbis';
import { barred, hostsOf, KEYS, newOrbis, oddsOf, seatOf, wayTo } from '../src/engine/conquest/orbis';
import { landSays, orbisTable } from '../src/ui/orbisAsk';
import { pct } from '../src/ui/conquestKit';

const short = (t: string): void => { for (const s of t.split(/(?<=[.:]) /)) expect(s.split(/\s+/).length, s).toBeLessThanOrEqual(12); };
it('says something of every country, in lines of twelve words, with the chance that the button has', () => {
  let odds = 0; for (const era of ERAS) for (let me = 0; me < era.powers.length; me++) { const o = newOrbis(era.id, me, 'even', 7), h = hostsOf(o, me)[0], was = JSON.stringify(o);
    for (const k of KEYS) { const x = landSays(o, k, h); short(x.head); short(x.more!); expect(`${x.head} ${x.more}`).not.toMatch(/undefined|NaN/); const way = k === h.at ? undefined : wayTo(o, h, k); if ((way === 'attack' || way === 'land') && !o.realms.some((_q, i) => seatOf(o, i) === k)) { odds++; expect(x.head).toContain(pct(oddsOf(o, h, k)!)); } if (way === 'land') expect(barred(o, me, k)).toBe(true); }
    expect(landSays(o, seatOf(o, me), h).head).toContain('your seat'); o.realms[me].moved = 3; expect(landSays(o, seatOf(o, me), h).head).toContain('last seat'); delete o.realms[me].moved; expect(JSON.stringify(o)).toBe(was); }
  expect(odds).toBeGreaterThan(5);
});
it('has an answer for each part that the page draws', () => { const o = newOrbis('five', 0, 'even', 7), l = orbisTable(o, hostsOf(o, 0)[0]).map(([q]) => q); for (const q of ['.orb-at', '.orb-roll li', '.cq-date', '.cq-top .cq-count', '.fg-verb', '.cq-go']) expect(l).toContain(q); });
