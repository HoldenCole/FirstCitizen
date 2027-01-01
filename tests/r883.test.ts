// R883: the other lessons of Practice. A town is not taken by answering signs: whoever gave the answer that the table names won one siege in
// ten. Now each begins with its own rules, the first whole fight says what to do and why, and single combat says what answers each sign.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import * as Sea from '../src/engine/navalia';
import * as Wall from '../src/engine/obsidio';
import { fairFight, wordsIn, type Dice } from '../src/engine/conquest/drill';
import { IN_FIGHT, youDid } from '../src/engine/conquest/drillWords';
import { ANSWER, newDuel, SIGNS, strike, tipFor, type Mine } from '../src/engine/conquest/duel';
import { cameOf, COURSE, IN_SHORT, seaTips, wallTips } from '../src/engine/conquest/school';
import { newRank, rankTip } from '../src/engine/conquest/drillRank';
import { aimMet, deeds, doDeed, type Ordo } from '../src/engine/ordo';
import type { GameState } from '../src/engine/types';

const dice = (n: number) => ({ rng: n }) as GameState, KINDS = ['out', 'in', 'sea'] as const, lines = (t: string): string[] => t.split(/(?<=[.:]) /);
/** the lesson is played once with this order */
function once(k: (typeof KINDS)[number], i: number, act: string, seed: number) {
  const x = COURSE[k][i].make(), s = dice(seed * 977 + 5);
  if (k === 'sea') { const n = x as Sea.Navalia; Sea.takeTurn(s, n, Sea.signalsFor(n, 2).filter((o) => o.act === act)); return { x, mine: n.mine[2], his: n.foe[2] }; }
  const o = x as Wall.Obsidio; Wall.takeTurn(s, o, [...Wall.movesFor(o, 1).filter((m) => m.act === act), { at: -1, act: 'own' }]); return { x, post: o.posts[1] };
}
const of = (n: number, f: (i: number) => boolean): number => { let k = 0; for (let i = 0; i < n; i++) if (f(i)) k++; return k / n; };

describe('the rules of each', () => {
  it('only the place of the lesson takes orders, the right one is among them, and another is there to be wrong with', () => {
    for (const k of KINDS) for (const r of COURSE[k]) {
      const x = r.make(), l: string[] = k === 'sea' ? Sea.signalsFor(x as Sea.Navalia, 2).map((o) => o.act) : Wall.movesFor(x as Wall.Obsidio, 1).filter((m) => m.at === 1).map((m) => m.act);
      expect(l, r.line).toContain(r.act); expect(l.length, r.line).toBeGreaterThan(2);
      expect(k === 'sea' ? Sea.signalsFor(x as Sea.Navalia, 1) : Wall.movesFor(x as Wall.Obsidio, 0).filter((m) => m.at === 0)).toHaveLength(0);
    }
  });
  it('a town: the ram comes up, arrows and a guard keep it, and a storm goes in where few stand', () => {
    expect(once('out', 0, 'ram', 1).post!.work?.kind).toBe('ram');
    for (const [i, act] of [[1, 'shoot'], [2, 'guard']] as const) { const kept = (a: string): number => of(20, (n) => !!once('out', i, a, n).post!.work); expect(kept(act), act).toBeGreaterThan(0.9); expect(kept('storm'), act).toBeLessThan(0.2); }
    expect(of(20, (n) => once('out', 3, 'storm', n).x.over === 'won')).toBe(1); expect(of(20, (n) => !!once('out', 3, 'shoot', n).x.over)).toBe(0);
  });
  it('a wall: men hold it against ladders, fire ends a ram, and it is mended while they rest', () => {
    expect(of(20, (n) => once('in', 0, 'man', n).x.over === 'lost')).toBe(0); expect(of(20, (n) => once('in', 0, 'mend', n).x.over === 'lost')).toBe(1);
    expect(of(20, (n) => !once('in', 1, 'fire', n).post!.work)).toBe(1); expect(of(20, (n) => !once('in', 1, 'man', n).post!.work)).toBe(0);
    expect(once('in', 2, 'mend', 3).post!.wall).toBeGreaterThan(once('in', 2, 'man', 3).post!.wall + 10);
  });
  it('the sea: oars go, a ship without them is sunk, and fire goes with the wind', () => {
    expect(of(20, (n) => once('sea', 0, 'shear', n).his!.oars < 36)).toBeGreaterThan(0.8); expect(of(20, (n) => once('sea', 0, 'ram', n).his!.oars < 36)).toBe(0);
    expect(of(20, (n) => !once('sea', 1, 'ram', n).his!.up)).toBe(1); expect(of(20, (n) => !once('sea', 1, 'shear', n).his!.up)).toBe(0);
    expect(of(20, (n) => !once('sea', 2, 'fire', n).his!.up)).toBe(1); expect(of(20, (n) => !once('sea', 2, 'ram', n).his!.up)).toBe(0);
  });
  it('are short, and what came of it says whether it was right', () => {
    for (const k of KINDS) { for (const [i, r] of COURSE[k].entries()) {
      for (const t of [r.line, r.why, ...Object.values(r.not ?? {})]) for (const q of lines(t)) expect(wordsIn(q), q).toBeLessThanOrEqual(12);
      expect(cameOf(k, i, once(k, i, r.act, 2).x, r.act)).toEqual({ good: true, line: `${r.why}.` }); const bad = cameOf(k, i, once(k, i, '', 2).x, 'none'); expect(bad.good).toBe(false); expect(bad.line).toContain(r.line);
    } expect(wordsIn(IN_SHORT[k])).toBeLessThanOrEqual(17); for (const w of IN_FIGHT[k]) expect(wordsIn(w.line)).toBeLessThanOrEqual(12); }
  });
});

