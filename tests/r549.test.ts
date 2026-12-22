import { describe, expect, it } from 'vitest';
import { POST_SAID } from '../src/data/postSaid';
import { SENTENCES } from '../src/data/sentences';
import { SITUATIONS } from '../src/engine/imperial';
import '../src/engine/game';

// Tester B, cycle 4: an answer at a post was told with the outcome of another trouble at the same kind of post
describe('what comes of an answer at a post', () => {
  it('every trouble has its own words for every answer, two for a test, and none is used twice', () => {
    const seen = new Set<string>(), keys = new Set<string>();
    for (const [kind, list] of Object.entries(SITUATIONS)) for (const x of list) {
      const k = `${kind}/${x.id}`, said = POST_SAID[k]; keys.add(k);
      expect(said, k).toHaveLength(x.answers.length);
      x.answers.forEach((a, i) => {
        expect(Array.isArray(said[i]), `${k} ${i}`).toBe(!!a.k);
        for (const t of [said[i]].flat()) { expect(seen.has(t), t).toBe(false); seen.add(t); expect(t).not.toMatch(/[+−]\d|—|\.$/); expect(t.split(' ').length).toBeGreaterThan(8); }
      });
    }
    expect(Object.keys(POST_SAID).filter((k) => !keys.has(k))).toEqual([]);
  });
  it('no sentence is kept for the whole kind of post', () => {
    expect(Object.keys(SENTENCES).filter((k) => /^post_(military|fiscal|city|egypt|service)#/.test(k))).toEqual([]);
  });
});
