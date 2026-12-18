import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { courtiersMonthly, power, presentRoles } from '../src/engine/courtiers';
import { playerDies } from '../src/engine/family';
import type { GameState } from '../src/engine/types';

function princeps(seed = 3): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Octavius', background: 'patrician', seed, scenario: 'social' });
  s.era = 'principate';
  s.princepsId = s.playerId;
  s.player.money = 500_000;
  s.pending = [];
  return s;
}
const until = (s: GameState, pred: (id: string) => boolean, n = 2000) => { for (let i = 0; i < n && !s.pending.some((e) => pred(e.eventId)); i++) { s.pending = []; courtiersMonthly(s); } return s.pending.find((e) => pred(e.eventId)); };

it('a Princeps has a court of named figures who petition him', () => {
  const s = princeps();
  courtiersMonthly(s);
  expect(s.sflags.courtFreedman).toBeTruthy();
  expect(presentRoles(s)).toContain('freedman');
  const pet = until(s, (id) => id === 'ct_petition');
  expect(pet).toBeTruthy();
  const role = pet!.ctx.role as 'freedman';
  const before = power(s, role);
  s.pending = [pet!];
  resolveEvent(s, 0);
  expect(power(s, role)).toBeGreaterThan(before + 10);
});

it('a courtier past 80 power makes a move of his own', () => {
  const s = princeps();
  courtiersMonthly(s);
  s.flags.cp_freedman = 95;
  const mv = until(s, (id) => id === 'ct_move_freedman', 400);
  expect(mv).toBeTruthy();
  const old = s.sflags.courtFreedman;
  s.pending = [mv!];
  resolveEvent(s, 1);
  expect(s.sflags.courtFreedman).not.toBe(old);
  expect(power(s, 'freedman')).toBe(20);
});

it('at death the Senate deifies a Princeps it loved, or damns one it hated', () => {
  const a = princeps(); a.flags.senateFavour = 70;
  playerDies(a, 'of old age');
  expect(a.player.houseHistory.some((h) => h.includes('Divus'))).toBe(true);
  const b = princeps(); b.flags.senateFavour = 10;
  playerDies(b, 'of old age');
  expect(b.player.houseHistory.some((h) => h.includes('condemned the memory'))).toBe(true);
});
