// R786: single combat is fought, blow by blow (engine/conquest/duel.ts), and is no longer one roll of the dice.
import { describe, expect, it } from 'vitest';
import { warOf } from '../src/data/conquest';
import '../src/engine/conquest/modules';
import { newHouse } from '../src/engine/conquest/dux';
import { bodyOf } from '../src/engine/conquest/duxWar';
import { enlist } from '../src/engine/conquest/duxRoad';
import { callsOut, endDuel, goOut, ordersEve } from '../src/engine/conquest/duxWays';
import { chanceIn, HIS, MINE, newDuel, odds, sane, sound, strike, type Certamen, type Mine } from '../src/engine/conquest/duel';
import { march, newConquest } from '../src/engine/conquest/rules';
import { armiesOf, near, type Conquest } from '../src/engine/conquest/state';
import { pack, unpack } from '../src/engine/conquest/save';
import type { GameState } from '../src/engine/types';

const die = (n: number): GameState => ({ rng: n * 7919 + 1 }) as GameState;
const run = (p: number, how: (d: Certamen, s: GameState) => Mine, n = 900): { won: number; lost: number; turns: number } => { let won = 0, lost = 0, turns = 0; for (let i = 0; i < n; i++) { const s = die(i), d = newDuel(s, { name: 'x', p }); while (!d.over) strike(s, d, how(d, s)); won += d.over === 'won' ? 1 : 0; lost += d.over === 'lost' ? 1 : 0; turns += d.turn; } return { won: won / n, lost: lost / n, turns: turns / n }; };

describe('two men between the armies', () => {
  it('reading him is worth more than any one habit', () => {
    const good = run(0.55, (d) => sound(d)); expect(good.won).toBeGreaterThan(0.5); expect(good.won).toBeLessThan(0.75); expect(good.lost).toBeGreaterThan(0.12); expect(good.turns).toBeGreaterThan(4);
    for (const m of ['guard', 'high', 'low', 'shove'] as const) expect(run(0.55, () => m).won).toBeLessThan(good.won - 0.12);
    expect(run(0.55, (d) => (d.he.off ? 'high' : 'shove')).won).toBeLessThan(good.won - 0.12); expect(run(0.55, (d) => (d.sign === 'slack' || d.he.off ? 'high' : 'guard')).won).toBeLessThan(good.won - 0.12);
  }, 60000);
  it('the better man wins more often', () => { const l = [0.25, 0.5, 0.75].map((p) => run(p, (d) => sound(d), 500).won); expect(l[1]).toBeGreaterThan(l[0] + 0.05); expect(l[2]).toBeGreaterThan(l[1] + 0.05); }, 60000);
  it('the numbers on the buttons do not know what he means to do', () => { const s = die(4), d = newDuel(s, { name: 'x', p: 0.5 }), was = MINE.map((m) => odds(d, m)); for (const h of HIS) for (const nature of ['rash', 'sly'] as const) expect(MINE.map((m) => odds({ ...d, plan: h, nature }, m))).toEqual(was); });
  it('...and they are honest, over all the men that he may meet', () => {
    let said = 0, came = 0, n = 0, saidHurt = 0, hurt = 0; for (let i = 0; i < 1500; i++) { const s = die(i), d = newDuel(s, { name: 'x', p: 0.55 }); while (!d.over) { const m = sound(d), o = odds(d, m); if (m === 'high' || m === 'low') { said += o.hit; saidHurt += o.hurt; n++; } strike(s, d, m); if (m === 'high' || m === 'low') { came += d.hit.he ? 1 : 0; hurt += d.hit.me || d.over === 'won' ? (d.hit.me ? 1 : 0) : 0; } } }
    expect(Math.abs(said - came) / n).toBeLessThan(0.06); expect(Math.abs(saidHurt - hurt) / n).toBeLessThan(0.09);
  }, 60000);
  it('it ends: down, called back, or back among his own', () => { const s = die(9), d = newDuel(s, { name: 'x', p: 0.5 }); let k = 0; while (!d.over && k++ < 20) strike(s, d, 'back'); expect(['fled', 'lost']).toContain(d.over); expect(chanceIn(newDuel(die(3), { name: 'x', p: 0.5 }))).toBeGreaterThan(0.2); });
});

