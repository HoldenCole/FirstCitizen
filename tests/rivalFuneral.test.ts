import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { rivalFuneralMonthly } from '../src/engine/rivalFuneral';
import { headOf } from '../src/engine/rivalState';
import { killPerson } from '../src/engine/family';

it('when a rival head dies, his heir watches what you do at the funeral', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 6, scenario: 'social' });
  s.pending = []; s.player.inRome = true;
  const f = Object.values(s.families).find((x) => !x.isPlayer && headOf(s, x) && Object.values(s.people).filter((p) => p.alive && p.familyId === x.id && p.gender === 'm').length >= 2)!;
  f.relation = -40;
  s.rivals = [{ famId: f.id, plan: 'coalition', progress: 10, since: s.year, memory: [], tags: [] }];
  rivalFuneralMonthly(s);
  const old = headOf(s, f)!;
  killPerson(s, old, 'old age', true);
  s.pending = [];
  rivalFuneralMonthly(s);
  expect(s.pending[0]?.eventId).toBe('rival_funeral');
  const heir = s.people[String(s.pending[0].ctx.heir)];
  const op = heir.opinion;
  resolveEvent(s, 3);
  expect(heir.opinion).toBeLessThan(op);
  expect(f.relation).toBe(-60);
});
