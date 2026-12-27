// R845: the city in depth (ui/cityHills.ts): what his house raised stands on its own ground, the great buildings stand in
// their years and not before, and what moves lies on a sheet of its own.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { KINDS, SITES, type OpusKind, type OpusSite } from '../src/data/opera';
import { greatIn, midCity, movers, onGround, placed, type CityWork } from '../src/ui/cityHills';
import { cityPlate } from '../src/ui/cityArt';

const w = (kind: OpusKind, site?: OpusSite): CityWork => ({ kind, site, name: `The ${kind}`, year: 40 });
describe('the city between the hills and the Forum', () => {
  it('gives each work its own ground, and no two the same', () => {
    const all = (Object.keys(SITES) as OpusSite[]).map((s) => w('portico', s)), at = placed(all); expect(new Set(at.map((a) => a.slot)).size).toBe(all.length);
    expect(at.find((a) => a.w.site === 'river')!.slot).toBe(0);
    const many = Array.from({ length: 14 }, () => w('temple', 'forum')), some = placed(many); expect(some.length).toBe(8); expect(new Set(some.map((a) => a.slot)).size).toBe(8); expect(some.some((a) => a.i === 13)).toBe(true);
  });
  it('can be pressed on each of them, and draws one half built', () => {
    const d = midCity(50, [w('baths', 'river'), { ...w('basilica', 'forum'), done: [1, 0.4, 0, 0] }]); expect(d.match(/data-work=/g)).toHaveLength(2); expect(d).not.toMatch(/NaN|undefined/);
    for (const k of Object.keys(KINDS) as OpusKind[]) expect(onGround(w(k), 100, 200, 120, 90)).not.toMatch(/NaN|undefined/);
  });
  it('has no building before its year', () => { for (const y of [80, 113, -55, -27]) expect(greatIn(y) - greatIn(y - 1), String(y)).toBe(1); expect(greatIn(-218)).toBe(1); expect(midCity(-218, [])).not.toMatch(/NaN|undefined/); });
  it('keeps every name inside the picture, and what moves off the plate', () => {
    const d = cityPlate({ year: 60, marble: true, land: [], marks: [{ spot: 'docks', name: 'The docks' }, { spot: 'rival', name: 'House of the Calpurnii Pisones' }], season: 'winter' });
    for (const m of d.matchAll(/<text x="([\d.]+)"[^>]*>([^<]+)<\/text>/g)) { expect(+m[1] - m[2].length * 5.2, m[2]).toBeGreaterThanOrEqual(0); expect(+m[1] + m[2].length * 5.2, m[2]).toBeLessThanOrEqual(1520); }
    expect(d).not.toMatch(/ct-go|NaN|undefined/); expect(movers(60, 'winter')).toMatch(/ct-go/); expect(movers(350, 'summer')).not.toMatch(/NaN|undefined/);
  });
});
