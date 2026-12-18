import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { proposeMarriage, marriageCandidates } from '../src/engine/family';
import { VEILED, vowKey } from '../src/engine/virgoState';

it('a daughter who has taken the veil cannot be married off from the family screen', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 7, scenario: 'constantine' });
  s.pending = [];
  const pc = s.people[s.playerId];
  const girl = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 17, nomen: pc.nomen, fatherId: pc.id });
  pc.childrenIds.push(girl.id);
  const match = marriageCandidates(s, girl.id)[0];
  s.flags[vowKey(girl.id)] = VEILED;
  const r = proposeMarriage(s, girl.id, match?.person.id ?? 'nobody');
  expect(r.ok).toBe(false);
  expect(r.text).toContain('taken the veil');
  expect(girl.spouseId).toBeUndefined();
});
