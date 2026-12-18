import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { legatesMonthly } from '../src/engine/legates';
import { giveCommand } from '../src/engine/military';

it('a legate acts on his own; whose glory it is, and a redeemed man takes the next flank', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 15, scenario: 'social' });
  s.pending = [];
  giveCommand(s, 'consul', 'macedonia', { legions: 4, years: 3 });
  s.pending = [];
  const cmd = s.player.command!;
  const l = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && s.year - p.birthYear > 25)!;
  cmd.staff = [l.id]; cmd.war = cmd.war ?? 'test_war'; s.month = 5;
  for (let i = 0; i < 3000 && !s.pending.length; i++) { s.stats.monthsPlayed++; legatesMonthly(s); }
  const ev = s.pending[0];
  expect(['legate_victory', 'legate_blunder', 'legate_trapped']).toContain(ev?.eventId);
  s.pending = [{ eventId: 'legate_blunder', ctx: { lid: l.id, target: 'a ford' } }];
  resolveEvent(s, 2);
  expect(s.sflags.legateRedeem).toBe(l.id);
});

it('a legate under your protection, left to die on the ridge, is a breach of faith', async () => {
  const { addBond, bonded } = await import('../src/engine/bonds');
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 26, scenario: 'social' });
  s.pending = [];
  giveCommand(s, 'consul', 'macedonia', { legions: 4, years: 3 });
  s.pending = [];
  const l = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && s.year - p.birthYear > 25)!;
  s.player.command!.staff = [l.id];
  addBond(s, 'fides', l.id, 'test');
  s.pending = [{ eventId: 'legate_trapped', ctx: { lid: l.id, target: 'a ford' } }];
  resolveEvent(s, 2);
  expect(bonded(s, l.id)).toBe(false);
  expect(s.player.bonds![0].broken).toBeDefined();
});
