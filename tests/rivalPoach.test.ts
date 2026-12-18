import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { rivalPoachMonthly } from '../src/engine/rivalPoach';
import { addFollower, followers } from '../src/engine/followingState';
import { headOf } from '../src/engine/rivalState';

it('a rival courts your follower; matching keeps him, letting go loses him', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 331, scenario: 'social' });
  s.pending = []; s.player.money = 10_000;
  const fam = Object.values(s.families).find((f) => !f.isPlayer && headOf(s, f))!;
  const h = headOf(s, fam)!; h.senator = true;
  s.rivals = [{ famId: fam.id, plan: 'coalition', progress: 0, since: 0, memory: [], tags: [] }];
  const f = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.familyId !== fam.id)!;
  addFollower(s, f);
  for (let k = 0; k < 3000 && !s.pending.length; k++) rivalPoachMonthly(s);
  const ev = s.pending[0];
  expect(ev?.eventId).toBe('follower_poached');
  EVENTS.follower_poached.options[0].effect(s, ev.ctx);
  expect(s.player.money).toBe(6000);
  expect(followers(s).length).toBe(1);
  EVENTS.follower_poached.options[3].effect(s, ev.ctx);
  expect(followers(s).length).toBe(0);
});
