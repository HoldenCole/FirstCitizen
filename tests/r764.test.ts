// R764: who came to fight may call it off when he sees what stands there. Nobody is lost by it, and nothing is won: the turn is gone.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { WARS } from '../src/data/conquest';
import { BATTLES } from '../src/data/conquest/battles';
import { plainMoves, plainOrders, plainSignals } from '../src/engine/conquest/augur';
import { evening, go, hostsOf, newOrbis, waysOf } from '../src/engine/conquest/orbis';
import { canGo, canStorm, canTurn, march, newConquest, openFight, storm, turnBack } from '../src/engine/conquest/rules';
import * as G from '../src/engine/conquest/pugnae';
import { near, type Conquest } from '../src/engine/conquest/state';
import { playField, playSea, playWall, readsAll, readsNow } from '../src/engine/conquest/tale';
import type { GameState } from '../src/engine/types';
import { readsLine } from '../src/ui/readMark';

/** the first battle that an army of yours can offer: in the field, or at walls */
function offered(war: (typeof WARS)[number]['id'], me: 0 | 1, kind: 'field' | 'siege'): Conquest | undefined {
  const c = newConquest(war, me, 'even', 5); c.turn = 3;
  for (const a of c.armies.filter((x) => x.side === me)) for (const k of Object.keys(c.towns)) {
    const x = JSON.parse(JSON.stringify(c)) as Conquest, b = x.armies.find((y) => y.id === a.id)!; if (x.armies.some((y) => y.at === k && y !== b)) continue; b.at = k; b.steps = 1; delete b.camped;
    if (kind === 'siege') { if (x.towns[k].owner === me || !(x.towns[k].garr > 0)) continue; if (canStorm(x, b) && storm(x, b) && x.fight?.kind === 'siege') return x; continue; }
    if (x.towns[k].owner !== me) continue;
    for (const n of near(x, k)) { const y = JSON.parse(JSON.stringify(x)) as Conquest, d = y.armies.find((z) => z.id === a.id)!; if (!n.sea && canGo(y, d).some((g) => g.to === n.to)) { march(y, d, n.to); if (y.fight?.kind === 'field' && y.fight.attack && !y.fight.lair) return y; } }
  }
  return undefined;
}

describe('calling it off', () => {
  it('costs the turn and nobody\'s life, in the field and before walls', () => {
    let field = 0, walls = 0;
    for (const w of WARS) for (const me of [0, 1] as const) for (const kind of ['field', 'siege'] as const) {
      const c = offered(w.id, me, kind); if (!c) continue; if (kind === 'field') field++; else walls++;
      const f = c.fight!, a = c.armies.find((x) => x.id === f.mine)!, at = a.at, men = JSON.stringify(c.armies.map((x) => [x.id, x.at, x.units])), town = JSON.stringify(c.towns), silver = [...c.silver], trick = [...c.strat];
      expect(canTurn(c)).toBe(true); turnBack(c); expect(c.fight).toBeUndefined();
      expect(JSON.stringify(c.armies.map((x) => [x.id, x.at, x.units]))).toBe(men); expect(JSON.stringify(c.towns)).toBe(town); expect(c.silver).toEqual(silver); expect([...c.strat]).toEqual(trick);
      expect(a.at).toBe(at); expect(a.steps).toBe(0); expect(canStorm(c, a)).toBe(false); expect(canGo(c, a)).toEqual([]); expect(c.news[c.news.length - 1].text.split(' ').length).toBeLessThanOrEqual(12);
    }
    expect(field).toBeGreaterThan(8); expect(walls).toBeGreaterThan(8);
  });
  it('is over with the first blow, and is not for the one who is attacked, or walked into an ambush', () => {
    const c = offered('hannibal', 1, 'field')!; for (const more of [{ lair: true as const }, { attack: false }, { fleet: true as const }, { ashore: true as const }]) { const x = { ...c, fight: { ...c.fight!, ...more } } as Conquest; expect(canTurn(x), JSON.stringify(more)).toBe(false); turnBack(x); expect(x.fight).toBeDefined(); }
    openFight(c); expect(canTurn(c)).toBe(false); turnBack(c); expect(c.fight).toBeDefined();
  });
  it('in the known world the army stands where it stood, has had its turn, and nothing is counted', () => {
    let n = 0;
    for (let me = 0; me < 5; me++) { const o = newOrbis('five', me, 'even', 40 + me), h = hostsOf(o, me)[0]; for (const { to, way } of waysOf(o, h)) {
      const x = JSON.parse(JSON.stringify(o)) as typeof o, y = hostsOf(x, me)[0], was = { own: { ...x.owner }, garr: { ...x.garr }, tally: { ...x.tally }, units: JSON.stringify(x.hosts.map((q) => [q.at, q.units])) }; if (way === 'move' || way === 'sit' || !go(x, y, to) || !x.fight || !canTurn(x.fight.c)) continue; n++;
      turnBack(x.fight.c); evening(x); expect(x.fight).toBeUndefined(); expect({ own: x.owner, garr: x.garr, tally: x.tally, units: JSON.stringify(x.hosts.map((q) => [q.at, q.units])) }).toEqual(was); expect(y.done).toBe(true); expect(go(x, y, to)).toBe(false);
    } }
    expect(n).toBeGreaterThan(5);
  });
});

