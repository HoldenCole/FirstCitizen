import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';

it('a defendant brings ten praisers, or a client city in mourning', () => {
  const s = createNewGame({ praenomen: 'Lucius', nomen: 'Cornelius', background: 'nobilis', seed: 110, scenario: 'social' });
  const other = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.gender === 'm')!;
  s.player.trial = { month: s.month, year: s.year + 1, playerRole: 'defendant', strength: 50, prosecutorId: other.id, defendantId: s.playerId, charge: 'repetundae' } as unknown as typeof s.player.trial;
  const ev = EVENTS.trial_laudatores;
  expect(ev.valid!(s, {})).toBe(true);
  expect(ev.options[1].blocked!(s, {})).toBeTruthy();
  s.player.clients = 40; ev.options[0].effect(s, {});
  expect(s.player.trial!.edge).toBeCloseTo(0.06);
  s.sflags.patronOf = 'sicilia';
  expect(ev.options[1].blocked!(s, {})).toBeNull();
  ev.options[1].effect(s, {});
  expect(s.player.trial!.edge).toBeCloseTo(0.16);
});
