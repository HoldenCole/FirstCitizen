// Conquest (R731): the wars are whole, every one of them can be played to its end from either side, thinking wins and rashness
// does not, a war is written down and read again, and the life knows nothing of it.
import { describe, expect, it } from 'vitest';
import { WARS, type WarId } from '../src/data/conquest';
import { newAcies, ordersFor, takeTurn, type Acies } from '../src/engine/acies';
import { act, foretell, handOver, hisStep, rashTurn, spendWell } from '../src/engine/conquest/foe';
import { fightWell, goDown, comeUp } from '../src/engine/conquest/proelium';
import { buy, canGo, canStorm, closeFight, march, masters, newConquest, oddsAt, openFight, seatOf, settleFight, storm, toWin, whyNot, woo } from '../src/engine/conquest/rules';
import { best, laurelOf, pack, praises, unpack } from '../src/engine/conquest/save';
import { armiesOf, dice, eats, held, income, near, other, type Conquest, type Level, type Who } from '../src/engine/conquest/state';
import { deeds, doDeed } from '../src/engine/ordo';
import { rand } from '../src/engine/rng';

type Head = 'even' | 'rash';
// a landing that is won is followed by the battle on the shore, if an army stands there
const settle = (c: Conquest) => { while (c.fight) settleFight(c); };
function campaign(id: WarId, me: Who, level: Level, head: Head, seed: number, fight: (c: Conquest) => void = settle): Conquest {
  const c = newConquest(id, me, level, seed); let turns = 0; foretell(c);
  while (c.phase !== 'over') {
    expect(++turns, `${id} ${me} ends`).toBeLessThan(40); expect(c.phase).toBe('mine');
    if (head === 'rash') { rashTurn(c, me); for (const a of [...armiesOf(c, me)]) { const l = canGo(c, a); if (l.length && rand(dice(c)) < 0.8) march(c, a, l[Math.floor(rand(dice(c)) * l.length)].to); fight(c); if (c.phase === 'mine' && c.armies.includes(a) && canStorm(c, a) && rand(dice(c)) < 0.5) storm(c, a); fight(c); } }
    else { spendWell(c, me, 'even'); for (const a of [...armiesOf(c, me)]) for (let k = 0; k < 3 && c.phase === 'mine' && c.armies.includes(a); k++) { const did = act(c, a, 'even'); fight(c); if (!did || a.steps <= 0) break; } }
    sound(c); if ((c.phase as string) === 'over') break;
    handOver(c); let k = 0; while (c.phase === 'his') { hisStep(c); fight(c); expect(++k).toBeLessThan(40); }
    sound(c);
  }
  return c;
}
/** nothing in the state is out of its bounds */
function sound(c: Conquest): void {
  expect(c.fight).toBeUndefined(); const w = WARS.find((x) => x.id === c.war)!;
  for (const a of c.armies) { expect(a.units.length).toBeGreaterThan(0); expect(a.units.length).toBeLessThanOrEqual(8); expect(w.places[a.at]).toBeTruthy(); for (const u of a.units) { expect(u.men).toBeGreaterThan(0); expect(u.men).toBeLessThanOrEqual(100); } }
  for (const s of [0, 1] as const) { expect(c.silver[s]).toBeGreaterThanOrEqual(0); expect(new Set(armiesOf(c, s).map((a) => a.at)).size).toBe(armiesOf(c, s).length); }
  expect(c.armies.filter((a) => c.armies.some((b) => b.side !== a.side && b.at === a.at))).toHaveLength(0);
}

