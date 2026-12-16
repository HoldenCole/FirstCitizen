import { it, expect } from 'vitest';
import '../src/engine/game';
import { declareCandidacy, performAction, resolveEvent } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { rivalCandidatesMonthly, rivalCandidate } from '../src/engine/rivalCands';
import { candidateScore, projectRace } from '../src/engine/elections';
import { EVENTS } from '../src/engine/events';
import type { GameState } from '../src/engine/types';

function candidate(seed = 3): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' });
  s.people[s.playerId].birthYear = s.year - 31;
  s.pending = [];
  s.month = 0;
  const r = declareCandidacy(s, 'quaestor');
  expect(s.player.candidacy, r).toBeTruthy();
  return s;
}

it('a campaign names the rival to beat, and his moves show in his score', () => {
  const s = candidate();
  rivalCandidatesMonthly(s);
  const p = rivalCandidate(s)!;
  expect(p).toBeTruthy();
  expect(projectRace(s, 'quaestor').some((r) => r.id === p.id)).toBe(true);
  const before = candidateScore(s, p, 'quaestor').total;
  s.pending = [{ eventId: 'rc_endorse', ctx: { rival: p.id } }];
  resolveEvent(s, 1);
  expect(candidateScore(s, p, 'quaestor').total).toBe(before + 4);
  expect(candidateScore(s, p, 'quaestor').parts.some(([k]) => k === 'His campaign against you')).toBe(true);
});

it('every rival move resolves on every option', () => {
  for (const id of ['rc_endorse', 'rc_bribe', 'rc_slander']) for (let i = 0; i < EVENTS[id].options.length; i++) {
    const s = candidate(5);
    s.player.money = 100_000; s.player.influence = 50;
    rivalCandidatesMonthly(s);
    s.pending = [{ eventId: id, ctx: { rival: rivalCandidate(s)!.id } }];
    resolveEvent(s, i);
    expect(s.pending.length).toBe(0);
  }
});

it('prosecuting a bribing rival puts him on trial; a rival who stands down leaves the race', () => {
  const s = candidate(6);
  rivalCandidatesMonthly(s);
  const p = rivalCandidate(s)!;
  s.pending = [{ eventId: 'rc_bribe', ctx: { rival: p.id } }];
  resolveEvent(s, 0);
  expect(s.player.trial?.defendantId).toBe(p.id);
  // treat with him until he accepts (one try a year: reset for the test)
  s.player.money = 1_000_000; s.player.influence = 500;
  for (let i = 0; i < 40 && rivalCandidate(s); i++) { s.player.actionsLeft = 3; delete s.flags.treatYear; performAction(s, 'treat_rival'); }
  expect(rivalCandidate(s)).toBeUndefined();
  expect(projectRace(s, 'quaestor').some((r) => r.id === p.id)).toBe(false);
});