const eve = (seed: number, knows = true): Conquest | undefined => {
  const h = newHouse(seed * 7919, warOf('gaul'), 0), c = newConquest('gaul', 0, 'even', seed); enlist(c, h); const a = armiesOf(c, 0).find((x) => x.chief.name === c.dux!.name || x.aide?.name === c.dux!.name)!, foe = armiesOf(c, 1)[0]; c.dux!.ways = knows ? ['duel'] : [];
  const by = near(c, a.at).find((n) => !n.sea); if (!by || !foe) return undefined; foe.at = by.to; c.armies = [a, foe]; a.steps = 2; delete foe.watch; march(c, a, by.to); return c.fight?.kind === 'field' ? c : undefined;
};
describe('before a battle', () => {
  const eves = Array.from({ length: 40 }, (_, i) => eve(i + 1)).filter((c): c is Conquest => !!c);
  it('he goes out, and what came of it is what the button said', () => {
    expect(eves.length).toBeGreaterThan(5); const ends = new Set<string>(), took = new Set<boolean>();
    for (const take of [true, false]) for (const e of eves) for (let j = 0; j < 4; j++) {
      const c = structuredClone(e), f = c.fight!, foe = c.armies.find((a) => a.id === f.foe)!, name = foe.chief.name, body = bodyOf(c)!.health; c.rng = j * 104729 + 1; expect(goOut(c, f)).toBe(true); expect(ordersEve(c, f).find((x) => x.way === 'duel')?.why).toBeTruthy();
      const back = unpack(pack(c)); expect(back?.fight?.d).toEqual(f.d); while (!f.d!.over) strike(c as unknown as GameState, f.d!, sound(f.d!)); const over = f.d!.over!; ends.add(over); const word = endDuel(c, f, take); expect(word.length).toBeGreaterThan(10); expect(word.split(' ').length).toBeLessThanOrEqual(12); expect(f.d).toBeUndefined(); expect(goOut(c, f)).toBe(false);
      if (over === 'won') { expect(c.dux!.duels).toBe(1); expect(foe.shaken).toBeTruthy(); const held = !!c.held?.some((x) => x.name === name); if (take) took.add(held); else expect(held).toBe(false); if (held) expect(foe.chief.name).not.toBe(name); else expect(foe.chief.health).toBeLessThanOrEqual(25); } else if (over === 'lost') expect(body - bodyOf(c)!.health).toBeGreaterThanOrEqual(40);
      expect(unpack(pack(c))).toBeTruthy();
    }
    expect(ends.has('won') && ends.has('lost')).toBe(true); expect(took.size).toBe(2);
  }, 60000);
  it('now and then it is the other who calls, and then any man may go', () => {
    let calls = 0, n = 0; for (let i = 1; i < 90; i++) { const c = eve(i, false); if (!c) continue; n++; const o = ordersEve(c, c.fight!).find((x) => x.way === 'duel'); expect(!!o).toBe(callsOut(c, c.fight!)); if (o) { calls++; expect(goOut(c, c.fight!)).toBe(true); } else expect(goOut(c, c.fight!)).toBe(false); }
    expect(calls / n).toBeGreaterThan(0.1); expect(calls / n).toBeLessThan(0.55);
  });
  it('a duel that was tampered with is not opened', () => { const d = newDuel(die(1), { name: 'x', p: 0.5 }); expect(sane(d)).toBe(true); for (const bad of [{ ...d, plan: 'fly' }, { ...d, me: { hp: 99, breath: 4 } }, { ...d, turn: NaN }, null, 'x']) expect(sane(bad)).toBe(false); });
});
