import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { hostageMonthly, RAISE_COST } from '../src/engine/hostage';

it('a war brings a chief’s son; raised as a son, he comes back years later as friend or foe', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 18, scenario: 'social' });
  s.pending = []; s.player.money = 50_000;
  s.player.command = { province: 'macedonia', legions: 2, loyalty: 60, untilYear: s.year + 3, war: 'thracian', extorted: 0 };
  // a war with a people to name (R458: no hostage from a war that names no people)
  s.world.wars.push({ id: 'thracian', name: 'the Thracians', province: 'macedonia', enemyStrength: 50, startedYear: s.year, progress: 0 } as never);
  for (let i = 0; i < 2000 && !s.pending.length; i++) hostageMonthly(s);
  expect(s.pending[0]?.eventId).toBe('war_hostage');
  resolveEvent(s, 0);
  expect(s.player.money).toBe(50_000 - RAISE_COST);
  expect(s.sflags.hostageWay).toBe('son');
  s.player.command = undefined;
  s.year += 13;
  hostageMonthly(s);
  expect(['hostage_friend', 'hostage_turns']).toContain(s.pending[0]?.eventId);
  expect(s.sflags.hostage).toBeUndefined();
});

it('the years in your house move the hostage toward Rome or away', async () => {
  const { createNewGame } = await import('../src/engine/newgame');
  const { hostageMonthly, loyalty, LOYAL } = await import('../src/engine/hostage');
  const { EVENTS } = await import('../src/engine/events');
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 9, scenario: 'social' });
  s.pending = []; s.player.money = 50_000;
  EVENTS.war_hostage.options[1].effect(s, { name: 'Cotys' }); // under guard
  expect(loyalty(s)).toBeCloseTo(LOYAL.guard);
  s.year += 3; s.flags.hostageDue = s.year + 20;
  for (let i = 0; i < 300 && !s.pending.length; i++) hostageMonthly(s);
  expect(s.pending[0]?.eventId).toBe('hostage_letter');
  EVENTS.hostage_letter.options[0].effect(s, s.pending.shift()!.ctx);
  expect(loyalty(s)).toBeCloseTo(LOYAL.guard + 0.08);
  s.year += 3;
  for (let i = 0; i < 300 && !s.pending.length; i++) hostageMonthly(s);
  expect(s.pending[0]?.eventId).toBe('hostage_plea');
  EVENTS.hostage_plea.options[0].effect(s, s.pending.shift()!.ctx);
  expect(s.sflags.hostageWay).toBe('son');
  expect(loyalty(s)).toBeCloseTo(LOYAL.guard + 0.28);
});

it('placing a son with a great man names him and makes a debt', async () => {
  const { createNewGame } = await import('../src/engine/newgame');
  const { EVENTS } = await import('../src/engine/events');
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 9, scenario: 'social' });
  const son = Object.values(s.people).find((p) => p.familyId === s.playerFamilyId && p.gender === 'm' && p.id !== s.playerId && p.alive)!;
  son.birthYear = s.year - 16;
  const ev = EVENTS.son_toga;
  const lbl = ev.options[0].labelFn!(s, { id: son.id });
  const txt = ev.options[0].effect(s, { id: son.id });
  if (lbl.includes('greatest advocate in Rome,')) expect((s.player.bonds ?? []).some((b) => b.kind === 'gratia')).toBe(true);
  // he goes for a year and a half now, and learns by it when he comes home (R872, tests/via.test.ts)
  expect(txt).toMatch(/for 18 months/); expect(son.via?.with?.id).toBeTruthy();
  expect(txt).toContain(s.people[son.via!.with!.id!].nomen);
});

it('the hostage who goes home a friend becomes your client king (Republic)', async () => {
  const { createNewGame } = await import('../src/engine/newgame');
  const { EVENTS } = await import('../src/engine/events');
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 9, scenario: 'social' });
  delete s.sflags.kingClient;
  // a king's son of a kingdom that stands (R458: a chief's son of no kingdom goes home a friend, not a client king)
  EVENTS.hostage_friend.options[0].effect(s, { name: 'Cotys', pid: 'thracians' });
  expect(s.sflags.kingClient).toBe('Cotys');
  expect(s.sflags.kingRealm).toBeTruthy();
});
