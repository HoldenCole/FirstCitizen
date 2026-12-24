// Signals drawn at sea (R757): what a line says, and that it never says what the keys do not.
import { describe, expect, it } from 'vitest';
import { newNavalia, signalsFor, takeTurn, same, wiseSignals, type Navalia, type Signal } from '../src/engine/navalia';
import { readSea, type Pt } from '../src/ui/drawnOrder';
import { seaY } from '../src/ui/seaArt';
import { seaPlan } from '../src/ui/warSea';

const dice = (n: number) => ({ rng: n });
const sea = (n = 1): Navalia => newNavalia(dice(n), { p: 0.5, way: 'tall', reserve: true } as never);
const stroke = (...l: Pt[]): Pt[] => l.flatMap((q, i) => (i ? Array.from({ length: 24 }, (_, k) => ({ x: l[i - 1].x + ((q.x - l[i - 1].x) * (k + 1)) / 24, y: l[i - 1].y + ((q.y - l[i - 1].y) * (k + 1)) / 24 })) : [q]));

for (const [what, tall, low] of [['on a wide page', false, 0], ['on a phone', true, 0], ['on a low phone', true, 1.2]] as const) describe(`a line at sea, ${what}`, () => {
  const p = seaPlan(tall, low), n = sea(), y = (i: number, foe: boolean) => seaY(p, n, i, foe), M = (i: number, dx = 0, dy = 0): Pt => ({ x: p.cx(i) + dx, y: y(i, false) + dy }), F = (i: number, dx = 0, dy = 0): Pt => ({ x: p.cx(i, true) + dx, y: y(i, true) + dy });
  const says = (i: number, ...l: Pt[]): string => { const o = readSea(p, n, { k: 'body', lane: i }, stroke(M(i), ...l), (k) => signalsFor(n, k), y).now; return o ? `${o.act}${o.to ?? ''}` : ''; }, gap = (p.cx(1, true) - p.cx(0, true)) / 2;
  it('says what it looks like', () => {
    n.reserve = true;
    for (const i of [0, 1, 2, 3, 4]) {
      expect(says(i, F(i)), 'into them').toBe('ram'); expect(says(i, F(i, 0, -p.bh * 1.5)), 'through them').toBe('ram'); expect(says(i, M(i, 0, -p.bh)), 'towards them').toBe('ram');
      expect(says(i, F(i), F(i, 0, p.bh * 1.5)), 'into them and back').toBe('board'); expect(says(i, M(i, 0, p.bh)), 'back').toBe('back');
      for (const s of [-1, 1]) expect(says(i, F(i, s * gap, p.bh * 1.4), F(i, s * gap, -p.bh)), 'past their side').toBe('shear');
      for (const to of [i - 1, i + 1]) if (n.foe[to]) expect(says(i, F(to)), 'into the next').toBe(`round${to}`);
      expect(says(i, M(i, 4, 3))).toBe('');
    }
    expect(readSea(p, n, { k: 'reserve' }, stroke({ x: p.W / 2, y: p.ry + 16 }, M(3)), (k) => signalsFor(n, k), y).now).toEqual({ lane: 3, act: 'reserve' });
  });
  it('of two that are grappled: over the side, or loose', () => { n.locked[2] = true; expect(says(2, F(2))).toBe('board'); expect(says(2, M(2, 0, p.bh))).toBe('cut'); n.locked[2] = false; });
  it('never gives a signal that the keys do not give', () => {
    let r = 5; const die = () => (r = (r * 48271) % 2147483647) / 2147483647; let got = 0;
    for (let g = 1; g <= 12; g++) { const m = sea(g), s = dice(g * 7), at = (i: number, foe: boolean) => seaY(p, m, i, foe);
      while (!m.over) { for (let k = 0; k < 30; k++) { const lane = Math.floor(die() * 5), l = stroke({ x: p.cx(lane), y: at(lane, false) }, ...Array.from({ length: 1 + Math.floor(die() * 3) }, () => ({ x: p.core[0] + die() * p.core[2], y: p.core[1] + die() * p.core[3] }))), o = readSea(p, m, { k: 'body', lane }, l, (i) => signalsFor(m, i), at).now;
        if (o) { got++; expect(signalsFor(m, lane).some((x: Signal) => same(x, o))).toBe(true); } } takeTurn(s, m, wiseSignals(m)); } }
    expect(got).toBeGreaterThan(400);
  });
});
