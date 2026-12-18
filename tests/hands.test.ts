import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { handsMonthly, PRAISE } from '../src/engine/hands';
import { candidateScore } from '../src/engine/elections';

it('praising the farmer\'s hands shows up in the election score', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 24, scenario: 'social' });
  s.player.inRome = true;
  s.player.candidacy = { office: 'quaestor', year: s.year, effort: 0, spent: 0, endorsements: [] };
  let e;
  for (let k = 0; k < 3000 && !e; k++) { s.pending = []; delete s.flags.handsSeen; delete s.flags.handsAt; handsMonthly(s); e = s.pending.find((p) => p.eventId === 'farmer_hands'); }
  expect(e).toBeTruthy();
  EVENTS.farmer_hands.options[0].effect(s, e!.ctx);
  const parts = candidateScore(s, s.people[s.playerId], 'quaestor').parts;
  expect(parts.some(([l, n]) => l === 'The farmer\'s hands' && n === PRAISE)).toBe(true);
});
