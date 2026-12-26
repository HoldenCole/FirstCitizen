import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { ACTIONS, performAction } from '../src/engine/actions';
import { headOf } from '../src/engine/rivalState';

it('a banquet opens a scene at table; enemies seated together may reconcile or brawl', () => {
  const s = createNewGame({ praenomen: 'Lucius', nomen: 'Licinius', background: 'nobilis', seed: 51, scenario: 'social' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 35;
  s.pending = []; s.player.inRome = true; s.player.money = 100_000;
  const fams = Object.values(s.families).filter((f) => !f.isPlayer && headOf(s, f));
  const [host, foe] = fams;
  foe.relation = -40;
  s.rivals = [{ famId: foe.id, plan: 'coalition', progress: 60, since: 0, memory: [], tags: [] }];
  performAction(s, 'banquet', host.id);
  const ev = s.pending.find((e) => e.eventId === 'convivium');
  expect(ev).toBeTruthy();
  expect(ev!.ctx.second).toBe(foe.id);
  const relBefore = foe.relation;
  s.pending = [ev!];
  resolveEvent(s, 1);
  expect(foe.relation).not.toBe(relBefore);
});

it('the same enemy is not at two dinners running, and is asked again after that', () => {
  const s = createNewGame({ praenomen: 'Lucius', nomen: 'Licinius', background: 'nobilis', seed: 51, scenario: 'social' });
  s.people[s.playerId].birthYear = s.year - 35; s.player.inRome = true;
  const [host, foe] = Object.values(s.families).filter((f) => !f.isPlayer && headOf(s, f)); foe.relation = -40;
  s.rivals = [{ famId: foe.id, plan: 'coalition', progress: 60, since: 0, memory: [], tags: [] }];
  const seat = (): unknown => { s.pending = []; s.player.money = 100_000; ACTIONS.find((a) => a.id === 'banquet')!.run(s, host.id); return s.pending.find((e) => e.eventId === 'convivium')?.ctx.second; };
  const l = Array.from({ length: 6 }, seat);
  expect(l.map((x) => x === foe.id)).toEqual([true, false, true, false, true, false]); expect(l.every(Boolean)).toBe(true);
});