describe('the wars', () => {
  it.each(WARS.map((w) => [w.id, w] as const))('%s is a map that hangs together', (_id, w) => {
    const keys = Object.keys(w.places); expect(keys.length).toBeGreaterThanOrEqual(10); expect(keys.length).toBeLessThanOrEqual(16);
    for (const [a, b] of [...w.roads, ...w.lanes]) { expect(w.places[a], a).toBeTruthy(); expect(w.places[b], b).toBeTruthy(); }
    for (const [a, b] of w.lanes) { expect(w.places[a].port, a).toBe(true); expect(w.places[b].port, b).toBe(true); }
    const seen = new Set([keys[0]]); for (let k = 0; k < keys.length; k++) for (const [a, b] of [...w.roads, ...w.lanes]) { if (seen.has(a)) seen.add(b); if (seen.has(b)) seen.add(a); } expect(seen.size).toBe(keys.length);
    for (const s of [0, 1] as const) { const c = newConquest(w.id, s, 'even', 3); expect(keys.filter((k) => w.places[k].rank === 'seat' && w.places[k].of === s)).toHaveLength(1); expect(c.towns[seatOf(c, s)].owner).toBe(s); expect(armiesOf(c, s).length).toBeGreaterThan(1); expect(income(c, s)).toBeGreaterThan(3); for (const a of armiesOf(c, s)) { expect(eats(c, a), `${a.chief.name} eats`).toBe(true); expect(near(c, a.at).length).toBeGreaterThan(0); } }
    for (const p of Object.values(w.places)) if (p.of === 2) expect(p.folk).toBeTruthy();
  });
  it('differ from one seed to another, and not for the same seed', () => {
    const at = (seed: number) => JSON.stringify(newConquest('hannibal', 0, 'even', seed)); expect(at(4)).toBe(at(4)); expect(new Set([1, 2, 3, 4, 5, 6].map((k) => { const c = newConquest('hannibal', 0, 'even', k); return JSON.stringify([c.armies.map((a) => [a.at, a.units.length]), c.silver]); })).size).toBeGreaterThan(1);
    expect(JSON.stringify(campaign('gaul', 0, 'even', 'even', 8))).toBe(JSON.stringify(campaign('gaul', 0, 'even', 'even', 8)));
  });
});

describe('a war played by scripts', () => {
  const N = 42, tally = (id: WarId, me: Who, head: Head, level: Level, n = N) => Array.from({ length: n }, (_, k) => campaign(id, me, level, head, k * 7919 + 5)).filter((c) => c.won === me).length;
  it.each(WARS.flatMap((w) => ([0, 1] as const).map((me) => [w.id, me, w.sides[me].name] as const)))('%s, side %i (%s): it ends, thought wins, rashness does not', (id, me) => {
    const wise = tally(id, me, 'even', 'even'), rash = tally(id, me, 'rash', 'even', 8);
    expect(wise, 'neither side is without hope').toBeGreaterThanOrEqual(6); // one in seven, as ever, over 42 wars: 14 were too few to tell
    expect(rash / 8).toBeLessThan(0.3); expect(wise / N).toBeGreaterThan(rash / 8);
    expect(tally(id, me, 'even', 'easy', 16), 'the easy level is easier').toBeGreaterThanOrEqual(8); // the same half, over more wars
  }, 600_000);
  it('is won more often by one who fights his battles well than by one who settles them', () => {
    const fought = (c: Conquest) => { while (c.fight) { openFight(c); fightWell(c, c.fight); closeFight(c); } }; let a = 0, b = 0;
    for (const w of WARS) for (const me of [0, 1] as const) for (let k = 0; k < 3; k++) { if (campaign(w.id, me, 'even', 'even', k * 131 + 7, fought).won === me) a++; if (campaign(w.id, me, 'even', 'even', k * 131 + 7).won === me) b++; }
    expect(a).toBeGreaterThan(b);
  }, 600_000);
});

