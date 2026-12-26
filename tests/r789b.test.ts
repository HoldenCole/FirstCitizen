// R789b: the smaller faults that the action buyer and the friend of history named: numbers that were another on the field than on the
// map, ways of standing that moved no number, a duel and a move of the whole line that stopped without a word, and lines that were not true.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { WARS, warOf } from '../src/data/conquest';
import { ERAS } from '../src/data/conquest/orbis';
import { project } from '../src/data/mapPath';
import { newAcies, takeTurn, type Acies } from '../src/engine/acies';
import { nearEnd, newDuel, strike, verdict, type Certamen } from '../src/engine/conquest/duel';
import { siegeLessons } from '../src/engine/conquest/lesson';
import { arrange, menOf, SHAPES } from '../src/engine/conquest/line';
import { evening, newOrbis, type Orbis } from '../src/engine/conquest/orbis';
import { autoTurn } from '../src/engine/conquest/orbisMind';
import { comesAt, offerOf } from '../src/engine/conquest/read';
import { canGo, grown, lineWorth, march, newConquest, oddsGoing, settleFight } from '../src/engine/conquest/rules';
import { seenAt, sees, trickSeen } from '../src/engine/conquest/sight';
import { armiesOf, armyAt, other, type Conquest } from '../src/engine/conquest/state';
import { handOver } from '../src/engine/conquest/foe';
import { overSay, walkedIn, type Figure } from '../src/engine/ductus';
import { BREACH, newObsidio } from '../src/engine/obsidio';
import type { GameState } from '../src/engine/types';
import { cellsOf } from '../src/ui/conquestArt';
import { chanceSay, DONE_SAY } from '../src/ui/conquestKit';

const dice = (n: number) => ({ rng: n * 7919 + 1 }) as unknown as GameState, words = (t: string): number => t.split(/\s+/).filter(Boolean).length;
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
/** Every offer of a battle in the open that a few turns of every war bring. */
const offers = (look: (c: Conquest, a: Conquest['armies'][number], to: string) => void, level: 'easy' | 'even' = 'even'): void => {
  for (const w of WARS) for (const seed of [2, 5]) { const c = newConquest(w.id, 0, level, seed); for (let t = 0; t < 4 && c.phase !== 'over'; t++) { for (const a of armiesOf(c, 0)) for (const g of canGo(c, a)) if (g.way === 'field' && seenAt(c, g.to)) look(c, a, g.to); handOver(c); for (let i = 0; i < 6 && c.fight; i++) settleFight(c); } }
};

describe('the chance that is offered on the map', () => {
  it('is the one on the field, or his ambush is named beside it', () => {
    let n = 0, laid = 0, named = 0;
    offers((c, a, to) => {
      const o = offerOf(c, a, to), x = copy(c), me = x.armies.find((q) => q.id === a.id)!; march(x, me, to); if (!x.fight || x.fight.kind !== 'field') return; n++;
      if (o.lair !== undefined) { named++; expect(o.lair).toBeLessThan(o.p!); }
      if (x.fight.hisUsed.length && !o.with) { laid++; expect(o.lair !== undefined || x.fight.hisUsed[0] !== 'ambush' || Math.abs(x.fight.p - o.p!) < 0.04, 'an ambush that nobody spoke of').toBe(true); if (x.fight.hisUsed[0] === 'ambush' && o.lair !== undefined) expect(Math.abs(x.fight.p - o.lair)).toBeLessThan(0.02); }
      else if (!x.fight.lair) expect(Math.abs(x.fight.p - o.p!), `${c.war} ${to}`).toBeLessThan(0.02);
    });
    expect(n).toBeGreaterThan(20); expect(named).toBeGreaterThan(5); expect(laid).toBeGreaterThanOrEqual(0);
  });
  it('does not give away what nobody has seen, and counts what is known', () => {
    offers((c, a, to) => { if (!trickSeen(c)) { const none = copy(c), some = copy(c); delete none.strat[other(c.me)]; some.strat[other(c.me)] = 'ambush'; const at = (x: Conquest) => offerOf(x, x.armies.find((q) => q.id === a.id)!, to); expect(at(some)).toEqual(at(none)); } });
    let seen = 0; offers((c, a, to) => { if (trickSeen(c)) { seen++; expect(offerOf(c, a, to).lair).toBeUndefined(); } }, 'easy'); expect(seen).toBeGreaterThan(0);
  });
  it('of an army that comes names the worst of it: more men, and an ambush', () => {
    let more = 0;
    offers((c, a) => { for (const h of armiesOf(c, other(c.me)).filter((x) => sees(c, x.at))) { const p = comesAt(c, h, a.at); if (p.now === undefined) continue; if (p.worst !== undefined) expect(p.worst).toBeLessThan(p.now); if (p.men) { more++; expect(chanceSay(p)).toContain('more men'); } expect(words(chanceSay(p))).toBeLessThanOrEqual(16); expect(p.now).toBeCloseTo(1 - oddsGoing(c, h, a.at, p.with ? [p.with] : [])!, 6); } });
    expect(more).toBeGreaterThan(0);
  });
  it('and men who ran are back by then', () => {
    let n = 0; offers((c) => { for (const h of armiesOf(c, other(c.me))) { const x = copy(h); for (const u of x.units) u.men = 50; const q = copy(c); q.silver[h.side] = 0; const cold = grown(q, x), ran = grown(q, { ...x, ran: true } as never); if (cold && ran) { n++; expect(ran.units[0].men).toBeGreaterThanOrEqual(cold.units[0].men); } } }); expect(n).toBeGreaterThan(0);
  });
});

