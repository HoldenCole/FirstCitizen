// R429: the lower Danube, and the imperial bonds. Moesia is a consular command of its own from AD 6 (Dio 55.29.3), with
// the Danube's peoples of each age as its enemies, and the Dacians, the Sarmatians and the Goths face it instead of
// Macedonia (bordersIn's new borderTo ends the Dacians' border with Macedonia when Moesia comes between). The Wars view
// has bonds in the imperial years (Pliny, Letters 10.74; Tacitus, Annals 15.28–31; Dio 68.17), drawn as a clear line in
// the bond's colour and named on hover or focus; and the province maps mark the seat of each year (Tarraco from 27 BC,
// Carthage from 29 BC), as capitalIn does.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { activeProvinces } from '../src/engine/military';
import { PROVINCES, enemiesFor, isRomanIn } from '../src/data/world';
import { POWER_DEFS, bordersIn, powerExists } from '../src/data/powers';
import { BONDS } from '../src/data/alliances';
import { CAPITALS, LATER_SEATS, REGIONS, capitalIn, ownerOf } from '../src/data/mapRegions';
import { PROVINCE_DETAIL } from '../src/data/provinceDetail';
import { mapLayout, type MapFrame } from '../src/ui/map';
import type { GameState } from '../src/engine/types';

const game = (scenario: string, seed = 429): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Fabius', background: 'nobilis', seed, scenario } as never);
const ids = (s: GameState): string[] => activeProvinces(s).map((p) => p.id);

describe('R429: a Moesian command', () => {
  it('Moesia is a consular command, governable from AD 6 and not before, in line with Pannonia', () => {
    const m = PROVINCES.moesia;
    expect(m.consular).toBe(true);
    expect(isRomanIn(m, 5)).toBe(false);
    expect(isRomanIn(m, 6)).toBe(true);
    expect(isRomanIn(m, 351)).toBe(true);
    expect(m.wealth).toBe(PROVINCES.pannonia.wealth);
    expect(m.warRisk).toBe(PROVINCES.pannonia.warRisk);
    const s = game('trajan');
    expect(ids(s)).toContain('moesia');
    s.year = 5;
    expect(ids(s)).not.toContain('moesia');
    s.year = 6;
    expect(ids(s)).toContain('moesia');
  });

  it('faces the Danube peoples of each age', () => {
    const at = (y: number) => enemiesFor(PROVINCES.moesia, y);
    expect(at(26)).toContain('the Thracians'); // the rising Poppaeus Sabinus put down (Tacitus, Annals 4.46–51)
    expect(at(50)).not.toContain('the Thracians'); // Thrace a province from AD 46
    expect(at(86)).toEqual(expect.arrayContaining(['the Dacians', 'the Bastarnae', 'the Roxolani', 'the Iazyges']));
    expect(at(120)).not.toContain('the Dacians'); // Dacia a province from AD 106
    expect(at(170)).toContain('the Costoboci');
    expect(at(250)).toEqual(expect.arrayContaining(['the Goths', 'the Carpi', 'the Sarmatians']));
    expect(at(351)).toContain('the Goths');
    expect(at(351)).not.toContain('the Carpi');
    // a power that borders Moesia fights there under a name Moesia knows, so its raids and wars can reach it
    for (const d of Object.values(POWER_DEFS)) if (d.borders.includes('moesia') && d.warName) expect(PROVINCES.moesia.enemies, d.id).toContain(d.warName);
  });

  it('Macedonia keeps only the raids that reached it past Moesia', () => {
    const at = (y: number) => enemiesFor(PROVINCES.macedonia, y);
    expect(at(170)).toContain('the Costoboci'); // as far as Elatea (Pausanias 10.34.5)
    expect(at(267)).toContain('Gothic sea-raiders'); // Thessalonica and Athens by sea (Zosimus 1.43)
    for (const y of [104, 275, 351]) {
      expect(at(y), String(y)).not.toContain('the Goths');
      expect(at(y), String(y)).not.toContain('the Carpi');
    }
    expect(at(100)).not.toContain('the Thracians');
    expect(at(-75)).toContain('the Thracians');
  });

  it('the Sarmatians and the Goths border Moesia and not Macedonia in AD 104, 275 and 351', () => {
    for (const y of [104, 275, 351]) {
      expect(bordersIn(POWER_DEFS.sarmatians, y), `sarmatians ${y}`).toContain('moesia');
      expect(bordersIn(POWER_DEFS.sarmatians, y), `sarmatians ${y}`).not.toContain('macedonia');
      expect(bordersIn(POWER_DEFS.goths, y), `goths ${y}`).not.toContain('macedonia');
    }
    for (const y of [275, 351]) expect(bordersIn(POWER_DEFS.goths, y), `goths ${y}`).toContain('moesia');
    expect(bordersIn(POWER_DEFS.sarmatians, 6)).toContain('moesia'); // they cross with the Dacians in AD 6 (Dio 55.30.4)
  });

  it('the Dacians border Moesia in AD 86, and Macedonia only until Moesia stands between', () => {
    expect(bordersIn(POWER_DEFS.dacians, 86)).toContain('moesia');
    expect(bordersIn(POWER_DEFS.dacians, 86)).not.toContain('macedonia');
    expect(bordersIn(POWER_DEFS.dacians, -100)).not.toContain('macedonia');
    expect(bordersIn(POWER_DEFS.dacians, -50)).toContain('macedonia');
    expect(bordersIn(POWER_DEFS.dacians, 5)).toContain('macedonia');
    expect(bordersIn(POWER_DEFS.dacians, 6)).not.toContain('macedonia');
    expect(POWER_DEFS.dacians.warName).toBe('the Dacians');
    // the Thracian kings stand behind Moesia until their kingdom becomes a province in AD 46
    expect(bordersIn(POWER_DEFS.thracians, 26)).toEqual(expect.arrayContaining(['macedonia', 'moesia']));
    expect(powerExists(POWER_DEFS.thracians, 47)).toBe(false);
  });

  it('every dated end of a border is one of the power\'s borders, after its first year and within the power\'s life', () => {
    for (const d of Object.values(POWER_DEFS)) {
      for (const [prov, y] of Object.entries(d.borderTo ?? {})) {
        expect(d.borders, `${d.id} ${prov}`).toContain(prov);
        expect(y >= (d.borderFrom?.[prov] ?? d.from), `${d.id} ${prov}`).toBe(true);
        expect(y <= (d.to ?? 9999), `${d.id} ${prov}`).toBe(true);
      }
    }
  });

  it('the map paints Moesia Roman from AD 6, governed from Novae, with a province map of its own', () => {
    const r = REGIONS.find((x) => x.id === 'moesia')!;
    expect(ownerOf(r, 5)).toBe('thracians');
    expect(ownerOf(r, 6)).toBe('rome');
    expect(CAPITALS.moesia[0]).toBe('Novae');
    expect(capitalIn('moesia', 100)?.[0]).toBe('Novae');
    expect(PROVINCE_DETAIL.moesia.places[0]).toMatchObject({ name: 'Novae', kind: 'cap' });
    expect(PROVINCE_DETAIL.moesia.peoples.some((p) => p.name === 'GOTHI' && p.from === 238)).toBe(true);
  });
});

