import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { pickGuardian } from '../src/engine/childState';

it('the guardian named in the will is preferred over kin and friends', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 250, scenario: 'social' });
  const p = Object.values(s.people).find((x) => x.alive && !x.exiled && x.gender === 'm' && x.familyId !== s.playerFamilyId && x.id !== s.playerId)!;
  p.birthYear = s.year - 40;
  EVENTS.tutor_will.options[0].effect(s, { friend: p.id });
  expect(s.sflags.namedTutor).toBe(p.id);
  expect(pickGuardian(s)?.id).toBe(p.id);
  expect(EVENTS.tutor_will.options[1].blocked!(s, { honest: '' })).toBeTruthy();
});
