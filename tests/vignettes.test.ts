import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { hasVignette, vignetteFor, VIGNETTE_GLYPHS } from '../src/ui/vignettes';

// the thirty event images used most, as they appear in the events
const GLYPHS = ['📜', '🏛', '⚖', '🔥', '🦅', '🗡', '🤝', '⚔', '🛡', '💰', '🏺', '🕯', '🗳', '👑', '🗣', '🎭', '🍷', '🌾', '⚱', '🐍', '🎲', '⛓', '🚪', '👁', '✉', '🪙', '🕊', '💍', '🏆', '🌙'];
// one image for each drawing added later: the bulla, the tablets, the walls, the ship, the chi-rho, the thunderbolt, the basket,
// the amphitheatre, the horse and the bust
const NEW = ['👦', '🧾', '🏰', '⚓', '☧', '⚡', '🧺', '🏟', '🐎', '🗿'];
// the same with the emoji presentation selector (U+FE0F), as some events write them
const VARIANTS = ['⚖️', '🏛️', '⚔️', '🕯️', '🗳️', '☠️', '⛈️', '✍️'];
// images that mean what an existing drawing shows, and the image of that drawing
const SAME: [string, string][] = [
  ['📨', '✉'], ['🖋', '✉'], ['🔓', '✉'], ['📚', '📜'], ['📖', '📜'], ['🪶', '📜'], ['🌿', '🏆'], ['🗽', '🏆'], ['🤒', '🐍'], ['🌀', '🐍'],
  ['☠', '⚱'], ['🪦', '⚱'], ['🌑', '🌙'], ['🌅', '🚪'], ['🗝', '🚪'], ['👛', '💰'], ['🐂', '🔥'], ['🍇', '🍷'], ['🎶', '🎭'], ['💌', '💍'],
  ['🏹', '⚔'], ['🌇', '🗣'], ['🙏', '🤝'], ['🧑‍🤝‍🧑', '🤝'], ['senate', '🏛'], ['🏃', '⛓'],
  ['👶', '👦'], ['🎓', '👦'], ['✍', '🧾'], ['📉', '🧾'], ['🏕', '🏰'], ['⛵', '⚓'], ['🌊', '⚓'], ['⛪', '☧'], ['🌩', '⚡'], ['🍞', '🧺'], ['🦁', '🏟'], ['🏇', '🐎'],
];

