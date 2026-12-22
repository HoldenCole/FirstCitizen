import { expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { priceMonthly, queuePrice } from '../src/engine/battlePrice';
import { endMonth } from '../src/engine/turn';
import type { GameState } from '../src/engine/types';

const day = (seed: number): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'social' });
  s.people[s.playerId].birthYear = s.year - 42; s.people[s.playerId].stats.martial = 20; delete s.sflags.ward; s.pending = []; s.player.inRome = false;
  s.world.wars = [{ id: 'w', name: 'Lusitanian Raiders', province: 'hispania_ulterior', severity: 1, enemyStrength: 40, progress: 20, startYear: s.year } as never];
  const roster = ['I', 'II', 'III'].map((n) => ({ id: n, name: `Legion ${n}`, veterans: 90, strength: 95, eagle: true }));
  s.player.command = { province: 'hispania_ulterior', legions: 3, loyalty: 90, untilYear: s.year + 2, war: 'w', extorted: 0, roster, battle: { grounds: ['hills'], ground: 'hills', tactic: 'steady' } } as never;
  return s;
};
const priced = (from = 1): GameState => { for (let i = from; i < from + 40; i++) { const s = day(i); if (queuePrice(s)) return s; } throw new Error('never'); };

it('the scene names a living young man with a house, and says the odds of every answer', () => {
  const s = priced(), c = s.pending[0].ctx, p = s.people[String(c.p)];
  expect(p.alive).toBe(true);
  expect(EVENTS.battle_price.text(s, c)).toContain(p.nomen);
  expect(EVENTS.battle_price.text(s, c)).toMatch(/victory \d+%/);
  for (const o of EVENTS.battle_price.options) { expect(o.hint!(s, c)).not.toMatch(/undefined|NaN/); }
});

it('each answer pays its price, and the house writes two months on', () => {
  const seen = new Set<string>();
  for (let opt = 0; opt < 4; opt++) for (let k = 1; k < 200; k += 40) {
    const s = priced(k), c = { ...s.pending[0].ctx }, out = resolveEvent(s, opt);
    expect(out).not.toMatch(/undefined|NaN/);
    if (s.gameOver || !s.people[s.playerId].alive || !s.sflags.priceHow) continue;
    const how = s.sflags.priceHow.split('|')[0];
    expect(s.people[String(c.p)].alive).toBe(how !== 'fell');
    if (opt === 0 && how !== 'fell') expect(s.people[String(c.p)].opinion).toBeGreaterThan(0);
    s.flags.priceAt = -999999; s.pending = [];
    priceMonthly(s);
    if (!s.pending.length) continue;
    const pe = s.pending[0];
    seen.add(how);
    expect(EVENTS.price_letter.text(s, pe.ctx)).not.toMatch(/undefined|NaN/);
    expect(resolveEvent(s, k % 80 === 1 ? 0 : 1)).toBeTruthy();
    expect(s.flags.priceAt).toBeUndefined();
  }
  expect([...seen].sort()).toEqual(['back', 'fell', 'saved']);
});

it('a month passes with the scene unanswered, and nothing breaks', () => { const s = priced(); s.pending = []; endMonth(s); expect(s.gameOver).toBeFalsy(); });
