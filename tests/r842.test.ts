// R842: the field of a battle cannot be pushed out of place, and the hint on it stands on open ground.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
const css = (f: string): string => readFileSync(`src/ui/${f}`, 'utf8');
describe('what is drawn stays where it is drawn', () => {
  it('a picture with buttons in it is clipped: a hidden overflow slides when a button at its edge is given the focus', () => {
    for (const [f, cls] of [['field.css', '.fg-board'], ['conquest.css', '.cq-map'], ['circus.css', '.cg-track'], ['conquestDux.css', '.dx-world']] as const) {
      const rule = css(f).split('\n').find((l) => l.trim().startsWith(`${cls} {`)); expect(rule, cls).toBeTruthy(); expect(rule!.split('}')[0], cls).toContain('overflow: clip');
    }
  });
});
