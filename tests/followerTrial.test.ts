import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { followerTrialMonthly } from '../src/engine/followerTrial';
import { addFollower, followers } from '../src/engine/followingState';

it('a follower is charged; defend him and the verdict keeps or costs him', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 341, scenario: 'social' });
  s.pending = []; s.player.inRome = true;
  const men = Object.values(s.people).filter((p) => p.alive && !p.hist && p.gender === 'm' && p.familyId !== s.playerFamilyId);
  const f = men[0]; addFollower(s, f);
  for (const e of men.slice(1, 6)) { if (e.familyId !== f.familyId) { e.senator = true; e.opinion = -30; e.exiled = false; } }
  for (let k = 0; k < 5000 && !s.pending.length; k++) followerTrialMonthly(s);
  const ev = s.pending.shift()!;
  expect(ev.eventId).toBe('ftrial_charge');
  EVENTS.ftrial_charge.options[0].effect(s, ev.ctx);
  expect(s.pending[0]?.eventId).toBe('ftrial_speech');
  const out = EVENTS.ftrial_speech.options[0].effect(s, ev.ctx);
  expect(out).toMatch(/acquitted|convicted/);
  expect(followers(s).length).toBe(/acquitted/.test(out) ? 1 : 0);
});
