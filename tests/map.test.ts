import { describe, expect, it } from 'vitest';
import { PROVINCES, isRomanIn } from '../src/data/world';
import { CAPITALS, POWERS, REGIONS, ownerOf } from '../src/data/mapRegions';

describe('world map regions', () => {
  it('every province of the game has an outline and a capital', () => {
    for (const id of Object.keys(PROVINCES)) {
      expect(REGIONS.some((r) => r.id === id), id).toBe(true);
      expect(CAPITALS[id], id).toBeTruthy();
    }
  });
  it('a province is Roman on the map exactly when the game says so, and otherwise has a named holder', () => {
    for (let y = -260; y <= 420; y += 1) {
      for (const r of REGIONS) {
        const o = ownerOf(r, y);
        const p = PROVINCES[r.id];
        if (p) {
          expect(o === 'rome', `${r.id} ${y}`).toBe(isRomanIn(p, y));
          expect(o, `${r.id} ${y}`).toBeTruthy();
        }
        if (o && o !== 'rome') expect(POWERS[o], `${r.id} ${y}: ${o}`).toBeTruthy();
      }
    }
  });
  it('region ids are unique', () => {
    expect(new Set(REGIONS.map((r) => r.id)).size).toBe(REGIONS.length);
  });
});
