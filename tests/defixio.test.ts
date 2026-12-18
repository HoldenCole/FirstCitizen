import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { defixioMonthly, PURIFY } from '../src/engine/defixio';

it('a curse tablet: offered or found, with its costs', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 345, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.player.money = 5000;
  const men = Object.values(s.people).filter((p) => p.alive && !p.hist && p.gender === 'm' && p.familyId !== s.playerFamilyId).slice(0, 4);
  for (const e of men) { e.senator = true; e.opinion = -40; e.exiled = false; }
  const seen = new Set<string>();
  for (let k = 0; k < 40 && seen.size < 2; k++) {
    s.pending = []; delete s.flags.defixioAt;
    for (let j = 0; j < 3000 && !s.pending.length; j++) defixioMonthly(s);
    if (s.pending[0]) seen.add(s.pending[0].eventId);
  }
  expect([...seen].sort()).toEqual(['defixio_found', 'defixio_offer']);
  const ctx = { pid: men[0].id };
  const m = s.player.money;
  EVENTS.defixio_found.options[0].effect(s, ctx);
  expect(s.player.money).toBe(m - PURIFY);
});
