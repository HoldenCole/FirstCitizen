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

it('your following crosses the floor with you in the Senate', async () => {
  const { projectedVotes } = await import('../src/engine/senate');
  const { addFollower } = await import('../src/engine/followingState');
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 329, scenario: 'social' });
  const m = { id: 'mx', kind: 'law', title: 'T', proposerId: s.playerId, support: { optimates: 0.4, moderates: 0.4, populares: 0.4 }, route: 'senate', debateRound: 0, playerSpoke: false, playerLobbied: 0 } as unknown as Parameters<typeof projectedVotes>[1];
  const before = projectedVotes(s, m, 'for')[0];
  const y = Object.values(s.people).find((p) => p.alive && !p.hist && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  y.senator = true; y.exiled = false; addFollower(s, y);
  expect(projectedVotes(s, m, 'for')[0]).toBeGreaterThan(before);
});

it('followers may stay with a grown heir', async () => {
  const { addFollower, inheritFollowing } = await import('../src/engine/followingState');
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 334, scenario: 'social' });
  s.people[s.playerId].birthYear = s.year - 30;
  const ys = Object.values(s.people).filter((p) => p.alive && !p.hist && p.gender === 'm' && p.familyId !== s.playerFamilyId).slice(0, 2);
  for (const y of ys) { y.exiled = false; addFollower(s, y); }
  expect(inheritFollowing(s, () => 0)).toContain('2 of his 2');
  s.people[s.playerId].birthYear = s.year - 10;
  inheritFollowing(s, () => 0);
  expect(followers(s).length).toBe(0);
});

it('a follower rides out as your legate', async () => {
  const { addFollower } = await import('../src/engine/followingState');
  const { giveCommand } = await import('../src/engine/military');
  const { PROVINCES } = await import('../src/data/world');
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 337, scenario: 'social' });
  const y = Object.values(s.people).find((p) => p.alive && !p.hist && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.currentOffice)!;
  y.exiled = false; y.birthYear = s.year - 35; y.stats.martial = 20; s.families[y.familyId].relation = 0;
  addFollower(s, y);
  giveCommand(s, 'consul', Object.keys(PROVINCES)[0]);
  expect(s.player.command!.staff).toContain(y.id);
});

it("a friend's son is first in line to join your following", async () => {
  const { friendSon } = await import('../src/engine/following');
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 338, scenario: 'social' });
  const [dad, son] = Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId);
  son.fatherId = dad.id; s.player.friends = [dad.id];
  expect(friendSon(s, son)?.id).toBe(dad.id);
});
