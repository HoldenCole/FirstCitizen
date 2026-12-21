// Round 459: Rome endures. A great war of data/histwars.ts is not lost in the field before its own end has come: its last
// battle fought in this game, or the year history fought it gone by (engine/paxSenatus.ts endCome, endure). After R448
// took away the House's early terms, Rome lost Hannibal's war in the field in 12 of 16 careerist lives before Zama's
// year; with the floor every one of those wars reaches Zama, and Zama decides it. Since Round 481 a war history won
// (data/peaces.ts WAR_ENDS) is not lost at all: a Zama lost leaves it at its worst until its date (tests/r481.test.ts).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import type { GameState, War } from '../src/engine/types';
import { monthlyWars } from '../src/engine/military';
import { applyChapter } from '../src/engine/histwars';
import { ENDURE_FLOOR, endCome } from '../src/engine/paxSenatus';
import { HIST_BY_ID } from '../src/data/histwars';

const game = (seed = 1): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'hannibal' } as never);
  s.pending = [];
  s.player.command = undefined;
  return s;
};
const hannibal = (s: GameState): War => s.world.wars.find((w) => w.hist === 'hannibal')!;
const chapter = (id: string) => HIST_BY_ID.hannibal.chapters.find((c) => c.id === id)!;

describe('R459: Rome endures until a great war\'s end has come', () => {
  it('in 214 BC the war at its worst goes on, held at the floor', () => {
    const s = game(1);
    s.year = -214;
    const war = hannibal(s);
    expect(war).toBeTruthy();
    expect(endCome(s, war)).toBe(false);
    for (let i = 0; i < 24; i++) { war.progress = -99.5; monthlyWars(s); }
    expect(s.world.wars).toContain(war);
    expect(war.progress).toBeGreaterThanOrEqual(ENDURE_FLOOR);
  });

  it('a lost battle before the last one cannot end it either', () => {
    const s = game(2);
    s.year = -216; s.month = 7;
    const war = hannibal(s);
    war.progress = -80;
    applyChapter(s, war, chapter('cannae'), false, 'Varro', true);
    expect(s.world.wars).toContain(war);
    expect(war.progress).toBe(ENDURE_FLOOR);
  });

  it('a lost Zama does not end it, and after Zama\'s year it is still not lost in the field (R481: history won it)', () => {
    const s = game(3);
    s.year = -202; s.month = 9;
    const war = hannibal(s);
    war.progress = ENDURE_FLOOR;
    applyChapter(s, war, chapter('zama'), false, 'Scipio', true);
    expect(s.world.wars).toContain(war);
    expect(war.progress).toBe(ENDURE_FLOOR);
    expect(endCome(s, war)).toBe(false);
    const t = game(4);
    const w2 = hannibal(t);
    t.year = -201; t.month = 1;
    expect(endCome(t, w2)).toBe(false);
    for (let i = 0; i < 6; i++) { w2.progress = -99.9; monthlyWars(t); }
    expect(t.world.wars).toContain(w2);
    expect(w2.progress).toBeGreaterThanOrEqual(ENDURE_FLOOR);
  });

  it('a war history lost still ends at its last battle lost (Carrhae)', () => {
    const s = game(6);
    s.year = -53; s.month = 5;
    const def = HIST_BY_ID.carrhae;
    const fin = def.chapters[def.chapters.length - 1];
    const war = { id: 'wc', name: def.name, province: def.province, progress: -60, severity: 3, enemyStrength: 80, startedYear: -55, hist: 'carrhae', chapter: def.chapters.length - 1 } as War;
    s.world.wars = [war];
    expect(endCome(s, war)).toBe(false);
    applyChapter(s, war, fin, false, 'Crassus', true);
    expect(s.world.wars).not.toContain(war);
  });

  it('a war of the frontier has no date to wait for', () => {
    const s = game(5);
    s.world.wars = [{ id: 'wf', name: 'the Ligurians', province: 'gallia_cisalpina', progress: -99.9, severity: 1, enemyStrength: 90, startedYear: s.year } as never];
    let gone = false;
    for (let i = 0; i < 6 && !gone; i++) { s.world.wars[0] && (s.world.wars[0].progress = -99.9); monthlyWars(s); gone = s.world.wars.length === 0; }
    expect(gone).toBe(true);
  });
});
