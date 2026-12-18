import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { divinatioMonthly } from '../src/engine/divinatio';

it('the provincials come; claiming the prosecution either sets a trial or lets the governor go free', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 21, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.senator = true; pc.birthYear = s.year - 36; s.player.inRome = true;
  const sen = Object.values(s.people).filter((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId);
  const gov = sen[0]; gov.opinion = -20; gov.offices = [{ office: 'praetor', year: s.year - 4 }]; gov.dignitas = 9999;
  let e;
  for (let k = 0; k < 5000 && !e; k++) { s.pending = []; delete s.flags.divinatioAt; divinatioMonthly(s); e = s.pending.find((p) => p.eventId === 'divinatio'); }
  expect(e).toBeTruthy();
  expect(e!.ctx.gid).toBe(gov.id);
  const before = gov.opinion;
  const out = EVENTS.divinatio.options[0].effect(s, e!.ctx);
  expect(typeof out).toBe('string');
  expect(gov.opinion).toBeLessThan(before);
  if (s.player.trial) { expect(s.player.trial.defendantId).toBe(gov.id); expect(s.player.trial.charge).toBe('repetundae'); }
});
