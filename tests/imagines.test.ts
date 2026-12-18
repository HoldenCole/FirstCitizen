import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { imaginesMonthly } from '../src/engine/imagines';

it('your first curule office earns a mask; a forged pedigree can be exposed by your enemy', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 15, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.senator = true;
  s.pending = []; imaginesMonthly(s);
  expect(s.pending.some((p) => p.eventId === 'mask_titulus')).toBe(false);
  pc.offices.push({ office: 'aedile', year: s.year });
  s.pending = []; imaginesMonthly(s);
  const e = s.pending.find((p) => p.eventId === 'mask_titulus')!;
  expect(e).toBeTruthy();
  s.player.money = 10_000;
  EVENTS.mask_titulus.options[1].effect(s, e.ctx);
  expect(s.flags.maskForged).toBe(1);
  const foe = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  foe.opinion = -50;
  let x;
  for (let k = 0; k < 5000 && !x; k++) { s.pending = []; imaginesMonthly(s); x = s.pending.find((p) => p.eventId === 'mask_exposed'); }
  expect(x).toBeTruthy();
  EVENTS.mask_exposed.options[1].effect(s, x!.ctx);
  expect(s.flags.maskForged).toBe(3);
});
