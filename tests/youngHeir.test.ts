import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { youngHeirMonthly, PAYOFF_YEARS, protectChance } from '../src/engine/youngHeir';

it('the young heir: lend him your name, and years later he remembers', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 9, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.senator = true; pc.dignitas = 400; pc.birthYear = s.year - 55;
  // a great man lately dead, with a son of nineteen
  const boy = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.fatherId && s.people[p.fatherId])!;
  boy.birthYear = s.year - 19;
  const f = s.people[boy.fatherId!]; f.alive = false; f.dignitas = 500; f.deathYear = s.year;
  let e;
  for (let k = 0; k < 2000 && !e; k++) { s.pending = []; youngHeirMonthly(s); e = s.pending.find((p) => p.eventId === 'heir_calls'); }
  expect(e?.ctx.hid).toBe(boy.id);
  EVENTS.heir_calls.options[0].effect(s, e!.ctx);
  expect(s.sflags.heirStance).toBe('name');
  expect(protectChance(s, boy)).toBeGreaterThan(0.45);
  s.year += PAYOFF_YEARS;
  let w; for (let k = 0; k < 300 && !w; k++) { s.pending = []; youngHeirMonthly(s); w = s.pending.find((p) => p.eventId === 'heir_table'); }
  expect(w).toBeUndefined(); // a boy who has not risen brings no reckoning
  boy.dignitas = 300;
  let t;
  for (let k = 0; k < 2000 && !t; k++) { s.pending = []; youngHeirMonthly(s); t = s.pending.find((p) => p.eventId === 'heir_table'); }
  expect(t).toBeTruthy();
  EVENTS.heir_table.options[1].effect(s, t!.ctx);
  expect(s.sflags.heirOf).toBeUndefined();
});
