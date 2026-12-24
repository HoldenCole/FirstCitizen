import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('the page at the end of a war', () => {
  it('a line of it takes its own height: one that fills the panel pushes the buttons under the next part, where nobody can press them', () => {
    const css = readFileSync('src/ui/conquest.css', 'utf8');
    expect(css).toMatch(/\.cq-hint \{[^}]*flex: 1 0 100%/); // on the map the line has a row to itself...
    expect(css).toMatch(/\.cq-last \.cq-hint \{ flex: none; \}/); // ...and in the column of the last page it has not
  });
});
