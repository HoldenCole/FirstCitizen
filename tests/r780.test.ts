// R780: "What is this?" explains the words of a sign, and never which of them he will do.
import { describe, expect, it } from 'vitest';
import '../src/ui/conquest';
import { doing, DOING } from '../src/ui/conquestAsk';
import { COMES } from '../src/ui/foeSigns';

describe('the words of a sign', () => {
  it('are told apart, two at the most, in the order in which they stand, in a dozen words each', () => {
    expect(doing('Closing up: they charge or come on.')).toEqual({ head: DOING[1][1], more: `${DOING[0][1]}.` });
    expect(doing('Standing: they wait.')).toBeUndefined();
    for (const [w, say] of DOING) { expect(Object.values(COMES), w).toContain(w); expect(say.split(' ').length, say).toBeLessThanOrEqual(12); expect(say).not.toMatch(/\bwill\b|next/); }
  });
});
