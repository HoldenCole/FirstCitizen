import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { chosenChance, magnaMaterMonthly } from '../src/engine/magnaMater';

it('in 204 BC the Senate chooses the best man in Rome to receive the Great Mother', () => {
  const s = createNewGame({ praenomen: 'Publius', nomen: 'Cornelius', background: 'nobilis', seed: 50, scenario: 'hannibal' });
  const pc = s.people[s.playerId]; s.year = -204; s.month = 3; pc.birthYear = -230; s.player.inRome = true; s.pending = [];
  magnaMaterMonthly(s);
  expect(s.pending.map((p) => p.eventId)).toEqual(['magna_mater']);
  s.pending = []; magnaMaterMonthly(s); expect(s.pending).toEqual([]);
  pc.dignitas = 0; const lo = chosenChance(s);
  pc.dignitas = 300; expect(chosenChance(s)).toBeGreaterThan(lo);
  let chosen = false;
  for (let k = 0; k < 40 && !chosen; k++) { EVENTS.magna_mater.options[0].effect(s, {}); chosen = s.player.houseHistory.some((h) => h.includes('best man in Rome')); }
  expect(chosen).toBe(true);
});
