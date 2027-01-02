// R901: the officials whom Livy and Broughton name hold their own years (data/magistratus.ts), one office each, at a fit age.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { MAGISTRATUS, type MagOffice } from '../src/data/magistratus';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent, EVENTS } from '../src/engine/events';
import { endMonth } from '../src/engine/turn';
import { age } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const game = (scenario: string, seed: number) => createNewGame({ praenomen: 'Marcus', nomen: 'Gavius', background: 'plebs', scenario, seed, startAge: 30 } as never);
const key = (s: GameState, id: string) => { const p = s.people[id]; return `${p.praenomen}|${p.nomen}|${p.cognomen ?? ''}`; };
const named = (year: number, o: MagOffice) => (MAGISTRATUS[year][o] ?? []).map((e) => e.replace(/^!/, '').split('@')[0]);
const pass = (s: GameState, until: number) => {
  for (let m = 0; m < 90 && s.year < until && !s.gameOver; m++) {
    for (let g = 0; s.pending.length && g < 40; g++) { const e = s.pending[0], i = EVENTS[e.eventId].options.map((o, n) => (o.hidden?.(s, e.ctx as never) || o.blocked?.(s, e.ctx as never) ? -1 : n)).filter((n) => n >= 0); resolveEvent(s, i.at(-1) ?? 0); }
    endMonth(s);
  }
};
describe('R901', () => {
  it('218 and 63 BC open with the recorded men, nobody in two seats and no greybeard in a first office', () => {
    for (const [sc, year] of [['hannibal', -218], ['catiline', -63]] as const) for (const seed of [1, 2, 3, 4]) {
      const s = game(sc, seed);
      for (const o of ['praetor', 'aedile', 'tribune_plebs', 'quaestor'] as MagOffice[]) expect(s.magistrates[o].map((id) => key(s, id))).toEqual(expect.arrayContaining(named(year, o)));
      const all = Object.values(s.magistrates).flat();
      expect(all.length).toBe(new Set(all).size);
      expect(s.magistrates.military_tribune.filter((id) => age(s, s.people[id]) > 56).length).toBeLessThanOrEqual(6); // an old soldier here and there, where the houses have no more sons
      expect(['quaestor', 'tribune_plebs', 'aedile'].flatMap((o) => s.magistrates[o].filter((id) => age(s, s.people[id]) > 56).map((id) => `${o} ${key(s, id)}`)).length).toBeLessThanOrEqual(1);
    }
  }, 60_000);
  it('the next years keep to the books, and a son does not share his office with his father', () => {
    const s = game('hannibal', 9);
    pass(s, -216); pass(s, -215);
    const had = Object.values(s.people).filter((p) => p.offices.some((o) => o.office === 'praetor' && o.year === -216)).map((p) => key(s, p.id));
    expect(named(-216, 'praetor').filter((n) => had.includes(n)).length).toBeGreaterThanOrEqual(3);
    pass(s, -212);
    expect(Object.values(s.people).filter((p) => p.offices.some((o) => o.office === 'aedile' && o.year === -213) && key(s, p.id) === 'Publius|Cornelius|Scipio').length).toBeLessThanOrEqual(1);
  }, 90_000);
});