describe('the ways of standing', () => {
  it('are each worth something against what is seen of him, and looking changes nothing', () => {
    let n = 0, moved = 0;
    for (const w of WARS) for (const seed of [2, 5]) {
      const c = newConquest(w.id, 0, 'even', seed), a = armiesOf(c, 0)[0], he = armiesOf(c, 1)[0]; const g = canGo(c, a).find((x) => armyAt(c, x.to, 1)); if (!g) { const near = canGo(c, a).find((x) => x.way !== 'sea'); if (!near) continue; he.at = near.to; }
      const to = canGo(c, a).find((x) => x.way === 'field' && armyAt(c, x.to, 1))?.to; if (!to) continue; march(c, a, to); const f = c.fight; if (!f?.line || f.kind !== 'field') continue;
      const was = JSON.stringify(c), l = SHAPES.map((s) => lineWorth(c, f, arrange(menOf(c, f), s))); expect(JSON.stringify(c)).toBe(was); if (!l[1]) continue; n++;
      expect(lineWorth(c, f, arrange(menOf(c, f), 'even'))).toEqual([0, 0]); for (const x of l) if (x) expect(x[0]).toBeLessThanOrEqual(x[1]); if (l.some((x) => x && x[1] - x[0] >= 4)) moved++;
    }
    expect(n).toBeGreaterThan(2); expect(moved).toBeGreaterThan(0);
  });
});

describe('single combat', () => {
  it('ends with a word on who had the better of it, and what follows', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) { const s = dice(i), d: Certamen = newDuel(s, { name: 'x', p: 0.5 }); while (!d.over) { if (d.of - d.turn < 3) expect(nearEnd(d)).toBeTruthy(); strike(s, d, (['guard', 'high', 'low', 'shove'] as const)[(i + d.turn) % (i % 3 ? 4 : 1)]); } const v = verdict(d); expect(v.length).toBeGreaterThan(0); seen.add(d.over); for (const x of [...v, ...v.length ? [] : ['']]) expect(words(x)).toBeLessThanOrEqual(12); if (d.over === 'drawn') expect(v[1]).toMatch(d.me.hp > d.he.hp ? /^You had/ : d.me.hp < d.he.hp ? /^He had/ : /^Neither/); expect(nearEnd(d)).toBeUndefined(); }
    expect(seen.has('drawn')).toBe(true);
  });
});

