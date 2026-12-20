import { describe, expect, it } from 'vitest';
import { POWER_DEFS, powerExists, sketchIn } from '../src/data/powers';
import { createNewGame } from '../src/engine/newgame';
import { atWarWithRome, powersNow } from '../src/engine/foreignState';

describe('a power card never tells the future', () => {
  it('keeps each dated line inside its power\'s years, in order', () => {
    for (const d of Object.values(POWER_DEFS)) {
      const lore = d.lore ?? [];
      for (let i = 0; i < lore.length; i++) {
        expect(lore[i].from, `${d.id} ${lore[i].text}`).toBeGreaterThanOrEqual(d.from);
        if (d.to !== undefined) expect(lore[i].from, `${d.id} ${lore[i].text}`).toBeLessThanOrEqual(d.to);
        if (i > 0) expect(lore[i].from, d.id).toBeGreaterThanOrEqual(lore[i - 1].from);
        expect(lore[i].text.trim().length, d.id).toBeGreaterThan(20);
      }
    }
  });

  it('tells Carrhae, Valerian and Mithridates only once they have happened', () => {
    const parthia = POWER_DEFS.parthia;
    expect(sketchIn(parthia, -140)).not.toMatch(/Carrhae|emperor/);
    expect(sketchIn(parthia, -50)).toMatch(/Carrhae/);
    expect(sketchIn(parthia, -50)).not.toMatch(/emperor/);
    expect(sketchIn(parthia, 100)).toMatch(/emperor/);
    expect(sketchIn(POWER_DEFS.persia, 250)).not.toMatch(/Valerian/);
    expect(sketchIn(POWER_DEFS.persia, 261)).toMatch(/Valerian/);
    expect(sketchIn(POWER_DEFS.pontus, -140)).not.toMatch(/Mithridates/);
    expect(sketchIn(POWER_DEFS.pontus, -80)).toMatch(/Mithridates/);
    expect(sketchIn(POWER_DEFS.seleucids, -218)).not.toMatch(/circle|Taurus/);
  });

  it('names no emperor in a timeless line of a power that stood before the emperors', () => {
    for (const d of Object.values(POWER_DEFS)) if (d.from < 14) expect(/\bemperors?\b/i.test(d.sketch), d.id).toBe(false);
  });
});

describe('a land ruled from Rome between its kings', () => {
  it('is no power in those years, and is one again when its king comes back', () => {
    expect(powerExists(POWER_DEFS.judaea, 5)).toBe(true);
    expect(powerExists(POWER_DEFS.judaea, 20)).toBe(false);
    expect(powerExists(POWER_DEFS.judaea, 42)).toBe(true);
    expect(powerExists(POWER_DEFS.commagene, 10)).toBe(true);
    expect(powerExists(POWER_DEFS.commagene, 30)).toBe(false);
    expect(powerExists(POWER_DEFS.commagene, 50)).toBe(true);
    for (const d of Object.values(POWER_DEFS)) for (const [a, b] of d.gaps ?? []) {
      expect(a, d.id).toBeGreaterThan(d.from);
      expect(b, d.id).toBeGreaterThanOrEqual(a);
      if (d.to !== undefined) expect(b, d.id).toBeLessThan(d.to);
    }
  });

  it('drops out of the powers of the day, and Rome is at war with no power that has fallen', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 7, scenario: 'nero' });
    s.year = 20;
    expect(powersNow(s).some((d) => d.id === 'judaea')).toBe(false);
    s.year = -150;
    s.world.wars = [{ id: 'w1', name: 'Hannibal of Carthage', hist: 'hannibal', province: 'italia', enemyStrength: 85, startedYear: -218, progress: 0, severity: 3 } as never];
    expect(atWarWithRome(s, 'carthage')).toBe(true);
    s.year = -140;
    expect(atWarWithRome(s, 'carthage')).toBe(false);
  });
});
