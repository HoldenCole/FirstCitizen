import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { scheduleMotion } from '../src/engine/senate';
import { askRank, senateVoiceMonthly } from '../src/engine/senateVoice';
import type { GameState } from '../src/engine/types';

function ready(seed: number, dignitas: number): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'social' });
  s.pending = []; s.player.inRome = true;
  const pc = s.people[s.playerId]; pc.senator = true; pc.dignitas = dignitas;
  for (let i = 0; i < 200 && !s.senate.motion; i++) scheduleMotion(s);
  return s;
}
function fire(s: GameState): void {
  for (let i = 0; i < 2000 && !s.pending.length; i++) { s.stats.monthsPlayed += 8; s.senate.motion!.asked = undefined; senateVoiceMonthly(s); }
}

it('a senior senator is asked first, and a speech that lands frames the debate', () => {
  const s = ready(31, 10_000_000);
  expect(askRank(s)).toBe(1);
  fire(s);
  expect(s.pending[0]?.eventId).toBe('sententia_first');
  const m = s.senate.motion!;
  if (m.proposerId === s.playerId) return;
  resolveEvent(s, 0);
  expect(m.playerSpoke).toBe(true);
  expect(m.playerStance).toBe('for');
});

it('a backbencher crosses the floor to a speaker, who remembers it', () => {
  const s = ready(32, 0);
  expect(askRank(s)).toBeGreaterThan(3);
  fire(s);
  expect(s.pending[0]?.eventId).toBe('pedarius_walk');
  const c = s.pending[0].ctx;
  const who = s.people[String(c.forId || c.againstId)];
  const before = who.opinion ?? 0;
  resolveEvent(s, c.forId ? 0 : 1);
  expect((who.opinion ?? 0)).toBeGreaterThan(before);
});
