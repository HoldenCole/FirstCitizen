// R486: foreign rulers struck on coins. Every ruler of the World tab whom Rome can name gets a coin (src/ui/foreignCoin.ts):
// his people's headgear and fashion, the metal of his realm, the lines of the years he has reigned; councils, nameless
// reigns and the kings of Judaea get none; the hover text says whether his own mint or Rome's showed him so.
import { describe, expect, it } from 'vitest';
import { POWER_DEFS, civicPower, rulerIn } from '../src/data/powers';
import { coinSvg } from '../src/ui/coinSvg';
import { foreignCoin, rulerCoin } from '../src/ui/foreignCoin';

const coin = (id: string, name: string, year: number, r?: { from: number; queen?: boolean }) => foreignCoin(POWER_DEFS[id], name, year, r);

describe('R486: the rulers on their coins', () => {
  it('every named king in the dated lists gets a coin, councils and Judaea none', () => {
    let kings = 0;
    for (const def of Object.values(POWER_DEFS)) {
      for (const r of def.rulers) {
        const c = rulerCoin(def, r.name, r.from);
        if (def.id === 'judaea' || (civicPower(def) && def.id !== 'carthage')) { expect(c, `${def.id} ${r.name}`).toBeUndefined(); continue; }
        expect(c, `${def.id} ${r.name}`).toBeDefined();
        kings++;
        const svg = coinSvg(c!.spec, 56);
        expect(svg.startsWith('<svg') && svg.endsWith('</svg>')).toBe(true);
        expect(svg).not.toMatch(/undefined|NaN/);
        expect(c!.title).toMatch(new RegExp(`^${r.name.replace(/[()]/g, '.')}, as `));
        expect(c!.title.endsWith('.')).toBe(true);
      }
    }
    expect(kings).toBeGreaterThan(150);
    expect(rulerCoin(POWER_DEFS.massilia, 'the Six Hundred', -100)).toBeUndefined();
    expect(rulerCoin(POWER_DEFS.parthia, undefined, 0)).toBeUndefined();
  });

  it('each people wears its own fashion, and the fashion follows the years', () => {
    expect(coin('parthia', 'Phraates', -20)!.spec.garb).toBe('parthian');
    expect(coin('persia', 'Shapur', 260)!.spec.garb).toBe('korymbos');
    expect(coin('armenia', 'Tigranes', -70)!.spec.garb).toBe('tiara');
    expect(coin('armenia', 'Tiridates', 66)!.spec.garb).toBe('parthian');
    expect(coin('armenia', 'Narseh', 280)!.spec.garb).toBe('korymbos');
    expect(coin('seleucids', 'Tigranes', -75)!.spec.garb).toBe('tiara');
    expect(coin('commagene', 'Antiochus', -50)!.spec.garb).toBe('tiara');
    expect(coin('commagene', 'Antiochus', 50)!.spec.garb).toBe('diadem');
    expect(coin('galatians', 'Ortiagon', -189)!.spec.garb).toBe('celt');
    expect(coin('galatians', 'Deiotarus', -50)!.spec.garb).toBe('diadem');
    expect(coin('dacians', 'Decebalus', 100)!.spec.garb).toBe('pileus');
    expect(coin('sarmatians', 'Banadaspus', 173)!.spec.garb).toBe('pointed');
    expect(coin('germans', 'Ariovistus', -58)!.spec.garb).toBe('suebian');
    expect(coin('goths', 'Cniva', 250)!.spec.garb).toBe('goth');
    expect(coin('illyrians', 'Genthius', -170)!.spec.garb).toBe('kausia');
    expect(coin('gauls', 'Vercingetorix', -52)!.spec.garb).toBe('celt');
    const hannibal = coin('carthage', 'Hannibal', -210)!.spec;
    expect(hannibal.garb).toBeUndefined();
    expect(hannibal.crown).toBe('laurel');
    // the markup differs with the garb: the Persian merlons, the Armenian star, the Celt's torc
    expect(coinSvg(coin('persia', 'Shapur', 260)!.spec, 56)).toContain('<rect');
    expect(coinSvg(coin('armenia', 'Tigranes', -70)!.spec, 56)).toContain('M 54.4 17.4');
    expect(coinSvg(coin('gauls', 'Vercingetorix', -52)!.spec, 56)).toContain('M 39.6 67.8');
    expect(coinSvg(coin('macedon', 'Perseus', -170)!.spec, 56)).not.toContain('M 39.6 67.8');
  });

  it('beards, metal, queens and the years of a reign', () => {
    expect(coin('parthia', 'Phraates', -20)!.spec.beard).toBe(true);
    expect(coin('pontus', 'Mithridates', -88)!.spec.beard).toBe(false);
    expect(coin('macedon', 'Perseus', -170)!.spec.beard).toBe(true);
    expect(coin('ptolemies', 'Ptolemy', -150)!.spec.metal).toBe('gold');
    expect(coin('germans', 'Arminius', 9)!.spec.metal).toBe('bronze');
    expect(coin('pontus', 'Mithridates', -88)!.spec.metal).toBe('silver');
    const cleo = coin('ptolemies', 'Cleopatra', -40, { from: -51, queen: true })!;
    expect(cleo.spec.female).toBe(true);
    expect(cleo.spec.beard).toBe(false);
    expect(cleo.title).toMatch(/her own coins show her/);
    const boudica = coin('britons', 'Boudica', 60, { from: 60, queen: true })!;
    expect(boudica.title).not.toMatch(/moustache/);
    expect(coinSvg(boudica.spec, 56)).not.toContain('M 67.8 50.6');
    expect(coin('pontus', 'Mithridates', -118, { from: -120 })!.spec.wrinkles).toBe(0);
    expect(coin('pontus', 'Mithridates', -105, { from: -120 })!.spec.wrinkles).toBe(1);
    expect(coin('pontus', 'Mithridates', -88, { from: -120 })!.spec.wrinkles).toBe(3);
    // a king Rome knows only by the game's own record: the middle years
    expect(coin('pontus', 'Pharnaces', -40)!.spec.wrinkles).toBe(1);
  });

  it('the hover text says whose coins showed him so', () => {
    expect(coin('pontus', 'Mithridates', -88)!.title).toMatch(/his own coins show him: the plain band of the Greek kings/);
    expect(coin('dacians', 'Decebalus', 100)!.title).toMatch(/as Rome's coins and monuments show the Dacians: the felt cap/);
    expect(coin('galatians', 'Deiotarus', -50)!.title).toMatch(/Rome's coins and monuments/);
  });

  it('rulerCoin takes the reign from the dated list only when the name matches', () => {
    const def = POWER_DEFS.pontus;
    const r = rulerIn(def, -88)!;
    expect(rulerCoin(def, r.name, -88)!.spec.wrinkles).toBe(coin('pontus', r.name, -88, r)!.spec.wrinkles);
    expect(rulerCoin(def, 'Someone Else', -88)!.spec.wrinkles).toBe(1);
  });
});
