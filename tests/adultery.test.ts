import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { adulteryMonthly } from '../src/engine/adultery';

it('under the Julian law a daughter is accused; a father who denounces her sends her to an island', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 81, scenario: 'nero' });
  s.pending = [];
  const pc = s.people[s.playerId];
  const d = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 20, nomen: pc.nomen, fatherId: pc.id });
  const h = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  d.spouseId = h.id;
  const a = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== h.id)!;
  a.opinion = -30;
  for (let i = 0; i < 5000 && !s.pending.length; i++) adulteryMonthly(s);
  expect(s.pending[0]?.eventId).toBe('lex_julia');
  s.pending[0].ctx.did = d.id;
  resolveEvent(s, 2);
  expect(d.exiled).toBe(true);
});
