import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { withPx } from '../src/ui/px';

// The stylesheet once lost 400 lines in a commit and no test noticed: every class the screens name must have a rule.
const css = readFileSync('src/ui/styles.css', 'utf8');
const all = readdirSync('src/ui').filter((f) => f.endsWith('.css')).map((f) => readFileSync(`src/ui/${f}`, 'utf8')).join('\n'); // the everyday loop has its own sheet
const known = new Set([...all.matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)].map((m) => m[1]));
/** names used only to find an element, never to dress it */
const PLAIN = new Set<string>([
  'annal-body', 'board-name', 'court-panel', 'fame-panel', 'imperial-service', 'lex-count', 'map-agent', 'map-agent-road', 'map-bond', 'map-cartouche', 'map-frame', 'map-god-road', 'map-letter', 'map-life', 'map-life-bar', 'map-pin', 'map-raid', 'map-raid-sea', 'map-refuge', 'map-relief', 'map-ship', 'map-station', 'nav-name', 'page-title', 'pm-court-person', 'pm-court-row', 'pm-history', 'ripa-card', 'sound-toggle__icon', 'triumph-sky', 'world-acts', 'world-bond', 'world-known', 'world-row-name', 'world-tab', 'world-war',
]);

describe('styles', () => {
  it('has a rule for every class written out in the screens', () => {
    const missing = new Map<string, string>();
    for (const f of readdirSync('src/ui').filter((x) => x.endsWith('.tsx'))) {
      const t = readFileSync(`src/ui/${f}`, 'utf8');
      for (const m of t.matchAll(/\bclass="([^"]+)"|\bclass=\{`([^`$]+)/g)) for (const c of (m[1] ?? m[2].replace(/\S+$/, (x) => (m[0].endsWith(x) && t[m.index! + m[0].length] === '$' ? '' : x))).split(/\s+/)) if (c && !known.has(c) && !PLAIN.has(c)) missing.set(c, f);
    }
    expect([...missing].map(([c, f]) => `${c} (${f})`)).toEqual([]);
  });
  it('says the narrow layouts again after the last wide one', () => {
    const wide = css.lastIndexOf('200px 1fr 330px'), narrow = css.lastIndexOf('.body { grid-template-columns: 1fr;');
    expect(narrow).toBeGreaterThan(wide);
  });
  it('gives bare numbers their px, but not to plain numbers', () => {
    expect(withPx({ marginTop: 16, flex: 1, opacity: 0.5, zIndex: 3, gap: 0, width: '40%' })).toEqual({ marginTop: '16px', flex: 1, opacity: 0.5, zIndex: 3, gap: 0, width: '40%' });
  });
});
