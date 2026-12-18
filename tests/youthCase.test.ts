import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { youthCaseMonthly } from '../src/engine/youthCase';
import { bonded } from '../src/engine/bonds';

it('a young man prosecutes a great governor; years later the son remembers', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 31, scenario: 'social' });
  s.pending = []; s.player.inRome = true; delete s.player.soldier;
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 22; pc.senator = false;
  for (let i = 0; i < 2000 && !s.pending.length; i++) youthCaseMonthly(s);
  expect(s.pending[0]?.eventId).toBe('youth_case');
  const ctx = s.pending.shift()!.ctx;
  EVENTS.youth_case.options[0].effect(s, ctx);
  expect(s.player.trial?.playerRole).toBe('prosecutor');
  expect(s.player.trial?.charge).toBe('repetundae');
  expect(s.sflags.youthCaseOf).toBe(String(ctx.did));
  // fifteen years on
  delete s.player.trial;
  const f = s.people[String(ctx.did)];
  const son = makePerson(s, { familyId: f.familyId, gender: 'm', birthYear: s.year - 30, nomen: f.nomen, fatherId: f.id });
  son.senator = true;
  pc.birthYear = s.year - 35;
  for (let i = 0; i < 2000 && !s.pending.length; i++) youthCaseMonthly(s);
  expect(s.pending[0]?.eventId).toBe('youth_son');
  expect(s.pending[0].ctx.sid).toBe(son.id);
  for (let i = 0; i < 20 && !bonded(s, son.id, 'amicitia'); i++) EVENTS.youth_son.options[0].effect(s, s.pending[0].ctx);
  expect(bonded(s, son.id, 'amicitia')).toBe(true);
});