/** the tags open and close in order, each attribute is quoted, and no number in the markup is missing */
const wellFormed = (svg: string | null): void => {
  expect(svg).not.toBeNull();
  const s = svg!;
  expect(s.startsWith('<svg')).toBe(true);
  expect(s.endsWith('</svg>')).toBe(true);
  expect(s).not.toMatch(/NaN|undefined|Infinity|VG-|null/);
  const stack: string[] = [];
  for (const [tag, close, name, , selfClose] of s.matchAll(/<(\/?)([a-zA-Z]+)((?:\s+[a-zA-Z][\w:-]*="[^"<>]*")*)\s*(\/?)>/g)) {
    if (close) expect(stack.pop(), tag).toBe(name);
    else if (!selfClose) stack.push(name);
  }
  expect(stack).toEqual([]);
  // nothing between the tags but other tags: every '<' began a tag the pattern read
  expect(s.replace(/<(\/?)([a-zA-Z]+)((?:\s+[a-zA-Z][\w:-]*="[^"<>]*")*)\s*(\/?)>/g, '')).toBe('');
  // every path is made of commands and plain numbers
  for (const [, d] of s.matchAll(/ d="([^"]*)"/g)) expect(d, d.slice(0, 60)).toMatch(/^(?:[MLCQSTHVAZ]|-?\d+(?:\.\d+)?|[\s,])*$/);
  // every gradient or filter it uses is defined inside it
  const ids = new Set([...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, ref] of s.matchAll(/url\(#([^)]+)\)/g)) expect(ids.has(ref), ref).toBe(true);
};

describe('carved vignettes for the event images', () => {
  it('draws each of the common images, and every image it knows, in every era', () => {
    for (const g of [...GLYPHS, ...NEW]) for (const year of [-280, 14, 330]) wellFormed(vignetteFor(g, year));
    for (const g of VIGNETTE_GLYPHS) {
      expect(hasVignette(g), g).toBe(true);
      for (const year of [-100, 400]) wellFormed(vignetteFor(g, year));
    }
    for (const g of [...GLYPHS, ...NEW]) expect(VIGNETTE_GLYPHS).toContain(g);
  });

  it('gives an image that means the same thing the same drawing', () => {
    for (const [g, like] of SAME) {
      expect(hasVignette(g), g).toBe(true);
      for (const year of [-150, 100]) expect(vignetteFor(g, year), `${g} as ${like}`).toBe(vignetteFor(like, year));
    }
    // and the new drawings are drawings of their own
    const drawn = new Set([...GLYPHS, ...NEW].map((g) => vignetteFor(g, -100)));
    expect(drawn.size).toBe(GLYPHS.length + NEW.length);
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
    for (const g of ['🦄', '🦖', '', 'x', '🏛🏛', 'constructor', 'toString', 'Senate']) {
      expect(vignetteFor(g, -100)).toBeNull();
      expect(hasVignette(g)).toBe(false);
    }
  });

  it('is a pure function: the same image and year give the same markup', () => {
    for (const g of [...GLYPHS, ...NEW]) expect(vignetteFor(g, -50)).toBe(vignetteFor(g, -50));
  });

  it('changes the eagle into the labarum in 312 and the laurel into the diadem in 324', () => {
    expect(vignetteFor('🦅', 311)).toBe(vignetteFor('🦅', -200));
    expect(vignetteFor('🦅', 312)).not.toBe(vignetteFor('🦅', 311));
    expect(vignetteFor('👑', 323)).toBe(vignetteFor('👑', -200));
    expect(vignetteFor('👑', 324)).not.toBe(vignetteFor('👑', 323));
    // nothing else changes with the era
    expect(vignetteFor('📜', 400)).toBe(vignetteFor('📜', -400));
    for (const g of NEW) expect(vignetteFor(g, 400), g).toBe(vignetteFor(g, -400));
  });

  it('shows a cross as the captive\'s chains before there are Christians, and as Christ\'s monogram after', () => {
    expect(vignetteFor('✝', -75)).toBe(vignetteFor('⛓', -75));
    expect(vignetteFor('✝', 29)).toBe(vignetteFor('⛓', 29));
    expect(vignetteFor('✝', 30)).toBe(vignetteFor('☧', 30));
    expect(vignetteFor('✝️', 250)).toBe(vignetteFor('☧', 250));
    // the monogram itself and the church are the monogram in any year
    expect(vignetteFor('☧', -75)).toBe(vignetteFor('☧', 330));
    expect(vignetteFor('⛪', -75)).toBe(vignetteFor('☧', 330));
  });

  it('gives each drawing its own ids, so two panels on one page cannot borrow each other\'s paint', () => {
    const all = [...GLYPHS, ...NEW];
    const prefixes = all.map((g) => /id="(vg-[a-z]+)-/.exec(vignetteFor(g, -100)!)![1]);
    expect(new Set(prefixes).size).toBe(all.length);
  });

  it('leaves few events showing a bare emoji', () => {
    const evs = Object.values(EVENTS);
    const bare = evs.filter((e) => !e.image || !hasVignette(e.image));
    // 253 of 820 had none before the drawings of December 2026; 87 of 837 after. The bound leaves a little room for new
    // scenes: give a new event an image that has a relief (VIGNETTE_GLYPHS) rather than raise it.
    expect(bare.length, bare.map((e) => `${e.id} ${e.image}`).join(', ')).toBeLessThanOrEqual(97);
    expect(bare.length / evs.length).toBeLessThan(0.12);
    // no image used by six or more events lacks a relief
    const uses = new Map<string, number>();
    for (const e of bare) uses.set(e.image ?? '', (uses.get(e.image ?? '') ?? 0) + 1);
    expect([...uses].filter(([, k]) => k >= 6).map(([g]) => g)).toEqual([]);
  });
});
