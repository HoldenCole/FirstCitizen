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
  let mv;
  for (let i = 0; i < 400 && !mv; i++) { s.flags.cp_freedman = 95; mv = until(s, (id) => id === 'ct_move_freedman', 1); }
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

it('consilium: backing one courtier raises him, lowers his rival, and applies the case', () => {
  const s = princeps(5);
  courtiersMonthly(s); s.pending = [];
  s.sflags.courtStoic = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!.id;
  s.flags.cp_freedman = 40; s.flags.cp_stoic = 40;
  const m0 = s.player.money;
  s.pending = [{ eventId: 'ct_consilium', ctx: { issue: 'governor' } }];
  resolveEvent(s, 0);
  expect(power(s, 'freedman')).toBe(50);
  expect(power(s, 'stoic')).toBe(30);
  expect(s.player.money).toBe(m0 + 30_000);
});
