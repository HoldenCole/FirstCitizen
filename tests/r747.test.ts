// R747: the sieges and the fights at sea, looked through for habits that need no reading of the enemy, and for edges that broke.
// A habit may not win more than eight in a hundred over the odds, and not more than fifteen in any one kind.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { WARS } from '../src/data/conquest';
import { officers, FEW, giveMove, movesFor, newObsidio, rounds, takeTurn as siegeTurn, watched, type Move, type Obsidio, type Side, type Way as Host } from '../src/engine/obsidio';
import { giveSignal, hulls, left, newNavalia, signalsFor, spare, takeTurn as seaTurn, weight, type Navalia, type Signal, type Way as Fleet } from '../src/engine/navalia';
import { watch } from '../src/engine/conquest/abide';
import { foretold, plainMoves } from '../src/engine/conquest/augur';
import { chanceOf, newGreat, overOf, playGreat, seaTurn as greatSea, wallTurn } from '../src/engine/conquest/pugnae';
import { newConquest, openFight, weigh } from '../src/engine/conquest/rules';
import { battle } from '../src/engine/conquest/factumWard';
import { armiesOf, other, type Conquest, type Fight, type Who } from '../src/engine/conquest/state';
import type { GameState } from '../src/engine/types';

const dice = (i: number): GameState => ({ rng: i * 7919 + 13 }) as unknown as GameState;
const P = [0.3, 0.5, 0.7], WITS = { w: 0.6, lie: 0.04 };
const HOLD: Host[] = ['bold', 'stubborn', 'cunning', 'many'], COME: Host[] = ['romans', 'host', 'punic'], SITES = ['plain', 'rock', 'harbour'] as const, FLEET: Fleet[] = ['tall', 'raiders', 'rowers', 'romans'];
const wall = (side: Side, k: number): { o: Obsidio; p: number; tag: string } => { const j = Math.floor(k / 3), way = side === 'out' ? HOLD[j % 4] : COME[j % 3], p = P[k % 3]; return { p, tag: way, o: newObsidio(dice(k), { p, side, way, site: SITES[Math.floor(j / 4) % 3], eye: k % 2 === 0, voice: 11, mind: WITS }) }; };
const water = (k: number): { n: Navalia; p: number; tag: string } => { const way = FLEET[Math.floor(k / 3) % 4], p = P[k % 3]; return { p, tag: way, n: newNavalia(dice(k), { p, way, eye: k % 2 === 0, mind: WITS }) }; };

/** Every turn the first two orders of a list that can be given: `x@0` at one place, `x@work` where the work is furthest, `x@thin` where the fewest stand, `x@turn` one place after the other. */
const byList = (list: string) => (o: Obsidio): Move[] => {
  let l: Move[] = []; const worked = [0, 1, 2].sort((x, y) => (o.posts[y].work ? 1 + o.posts[y].work!.done : 0) - (o.posts[x].work ? 1 + o.posts[x].work!.done : 0)), thin = [0, 1, 2].sort((x, y) => o.posts[x].men - o.posts[y].men);
  for (const w of list.split(' ')) { const [act, where] = w.split('@'), at = where === 'work' ? worked : where === 'thin' ? thin : where === 'turn' ? [o.turn % 3, (o.turn + 1) % 3] : where ? [Number(where)] : [1, 0, 2]; for (const i of at) { if (l.length >= 2) return l; const m = movesFor(o, i).find((x) => x.act === act); if (m && !l.some((x) => x.at === m.at && x.act === m.act)) l = giveMove(l, m); } }
  return l;
};
const byFlags = (list: string) => (n: Navalia): Signal[] => { let l: Signal[] = []; for (const act of list.split(' ')) for (const i of [2, 1, 3, 0, 4]) { if (l.length >= 2) return l; const o = signalsFor(n, i).find((x) => x.act === act); if (o && !l.some((x) => x.lane === i)) l = giveSignal(l, o); } return l; };
const gapOf = (n: number, one: (k: number) => { p: number; tag: string; won: boolean }): { all: number; worst: number } => { let sum = 0; const by: Record<string, [number, number]> = {}; for (let k = 0; k < n; k++) { const r = one(k), d = (r.won ? 1 : 0) - r.p; sum += d; const b = (by[r.tag] ??= [0, 0]); b[0] += d; b[1]++; } return { all: sum / n, worst: Math.max(...Object.values(by).map(([d, m]) => d / m)) }; };

