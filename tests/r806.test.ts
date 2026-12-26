// R806: the first column of a life has a small fight before it: raiders, a day's march away, whom nobody else takes and who wait for him.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { takeTurn } from '../src/engine/acies';
import { skyOf } from '../src/engine/conquest/caelum';
import { sane } from '../src/engine/conquest/factumWard';
import { fightHelp } from '../src/engine/conquest/facts';
import { showsNext } from '../src/engine/conquest/first';
import { fewOrders, firstDay, learning } from '../src/engine/conquest/firstDay';
import { handOver } from '../src/engine/conquest/foe';
import { ownColumn, reveille } from '../src/engine/conquest/legatus';
import { helper } from '../src/engine/conquest/line';
import { reachOf } from '../src/engine/conquest/read';
import { march, oddsGoing, openFight, settleFight } from '../src/engine/conquest/rules';
import { armiesOf, armyAt, green, near, placeOf, type Conquest } from '../src/engine/conquest/state';
import { hisTurn, openWar } from '../src/engine/conquest/vita';
import { DUCES, ducesOf } from '../src/data/conquest/duces';
import { MANNERS } from '../src/data/conquest/manners';
import { createNewGame } from '../src/engine/game';
import { IN_STAFF } from '../src/engine/inOffice';
import type { GameState } from '../src/engine/types';

const born = (scenario: string, seed: number): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed, scenario, startAge: IN_STAFF } as never);
const WARS = ['gracchi', 'tiberius', 'decius'];
const war = (sc: string, seed = 3): Conquest => openWar(born(sc, seed))!.c;

describe('a legate\'s first fight', () => {
  it.each(WARS)('%s: raiders stand next to him in open country, and the general has asked for that place', (sc) => {
    for (let seed = 1; seed < 9; seed++) {
      const s = born(sc, seed), v = openWar(s)!, c = v.c, a = ownColumn(c)!, at = c.column!.first!;
      expect(at).toBeTruthy(); expect(near(c, a.at).some((n) => n.to === at)).toBe(true); expect(placeOf(c, at).rank).toBe('open'); expect(c.towns[at]).toMatchObject({ owner: 1, garr: 0 });
      expect(armyAt(c, at, 1)!.units).toHaveLength(2); expect(c.column!.want).toMatchObject({ at }); expect(oddsGoing(c, a, at)!).toBeGreaterThan(0.85); expect(sane(JSON.parse(JSON.stringify(c)), v.map)).toBe(true);
    }
  }, 60000);
  it.each(WARS)('%s: for three turns they wait, nobody takes them from him, nobody comes for him, and nothing says that somebody could', (sc) => {
    for (let seed = 1; seed < 9; seed++) {
      const c = war(sc, seed), at = c.column!.first!, home = ownColumn(c)!.at;
      for (let i = 0; i < 3; i++) { expect(reachOf(c, home), `${seed} ${i}`).toBeUndefined(); handOver(c); hisTurn(c); expect(c.fight, `${seed} ${i}`).toBeUndefined(); expect(armyAt(c, at)?.side, `${seed} ${i}`).toBe(1); }
    }
  }, 60000);
  it('it is fought with a few orders, under a clear sky, with nobody on the road, and the next move is not shown', () => {
    const c = war('gracchi'), at = c.column!.first!; march(c, ownColumn(c)!, at); const f = c.fight!; expect(skyOf(c, f)).toBeUndefined(); expect(helper(c, 1, at)).toBeUndefined(); openFight(c);
    expect(firstDay(c)).toBe(true); expect(showsNext(c)).toBe(false); expect(new Set(fewOrders(f.a!, 2).map((o) => o.act))).toEqual(new Set(['hold', 'press', 'give']));
    const l = fightHelp(c, f); expect(l[0].id).toBe('alone'); for (const x of l) for (const r of x.road) expect(r.line.split(' ').length).toBeLessThanOrEqual(12);
  });
  it('a man who gives no order wins it more often than not', () => {
    let won = 0, n = 0; for (const sc of WARS) for (let seed = 1; seed <= 16; seed++) { const c = war(sc, seed); march(c, ownColumn(c)!, c.column!.first!); openFight(c); const a = c.fight!.a!, g = { rng: seed * 7919 } as never; while (!a.over) takeTurn(g, a, []); n++; if (a.over === 'won') won++; }
    expect(won / n).toBeGreaterThan(0.65); expect(won / n).toBeLessThan(1);
  }, 60000);
  it('when it is won the general thanks him, and the war is like every other', () => {
    const c = war('gracchi'); march(c, ownColumn(c)!, c.column!.first!); settleFight(c, 1); expect(c.column!.won).toBe(1); expect(green(c)).toBe(false); expect(firstDay(c)).toBe(false); expect(learning(c)).toBe(true);
    expect(ownColumn(c)!.at).toBe(c.column!.first); reveille(c); expect(c.column!.kept).toBe(1); c.column!.won = 2; expect(learning(c)).toBe(false);
  });
  it('the second column of a life has none', () => {
    const s = born('gracchi', 3); s.sflags.vita_before = 'out'; const c = openWar(s)!.c; expect(c.column!.first).toBeUndefined(); expect(c.column!.want).toBeUndefined(); expect(armiesOf(c, 1).every((a) => a.units.length > 2)).toBe(true);
  });
  it('the war is his who had it, and the enemy has a name', () => {
    for (const [sc, him, foe] of [['gracchi', 'Pompeius', 'Megaravicus'], ['tiberius', 'Apronius', 'Tacfarinas'], ['nero', 'Vespasianus', 'Simon bar Giora'], ['decius', 'Trebonianus Gallus', 'Cniva']] as const) for (let seed = 1; seed < 7; seed++) {
      const s = born(sc, seed), g = s.people[s.player.staffPost!.governorId]; expect(g.cognomen ?? g.nomen).toBe(him); expect(Object.values(s.people).filter((p) => p.praenomen === g.praenomen && p.familyId === g.familyId && (p === g || !p.hist))).toHaveLength(1);
      const c = openWar(s)!.c; expect(armiesOf(c, 1).some((a) => a.chief.name === foe)).toBe(true);
    }
  }, 60000);
  it('no leader is named out of his years, and none is named twice', () => {
    for (const d of DUCES) { expect(d.from).toBeLessThanOrEqual(d.to); const l = [d.first, ...(d.then ?? [])].map(([n]) => n); expect(new Set(l).size).toBe(l.length); }
    expect(ducesOf('the Lusitanians', 'hispania_ulterior', -147)![0].name).toBe('Viriathus'); expect(ducesOf('the Lusitanians', 'hispania_ulterior', -130)).toBeUndefined(); expect(ducesOf('Rebel slaves', 'italia', -134)).toBeUndefined();
    for (const [, x] of Object.values(MANNERS)) if (x) expect(x.split(' ').length, x).toBeLessThanOrEqual(12);
  });
});
