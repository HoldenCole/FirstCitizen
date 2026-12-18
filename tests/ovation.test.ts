import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';

it('a refused triumph can become an ovation in myrtle', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Licinius', background: 'nobilis', seed: 56, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.dignitas = 100;
  EVENTS.ovation.options[0].effect(s, {});
  expect(pc.dignitas).toBe(120);
  expect(s.player.houseHistory.some((h) => h.includes('ovation'))).toBe(true);
  s.player.money = 0;
  expect(EVENTS.ovation.options[1].blocked!(s, {})).toBeTruthy();
});
