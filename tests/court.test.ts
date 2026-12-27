import { describe, expect, it } from 'vitest';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { botMonth } from '../src/sim/bots';
import { currentHeir, playerDies } from '../src/engine/family';
import { successionChance } from '../src/engine/court';
import { player } from '../src/engine/util';
import '../src/engine/game';
import type { GameState } from '../src/engine/types';

function imperialGame(seed: number): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'patrician', seed });
  const pc = player(s);
  pc.birthYear -= 30;
  s.era = 'principate';
  s.princepsId = pc.id;
  pc.currentOffice = 'princeps';
  pc.offices.push({ office: 'princeps', year: s.year });
  s.flags.legionLoyalty = 70;
  s.flags.senateFavour = 40;
  s.player.money = 2_000_000;
  const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 24, nomen: pc.nomen, fatherId: pc.id });
  pc.childrenIds.push(son.id);
  s.player.heirId = son.id;
  return s;
}

describe('imperial court', () => {
  it('runs a reign and resolves the succession without breaking', () => {
    let kept = 0;
    let contested = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = imperialGame(seed);
      const first = s.playerId;
      for (let i = 0; i < 24 && !s.gameOver; i++) botMonth(s, 'careerist');
      if (s.playerId !== first) continue; // the old princeps died of natural causes: his son already rules
      const son = s.people[s.player.heirId ?? ''];
      // he outlived the only son: a brother or another kinsman stands next, or nobody does and there is no chance at all
      if (!son?.alive) { const next = currentHeir(s); expect(next?.alive).not.toBe(false); if (next) expect(successionChance(s)).toBeGreaterThan(0); else expect(successionChance(s)).toBe(0); continue; }
      expect(successionChance(s)).toBeGreaterThan(0);
      if (s.gameOver || s.princepsId !== s.playerId) continue;
      playerDies(s, 'in his sleep');
      for (let i = 0; i < 60 && !s.gameOver; i++) {
        if (s.pending.some((e) => e.eventId === 'purple_contested')) contested++;
        botMonth(s, 'careerist');
      }
      if (s.princepsId === s.playerId) kept++;
      // the state must settle: a living princeps or a republic again
      if (s.era === 'principate') expect(s.people[s.princepsId!]?.alive || s.princepsId === undefined).toBeTruthy();
    }
    expect(kept + contested).toBeGreaterThan(0);
  });
});
