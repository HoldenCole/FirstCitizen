import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { templeMonthly, VOW_COST, BIDS } from '../src/engine/templeVow';

it('a consular vows a temple, takes bids, survives trouble and dedicates it with his name over the door', () => {
  const s = createNewGame({ praenomen: 'Quintus', nomen: 'Lutatius', background: 'nobilis', seed: 12, scenario: 'social' });
  s.pending = []; s.player.money = 1_000_000; s.player.inRome = true;
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 50;
  pc.offices.push({ office: 'consul', year: s.year - 5 } as never);
  const a = ACTIONS.find((x) => x.id === 'raise_temple')!;
  expect(a.visible!(s)).toBe(true);
  expect(a.blocked!(s)).toBeNull();
  a.run(s, 'Felicitas');
  expect(s.player.money).toBe(1_000_000 - VOW_COST);
  expect(a.blocked!(s)).toContain('already building');
  const seen: string[] = [];
  const prestige = s.families[s.playerFamilyId].prestige;
  for (let i = 0; i < 200 && !s.sflags.templeDone; i++) {
    s.stats.monthsPlayed++; templeMonthly(s);
    const e = s.pending.shift();
    if (e) { seen.push(e.eventId); EVENTS[e.eventId].options[0].effect(s, e.ctx); }
  }
  expect(seen).toEqual(['temple_bids', 'temple_trouble', 'temple_dedication']);
  expect(s.player.works?.some((w) => w.name === 'Temple of Felicitas')).toBe(true);
  expect(s.families[s.playerFamilyId].prestige).toBeGreaterThan(prestige);
  expect(s.sflags.templeGod).toBeUndefined();
  expect(BIDS[0].q).toBe(2);
});

it('the bids can always be answered: a man short of money can put off the contract', () => {
  const s = createNewGame({ praenomen: 'Quintus', nomen: 'Lutatius', background: 'nobilis', seed: 13, scenario: 'social' });
  s.player.money = 0;
  const open = EVENTS.temple_bids.options.filter((o) => !o.blocked?.(s, {}));
  expect(open.length).toBe(1);
});