describe('a habit that reads nothing', () => {
  it.each(['storm storm', 'storm@thin storm@0', 'ram@1 shoot@1 storm@1', 'ram ram storm', 'tower@1 guard@work storm', 'mine@0 guard@0 storm@0', 'ring herald guard', 'herald ring shoot', 'guard guard', 'shoot@thin storm@thin'])('is no way to take a town: %s', (list) => {
    const say = byList(list), r = gapOf(180, (k) => { const { o, p, tag } = wall('out', k), s = dice(k + 5000); while (!o.over) siegeTurn(s, o, say(o)); return { p, tag, won: o.over === 'won' }; });
    expect(r.all).toBeLessThan(0.08); expect(r.worst).toBeLessThan(0.15);
  });
  it.each(['sally sally', 'sally@turn man@thin', 'sally@work fire@work', 'fire@work counter man@thin', 'treat ration man@thin', 'ration treat', 'mend mend', 'man@thin mend'])('nor to hold one: %s', (list) => {
    const say = byList(list), r = gapOf(180, (k) => { const { o, p, tag } = wall('in', k), s = dice(k + 5000); while (!o.over) siegeTurn(s, o, say(o)); return { p, tag, won: o.over === 'won' }; });
    expect(r.all).toBeLessThan(0.08); expect(r.worst).toBeLessThan(0.15);
  });
  it.each(['ram ram', 'board board', 'back back', 'round ram', 'fire ram', 'reserve board ram', 'scout ram', 'shear ram'])('nor to win the water: %s', (list) => {
    const say = byFlags(list), r = gapOf(180, (k) => { const { n, p, tag } = water(k), s = dice(k + 5000); while (!n.over) seaTurn(s, n, say(n)); return { p, tag, won: n.over === 'won' }; });
    expect(r.all).toBeLessThan(0.08); expect(r.worst).toBeLessThan(0.15);
  });
});

describe('a siege that is failing', () => {
  it('is not worth more to the staff on the last round than to the man who fights it: nobody plays badly for seven rounds and settles the eighth', () => {
    let told = 0, won = 0, m = 0; const N = 16;
    for (let k = 0; k < 150; k++) {
      const o = wall('out', k).o, s = dice(k + 900); o.of = 8; while (!o.over && o.turn < o.of) siegeTurn(s, o, plainMoves(o)); if (o.over) continue; m++; told += foretold('siege', o);
      for (let i = 0; i < N; i++) { const y = structuredClone(o), g = dice(k * 97 + i); while (!y.over) siegeTurn(g, y, plainMoves(y)); if (y.over === 'won') won += 1 / N; }
    }
    if (process.env.SHOW) console.log('last round', m, told / m, won / m); expect(m).toBeGreaterThan(30); expect((told - won) / m).toBeLessThan(0.05); // it was nine in a hundred over in a war
  });
});

describe('a siege that is hopeless', () => {
  it('is as hopeless as it is told: six in a hundred is worse than twelve, and twelve than twenty', () => {
    const foe = (side: Side, p: number): number => { let q = 0; for (let k = 0; k < 48; k++) { const o = newObsidio(dice(k), { p, side, way: side === 'out' ? HOLD[k % 4] : COME[k % 3], site: SITES[(k >> 2) % 3] }); q += (side === 'out' ? o.in.q : o.out.q) / 48; } return q; };
    // the enemy was never better than 4.5, so that a careful man won one in five of the sieges that were told at six in a hundred
    for (const side of ['out', 'in'] as const) { expect(foe(side, 0.06)).toBeGreaterThan(foe(side, 0.12) * 1.1); expect(foe(side, 0.12)).toBeGreaterThan(foe(side, 0.2) * 1.08); }
  });
});