describe('R429: imperial bonds', () => {
  it('every bond\'s powers stand in every year of the bond', () => {
    for (const b of BONDS) {
      expect(b.from <= b.to, b.id).toBe(true);
      for (let y = b.from; y <= b.to; y++) {
        expect(powerExists(POWER_DEFS[b.a], y), `${b.id}: ${b.a} in ${y}`).toBe(true);
        expect(powerExists(POWER_DEFS[b.b], y), `${b.id}: ${b.b} in ${y}`).toBe(true);
      }
    }
  });

  it('the imperial bonds are dated and sourced, and the empire\'s years have them', () => {
    for (const id of ['arsacid_armenia', 'roxolani_decebalus', 'callidromus', 'armenia_iberia']) {
      const b = BONDS.find((x) => x.id === id);
      expect(b, id).toBeTruthy();
      expect(b!.source, id).toMatch(/\d/);
      expect(b!.how.charAt(0), id).toMatch(/[A-Z]/);
    }
    expect(BONDS.find((b) => b.id === 'callidromus')!.source).toContain('Pliny, Letters 10.74');
    expect(BONDS.some((b) => b.from <= 98 && 98 <= b.to)).toBe(true);
    expect(BONDS.some((b) => b.from <= 250 && 250 <= b.to)).toBe(true);
  });

  it('at least one bond is drawn in the AD 98 and AD 250 Wars views, and each is named', () => {
    for (const sc of ['trajan', 'decius']) {
      const s = game(sc);
      for (const f of ['known', 'east'] as MapFrame[]) {
        const L = mapLayout(s, f, 'wars');
        expect(L.bondLines.length, `${sc} ${f}`).toBeGreaterThan(0);
        for (const b of L.bondLines) expect(b.name, b.key).toMatch(/^(Kin|Sworn allies|In touch): .+ and .+/);
      }
      // the other views leave the map to their own lines
      expect(mapLayout(s, 'known', 'trade').bondLines.length).toBe(0);
    }
  });

  it('in AD 104 the frame draws Decebalus\' bonds beside Armenia\'s', () => {
    const s = game('trajan');
    s.year = 104;
    const keys = mapLayout(s, 'known', 'wars').bondLines.map((b) => b.key);
    expect(keys).toEqual(expect.arrayContaining(['callidromus', 'roxolani_decebalus', 'arsacid_armenia']));
    const kinds = Object.fromEntries(mapLayout(s, 'known', 'wars').bondLines.map((b) => [b.key, b.kind]));
    expect(kinds.arsacid_armenia).toBe('kin');
    expect(kinds.callidromus).toBe('ally');
  });
});

describe('R429: the province maps mark the seat of each year, as capitalIn does', () => {
  const seatsIn = (id: string, y: number): string[] => PROVINCE_DETAIL[id].places.filter((p) => p.kind === 'cap' && (p.from === undefined || y >= p.from) && (p.to === undefined || y < p.to)).map((p) => p.name);
  it('one seat in every year, and where the seat moved it moves on the province map in the same year', () => {
    for (const id of Object.keys(PROVINCES)) for (let y = -240; y <= 400; y += 1) expect(seatsIn(id, y).length, `${id} ${y}`).toBe(1);
    for (const id of Object.keys(LATER_SEATS)) for (let y = -240; y <= 400; y += 1) expect(seatsIn(id, y)[0], `${id} ${y}`).toBe(capitalIn(id, y)![0]);
    expect(seatsIn('hispania_citerior', -28)).toEqual(['Carthago Nova']);
    expect(seatsIn('hispania_citerior', -27)).toEqual(['Tarraco']);
    expect(seatsIn('africa', -30)).toEqual(['Utica']);
    expect(seatsIn('africa', -29)).toEqual(['Carthago']);
    // the old seats stay on the map as towns
    expect(PROVINCE_DETAIL.hispania_citerior.places.some((p) => p.name === 'Carthago Nova' && p.kind === 'city' && p.from === -27)).toBe(true);
    expect(PROVINCE_DETAIL.africa.places.some((p) => p.name === 'Utica' && p.kind === 'city' && p.from === -29)).toBe(true);
  });
});
