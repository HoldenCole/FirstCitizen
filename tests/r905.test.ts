// R905: the phone version looked at screen by screen. What was wrong there stays right.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const css = readFileSync('src/ui/phone.css', 'utf8'), main = readFileSync('src/main.tsx', 'utf8');
const block = (q: string): string => { const i = css.indexOf(q); expect(i, q).toBeGreaterThan(-1); let d = 0, j = css.indexOf('{', i); const from = j; do { if (css[j] === '{') d++; else if (css[j] === '}') d--; j++; } while (d); return css.slice(from, j); };

describe('the phone (R905)', () => {
  it('has its sheet after every other sheet that main.tsx names, or the others would win', () => {
    const sheets = [...main.matchAll(/import '\.\/ui\/(\w+)\.css'/g)].map((m) => m[1]); expect(sheets.at(-1)).toBe('phone');
  });
  it('gives the field of a battle a height of its own, and the button that ends the turn stays in reach', () => {
    const b = block('@media (max-width: 720px) and (max-aspect-ratio: 1/1)'); expect(b).toMatch(/\.fg-board \{ flex: 1 0 clamp\(200px/); expect(b).toMatch(/\.fg-foot\.fg-foot \{[^}]*overflow-y: auto/); expect(b).toMatch(/\.fg-go \{ position: sticky; bottom: 0/);
  });
  it('held sideways it shows the scenes side by side: the court, the House, the election and the Circus', () => {
    const b = block('@media (max-height: 520px) and (min-width: 560px)'); expect(b).toMatch(/\.or-hall \{ grid-column: 1;/); expect(b).toMatch(/\.or-foot \{ grid-column: 2;/); expect(b).toMatch(/\.cg-foot \{ grid-column: 2;/); expect(readFileSync('src/ui/oratio.tsx', 'utf8')).toMatch(/innerWidth <= 720 \|\| innerHeight <= 520/);
  });
  it('has no field with letters under 16 points on a touch screen: an iPhone would enlarge the page', () => { expect(block('@media (pointer: coarse)')).toMatch(/select, textarea, input[^{]*\{ font-size: max\(16px, 1em\) !important/); });
  it('takes the bracket before a link into the link', () => { expect(readFileSync('src/ui/pageLink.tsx', 'utf8')).toContain("{open ? '(' : ''}{m[0]}"); });
});