describe('edges of a siege', () => {
  const inside = (k = 3): Obsidio => { const o = wall('in', k).o; o.posts[1].work = { kind: 'ram', done: 1, hp: 100 }; o.plan = []; return o; };
  it('a truce binds you as it binds them: nobody comes out, throws fire or digs back while it holds', () => {
    let held = 0; for (let k = 0; k < 40; k++) { const o = inside(k), done = o.posts[1].work!.done; const b = siegeTurn(dice(k), o, [{ at: -1, act: 'treat' }, { at: 1, act: k % 2 ? 'fire' : 'sally' }]); if (!b.says.some((x) => x.includes('truce'))) continue; held++; expect(o.posts[1].work, `siege ${k}`).toBeDefined(); expect(o.posts[1].work!.done).toBeGreaterThanOrEqual(done); }
    expect(held).toBeGreaterThan(5);
  });
  it('they keep watch wherever you came out, not only where you came out last', () => {
    const o = inside(); siegeTurn(dice(1), o, [{ at: 0, act: 'sally' }, { at: 2, act: 'sally' }]); expect(o.over).toBeUndefined(); expect([0, 1, 2].map((i) => watched(o, i))).toEqual([true, false, true]);
    const old = inside(); delete old.went; old.sallied = { at: 1, on: old.turn - 1 }; expect(watched(old, 1)).toBe(true); expect(watched(old, 0)).toBe(false); // a siege that was kept before this
  });
  it('a place with nobody left in it does nothing', () => {
    const hurt = (men: number): number => { let sum = 0; for (let k = 0; k < 30; k++) { const o = inside(k); o.posts[1].men = men; o.posts[1].work = { kind: 'ram', done: 2, hp: 30 }; const b = siegeTurn(dice(k), o, [{ at: 1, act: 'sally' }]); if (b.burnt.length) sum++; } return sum; };
    expect(FEW).toBeGreaterThan(10); expect(hurt(0)).toBe(0); expect(hurt(100)).toBeGreaterThan(hurt(0));
  });
  it('the officers say nothing of a mine that nobody has seen', () => { for (let k = 0; k < 30; k++) { const o = wall('in', k).o; o.posts[0].work = { kind: 'mine', done: 1, hp: 100 }; o.eye = false; o.plan = []; const m = officers(o, [{ at: -1, act: 'scout' }]); if (m) expect(m.act, `siege ${k}`).not.toBe('counter'); } });
  it('whoever waits inside is not asleep: the officers see to it', () => { let some = 0; for (let k = 0; k < 20; k++) if (watch(inside(k)).length) some++; expect(some).toBeGreaterThan(15); });
  it('takes no orders when it is over', () => {
    for (const side of ['out', 'in'] as const) { const o = wall(side, 7).o, s = dice(9); while (!o.over) siegeTurn(s, o, []); const was = JSON.stringify([o, s]); siegeTurn(s, o, movesFor(o, 1).slice(0, 2)); expect(JSON.stringify([o, s])).toBe(was); }
  });
  it('counts its own time in rounds: the turns are the map\'s', () => { expect(rounds(1)).toBe('1 round'); expect(rounds(12)).toBe('12 rounds'); });
});

