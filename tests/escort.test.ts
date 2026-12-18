import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { escortMonthly, ownVotes } from '../src/engine/escort';
import { candidateScore } from '../src/engine/elections';
import { ELECTION_MONTH } from '../src/data/offices';

it('the morning escort: your clients walk with you, and it shows in the election score', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 31, scenario: 'social' });
  s.player.inRome = true; s.player.clients = 80; s.month = ELECTION_MONTH - 3;
  s.player.candidacy = { office: 'quaestor', year: s.year, effort: 0, spent: 0, endorsements: [] };
  let e;
  for (let k = 0; k < 200 && !e; k++) { s.pending = []; delete s.flags.escortSeen; escortMonthly(s); e = s.pending.find((p) => p.eventId === 'canvass_escort'); }
  expect(e).toBeTruthy();
  s.player.money = 5000;
  EVENTS.canvass_escort.options[0].effect(s, {});
  expect(ownVotes(s)).toBe(3);
  expect(candidateScore(s, s.people[s.playerId], 'quaestor').parts.some(([l, n]) => l === 'Your escort to the Forum' && n === 3)).toBe(true);
});
