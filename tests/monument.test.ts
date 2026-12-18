import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { monumentMonthly } from '../src/engine/monument';

it('a rival raises bronze on the Capitol; letting it stand feeds his name', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Marius', background: 'novus', seed: 62, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 45; pc.senator = true; s.player.inRome = true; s.pending = []; s.stats.battlesWon = 1;
  const r = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  r.opinion = -40; r.dignitas = 300;
  for (let k = 0; k < 5000 && !s.pending.length; k++) { delete s.flags.monumentAt; monumentMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('monument');
  const rid = String(s.pending[0].ctx.rid); const d0 = s.people[rid].dignitas;
  EVENTS.monument.options[3].effect(s, { rid });
  expect(s.people[rid].dignitas).toBe(d0 + 10);
});