describe('edges of a fight at sea', () => {
  it('throws no more fire than there are pots, whoever has them', () => {
    const n = water(1).n; n.pots = 1; expect(spare(n, [])).toBe(true); expect(spare(n, [{ lane: 1, act: 'fire' }])).toBe(false);
    for (let k = 0; k < 60; k++) { const y = water(k).n, s = dice(k); y.wind = 'still'; y.pots = 1; y.foePots = k % 2; while (!y.over) { seaTurn(s, y, [{ lane: 1, act: 'fire' }, { lane: 3, act: 'fire' }]); expect(y.pots).toBeGreaterThanOrEqual(0); expect(y.foePots).toBeGreaterThanOrEqual(0); } }
  });
  it('takes no signals when it is over', () => { const n = water(5).n, s = dice(4); while (!n.over) seaTurn(s, n, []); const was = JSON.stringify([n, s]); seaTurn(s, n, [{ lane: 2, act: 'ram' }]); expect(JSON.stringify([n, s])).toBe(was); });
  it('says a thing once', () => { for (let k = 0; k < 60; k++) { const n = water(k).n, s = dice(k); while (!n.over) { const b = seaTurn(s, n, byFlags('fire shear ram')(n)); expect(new Set(b.says).size, b.says.join('; ')).toBe(b.says.length); } } });
  const fleets = (a: number, b: number): Navalia => {
    const w = WARS.find((x) => x.sides[0].ships >= 3 && x.sides[1].ships >= 3)!, c: Conquest = newConquest(w.id, 0, 'even', 5), me = armiesOf(c, 0)[0], he = armiesOf(c, other(0 as Who))[0]; c.ships = [a, b];
    c.fight = { kind: 'sea', at: he.at, from: me.at, mine: me.id, foe: he.id, attack: true, p: 0, used: [], hisUsed: [] } as Fight; weigh(c, c.fight); openFight(c); return c.fight!.x as Navalia;
  };
  it('every ship that was built is there: eight against four does not begin like eight against eight', () => {
    expect([hulls(8, 8), hulls(8, 4), hulls(4, 8), hulls(0, 8)]).toEqual([100, 100, 71, 60]);
    const even = fleets(8, 8), more = fleets(8, 4), less = fleets(4, 8); expect(weight(even.foe)).toBeGreaterThan(weight(more.foe) * 1.2); expect(weight(less.mine)).toBeLessThan(weight(even.mine) / 1.2); expect(weight(more.mine)).toBe(weight(even.mine));
    for (const n of [even, more, less]) expect(left(n)).toEqual({ mine: 1, foe: 1 }); // and nobody has lost anything before it begins
  });
  it('a war from outside may not say what is no beginning', () => { const n = fleets(8, 4); expect(battle(n)).toBe(true); expect(battle({ ...n, from: { mine: 0, foe: 'x' } })).toBe(false); const o = wall('in', 2).o; expect(battle(o)).toBe(true); expect(battle({ ...o, went: 'x' })).toBe(false); expect(battle({ ...o, went: [null, 2, null] })).toBe(true); });
});

describe('the great days on the water', () => {
  it('nobody throws all he has at Actium and lets the staff finish it at better odds than it has', () => {
    let said = 0, m = 0; const fire = (n: Navalia): Signal[] => { const own = signalsFor(n, 2).find((x) => x.act === 'own'); return own ? giveSignal(byFlags('fire ram')(n).slice(0, 1), own) : byFlags('fire ram')(n); };
    for (let k = 0; k < 24; k++) { const g = newGreat('actium', 0, 'even', k * 131 + 5); let best = g.p; while (!overOf(g)) { const c = chanceOf(g); if (c >= g.p + 0.1) { best = c; break; } greatSea(g, fire(g.n!)); } if (overOf(g)) best = overOf(g) === 'won' ? 1 : 0; said += best - g.p; m++; }
    expect(said / m).toBeLessThan(0.12); // it was more than twenty over
  });
});

describe('Syracuse (R751)', () => {
  it('nobody digs and shoots until the feast, and then climbs with far better odds than he was told', () => {
    let won = 0; const n = 100, p = newGreat('syracusae', 0, 'even', 1).p;
    for (let k = 0; k < n; k++) { const g = newGreat('syracusae', 0, 'even', k * 131 + 5); while (!overOf(g) && g.b!.turn < 4) { const o = g.b!, ring = movesFor(o, 1).find((m) => m.act === 'ring'), thin = [1, 0, 2].sort((x, y) => o.posts[x].men - o.posts[y].men)[0], shoot = movesFor(o, thin).find((m) => m.act === 'shoot')!; wallTurn(g, ring ? giveMove([ring], shoot) : [shoot]); } playGreat(g); if (overOf(g) === 'won') won++; }
    expect(won / n - p).toBeLessThan(0.21); // it was twenty-four over a fair general; now it is counted over a man (R765), whom every good way beats by more
  });
});
