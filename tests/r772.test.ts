// R772: an army that was destroyed leaves a gap. While its side has another in the field it raises no new one for two turns.
import { expect, it } from 'vitest';
import '../src/ui/conquest';
import '../src/engine/conquest/modules';
import { newOrbis, whyNot as orbisNot, landsOf, hostAt, hostsOf } from '../src/engine/conquest/orbis';
import { armyFell, buy, march, MOURNS, musters, newConquest, settleFight, whyNot } from '../src/engine/conquest/rules';
import { pack, unpack } from '../src/engine/conquest/save';

it('no new army for two turns, on either side, while there is another; and with none left at once', () => {
  for (const side of [0, 1] as const) {
    const c = newConquest('hannibal', side, 'even', 3); c.silver = [60, 60]; c.turn = 8; const at = musters(c, side)[0]; expect(at).toBeTruthy(); c.armies = c.armies.filter((a, i, l) => a.side !== side || l.findIndex((x) => x.side === side) === i); const b = { what: 'army', at: musters(c, side)[0] } as const;
    expect(whyNot(c, side, b)).toBeUndefined(); armyFell(c, side); expect(whyNot(c, side, b)).toContain(`no new one for ${MOURNS + 1} more turns`); expect(whyNot(c, side, b)!.split(' ').length).toBeLessThanOrEqual(12); expect(buy(c, side, b)).toBe(false);
    expect(unpack(pack(c))!.fallen).toEqual(c.fallen); expect(unpack(pack({ ...c, fallen: 'x' as never }))).toBeUndefined(); c.turn += MOURNS + 1; expect(whyNot(c, side, b)).toBeUndefined();
    c.turn -= 1; c.armies = c.armies.filter((a) => a.side !== side); expect(whyNot(c, side, b)).toBeUndefined();
  }
});
it('a battle that leaves nobody of his army is counted', () => {
  let n = 0; for (let s = 0; s < 20; s++) { const c = newConquest('hannibal', 0, 'even', s * 13 + 2), he = c.armies.find((a) => a.side === 1 && !a.chief.general)!, /* Hannibal himself gets away in Italy (R820) */ me = c.armies.find((a) => a.side === 0)!; c.turn = 9; me.steps = 2; he.units = he.units.slice(0, 1).map((u) => ({ ...u, men: 30 }));
    const road = Object.keys(c.towns).filter((k) => k !== me.at); for (const k of road) { he.at = k; if (c.armies.some((a) => a !== he && a.at === k)) continue; c.towns[k].garr = 0; if (march(c, me, k)) break; me.steps = 2; } if (!c.fight) continue; const r = settleFight(c, 1)!; if (r.destroyed === 'his') { n++; expect(c.fallen?.[1]).toBe(9); expect(c.fallen?.[0]).toBe(0); } }
  expect(n).toBeGreaterThan(3);
});
it('and so it is in the known world', () => {
  const o = newOrbis('five', 0, 'even', 5), r = o.realms[0]; r.silver = 60; for (const k of ['padus', 'sardinia', 'illyricum', 'massilia', 'noricum', 'sicilia', 'gallia']) if (k in o.owner) o.owner[k] = 0;
  const at = landsOf(o, 0).find((k) => !hostAt(o, k))!, b = { what: 'host', at } as const; if (hostsOf(o, 0).length > 1) o.hosts = o.hosts.filter((h) => h.p !== 0 || h === hostsOf(o, 0)[0]);
  expect(orbisNot(o, 0, b)).toBeUndefined(); r.lost = o.turn; expect(orbisNot(o, 0, b)).toContain('An army was lost'); o.turn += MOURNS + 1; expect(orbisNot(o, 0, b)).toBeUndefined();
});
