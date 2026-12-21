// Round 515: batch 22's follow-ups. Palmyra's second fall is told once: a man of the house trading there lives through
// the sack as his own scene, and the companion's echo from Emesa stays silent that month. Spain's Iberians and the
// Caucasus' kingdom of Iberia (R508) are told apart: the kingdom's people is "the Iberians of the Caucasus", and a name
// both powers have in the same years is news of neither on the World tab and the map.
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import type { GameState } from '../src/engine/types';
import { colloquiaMonthly } from '../src/engine/colloquia';
import { player } from '../src/engine/util';
import { POWER_DEFS, nameIn } from '../src/data/powers';
import { readFileSync } from 'node:fs';
import { newsKeys } from '../src/ui/newsKeys';
import { CONTINGENT } from '../src/engine/auxiliaRegum';

const game = (sc: string, seed = 3) => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc } as never);

/** March 273, Aurelian reigning, the player the companion who asked Zenobia at Emesa. */
function palmyraRises(houseManThere: boolean): GameState {
  const s = game('diocletian');
  s.year = 273; s.month = 3; s.era = 'principate';
  const pr = s.people[s.princepsId!];
  pr.hist = 'aurelian'; pr.alive = true;
  player(s).alive = true;
  s.sflags.colqPalmyra = `ask|${s.playerId}`;
  s.flags.colq_emesa = 272; s.flags.fn_palmyra_falls = 272;
  if (houseManThere) { s.sflags['inst:1:city'] = 'palmyra'; s.sflags['inst:1:name'] = 'Marcus Vibius Eros'; s.flags['inst:1:id'] = 1; }
  s.log = []; s.pending = [];
  return s;
}

describe('R515: Palmyra given to the soldiers, told once', () => {
  it('the companion from Emesa hears the second rising in the echo', () => {
    const s = palmyraRises(false);
    colloquiaMonthly(s);
    expect(s.flags.colqEchoPalmyra).toBe(273);
    expect(s.log.map((l) => l.text).join(' ')).toMatch(/The Palmyrenes have risen again/);
  });
  it('a man of the house at Palmyra lives through the sack as his own scene, and the echo stays silent', () => {
    const s = palmyraRises(true);
    colloquiaMonthly(s);
    expect(s.flags.colqEchoPalmyra).toBe(273);
    expect(s.log.map((l) => l.text).join(' ')).not.toMatch(/The Palmyrenes have risen again/);
  });
});

describe('R515: the two Iberias told apart', () => {
  const ib = POWER_DEFS.caucasus, es = POWER_DEFS.iberians;
  const reads = (id: string, year: number, text: string) => {
    const { keys, longer } = newsKeys(POWER_DEFS[id], year);
    const t = longer.reduce((acc, x) => acc.split(x).join(''), text);
    return keys.some((k) => t.includes(k));
  };
  it('the Caucasian kingdom\'s people says which Iberians they are', () => {
    expect(ib.name).toBe('Iberia');
    expect(ib.people).toBe('the Iberians of the Caucasus');
    expect(es.people).toBe('the Iberians');
  });
  it('while both stand, "Iberia" is news of neither; each people is its own', () => {
    expect(newsKeys(ib, -50).keys).toEqual(['Iberians of the Caucasus']);
    expect(newsKeys(es, -50).keys).toEqual(['Iberians']);
    expect(reads('caucasus', -50, 'Envoys of the Iberians of the Caucasus come to Pompey.')).toBe(true);
    expect(reads('iberians', -50, 'Envoys of the Iberians of the Caucasus come to Pompey.')).toBe(false);
    expect(reads('iberians', -50, 'The Iberians have risen in the hills of Lusitania.')).toBe(true);
    expect(reads('caucasus', -50, 'The Iberians have risen in the hills of Lusitania.')).toBe(false);
  });
  it('after 19 BC the kingdom has its name back', () => {
    expect(newsKeys(ib, 40).keys).toEqual(['Iberia', 'Iberians of the Caucasus']);
    expect(reads('caucasus', 40, 'King Pharasmanes of Iberia has let the Alans through the passes.')).toBe(true);
  });
  it('Albania sends its own horse when a general asks the kings for men', () => {
    expect(CONTINGENT.albania.unit).toBe('Albanian horse');
    expect(POWER_DEFS.albania).toBeTruthy();
  });
});

describe('R515: the World tab lists the two Iberias by their peoples while both stand', () => {
  it('"The Iberians" and "The Iberians of the Caucasus" until 19 BC; then the kingdom is Iberia again', () => {
    expect(nameIn(POWER_DEFS.iberians, -50)).toBe('The Iberians');
    expect(nameIn(POWER_DEFS.caucasus, -50)).toBe('The Iberians of the Caucasus');
    expect(nameIn(POWER_DEFS.caucasus, 40)).toBe('Iberia');
    expect(nameIn(POWER_DEFS.parthia, -50)).toBe('Parthia');
  });
  it('the World tab and the map\'s people hover name a power by nameIn', () => {
    const w = readFileSync('src/ui/world.tsx', 'utf8');
    expect(w).not.toMatch(/<b>\{d\.name\}<\/b>/);
    expect(w).toContain('{nameIn(def, s.year)}</h3>');
    expect(readFileSync('src/ui/map.tsx', 'utf8')).toContain('<b>{nameIn(def, s.year)}</b>');
  });
});
