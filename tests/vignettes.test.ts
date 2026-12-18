import { describe, expect, it } from 'vitest';
import { hasVignette, vignetteFor, VIGNETTE_GLYPHS } from '../src/ui/vignettes';

// the thirty event images used most, as they appear in the events
const GLYPHS = ['📜', '🏛', '⚖', '🔥', '🦅', '🗡', '🤝', '⚔', '🛡', '💰', '🏺', '🕯', '🗳', '👑', '🗣', '🎭', '🍷', '🌾', '⚱', '🐍', '🎲', '⛓', '🚪', '👁', '✉', '🪙', '🕊', '💍', '🏆', '🌙'];
// the same with the emoji presentation selector (U+FE0F), as some events write them
const VARIANTS = ['⚖️', '🏛️', '⚔️', '🕯️', '🗳️'];

const wellFormed = (svg: string | null): void => {
  expect(svg).not.toBeNull();
  const s = svg!;
  expect(s.startsWith('<svg')).toBe(true);
  expect(s.endsWith('</svg>')).toBe(true);
  expect(s).not.toMatch(/NaN|undefined|Infinity|VG-/);
  // every gradient or filter it uses is defined inside it
  const ids = new Set([...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, ref] of s.matchAll(/url\(#([^)]+)\)/g)) expect(ids.has(ref), ref).toBe(true);
};

describe('carved vignettes for the event images', () => {
  it('draws each of the thirty common images, in every era', () => {
    for (const g of GLYPHS) for (const year of [-280, 14, 330]) wellFormed(vignetteFor(g, year));
    expect(VIGNETTE_GLYPHS).toHaveLength(GLYPHS.length);
    for (const g of GLYPHS) expect(VIGNETTE_GLYPHS).toContain(g);
  });

  it('treats the emoji presentation selector as the same image', () => {
    for (const v of VARIANTS) {
      expect(hasVignette(v)).toBe(true);
      wellFormed(vignetteFor(v, -100));
      expect(vignetteFor(v, -100)).toBe(vignetteFor(v.replace(/\uFE0F/g, ''), -100));
    }
    expect(vignetteFor('✉️', 50)).toBe(vignetteFor('✉', 50));
  });

  it('has no drawing for an image it does not know', () => {
    for (const g of ['🦄', '🧺', '', 'x', '🏛🏛', 'constructor', 'toString']) {
      expect(vignetteFor(g, -100)).toBeNull();
      expect(hasVignette(g)).toBe(false);
    }
  });

  it('is a pure function: the same image and year give the same markup', () => {
    for (const g of GLYPHS) expect(vignetteFor(g, -50)).toBe(vignetteFor(g, -50));
  });

  it('changes the eagle into the labarum in 312 and the laurel into the diadem in 324', () => {
    expect(vignetteFor('🦅', 311)).toBe(vignetteFor('🦅', -200));
    expect(vignetteFor('🦅', 312)).not.toBe(vignetteFor('🦅', 311));
    expect(vignetteFor('👑', 323)).toBe(vignetteFor('👑', -200));
    expect(vignetteFor('👑', 324)).not.toBe(vignetteFor('👑', 323));
    // nothing else changes with the era
    expect(vignetteFor('📜', 400)).toBe(vignetteFor('📜', -400));
  });

  it('gives each drawing its own ids, so two panels on one page cannot borrow each other\'s paint', () => {
    const prefixes = GLYPHS.map((g) => /id="(vg-[a-z]+)-/.exec(vignetteFor(g, -100)!)![1]);
    expect(new Set(prefixes).size).toBe(GLYPHS.length);
  });
});
