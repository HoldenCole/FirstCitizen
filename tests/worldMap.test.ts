// The map of the known world (data/mapPath.ts, data/mapRegions.ts): every power has a colour and a land (or a
// pointer at the edge), the dated overrides hold, and the projection has not moved under the province maps.
import { describe, expect, it } from 'vitest';
import { KNOWN_VIEW, LAND_PATH, MAP_H, MAP_W, RIVERS, project } from '../src/data/mapPath';
import { OVERRIDES, POINTERS, POWERS, POWER_HOME, REGIONS, ownerOf } from '../src/data/mapRegions';
import { POWER_DEFS } from '../src/data/powers';

/** The power ids every data agent and the map share (the brief's list). */
const IDS = [
  'carthage', 'gauls', 'germans', 'iberians', 'mauri', 'macedon', 'illyrians', 'thracians', 'dacians', 'britons', 'caledonians', 'celts', 'sarmatians', 'goths', 'numidia',
  'pergamon', 'seleucids', 'ptolemies', 'pontus', 'bithynia', 'galatians', 'cappadocia', 'commagene', 'armenia', 'caucasus', 'albania', 'bosporus', 'judaea', 'nabataeans',
  'arabia_felix', 'kush', 'cretans', 'palmyra', 'persia', 'india', 'parthia',
];
const region = (id: string) => REGIONS.find((r) => r.id === id)!;
const holdsSome = (id: string): boolean => REGIONS.some((r) => { for (let y = -300; y <= 450; y++) if (ownerOf(r, y) === id) return true; return false; });

describe('the map of the known world', () => {
  it('every power has a colour and a land it holds in some year, or a pointer at the edge', () => {
    for (const id of IDS) {
      expect(POWERS[id], id).toBeTruthy();
      expect(holdsSome(id) || POINTERS.some((p) => p.power === id), id).toBe(true);
    }
    expect(POINTERS.some((p) => p.power === 'india')).toBe(true);
    // every power the data defines has a colour, so the map and the World tab can paint it
    for (const id of Object.keys(POWER_DEFS)) expect(POWERS[id], id).toBeTruthy();
  });

  it('every holder and override names a power the map knows', () => {
    for (const r of REGIONS) for (const [o] of r.held) if (o && o !== 'rome') expect(POWERS[o], `${r.id}: ${o}`).toBeTruthy();
    for (const [r, o] of OVERRIDES) { expect(POWERS[o], o).toBeTruthy(); expect(REGIONS.some((q) => q.id === r), r).toBe(true); }
    for (const [p, home] of Object.entries(POWER_HOME)) { expect(POWERS[p], p).toBeTruthy(); expect(REGIONS.some((q) => q.id === home), `${p}: ${home}`).toBe(true); }
  });

  it('Zenobia holds Syria, Egypt and Arabia in AD 270–272, and Rome has them back after', () => {
    for (const id of ['syria', 'aegyptus', 'arabia']) {
      expect(ownerOf(region(id), 271), id).toBe('palmyra');
      expect(ownerOf(region(id), 274), id).toBe('rome');
    }
    expect(ownerOf(region('syria'), 269)).toBe('rome');
    expect(ownerOf(region('palmyrene'), 265)).toBe('palmyra');
    expect(ownerOf(region('palmyrene'), 250)).toBeUndefined();
    expect(ownerOf(region('palmyrene'), 280)).toBeUndefined();
  });

  it('the dated holders follow history', () => {
    expect(ownerOf(region('iran'), -100)).toBe('parthia');
    expect(ownerOf(region('iran'), 250)).toBe('persia');
    expect(ownerOf(region('cappadocia'), -50)).toBe('cappadocia');
    expect(ownerOf(region('cappadocia'), 20)).toBe('rome');
    expect(ownerOf(region('commagene'), 50)).toBe('commagene');
    expect(ownerOf(region('commagene'), 100)).toBe('rome');
    expect(ownerOf(region('judaea'), -20)).toBe('judaea');
    expect(ownerOf(region('judaea'), 20)).toBeUndefined();
    expect(ownerOf(region('bosporus'), -80)).toBe('pontus');
    expect(ownerOf(region('bosporus'), -40)).toBe('bosporus');
    expect(ownerOf(region('caledonia'), 100)).toBe('caledonians');
  });

  it('the projection has not moved, so the province maps still line up', () => {
    const near = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(0.05);
    const [rx, ry] = project(12.5, 41.9);
    // the values the map has always had (Rome, Alexandria)
    near(rx, 435.18); near(ry, 190.35);
    const [ax, ay] = project(29.92, 31.2);
    near(ax, 757.78); near(ay, 441.81);
    expect(MAP_W).toBe(1000);
    expect(MAP_H).toBe(529);
    // the known world runs from 11°W to 63°E and from 13°N to 58°N
    near(KNOWN_VIEW.x, project(-11, 58)[0]); near(KNOWN_VIEW.y, Math.round(project(-11, 58)[1] * 10) / 10);
    expect(KNOWN_VIEW.x + KNOWN_VIEW.w).toBeCloseTo(project(63, 13)[0], 0);
    expect(KNOWN_VIEW.y + KNOWN_VIEW.h).toBeCloseTo(project(63, 13)[1], 0);
    expect(LAND_PATH.length).toBeGreaterThan(10000);
    expect(RIVERS.map((r) => r.n)).toEqual(expect.arrayContaining(['Rhenus', 'Danuvius', 'Euphrates', 'Tigris', 'Nilus']));
  });
});
