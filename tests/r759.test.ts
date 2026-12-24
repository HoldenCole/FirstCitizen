import { describe, expect, it } from 'vitest';
import { WARS } from '../src/data/conquest';
import { SCENES, THEMES, bedOf, gone, type Scene } from '../src/ui/warSound';

const LOOKS = [...new Set(WARS.flatMap((w) => w.sides.map((s) => s.look)))];
describe('R759: the music under a war', () => {
  it('each people is heard by its own scale, wherever it fights', () => {
    const keys = new Set<string>(); for (const l of LOOKS) for (const s of SCENES) keys.add(bedOf(s, l).key);
    expect(new Set(LOOKS.map((l) => bedOf('map', l).key)).size).toBeGreaterThanOrEqual(4);
    // the front rank is a part of a field battle, and does not break off its music
    expect(bedOf('rank', 'romans').key).toBe(bedOf('field', 'romans').key); expect(keys.size).toBe(new Set(LOOKS.map((l) => bedOf('map', l).key)).size * (SCENES.length - 1));
  });
  it('the drum quickens as the day goes on, and the music does not break off for it', () => {
    for (const s of ['field', 'siege', 'sea'] as Scene[]) for (const l of LOOKS) {
      const a = bedOf(s, l, 0), b = bedOf(s, l, 1); expect(a.key).toBe(b.key); expect(b.def.drum!.beat).toBeLessThan(a.def.drum!.beat);
    }
    expect(gone({ turn: 1, of: 7 })).toBe(0); expect(gone({ turn: 7, of: 7 })).toBe(1); expect(gone({ turn: 1, of: 1 })).toBe(0);
  });
  it('nothing in it is out of reach of the ear or the instruments', () => {
    for (const s of SCENES) for (const l of LOOKS) for (const h of [0, 0.5, 1, 7, -2]) {
      const d = bedOf(s, l, h).def; expect(d.drone).toBeGreaterThanOrEqual(28); expect(d.drone).toBeLessThanOrEqual(50); expect(d.root).toBeGreaterThan(d.drone); expect(d.root).toBeLessThanOrEqual(74);
      expect(d.gap[0]).toBeGreaterThan(0); expect(d.gap[1]).toBeGreaterThan(d.gap[0]); if (d.drum) expect(d.drum.beat).toBeGreaterThan(0.25); if (d.horn) expect(d.horn[0]).toBeGreaterThan(5); expect(d.mode).toHaveLength(7);
    }
    for (const t of Object.values(THEMES)) for (const [deg] of t.tune) expect(Math.abs(deg)).toBeLessThan(10);
  });
});
