import { idesFell } from './idesFell';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { foreignMonthly } from '../src/engine/foreign';
import { foreignOf, warTemper } from '../src/engine/foreignState';
import type { GameState } from '../src/engine/types';

const game = (seed: number, scenario: string): GameState =>
  idesFell(createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario }));

describe('the world\'s wars follow its tempers', () => {
  it('a friend of Rome seldom rises under its name, a sworn enemy more often, and a name no power owns is untouched', () => {
    const s = game(3, 'social');
    foreignOf(s, 'numidia').attitude = 40;
    expect(warTemper(s, 'Numidian raiders')).toBe(0.3);
    foreignOf(s, 'numidia').attitude = 15;
    expect(warTemper(s, 'Numidian raiders')).toBe(0.7);
    foreignOf(s, 'numidia').attitude = 0;
    expect(warTemper(s, 'Numidian raiders')).toBe(1);
    foreignOf(s, 'numidia').attitude = -50;
    expect(warTemper(s, 'Numidian raiders')).toBe(1.25);
    expect(warTemper(s, 'Rebel slaves')).toBe(1);
    s.year = -40; // Numidia is gone: its raiders are a province's own trouble
    expect(warTemper(s, 'Numidian raiders')).toBe(1);
  });
});

describe('the news of a new ruler reads right', () => {
  it('is among a people that names its kingdom, and gives a ruler his own title', () => {
    const s = game(5, 'catiline');
    s.year = -9; s.month = 11; s.flags.foreignYear = -9;
    foreignOf(s, 'nabataeans').rulerSeen = 'Obodas III';
    foreignMonthly(s);
    expect(s.log.some((l) => /^Among the Nabataeans, Aretas IV now reigns as king\./.test(l.text))).toBe(true);
    expect(s.log.some((l) => /In the Nabataeans/.test(l.text))).toBe(false);
    s.year = -4; s.flags.foreignYear = -4;
    foreignOf(s, 'judaea').rulerSeen = 'Herod';
    foreignMonthly(s);
    expect(s.log.some((l) => /In Judaea, Archelaus now reigns as ethnarch\./.test(l.text))).toBe(true);
  });
});
