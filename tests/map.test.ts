import { POWER_DEFS, powerExists } from '../src/data/powers';
import { describe, expect, it } from 'vitest';
import { PROVINCES, isRomanIn } from '../src/data/world';
import { CAPITALS, POWERS, REGIONS, ownerOf, overrideIn } from '../src/data/mapRegions';

describe('world map regions', () => {
  it('every province of the game has an outline and a capital', () => {
    for (const id of Object.keys(PROVINCES)) {
      expect(REGIONS.some((r) => r.id === id), id).toBe(true);
      expect(CAPITALS[id], id).toBeTruthy();
    }
  });
  it('a province is Roman on the map exactly when the game says so, and otherwise has a named holder', () => {
    // from the earliest start (Hannibal, 218 BC): before it a power may not stand yet, and its land is no one's
    for (let y = -218; y <= 420; y += 1) {
      for (const r of REGIONS) {
        const o = ownerOf(r, y);
        const p = PROVINCES[r.id];
        // a dated override (Zenobia's Palmyra in Syria and Egypt) is the one exception
        if (p && !overrideIn(r.id, y)) {
          expect(o === 'rome', `${r.id} ${y}`).toBe(isRomanIn(p, y));
          // no holder only while the listed one does not stand (the four Macedonian republics, 167–148 BC)
          const raw = r.held.find(([, until]) => until === undefined || y < until)?.[0];
          if (!o) expect(!!raw && !!POWER_DEFS[raw] && !powerExists(POWER_DEFS[raw], y), `${r.id} ${y}`).toBe(true);
        }
        if (o && o !== 'rome') expect(POWERS[o], `${r.id} ${y}: ${o}`).toBeTruthy();
      }
    }
  });
  it('region ids are unique', () => {
    expect(new Set(REGIONS.map((r) => r.id)).size).toBe(REGIONS.length);
  });
});

describe('province maps', () => {
  it('every province has a detailed map whose first place is its capital', async () => {
    const { PROVINCE_DETAIL, ESTATE_PLACES } = await import('../src/data/provinceDetail');
    const { PROPERTY_TYPES } = await import('../src/data/world');
    for (const id of Object.keys(PROVINCES)) {
      const d = PROVINCE_DETAIL[id];
      expect(d, id).toBeTruthy();
      expect(d.border.length, id).toBeGreaterThan(3);
      expect(d.places[0].kind, id).toBe('cap');
      expect(d.places[0].name, id).toBe(CAPITALS[id][0]);
      for (const p of [...d.border, ...d.places.map((q) => q.at), d.camp]) {
        expect(p[0] >= -11 && p[0] <= 44 && p[1] >= 27 && p[1] <= 56.5, `${id} ${p}`).toBe(true);
      }
      // there is always a seat of government, whatever the year
      for (let y = -260; y <= 420; y += 10) expect(d.places.some((p) => p.kind === 'cap' && (p.from === undefined || y >= p.from) && (p.to === undefined || y < p.to)), `${id} ${y}`).toBe(true);
    }
    // every kind of property has a place on the estates map
    for (const t of Object.keys(PROPERTY_TYPES)) expect(ESTATE_PLACES[t], t).toBeTruthy();
  });
});
