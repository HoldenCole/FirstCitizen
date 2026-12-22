import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { hintLine } from '../src/engine/effects';
import { hintWords } from '../src/ui/hintWords';

describe('a choice told in words', () => {
  it('says which way and how far, and leaves odds and money their figures', () => {
    expect(hintWords('Dignitas +3, Clients +2, Health −6')).toBe('Dignitas up, Clients a little up, Health down');
    expect(hintWords('Martial check 23%: you live (stress +25); otherwise he is offended (−8)')).toBe('Martial check 23%: you live (stress far up); otherwise he is offended');
    expect(hintWords('−3,000 denarii; +4 standing with the Optimates')).toBe('−3,000 denarii; standing with the Optimates a little up');
    expect(hintWords("The court's regard for you +5 (0 → 5); your chance +12%")).toBe("The court's regard for you a little up; your chance +12%");
  });
  it('keeps every chance and every sum of money in every event of the game', () => {
    for (const scenario of ['gracchi', 'nero', 'constantine']) {
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 5, scenario } as never);
      for (const e of Object.values(EVENTS)) for (const o of e.options ?? []) {
        let h = '';
        try { h = hintLine(o.hint?.(s, {}) ?? ''); } catch { continue; }
        const w = hintWords(h);
        const sure = (t: string) => t.match(/\d[\d,.]*(?:%| denarii| points)/g) ?? [];
        expect(sure(w), `${e.id}: ${h}`).toEqual(sure(h));
        if (!/\(\s*\)| {2}/.test(h)) expect(w, e.id).not.toMatch(/\(\s*\)| {2}/);
        expect((w.match(/\(/g) ?? []).length, `${e.id}: ${w}`).toBe((w.match(/\)/g) ?? []).length);
      }
    }
  });
});
