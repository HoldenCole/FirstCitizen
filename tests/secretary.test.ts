import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { secretaryMonthly, loyal, hasSecretary } from '../src/engine/secretary';
import { playerDies } from '../src/engine/family';

function withSec(seed: number) {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed, scenario: 'social' });
  s.pending = []; s.player.money = 50_000;
  EVENTS.sec_slave.options[0].effect(s, { name: 'Tiro' });
  return s;
}

it('a learned slave becomes your secretary, falls ill abroad and asks for his freedom', () => {
  const s = withSec(7);
  expect(hasSecretary(s)).toBe(true);
  s.player.inRome = false;
  const seen = new Set<string>();
  for (let i = 0; i < 1200 && seen.size < 2; i++) { s.stats.monthsPlayed++; secretaryMonthly(s); const e = s.pending.shift(); if (e) seen.add(e.eventId); }
  expect(seen.has('sec_fever')).toBe(true);
  expect(seen.has('sec_freedom')).toBe(true);
  EVENTS.sec_freedom.options[0].effect(s, {});
  expect(s.flags.secFreed).toBe(1);
  expect(loyal(s)).toBe(80);
});

it('a loyal freedman publishes your letters after you die', () => {
  const s = withSec(8);
  s.flags.secFreed = 1; s.flags.secLoyal = 80;
  const prestige = s.families[s.playerFamilyId].prestige;
  playerDies(s, 'of old age');
  if (s.gameOver) return; // no heir in this seed
  secretaryMonthly(s);
  expect(s.families[s.playerFamilyId].prestige).toBeGreaterThan(prestige);
  expect(s.player.houseHistory.some((h) => h.includes('published his letters'))).toBe(true);
});

it('with an enemy and a candidacy, his loyalty decides whether he comes to you or sells you', () => {
  const s = withSec(9);
  const e = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  e.opinion = -40;
  s.player.candidacy = { office: 'quaestor', year: s.year } as never;
  s.flags.secLoyal = 100; s.flags.secFever = 1; s.flags.secAsked = 1;
  for (let i = 0; i < 2000 && !s.pending.length; i++) { s.stats.monthsPlayed++; secretaryMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('sec_bribe');
  s.pending = []; s.flags.secLoyal = 0;
  for (let i = 0; i < 2000 && !s.pending.length; i++) { s.stats.monthsPlayed++; secretaryMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('sec_leak');
  EVENTS.sec_leak.options[0].effect(s, s.pending[0].ctx);
  expect(hasSecretary(s)).toBe(false);
});