describe('how the signs were read', () => {
  it('is told of every great battle, and looking at it changes nothing in the battle', () => {
    let good = 0, all = 0, said = 0;
    for (const b of BATTLES) for (const me of [0, 1] as const) for (const seed of [3, 8]) {
      const a = G.newGreat(b.id, me, 'even', seed), z = JSON.parse(JSON.stringify(a)) as typeof a;
      for (let i = 0; i < 14; i++) {
        if ((a.a ?? a.b ?? a.n!).over) break;
        if (a.a) { const l = plainOrders(a.a), m = JSON.parse(JSON.stringify(l)) as typeof l; playField(a, a as unknown as GameState, a.a, l, () => 0.5, () => G.fieldTurn(a, l)); G.fieldTurn(z, m); }
        else if (a.b) { const l = plainMoves(a.b), m = JSON.parse(JSON.stringify(l)) as typeof l; playWall(a, a as unknown as GameState, a.b, l, () => 0.5, () => G.wallTurn(a, l)); G.wallTurn(z, m); }
        else { const l = plainSignals(a.n!), m = JSON.parse(JSON.stringify(l)) as typeof l; playSea(a, a as unknown as GameState, a.n!, l, () => 0.5, () => G.seaTurn(a, l)); G.seaTurn(z, m); }
        const y = JSON.parse(JSON.stringify(a)) as typeof a; delete y.told; delete y.lied; delete y.rows; const w = JSON.parse(JSON.stringify(z)) as typeof z; delete w.told; delete w.lied; delete w.rows; expect(y, `${b.id} ${me} ${i}`).toEqual(w);
        const now = readsNow(a, a.a ?? a.b ?? a.n!); if (now) { said++; expect(now.length).toBeLessThanOrEqual(5); expect(readsLine(now)!.split(' ').length).toBeLessThanOrEqual(12); }
      }
      const [g, n] = readsAll(a); good += g; all += n;
    }
    expect(said).toBeGreaterThan(60); expect(good / all).toBeGreaterThan(0.4); expect(good / all).toBeLessThan(0.98);
  }, 120000);
  it('is said shortly', () => {
    expect(readsLine(undefined)).toBeUndefined(); expect(readsLine([])).toBeUndefined(); expect(readsLine([[1, true]])).toBe('You read that sign well.'); expect(readsLine([[1, false]])).toBe('You misread that sign.');
    expect(readsLine([[1, true], [2, false]])).toBe('You read one of two signs well.'); expect(readsLine([[1, true], [2, true]])).toBe('You read both signs well.');
  });
});
