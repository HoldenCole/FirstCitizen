// R400: the wars on the map. A war between two peoples beyond the frontier (engine/foreignWars.ts) is drawn from one
// side's name to the other's, with crossed swords halfway; in the Wars view so is Rome's own war against a people the
// map names, from their name to the province where it is fought.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { warPower } from '../src/engine/foreignState';
import { foreignWarSummary } from '../src/engine/foreignWars';
import { warArc } from '../src/ui/mapGeom';
import type { War } from '../src/engine/types';

const war = (name: string, province: string, hist?: string): War => ({ id: `w_${name}`, name, province, severity: 2, progress: 10, hist } as War);

describe('R400: the wars on the map', () => {
  it('a war is drawn as a curve bowed northwards, trimmed clear of both names', () => {
    for (const [ax, bx] of [[100, 400], [400, 100]]) {
      const a = warArc(ax, 200, bx, 200, 22);
      // the swords sit halfway across, above the straight line between the names
      expect(a.mx).toBeCloseTo(250, 0);
      expect(a.my).toBeLessThan(200);
      // the line starts 22 units clear of the first name and ends 22 clear of the second
      const m = a.d.match(/^M([\d.]+) ([\d.]+)Q[\d.]+ [\d.]+ ([\d.]+) ([\d.]+)$/)!;
      expect(Math.abs(Number(m[1]) - ax)).toBeCloseTo(22, 0);
      expect(Math.abs(Number(m[3]) - bx)).toBeCloseTo(22, 0);
    }
    // two names close together: the trim never eats more than a quarter of the line at each end
    const near = warArc(0, 0, 40, 0, 30);
    const m = near.d.match(/^M([\d.]+) /)!;
    expect(Number(m[1])).toBeCloseTo(10, 0);
  });

  it('a Roman war is drawn from the people it is fought against, while they stand', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 400, scenario: 'gracchi' } as never);
    s.year = -88;
    expect(warPower(s, war('Mithridates of Pontus', 'asia', 'mithridates'))).toBe('pontus');
    s.year = -110;
    expect(warPower(s, war('Numidian raiders', 'africa'))).toBe('numidia');
    // rebels and pirates belong to no people beyond the frontier
    expect(warPower(s, war('Cilician pirates', 'cilicia'))).toBeUndefined();
    expect(warPower(s, war('slave revolt', 'sicilia'))).toBeUndefined();
    // a people that no longer stands draws no line
    s.year = -40;
    expect(warPower(s, war('Numidian raiders', 'africa'))).toBeUndefined();
  });

  it("the swords' hover line tells who marched on whom, when, over what, and who is winning", () => {
    const line = foreignWarSummary({ id: 'pontus_bithynia', by: 'pontus', on: 'bithynia', started: -90, score: 1 } as never);
    expect(line).toBe('Pontus marched on Bithynia in 90 BC, over Paphlagonia and the Bithynian throne; the men of Pontus have the better of it.');
    const even = foreignWarSummary({ id: 'syria_egypt', by: 'seleucids', on: 'ptolemies', started: -170, score: 0 } as never);
    expect(even.startsWith('The Seleucid Kingdom marched on Egypt in 170 BC')).toBe(true);
    expect(even).toContain('neither side has the better of it yet');
  });
});

describe('R400: neighbours whose names nearly touch', () => {
  it('the swords stand clear above both names', () => {
    const a = warArc(100, 200, 150, 210, 22, 46);
    // the chord's middle is at y 205; the swords rise at least half the least bow above it
    expect(a.my).toBeLessThan(205 - 20);
    expect(a.mx).toBeGreaterThan(100);
    expect(a.mx).toBeLessThan(160);
  });
});
