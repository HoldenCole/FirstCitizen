// R779: small faults the buyers named: a burnt harbour pays once, and the staff do not send men up a whole wall beside a breach.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { emptied, sail, sailTo } from '../src/engine/conquest/fleet';
import { newConquest } from '../src/engine/conquest/rules';
import { pack, unpack } from '../src/engine/conquest/save';
import { fightOpinion } from '../src/engine/conquest/staff';
import { newObsidio, nameOf, access, BREACH } from '../src/engine/obsidio';
import type { Conquest } from '../src/engine/conquest/state';

describe('a harbour that was burnt', () => {
  it('has nothing to take for four turns, for either side, and the save keeps it', () => {
    for (const side of [0, 1] as const) { const c = newConquest('hannibal', 0, 'even', 5), at = side ? Object.keys(c.towns).find((k) => { const d = newConquest('hannibal', 0, 'even', 5); d.turn = 5; d.ships = [1, 5]; return sailTo(d, 1, k) === 'raid'; })! : 'carthago'; c.turn = 5; c.ships = side ? [1, 5] : [5, 1];
      expect(sailTo(c, side, at)).toBe('raid'); sail(c, side, at, () => {}); c.sailed = [false, false]; expect(emptied(unpack(pack(c)) as Conquest, at)).toBe(true);
      for (let t = 6; t < 9; t++) { c.turn = t; expect(sailTo(c, side, at), `turn ${t}`).toBeUndefined(); } c.turn = 9; c.ships = side ? [1, 5] : [5, 1]; expect(sailTo(c, side, at)).toBe('raid'); }
  });
});
describe('the staff before a wall', () => {
  it('go in where the wall is down, and at no whole one beside it', () => {
    let said = 0, there = 0; for (let k = 1; k < 60; k++) { const c = newConquest('hannibal', 0, 'even', k), o = newObsidio({ rng: k * 977 } as never, { p: 0.5, men: 90, foeMen: 60, side: 'out', way: 'bold', site: 'plain', food: 6, of: 8, eye: true, voice: 11 }), hole = k % 3; for (const p of o.posts) p.wall = 90; o.posts[hole].wall = BREACH - 5; o.posts[(hole + 1) % 3].work = { kind: 'tower', left: k % 2 } as never;
      c.fight = { kind: 'siege', at: 'carthago', from: 'roma', mine: 0, attack: true, p: 0.5, garr: 3, used: [], hisUsed: [], x: o } as never; const t = fightOpinion(c)!; const at = [0, 1, 2].find((i) => t.includes(`go in at ${nameOf(o, i)} now`)); if (at === undefined) continue; said++; if (at === hole) there++; /* it is full of men, and a tower stands ready beside it */ expect(access(o, at), t).toBeGreaterThan(0.8); }
    expect(said).toBeGreaterThan(5); expect(there / said).toBeGreaterThan(0.6);
  });
});
