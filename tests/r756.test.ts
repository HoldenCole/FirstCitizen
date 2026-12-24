// The figures beside a fight each have their own words behind the question mark (R756): "Your army 105" was explained as the line of the front rank.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FIGURES } from '../src/ui/conquestAsk';

const of = (t: string): string | undefined => FIGURES.find(([q]) => q.test(t))?.[1].head;
describe('what the figures beside a fight mean', () => {
  it('says of each what it is, and never the words of another', () => {
    for (const [t, want] of [['Your army 105, heart 82', /full army/], ['Their army 60, heart 40', /full army/], ['Your heart 70', /no heart/], ['The town\'s heart 66', /no heart/], ['Their corn 6 rounds', /corn is gone/], ['You must go in 4 rounds', /march away/], ['Help comes in 3 rounds', /Hold until/],
      ['Wind from the sea, next turn none', /Fire/], ['Left: 90 hulls, 80 men, 60 oars', /Hulls/], ['Theirs: 90 hulls, 80 men, 60 oars', /Hulls/], ['Health 80', /Below 35/], ['Shield whole', /split/], ['Breath good', /Without breath/], ['The left 70, theirs 40', /The heart/], ['The line where it stood', /Two steps/]] as const) expect(of(t), t).toMatch(want);
    for (const t of ['Wanted today give no ground', 'Left Titus throws well']) expect(of(t), t).toBeUndefined();
  });
  it('keeps to what the rules do', () => {
    expect(readFileSync('src/engine/obsidio.ts', 'utf8')).toContain('o.out.men <= 35 || o.out.heart <= 0'); // "At 35 it is broken"
    for (const [, a] of FIGURES) for (const l of [a.head, a.more ?? '']) expect(l.split(' ').length, l).toBeLessThanOrEqual(12);
  });
});
