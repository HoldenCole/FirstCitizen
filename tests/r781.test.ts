// Orders drawn at a wall (R781): what a line says there, and that it never says what the keys do not.
import { describe, expect, it } from 'vitest';
import '../src/ui/conquest';
import { movesFor, newObsidio, same, takeTurn, type Obsidio } from '../src/engine/obsidio';
import { soundMoves } from '../src/engine/consulta';
import { readWall, type Pt } from '../src/ui/drawnOrder';
import { planOf } from '../src/ui/fieldArt';
import { groundOf } from '../src/ui/siegeArt';
import { layOf } from '../src/ui/warSiege';

const dice = (n: number) => ({ rng: n });
const town = (side: 'out' | 'in', n = 1): Obsidio => newObsidio(dice(n), { p: 0.5, side, way: side === 'out' ? 'bold' : 'romans', site: 'plain' });
const stroke = (...l: Pt[]): Pt[] => l.flatMap((q, i) => (i ? Array.from({ length: 24 }, (_, k) => ({ x: l[i - 1].x + ((q.x - l[i - 1].x) * (k + 1)) / 24, y: l[i - 1].y + ((q.y - l[i - 1].y) * (k + 1)) / 24 })) : [q]));

for (const tall of [false, true]) describe(`a line at a wall, ${tall ? 'on a phone' : 'on a wide page'}`, () => {
  const p = planOf(3, tall), G = groundOf(p, tall);
  it('says what it looks like, from outside', () => {
    const o = town('out'), L = layOf(G, true), at = (i: number, t: number): Pt => ({ x: p.cx(i), y: L.camp + (L.foot - L.camp) * t }), says = (...l: Pt[]) => { const q = readWall(p, o, L, stroke(...l), (i) => movesFor(o, i)).now; return q ? `${q.m.act}${q.lane}` : ''; };
    for (const i of [0, 1, 2]) {
      expect(says(at(i, 0), at(i, 1.1)), 'up to the wall').toBe(`storm${i}`); expect(says(at(i, 0), at(i, 0.5)), 'short of it').toBe(`shoot${i}`); expect(says(at(i, 0.5), at(i, 0)), 'back').toBe(`guard${i}`);
      expect(says(at(1, 0), at(i, 1)), 'to another place').toBe(`storm${i}`); expect(says(at(i, 0), at(i, 0.03))).toBe('');
    }
    expect(says(at(0, 0), at(2, 0.1)), 'along the whole town').toMatch(/^ring/); expect(says(at(2, 0.1), at(0, 0))).toMatch(/^ring/);
  });
  it('says what it looks like, from inside', () => {
    const o = town('in'), L = layOf(G, false), at = (i: number, t: number): Pt => ({ x: p.cx(i), y: L.camp + (L.foot - L.camp) * t }), says = (...l: Pt[]) => { const q = readWall(p, o, L, stroke(...l), (i) => movesFor(o, i)).now; return q ? `${q.m.act}${q.lane}` : ''; };
    for (const i of [0, 1, 2]) { delete o.posts[i].work; expect(says(at(i, 1), at(i, 0)), 'out to them').toBe(`sally${i}`); expect(says(at(1, 1), at(i, 1.3)), 'behind the wall').toBe(`man${i}`); o.posts[i].work = { kind: 'ram', done: 1, hp: 100 }; expect(says(at(i, 1), at(i, 0.6)), 'to their engine').toBe(`fire${i}`); expect(says(at(i, 1), at(i, 0)), 'past it').toBe(`sally${i}`); }
    expect(says(at(0, 1), at(1, 1)), 'along it').toBe('man1');
  });
  it('never gives an order that the keys do not give', () => {
    let r = 5, got = 0; const die = () => (r = (r * 48271) % 2147483647) / 2147483647;
    for (let g = 1; g <= 12; g++) { const side = g % 2 ? 'out' : 'in', o = town(side, g), s = dice(g * 7), L = layOf(G, side === 'out');
      while (!o.over) { for (let k = 0; k < 30; k++) { const l = stroke(...Array.from({ length: 2 + Math.floor(die() * 3) }, () => ({ x: p.core[0] + die() * p.core[2], y: L.core[1] + die() * L.core[3] }))), q = readWall(p, o, L, l, (i) => movesFor(o, i)).now; if (q) { got++; expect(movesFor(o, q.lane).some((m) => same(m, q.m))).toBe(true); } } takeTurn(s, o, soundMoves(o)); } }
    expect(got).toBeGreaterThan(400);
  });
});
