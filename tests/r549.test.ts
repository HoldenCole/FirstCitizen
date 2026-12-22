import { describe, expect, it } from 'vitest';
import { POST_SAID } from '../src/data/postSaid';
import { SENTENCES } from '../src/data/sentences';
import { SITUATIONS } from '../src/engine/imperial';
import { readChoice, shutLine, type Fork } from '../src/ui/facts';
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

// Tester C, cycle 4: "If it goes well 61%: you are cut down as you flee"
describe('the two ways of a choice', () => {
  const fork = (hint: string) => (readChoice(hint, 'words').find((p) => 'fork' in p) as { fork: Fork } | undefined)!.fork;
  it('are called good and bad only where the game says which is which', () => {
    expect(fork('Oratory check 73%: popularity +4; otherwise popularity −5').good).toBe('a');
    expect(fork('35% the watch takes your name (Dignitas −4, Stress +5); otherwise Populares +3').good).toBe('b');
    expect(fork('60%: popularity +4; otherwise popularity −5').good).toBe('a');
    for (const h of ['Escape 39%: exile for 10 years (a fine of 35% of your money, dignitas −40%, popularity −15); otherwise you are cut down as you flee', 'Costs 15 influence; 47% chance your exile is cut by a year; otherwise stress +5', '60% he is condemned and dies, otherwise the Senate acquits', '68%: the cities pay, Influence −3; if not, the silver comes from your own house after all']) expect(fork(h).good, h).toBeUndefined();
    expect(fork('Escape 39%: exile for 10 years; otherwise you are cut down').aside).toBe('escape');
  });
  it('the other way may be told by what goes wrong, and is headed with it', () => {
    const f = fork('38% (intrigue): their regard for you +12; if they see through it: regard −3, dignitas −4');
    expect(f.alt).toBe('If they see through it'); expect(f.good).toBe('a'); expect(f.b.map((x) => x.label)).toEqual(['Regard', 'Dignitas']);
    expect(fork('Oratory check 41%: dignitas +3. If it falls flat: dignitas −3').alt).toBe('If it falls flat');
  });
  it('what holds either way stands apart, and a figure keeps the words that say when', () => {
    const p = readChoice('Intrigue check 19%: they dare not touch you (popularity +12); otherwise a mob catches you (health −30). Optimates −10 either way; Appuleia will care', 'words');
    expect('facts' in p[0] && p[0].facts.map((x) => x.label).join()).toMatch(/either way.*will care/i);
    expect(readChoice('Her opinion −8; her father\'s house +3, when it hears', 'words')).toEqual([{ facts: [expect.objectContaining({ label: 'Her opinion' }), expect.objectContaining({ label: 'Her father\'s house', note: 'when it hears' })] }]);
  });
});

describe('a choice you cannot pay for', () => {
  it('names its price where its line gives one', () => {
    expect(shutLine('Not enough money', '−120,000 · war +12')).toBe('Not enough money: it costs 120,000 denarii');
    expect(shutLine('Not enough money', 'Costs 2,000 denarii. Military check 95%: you take them')).toBe('Not enough money: it costs 2,000 denarii');
    expect(shutLine('Not enough money', 'Dignitas −2')).toBe('Not enough money'); expect(shutLine('Too few clients', '−500')).toBe('Too few clients');
  });
});
