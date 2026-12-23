import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { figureByKey } from '../src/data/contemporaries';
import { allSpeech } from '../src/ui/common';
import { MAGNI } from '../src/data/magni';
import { SEEN_MORE, SEEN_OF } from '../src/data/magniSeen';
import { HIS_HOUR } from '../src/data/horaSua';
import { seenOf } from '../src/engine/magnusState';

describe('R621: no two great men are seen the same way', () => {
  it('has thirty-two sights of the invented, and one of each real man, and all of them different', () => {
    const all = [...MAGNI.map((m) => m.seen), ...Object.values(SEEN_MORE).flat(), ...Object.values(SEEN_OF)];
    expect(new Set(all).size).toBe(all.length); for (const t of all) { expect(t).toMatch(/^(He|His|If|When|Two|Something|There|Anybody|Two)\b/); expect(t).not.toMatch(/[.—–]$/); }
    for (const k of Object.keys(SEEN_OF)) expect(figureByKey(k), k).toBeTruthy();
    const m = MAGNI[1]; expect(new Set([0, 1, 2, 3].map((y) => seenOf({ birthYear: -200 - y } as never, m))).size).toBe(4);
    expect(seenOf({ birthYear: -115, hist: 'crassus' } as never, m)).toMatch(/greets every man/);
  });
  it('lets Cicero tell of Puteoli once', () => expect(JSON.stringify(HIS_HOUR.cicero)).not.toMatch(/Puteoli/));
});
describe('R621: a paragraph set apart as speech', () => {
  it('is speech from end to end', () => {
    expect(allSpeech('"Come in," he says. "They are all asleep, and the dog knows you."')).toBe(true);
    expect(allSpeech('"Come in," he says. He has a tablet, and he has written in it already, and goes on writing while he looks for the lamp. "Sit."')).toBe(false);
  });
});
