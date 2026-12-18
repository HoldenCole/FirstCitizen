import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { rivalDealsMonthly, temperOf, grievance } from '../src/engine/rivalDeals';
import { headOf } from '../src/engine/rivalState';
import type { GameState } from '../src/engine/types';

function feud(trait: string): { s: GameState; fam: string } {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Licinius', background: 'nobilis', seed: 13, scenario: 'social' });
  s.pending = [];
  s.player.money = 500_000; s.player.influence = 50;
  const f = Object.values(s.families).find((x) => !x.isPlayer && headOf(s, x))!;
  f.relation = -40;
  const head = headOf(s, f)!;
  head.traits = [trait];
  s.rivals = [{ famId: f.id, plan: 'coalition', progress: 60, since: 0, memory: ['63 BC: you voted down his land law'], tags: ['law'] }];
  return { s, fam: f.id };
}
// each plan gets one roll for terms (40%): clear that memory between tries so the test does not hang on one roll of the dice
const until = (s: GameState) => { for (let i = 0; i < 400 && !s.pending.length; i++) { for (const k of Object.keys(s.flags)) if (k.startsWith('terms_')) delete s.flags[k]; rivalDealsMonthly(s); } return s.pending[0]; };

it('a rival halfway through a plan sends terms that fit his temperament, and remembers', () => {
  const { s, fam } = feud('greedy');
  expect(temperOf(headOf(s, s.families[fam])!)).toBe('venal');
  expect(grievance(s, s.rivals![0])).toMatch(/63 BC/);
  const ev = until(s);
  expect(ev?.eventId).toBe('rival_terms');
  const money = s.player.money;
  resolveEvent(s, 0);
  expect(s.player.money).toBeLessThan(money);
  expect(s.rivals![0].progress).toBe(0);
});

it('a vindictive rival wants an apology; refusing speeds his plan', () => {
  const { s } = feud('wrathful');
  until(s);
  resolveEvent(s, 1);
  expect(s.rivals![0].progress).toBeGreaterThan(60);
  expect(s.rivals![0].memory.slice(-1)[0]).toMatch(/refused/);
});
