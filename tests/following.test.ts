import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { followingMonthly } from '../src/engine/following';
import { followers, followingPart } from '../src/engine/followingState';

it('a consular gathers a following that votes for him and leaves if abandoned', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 327, scenario: 'social' });
  s.pending = []; s.player.money = 50_000;
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 50;
  pc.offices.push({ office: 'consul', year: s.year - 2 } as unknown as (typeof pc.offices)[number]);
  const young = Object.values(s.people).filter((p) => p.alive && !p.hist && p.gender === 'm' && p.familyId !== s.playerFamilyId).slice(0, 2);
  for (const y of young) { y.senator = true; y.birthYear = s.year - 30; y.opinion = 40; y.exiled = false; }
  for (let k = 0; k < 3000 && !s.pending.length; k++) followingMonthly(s);
  expect(s.pending[0]?.eventId).toBe('follower_offer');
  EVENTS.follower_offer.options[0].effect(s, s.pending[0].ctx);
  expect(followers(s).length).toBe(1);
  expect(followingPart(s)?.[1]).toBe(1);
  const f = followers(s)[0];
  EVENTS.follower_ask.options[1].effect(s, { pid: f.id, key: 'campaign' });
  expect(followers(s).length).toBe(0);
  expect(followingPart(s)).toBeUndefined();
});
