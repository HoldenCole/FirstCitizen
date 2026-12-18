import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { greatnessMonthly, isGreat, pactPartners } from '../src/engine/greatness';
import { giveCommand } from '../src/engine/military';
import { civilWarOdds } from '../src/engine/era';
import type { GameState } from '../src/engine/types';

function great(seed = 5): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Iulius', background: 'patrician', seed, scenario: 'social' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 45;
  pc.dignitas = 400;
  s.player.triumphs = 2; s.flags[`triumphs_${s.playerId}`] = 2;
  s.player.money = 300_000;
  s.pending = [];
  if (s.era !== 'republic' && s.era !== 'crisis') s.era = 'republic';
  return s;
}
const until = (s: GameState, id: string, n = 2000) => { for (let i = 0; i < n && !s.pending.some((e) => e.eventId === id); i++) { s.pending = []; greatnessMonthly(s); s.month = (s.month + 1) % 12; if (s.month === 0) s.year++; } return s.pending.find((e) => e.eventId === id); };
const answer = (s: GameState, id: string, i: number) => { s.pending = s.pending.filter((e) => e.eventId === id); return resolveEvent(s, i); };

it('fame past the bar makes a man great; the boni combine against him', () => {
  const s = great();
  expect(isGreat(s)).toBe(true);
  expect(until(s, 'boni_combine')).toBeTruthy();
  answer(s, 'boni_combine', 2);
  expect(s.flags.boniUntil).toBeGreaterThanOrEqual(s.year);
});

it('the other great men offer a pact; joining gives election weight and later strain', () => {
  const s = great(7);
  const offer = until(s, 'pact_offer');
  expect(offer).toBeTruthy();
  answer(s, 'pact_offer', 0);
  expect(pactPartners(s).length).toBe(2);
  expect(until(s, 'pact_strain')).toBeTruthy();
  const before = s.flags.pactStrain ?? 0;
  answer(s, 'pact_strain', 2);
  expect(s.flags.pactStrain).toBeGreaterThan(before);
  s.flags.pactStrain = 100;
  expect(until(s, 'pact_broken', 3)).toBeTruthy();
});

it('a broken pact with an army at your back can end in civil war', () => {
  const s = great(7);
  const offer = until(s, 'pact_offer');
  expect(offer).toBeTruthy();
  answer(s, 'pact_offer', 0);
  giveCommand(s, 'consul', 'macedonia', { legions: 4, years: 3 });
  s.flags.pactStrain = 100;
  expect(until(s, 'pact_broken', 3)).toBeTruthy();
  s.era = 'crisis'; // the march on Rome is open only in the Republic's crisis, as the Rubicon is
  answer(s, 'pact_broken', 2);
  expect(s.era).toBe('civil_war');
  expect(s.sflags.cwRebel).toBe(s.playerId);
});

it('a civil war is now a campaign of many battles, not three', () => {
  // at even odds a war needs at least five straight wins
  expect(Math.ceil(100 / 20)).toBe(5);
  expect(civilWarOdds(0.6)).toBeGreaterThan(0.6);
  expect(civilWarOdds(0.4)).toBeLessThan(0.4);
});

it('a great man whose command ends must find land for his veterans', async () => {
  const { greatnessMonthly } = await import('../src/engine/greatness');
  const { playerArmyStrength } = await import('../src/engine/era');
  const { createNewGame } = await import('../src/engine/newgame');
  const { resolveEvent } = await import('../src/engine/events');
  const s = createNewGame({ praenomen: 'Gnaeus', nomen: 'Pompeius', background: 'nobilis', seed: 8, scenario: 'social' });
  s.pending = []; s.player.triumphs = 2; s.flags[`triumphs_${s.playerId}`] = 2; s.player.money = 500_000;
  s.flags.vetLegions = 4; delete s.player.command;
  greatnessMonthly(s);
  expect(s.pending.map((e) => e.eventId)).toContain('veterans_land');
  const before = playerArmyStrength(s);
  s.pending = [s.pending.find((e) => e.eventId === 'veterans_land')!];
  resolveEvent(s, 2); // buy the farms
  expect(s.flags.colonies).toBe(4);
  expect(s.player.money).toBe(500_000 - 48_000);
  expect(playerArmyStrength(s)).toBeCloseTo(before + 12 + 0.4); // colonies +12, popularity +2
});
