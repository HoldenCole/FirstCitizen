import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { addBond } from '../src/engine/bonds';
import { projectRace, candidateScore } from '../src/engine/elections';
import { friendRaceMonthly, COITIO } from '../src/engine/friendRace';

it('a sworn friend in the same race: a coitio adds votes and exposure', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 27, scenario: 'social' });
  s.pending = [];
  s.player.candidacy = { office: 'quaestor', year: s.year, effort: 0, spent: 0, endorsements: [] };
  const other = projectRace(s, 'quaestor').find((r) => !r.isPlayer && s.people[r.id])!;
  addBond(s, 'amicitia', other.id, 'test');
  friendRaceMonthly(s);
  expect(s.pending[0]?.eventId).toBe('friend_race');
  const risk = s.player.bribeRisk;
  resolveEvent(s, 0);
  expect(s.player.bribeRisk).toBe(risk + 5);
  const part = candidateScore(s, s.people[s.playerId], 'quaestor').parts.find((p) => p[0].includes('coitio'));
  expect(part?.[1]).toBe(COITIO);
  friendRaceMonthly(s);
  expect(s.pending.length).toBe(0);
});

it('standing aside for a friend means you cannot stand this year', async () => {
  const { createNewGame } = await import('../src/engine/newgame');
  const { eligibility } = await import('../src/engine/elections');
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 24, scenario: 'social' });
  s.flags.stoodAsideYear = s.year;
  expect(eligibility(s, s.people[s.playerId], 'quaestor').reasons.join(' ')).toContain('stood aside');
});