describe('the advice in the first fight', () => {
  it('can always be given, two at most, and wins about four in five', () => {
    for (const k of KINDS) {
      const N = 40, won = of(N, (j) => { const x = fairFight({ rng: j * 7919 + 13 } as Dice, k), s = dice(j * 31 + 5); let g = 0;
        while (!x.over && g++ < 30) {
          if (k === 'sea') { const n = x as Sea.Navalia, t = seaTips(n); expect(t.length).toBeLessThanOrEqual(Sea.SIGNALS); const l = t.map((q) => Sea.signalsFor(n, q.at).find((o) => o.act === q.act && o.to === q.to)!); expect(l.every(Boolean)).toBe(true); Sea.takeTurn(s, n, l); }
          else { const o = x as Wall.Obsidio, t = wallTips(o); expect(t.length).toBeLessThanOrEqual(Wall.ORDERS); const l = t.map((q) => Wall.movesFor(o, q.at).find((m) => m.act === q.act && m.at === q.at)!); expect(l.every(Boolean)).toBe(true); Wall.takeTurn(s, o, l); }
        } return x.over === 'won'; });
      expect(won, k).toBeGreaterThan(0.68);
    }
  });
  it('tells what he did as a deed', () => { expect(youDid('out', 'ram')).toBe('you brought up a ram'); expect(youDid('sea', 'ram')).toBe('you rammed'); for (const k of KINDS) for (const r of COURSE[k]) expect(youDid(k, r.act)).toMatch(/^you /); });
});

describe('single combat', () => {
  const fight = (seed: number, f: (d: ReturnType<typeof newDuel>, n: number) => Mine) => { const s = dice(seed * 7919 + 3), d = newDuel(s, { name: 'x', p: 0.72 }); let g = 0; while (!d.over && g++ < 20) strike(s, d, f(d, g)); return d.over; };
  it('what answers each sign is said, and whoever does it loses seldom; blows at random lose far more', () => {
    for (const q of SIGNS) expect(ANSWER[q]).toBeTruthy();
    const ends = (f: Parameters<typeof fight>[1]) => { let w = 0, l = 0; for (let i = 0; i < 300; i++) { const o = fight(i, f); if (o === 'won') w++; if (o === 'lost') l++; } return [w / 300, l / 300]; };
    const [w, l] = ends((d) => tipFor(d)!.act), [w2, l2] = ends((d, n) => (['guard', 'high', 'low', 'shove', 'back'] as const)[(d.turn * 7 + n * 3 + d.he.hp) % 5]);
    expect(w).toBeGreaterThan(0.58); expect(l).toBeLessThan(0.2); expect(w2).toBeLessThan(w - 0.15); expect(l2).toBeGreaterThan(l + 0.08);
  });
});

describe('the front rank', () => {
  it('the advice can be done, and does his task about three times in four; anything at all does it far less often', () => {
    const task = (f: (o: Ordo, n: number) => ReturnType<typeof deeds>[number]) => of(200, (i) => { const s = dice(i * 7919 + 5), o = newRank(s); let g = 0; while (!o.over && g++ < 20) { const d = f(o, i + g); expect(deeds(o)).toContain(d); doDeed(s, o, d); } return aimMet(o); });
    const wise = task((o) => { const t = rankTip(o)!; expect(wordsIn(t.line), t.line).toBeLessThanOrEqual(12); return t.act; }), any = task((o, n) => { const l = deeds(o).filter((x) => x !== 'back'); return l[(n * 7 + 3) % l.length]; });
    expect(wise).toBeGreaterThan(0.68); expect(any).toBeLessThan(wise - 0.15);
  });
});
