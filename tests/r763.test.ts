// R763: the known world: five or six powers, one battle a country, and nobody told what the others will do.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { BORDERS, COUNTRIES, CROSSINGS, ERAS } from '../src/data/conquest/orbis';
import { settleFight } from '../src/engine/conquest/rules';
import { alive, buy, decided, endTurn, evening, goodOrbis, hostAt, hostsOf, income, KEYS, landsOf, mostHosts, newOrbis, oddsOf, power, seatOf, waysOf, whyNot, type Orbis } from '../src/engine/conquest/orbis';
import { autoTurn, step } from '../src/engine/conquest/orbisMind';

const fight = (o: Orbis): void => { for (let i = 0; i < 6 && o.fight; i++) { if (o.fight.c.fight) settleFight(o.fight.c); evening(o); } expect(o.fight).toBeUndefined(); };
const whole = (o: Orbis): void => {
  for (const k of KEYS) { expect(o.garr[k], k).toBeGreaterThanOrEqual(0); expect(o.hosts.filter((x) => x.at === k).length, `${k} turn ${o.turn}`).toBeLessThanOrEqual(1); }
  for (const x of o.hosts) { expect(o.realms[x.p].fell).toBeUndefined(); expect(x.units.length).toBeGreaterThan(0); expect(x.units.length).toBeLessThanOrEqual(8); expect(x.units.every((u) => u.men > 0 && u.men <= 100)).toBe(true); }
  for (const p of alive(o)) { expect(o.owner[seatOf(o, p)], power(o, p).name).toBe(p); expect(o.realms[p].silver).toBeGreaterThanOrEqual(0); expect(Number.isInteger(o.realms[p].silver)).toBe(true); expect(hostsOf(o, p).length).toBeLessThanOrEqual(3); }
};

describe('the map', () => {
  it('is one land, and every power begins on it with a seat that has walls or a country that is its own', () => {
    const seen = new Set(['italia']), all = [...BORDERS, ...CROSSINGS]; for (let i = 0; i < 40; i++) for (const [a, b] of all) if (seen.has(a) || seen.has(b)) { seen.add(a); seen.add(b); } expect([...seen].sort()).toEqual(Object.keys(COUNTRIES).sort());
    for (const e of ERAS) { const l = e.powers.flatMap((q) => q.lands); expect(new Set(l).size).toBe(l.length); for (const q of e.powers) expect(q.lands).toContain(q.seat); }
  });
});

