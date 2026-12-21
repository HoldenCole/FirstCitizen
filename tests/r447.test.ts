// Round 447: seats that move. A power's seat is read for the year (data/powers.ts seatIn), so a card, a letter, an
// envoy's road and the map never name a town before it was the seat or after it fell: Hecatompylos, not Ctesiphon, while
// the Seleucids still held Mesopotamia; Tigranocerta in Tigranes' years of empire; no Numantia after Scipio razed it.
import { describe, expect, it } from 'vitest';
import { POWER_DEFS, atSeat, powerExists, seatIn, toSeat } from '../src/data/powers';
import { REGIONS, ownerOf } from '../src/data/mapRegions';
import { BONDS } from '../src/data/alliances';
import { bondCard } from '../src/engine/foreignBonds';
import { hostTown } from '../src/engine/hospites';
import { createNewGame } from '../src/engine/newgame';
import { mapLayout } from '../src/ui/map';
import type { GameState } from '../src/engine/types';

type P = [number, number];
const inside = (p: P, poly: P[]): boolean => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const seat = (id: string, year: number) => seatIn(POWER_DEFS[id], year).name;
const game = (scenario: string): GameState =>
  createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 447, scenario } as never);

describe('R447: the seat of the year', () => {
  it('reads each power\'s seat for the year, and its capital where the seat never moved', () => {
    expect(seat('parthia', -218)).toBe('Hecatompylos');
    expect(seat('parthia', -142)).toBe('Hecatompylos');
    expect(seat('parthia', -141)).toBe('Ctesiphon');
    expect(seat('pontus', -200)).toBe('Amaseia');
    expect(seat('pontus', -183)).toBe('Sinope');
    expect(seat('armenia', -80)).toBe('Artaxata');
    expect(seat('armenia', -75)).toBe('Tigranocerta');
    expect(seat('armenia', -69)).toBe('Artaxata');
    expect(seat('britons', -54)).toBe('the woods beyond the Tamesis');
    expect(seat('britons', 10)).toBe('Camulodunum');
    expect(seat('britons', 50)).toBe('the western hills');
    expect(seat('britons', 60)).toBe('the land of the Iceni');
    expect(seat('iberians', -210)).toBe('Ilerda');
    expect(seat('iberians', -150)).toBe('Numantia');
    expect(seat('iberians', -140)).toBe('the hills of Lusitania');
    expect(seat('iberians', -134)).toBe('Numantia');
    expect(seat('iberians', -100)).toBe('the northern mountains');
    expect(seat('gauls', -218)).toBe('Mediolanum');
    expect(seat('gauls', -121)).toBe('Nemossus');
    expect(seat('gauls', -58)).toBe('Bibracte');
    expect(seat('gauls', -52)).toBe('Gergovia');
    expect(seat('mauri', -105)).toBe('Tingis');
    expect(seat('mauri', 10)).toBe('Iol');
    expect(seat('dacians', -150)).toBe('the land of the Getae');
    expect(seat('dacians', 100)).toBe('Sarmizegetusa');
    expect(seat('illyrians', -180)).toBe('Scodra');
    expect(seat('illyrians', 8)).toBe('the hills of Dalmatia and Pannonia');
    expect(seat('arabia_felix', -25)).toBe('Mariba');
    expect(seat('arabia_felix', 100)).toBe('Saphar');
    // a power whose seat never moved reads its capital in every year
    for (const y of [-218, -100, 50, 300]) expect(seatIn(POWER_DEFS.ptolemies, y)).toEqual(POWER_DEFS.ptolemies.capital);
  });

  it('keeps every seat list in order, within the power\'s years, on the map, with its capital among them', () => {
    for (const d of Object.values(POWER_DEFS)) {
      if (!d.seats) continue;
      expect(d.seats.length, d.id).toBeGreaterThan(1);
      expect(d.seats[0][0], d.id).toBeLessThanOrEqual(d.from);
      for (let i = 1; i < d.seats.length; i++) {
        expect(d.seats[i][0], `${d.id} ${d.seats[i][1]}`).toBeGreaterThan(d.seats[i - 1][0]);
        expect(d.seats[i][0], `${d.id} ${d.seats[i][1]}`).toBeLessThanOrEqual(d.to ?? 500);
        expect(d.seats[i][1], `${d.id}: the seat moves`).not.toBe(d.seats[i - 1][1]);
      }
      for (const [, name, lon, lat] of d.seats) {
        expect(name.trim().length, d.id).toBeGreaterThan(0);
        expect(lon >= -15 && lon <= 65 && lat >= 10 && lat <= 60, `${d.id} ${name}`).toBe(true);
      }
      const c = d.capital;
      expect(d.seats.some(([, n, lon, lat]) => n === c.name && lon === c.lon && lat === c.lat), `${d.id}: ${c.name} among its seats`).toBe(true);
    }
  });

  it('draws a town seat only on land its own power holds, or Rome\'s, in every year of it', () => {
    const bad: string[] = [];
    for (const d of Object.values(POWER_DEFS)) {
      if (!d.seats) continue;
      d.seats.forEach(([from, name, lon, lat], i) => {
        if (/^the /.test(name)) return;
        const until = i + 1 < d.seats!.length ? d.seats![i + 1][0] - 1 : (d.to ?? 400);
        // the year a power falls is its conqueror's too (Parthia's last, AD 224, is Persia's first on the map)
        for (let y = Math.max(from, d.from); y <= until && y < (d.to ?? Infinity); y++) {
          if (!powerExists(d, y)) continue;
          const owners = REGIONS.filter((r) => inside([lon, lat], r.poly)).map((r) => ownerOf(r, y));
          if (!owners.includes(d.id) && !owners.includes('rome')) bad.push(`${d.id} ${name} ${y}: ${owners.join(',') || 'no land'}`);
        }
      });
    }
    expect(bad.slice(0, 8)).toEqual([]);
  });

  it('puts Hecatompylos, not Ctesiphon, on the map of 218 BC, and Ctesiphon there once Parthia holds Mesopotamia', () => {
    const s = game('hannibal');
    expect(s.year).toBe(-218);
    const names = mapLayout(s, 'known', 'wars').capitals.map((c) => c.name);
    expect(names).toContain('Hecatompylos');
    expect(names).not.toContain('Ctesiphon');
    expect(names).toContain('Amaseia');
    expect(names).toContain('Mediolanum');
    expect(names).not.toContain('Camulodunum');
    expect(names).not.toContain('Sarmizegetusa');
    const later = game('catiline');
    const names2 = mapLayout(later, 'known', 'wars').capitals.map((c) => c.name);
    expect(names2).toContain('Ctesiphon');
    expect(names2).not.toContain('Hecatompylos');
    expect(names2).not.toContain('Numantia');
  });

  it('names the seat with the word it takes, and a friend\'s town and a kin court by the year', () => {
    expect(atSeat('Ctesiphon')).toBe('at Ctesiphon');
    expect(atSeat('the western hills')).toBe('in the western hills');
    expect(toSeat('Sinope')).toBe('to Sinope');
    expect(toSeat('the Hercynian forest')).toBe('into the Hercynian forest');
    expect(hostTown('parthia', undefined, -150)).toBe('Hecatompylos');
    expect(hostTown('parthia', undefined, -100)).toBe('Ctesiphon');
    expect(hostTown('parthia')).toBe('Ctesiphon');
    // a noble's own town still comes first (the Aedui at Bibracte)
    expect(hostTown('gauls', 'Moritasgus', -121)).toBe('Agedincum');
    const kin = BONDS.find((b) => b.id === 'tigranes_cleopatra')!;
    expect(bondCard(kin, 'pontus', -75)).toMatch(/^Kin to the court of Tigranocerta: /);
    expect(bondCard(kin, 'pontus', -85)).toMatch(/^Kin to the court of Artaxata: /);
    expect(bondCard(kin, 'pontus')).toMatch(/^Kin to the court of Artaxata: /);
  });
});
