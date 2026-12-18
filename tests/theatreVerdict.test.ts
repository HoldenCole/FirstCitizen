import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { theatreVerdictMonthly } from '../src/engine/theatreVerdict';

it('the theatre applauds you and hisses your rival', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 55, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 40; pc.dignitas = 200; s.player.inRome = true; s.pending = [];
  const r = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  r.opinion = -30; r.dignitas = 100;
  for (let k = 0; k < 5000 && !s.pending.length; k++) { delete s.flags.theatreVerdictAt; theatreVerdictMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('theatre_verdict');
  const rid = String(s.pending[0].ctx.rid); const rv = s.people[rid]; const d0 = rv.dignitas;
  EVENTS.theatre_verdict.options[1].effect(s, { rid });
  expect(rv.dignitas).toBe(Math.max(0, d0 - 5));
});
