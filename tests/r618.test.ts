import { describe, expect, it } from 'vitest';
import { endMonth } from '../src/engine/game';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { dueBent, moresMonthly } from '../src/engine/mores';
import { BENTS, bend, bentOf, calledWords } from '../src/engine/moresState';
import { choose, hintFor } from '../src/engine/scenae';
import { sceneOf } from '../src/ui/places';

const game = (seed: number) => { const s = createNewGame({ seed, scenario: 'gracchi', background: 'nobilis', praenomen: 'Marcus', nomen: 'Tullius' } as never); while (s.pending.length) resolveEvent(s, 0); s.year += 10; s.player.money = 50_000; s.player.inRome = true; delete s.player.soldier; return s; };

describe('R618: what a man is thought to be', () => {
  it('says before and after that the small act is seen, and counts it', () => {
    const s = game(1), x = { say: 'Give it to him.', then: 'He takes it', g: { stress: -2, bent: 'kind' as const } };
    expect(hintFor(x)).toBe('Stress −2, you are thought kind');
    expect(choose(s, x)).toContain('you are thought kind'); expect(bentOf(s, 'kind')).toBe(1);
  });
  for (const b of BENTS) it(`${b}: comes back to him twice, with choices that say what they do`, () => {
    const s = game(2); for (let i = 0; i < 4; i++) bend(s, b);
    expect(dueBent(s)).toBe(b); expect(calledWords(s)[0]).toEqual({ b, n: 4 });
    moresMonthly(s); expect(s.pending[0]?.eventId).toBe(`mores_${b}`);
    for (const id of [`mores_${b}`, `mores_${b}_2`]) {
      const e = EVENTS[id], c = {}; expect(sceneOf(s, { id, title: e.title(s, c), text: e.text(s, c) } as never)).toBeTruthy();
      expect(e.text(s, c)).not.toMatch(/undefined|NaN/); for (const o of e.options) { expect((o.labelFn?.(s, c) ?? o.label)).not.toBe(''); expect(o.hint!(s, c)).toMatch(/\d/); }
    }
    resolveEvent(s, 0); for (let i = 0; i < 6; i++) bend(s, b);
    moresMonthly(s); expect(s.pending.length).toBe(0); // not so soon
    s.stats.monthsPlayed += 20; moresMonthly(s); expect(s.pending[0]?.eventId).toBe(`mores_${b}_2`); resolveEvent(s, 0);
    s.stats.monthsPlayed += 20; expect(dueBent(s)).toBeUndefined();
  });
  it('keeps the word from a man who is as often the opposite', () => { const s = game(3); for (let i = 0; i < 5; i++) { bend(s, 'kind'); bend(s, 'hard'); } expect(dueBent(s)).toBeUndefined(); endMonth(s); });
});
