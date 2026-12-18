import { it, expect } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';

// Reading a scene must not change the game: the UI calls title(), text(), labels and hints on every render, so a
// dice roll there (pick, rand, chance...) would move the RNG each time the screen is drawn, and the same choice could
// end differently on a reload. This checks the functions' own source for direct calls.
// Under vitest an imported call is rewritten: `chance(s` becomes `(0,__vite_ssr_import_3__.chance)(s` and `fx.roll(s`
// becomes `__vite_ssr_import_5__.roll(s`, so all three shapes are matched.
const NAMES = '(pick|rand|chance|randInt|shuffle|weightedPick|gauss|roll)';
const DICE = new RegExp(`(?:^|[^\\w.])(?:fx\\.)?${NAMES}\\(s\\b|\\.${NAMES}\\)\\(s\\b|__vite_ssr_import_\\d+__\\.${NAMES}\\(s\\b`);

it('scene text, titles, labels and hints draw no dice', () => {
  // the pattern itself must see an imported call as vitest rewrites it
  expect(DICE.test('(s) => (0,__vite_ssr_import_3__.chance)(s, 0.5)')).toBe(true);
  expect(DICE.test('(s) => __vite_ssr_import_5__.roll(s, 0.5)')).toBe(true);
  expect(DICE.test('(s) => fx.roll(s, 0.5)')).toBe(true);
  expect(DICE.test('(s) => fx.money(s, 5)')).toBe(false);
  const bad: string[] = [];
  for (const ev of Object.values(EVENTS)) {
    const parts: [string, unknown][] = [['title', ev.title], ['text', ev.text]];
    ev.options.forEach((o, i) => parts.push([`option ${i} hint`, o.hint], [`option ${i} labelFn`, o.labelFn], [`option ${i} blocked`, o.blocked], [`option ${i} hidden`, o.hidden]));
    for (const [where, fn] of parts) if (typeof fn === 'function' && DICE.test(String(fn))) bad.push(`${ev.id}: ${where}`);
  }
  expect(bad).toEqual([]);
});
