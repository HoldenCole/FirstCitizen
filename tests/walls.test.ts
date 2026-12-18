import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { wallsMonthly, PAINT_VOTES } from '../src/engine/walls';
import { candidateScore } from '../src/engine/elections';

it('notices on the walls: painted endorsements show in the election score; mock ones name the mockers', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 38, scenario: 'social' });
  s.player.inRome = true; s.player.money = 5000;
  s.player.candidacy = { office: 'aedile', year: s.year, effort: 0, spent: 0, endorsements: [] };
  let e;
  for (let k = 0; k < 500 && !e; k++) { s.pending = []; delete s.flags.wallsSeen; wallsMonthly(s); e = s.pending[0]; }
  expect(e?.eventId).toBe('walls_paint'); // no rival: never the mock
  EVENTS.walls_paint.options[0].effect(s, e!.ctx);
  expect(candidateScore(s, s.people[s.playerId], 'aedile').parts.some(([l, n]) => l === 'Notices on the walls' && n === PAINT_VOTES)).toBe(true);
  expect(EVENTS.walls_mock.text(s, { who: 'the late drinkers' })).toContain('All the late drinkers ask you to elect Marcus Tullius');
});