describe('the rules', () => {
  it('whatever is offered can be done, in every season, and a game kept half way is the same game', () => {
    for (const e of ERAS) for (let me = 0; me < e.powers.length; me++) {
      let o = newOrbis(e.id, me, 'even', 900 + me);
      for (let t = 0; t < 14 && o.phase !== 'over'; t++) {
        for (const x of o.hosts) { const was = x.done; delete x.done; for (const { to, way } of waysOf(o, x)) { const p = oddsOf(o, x, to); if (way === 'move' || way === 'sit') expect(p).toBeUndefined(); else { expect(p, `${e.id} ${x.at} to ${to}, ${way}, turn ${o.turn}`).toBeGreaterThan(0); expect(p).toBeLessThan(1); } } if (was) x.done = was; }
        const y = JSON.parse(JSON.stringify(o)) as Orbis; expect(goodOrbis(y)).toBe(true); autoTurn(o, fight); autoTurn(y, fight); expect(JSON.stringify(y)).toBe(JSON.stringify(o)); o = y; whole(o);
      }
    }
  });
  it('the odds are looked at without a change to anything', () => { const o = newOrbis('five', 0, 'even', 3), was = JSON.stringify(o); for (const x of o.hosts) for (const { to } of waysOf(o, x)) oddsOf(o, x, to); expect(JSON.stringify(o)).toBe(was); });
  it('a game ends, now one way and now the other, and no power has the world by itself', () => {
    const won = new Map<string, number>(); let long = 0;
    for (const e of ERAS) for (let me = 0; me < e.powers.length; me++) for (let s = 0; s < 3; s++) { const o = newOrbis(e.id, me, 'easy', s * 31 + me * 7 + 1); for (let t = 0; t < 90 && o.phase !== 'over'; t++) autoTurn(o, fight); if (o.phase !== 'over') long++; else if (o.won) { won.set(`${e.id}${me}`, 1); expect(alive(o)).toEqual([me]); expect(o.turn).toBeGreaterThan(8); } else expect(o.realms[me].fell).toBeTruthy(); }
    expect(won.size).toBeGreaterThan(2); expect(long).toBeLessThan(8);
  });
  it('nobody takes a seat in the first year, and a seat that falls takes the power with it', () => {
    for (let s = 0; s < 20; s++) { const o = newOrbis('five', s % 5, 'even', s * 13 + 2); for (let t = 0; t < 60 && o.phase !== 'over'; t++) autoTurn(o, fight); for (const [p, r] of o.realms.entries()) if (r.fell) { expect(r.fell.turn).toBeGreaterThan(p === o.me || r.fell.by === o.me ? 1 : 4); expect(hostsOf(o, p)).toHaveLength(0); if (p !== o.me) expect(landsOf(o, p)).toHaveLength(0); else expect(o.phase, `the war goes on without him, ${s}`).toBe('over'); } }
  });
  it('gold buys no endless army: bands over the first eight are paid for, and more armies want more countries', () => {
    const o = newOrbis('five', 0, 'even', 5), x = hostsOf(o, 0)[0]; o.realms[0].silver = 200; const was = income(o, 0); expect(mostHosts(o, 0)).toBe(1); expect(whyNot(o, 0, { what: 'host', at: 'sicilia' })).toBeTruthy();
    while (!whyNot(o, 0, { what: 'band', kind: 'foot' }, x)) buy(o, 0, { what: 'band', kind: 'foot' }, x); expect(x.units).toHaveLength(8); expect(buy(o, 0, { what: 'host', at: 'sicilia' })).toBe(false);
    for (const k of ['padus', 'massilia', 'illyria', 'graecia', 'gallia', 'hiberus']) o.owner[k] = 0; expect(buy(o, 0, { what: 'host', at: 'sicilia' })).toBe(true); const y = hostAt(o, 'sicilia')!; while (!whyNot(o, 0, { what: 'band', kind: 'foot' }, y)) buy(o, 0, { what: 'band', kind: 'foot' }, y); const full = income(o, 0); o.hosts = o.hosts.filter((z) => z !== y); expect(income(o, 0)).toBeGreaterThan(full); expect(was).toBeGreaterThan(0);
  });
  it('a garrison that has no hope is not shown to the player, and an army of the player\'s always is', () => {
    let quiet = 0, shown = 0;
    for (let s = 0; s < 30; s++) { const o = newOrbis('five', s % 5, 'even', s * 17 + 9); for (let t = 0; t < 8 && o.phase !== 'over'; t++) { endTurn(o); for (let i = 0; i < 200 && o.phase === 'theirs'; i++) { step(o); if (o.fight) { const own = o.fight.d !== undefined && !o.fight.levy; if (decided(o)) { quiet++; expect(own).toBe(false); } if (o.fight) { shown++; fight(o); } } } } }
    expect(quiet).toBeGreaterThan(5); expect(shown).toBeGreaterThan(5);
  });
});

it('a broken page of the shelf is not opened', () => {
  const o = newOrbis('five', 1, 'even', 4), bad = (f: (x: Orbis) => void): boolean => { const x = JSON.parse(JSON.stringify(o)) as Orbis; f(x); return goodOrbis(x); };
  expect(bad(() => {})).toBe(true); for (const x of [null, 3, 'five', {}, { v: 1, era: 'five', me: 9 }]) expect(goodOrbis(x)).toBe(false);
  expect(bad((x) => { x.me = 9; })).toBe(false); expect(bad((x) => { x.era = 'none' as never; })).toBe(false); expect(bad((x) => { delete (x.owner as Record<string, unknown>).italia; })).toBe(false); expect(bad((x) => { x.hosts[0].at = 'nowhere'; })).toBe(false);
});