describe('what was said and was not so', () => {
  it('an army that nobody sees is not said to be hungry', () => {
    for (const w of WARS) for (const seed of [2, 5]) { const c = newConquest(w.id, 0, 'even', seed); for (let t = 0; t < 7 && c.phase !== 'over'; t++) { const from = new Set(c.news); handOver(c); for (let i = 0; i < 6 && c.fight; i++) settleFight(c); for (const n of c.news.filter((x) => !from.has(x) && x.by !== c.me && x.kind === 'hunger')) expect(sees(c, n.at) || !armiesOf(c, 1).some((a) => a.at === n.at), `${c.war}: ${n.text}`).toBe(true); } }
  });
  it('ships that fight alone leave nobody unfit', () => {
    let n = 0;
    for (const w of WARS) for (const seed of [2, 5, 8]) { const c = newConquest(w.id, 0, 'even', seed), at = Object.keys(c.towns).find((k) => c.towns[k].owner === 0)!, he = armiesOf(c, 1)[0]; if (!he || c.ships[0] < 2 || c.ships[1] < 1) continue; for (const a of armiesOf(c, 0)) if (a.at === at) a.at = Object.keys(c.towns).find((k) => k !== at && c.towns[k].owner === 0)!; c.towns[at].garr = 2;
      c.fight = { at, kind: 'sea', attack: false, mine: -1, foe: he.id, from: he.at, p: 0.99, used: [], hisUsed: [] } as never; const r = settleFight(c); if (!r?.won || r.mine !== undefined) continue; n++; expect(r.men).toBe(1); }
    expect(n).toBeGreaterThan(3);
  });
  it('no power holds out against itself', () => {
    const texts = new Set<string>(), fight = (o: Orbis): void => { for (let i = 0; i < 6 && o.fight; i++) { if (o.fight.c.fight) settleFight(o.fight.c); evening(o); for (const n of o.news) texts.add(n.text); } };
    for (const e of ERAS) for (let me = 0; me < e.powers.length; me++) for (const seed of [1, 2]) { const o = newOrbis(e.id, me, 'even', seed * 31 + me); for (let t = 0; t < 40 && o.phase !== 'over'; t++) { autoTurn(o, fight); for (const n of o.news) texts.add(n.text); } }
    const kept = [...texts].filter((t) => / holds against | still stands before /.test(t)); expect(kept.length).toBeGreaterThan(5); expect(kept.some((t) => / still stands before /.test(t))).toBe(true);
    for (const t of kept) { const m = t.match(/^(.+) holds against (.+)$/); if (m) expect(m[1]).not.toBe(m[2]); }
  });
  it('whoever came into the hollow did not keep out of it', () => {
    const m = { why: 'He saw the trap in your middle, and kept out of it.' }; walkedIn(m as never); expect(m.why).toBe('He saw the trap in your middle, and still came in.'); expect(words(m.why)).toBeLessThanOrEqual(12);
    const other = { why: 'something else' }; walkedIn(other as never); expect(other.why).toBe('something else');
  });
  it('nobody is sent up a whole wall where he has just been thrown back, and a day is not called won before it is', () => {
    expect(DONE_SAY).not.toMatch(/have won/); let before = 0;
    for (let n = 1; n <= 80; n++) for (const shown of [true, false]) {
      const o = newObsidio(dice(n), { p: 0.8, side: 'out', way: 'bold', site: 'plain' }), goes = (): boolean => siegeLessons(o, shown).some((l) => l.road.some((x) => 'verb' in x.at && x.at.verb === 'Storm it'));
      for (const p of o.posts) { p.men = Math.min(p.men, 12); expect(p.wall).toBeGreaterThan(BREACH); } if (goes()) before++;
      for (const l of siegeLessons(o, shown)) for (const x of l.road) expect(x.line).not.toBe('Go in now');
      o.last = { says: ['The storm at the gate is thrown back'] } as never; expect(goes()).toBe(false);
    }
    expect(before).toBeGreaterThan(0);
  });
});

describe('a move of the whole line', () => {
  const field = (n: number): Acies => { const a = newAcies(dice(n), { p: 0.5, style: 'romans', ground: 'plain', mind: { t: 'careful' } }); a.reserve = true; return a; };
  it('that ends by itself says so in that turn, once', () => {
    let ended = 0;
    for (const fig of ['jaws', 'hook0', 'slant4', 'wedge', 'all', 'back'] as Figure[]) for (let i = 1; i <= 12; i++) {
      const a = field(i), s = dice(i); let told = 0; takeTurn(s, a, [{ lane: -1, act: 'move', fig }]);
      for (let t = 0; t < 8 && !a.over; t++) { const had = !!a.man, b = takeTurn(s, a, []), l = b.says.filter((x) => / is over: /.test(x)); told += l.length; expect(l.length).toBe(had && !a.man && !a.over ? 1 : 0); for (const x of l) { ended++; expect(b.says[0]).toBe(x); expect(words(x)).toBeLessThanOrEqual(12); } }
      expect(told).toBeLessThanOrEqual(1);
    }
    expect(ended).toBeGreaterThan(10); const a = field(3); a.man = { k: 'wedge', on: 1 } as never; a.mine[2].up = false; expect(overSay(a)).toContain('your middle is broken');
  });
});

describe('the map', () => {
  it('of Spain: a port does not colour Gaul, Corsica, Sardinia and Africa', () => {
    const w = warOf('scipio'), d = cellsOf(w), all = Object.values(d).flatMap((x) => [...x.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]));
    expect(all.length).toBeGreaterThan(50); const [east] = project(7.6, 41), [, north] = project(3, 44.6), [, south] = project(3, 36.2); for (const [x, y] of all) { expect(x).toBeLessThan(east); expect(y).toBeGreaterThan(north); expect(y).toBeLessThan(south); }
  });
});