describe('the rules', () => {
  it('a chance that is shown is the chance that is rolled', () => {
    let won = 0, sum = 0; const n = 400;
    for (let k = 0; k < n; k++) { const c = newConquest('gaul', 0, 'even', k + 1), a = armiesOf(c, 0)[0], w = canGo(c, a).find((x) => x.way === 'field' || x.way === 'sit'); if (!w) continue; const p = oddsAt(c, a, w.to); march(c, a, w.to); if (!c.fight) continue; expect(c.fight.p).toBeCloseTo(p!, 5); sum += c.fight.p; if (settleFight(c)!.won) won++; }
    expect(sum).toBeGreaterThan(20); expect(Math.abs(won - sum) / sum).toBeLessThan(0.25);
  });
  it('silver buys what it says, and never what one has not got', () => {
    const c = newConquest('pharsalus', 1, 'even', 9), a = armiesOf(c, 1)[0], n = a.units.length, was = c.silver[1] = 30;
    expect(buy(c, 1, { what: 'band', kind: 'foot' }, a)).toBe(true); expect(a.units).toHaveLength(n + 1); expect(c.silver[1]).toBeLessThan(was);
    expect(buy(c, 1, { what: 'strat', strat: 'omen' })).toBe(true); expect(whyNot(c, 1, { what: 'strat', strat: 'omen' })).toBeTruthy(); /* another may take its place since R770 (tests/r770.test.ts); the same is not sold twice */ c.silver[1] = 0; expect(buy(c, 1, { what: 'ships' })).toBe(false); expect(c.silver[1]).toBe(0);
  });
  it('a people of neither side can be won over, once a turn at most', () => {
    let yes = 0; for (let k = 1; k <= 30; k++) { const c = newConquest('mithridates', 0, 'even', k); c.silver[0] = 9; if (woo(c, 0, 'chaeronea')) { yes++; expect(c.towns.chaeronea.owner).toBe(0); } expect(woo(c, 0, 'rhodus')).toBeUndefined(); } expect(yes).toBeGreaterThan(5); expect(yes).toBeLessThan(30);
  });
  it('the war is won with his seat and two places in three', () => {
    const c = newConquest('aurelian', 0, 'even', 2), foe = other(0), keys = Object.keys(c.towns); for (const k of keys) c.towns[k].owner = 0; c.towns[seatOf(c, foe)].owner = foe; expect(masters(c, 0)).toBe(false); c.towns[seatOf(c, foe)].owner = 0; expect(masters(c, 0)).toBe(true); for (const k of keys.filter((x) => x !== seatOf(c, foe)).slice(0, keys.length - toWin(c) + 1)) c.towns[k].owner = foe; expect(held(c, 0)).toHaveLength(toWin(c) - 1); expect(masters(c, 0)).toBe(false);
  });
  it('the general can go down into the line once, and what he does there is felt on the field', () => {
    const c = newConquest('hannibal', 1, 'even', 5), a = armiesOf(c, 1)[0], to = canGo(c, a).find((x) => x.way === 'field')!.to; march(c, a, to); openFight(c); const f = c.fight!, o = goDown(c, f, 2)!; expect(o).toBeTruthy(); while (!o.over) doDeed(dice(c), o, deeds(o)[0]); const was = JSON.stringify([f.a!.foe[2], f.a!.mine[2]]); comeUp(c, f); expect(f.o).toBeUndefined(); expect(JSON.stringify([f.a!.foe[2], f.a!.mine[2]])).not.toBe(was); expect(goDown(c, f, 2)).toBeUndefined();
  });
});

describe('the field, with what Conquest brings to it', () => {
  it('a volley and the elephants are orders only where there are men for them, and are used up', () => {
    const s = { rng: 77 } as Parameters<typeof takeTurn>[0], plain = newAcies(s, { p: 0.5, style: 'romans', ground: 'plain' } as Parameters<typeof newAcies>[1]), has = (a: Acies, x: string) => [0, 1, 2, 3, 4].some((l) => ordersFor(a, l).some((o) => o.act === x));
    expect(has(plain, 'volley')).toBe(false); expect(has(plain, 'loose')).toBe(false); const a = { ...plain, volleys: 1, tusks: 1 } as Acies; expect(has(a, 'volley')).toBe(true); expect(has(a, 'loose')).toBe(true);
    takeTurn(s, a, [{ lane: 1, act: 'volley' }, { lane: 2, act: 'loose' }]); expect(a.volleys).toBe(0); expect(a.tusks).toBe(0); expect(has(a, 'volley')).toBe(false);
  });
});

describe('the shelf', () => {
  it('a war is packed and read again, in the middle of a battle too, and nothing else is taken for one', () => {
    const c = newConquest('gaul', 0, 'hard', 12), a = armiesOf(c, 0)[0], w = canGo(c, a).find((x) => x.way === 'field'); if (w) { march(c, a, w.to); openFight(c); }
    expect(unpack(pack(c))).toEqual(JSON.parse(JSON.stringify(c))); expect(unpack(JSON.stringify(c))).toEqual(JSON.parse(JSON.stringify(c)));
    for (const t of ['', '{}', 'CONQUEST1:xx', JSON.stringify({ year: -200, rng: 4 }), JSON.stringify({ ...c, towns: {} })]) expect(unpack(t)).toBeUndefined();
  });
  it('remembers the best of a side: the harder level first, then the fewer turns', () => {
    const l = [{ war: 'gaul' as const, me: 1 as const, level: 'even' as const, turns: 6, bands: 2 }, { war: 'gaul' as const, me: 1 as const, level: 'hard' as const, turns: 14, bands: 9 }, { war: 'gaul' as const, me: 1 as const, level: 'hard' as const, turns: 12, bands: 9 }];
    expect(best(l, 'gaul', 1)).toBe(l[2]); expect(best(l, 'gaul', 0)).toBeUndefined(); expect(praises(l[0])).toEqual(['swift', 'sparing', 'weaker']); expect(praises(l[2])).toEqual(['weaker']); expect(laurelOf(newConquest('gaul', 1, 'even', 1)).war).toBe('gaul');
  });
});
