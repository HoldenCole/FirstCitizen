import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent, pickRandomEvent } from '../src/engine/events';
import { prodigyMonthly } from '../src/engine/prodigy';
import { eligibility } from '../src/engine/elections';
import { performAction } from '../src/engine/actions';
import type { GameState } from '../src/engine/types';

function prodigy(ageY: number, seed = 4): GameState {
  const s = createNewGame({ praenomen: 'Gnaeus', nomen: 'Pompeius', background: 'nobilis', seed, scenario: 'social' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - ageY;
  pc.stats = { martial: 17, oratory: 15, intrigue: 10, stewardship: 10, learning: 10 };
  s.pending = [];
  s.player.inRome = true;
  return s;
}
const until = (s: GameState, id: string, n = 600) => { for (let i = 0; i < n && !s.pending.some((e) => e.eventId === id); i++) { s.pending = s.pending.filter((e) => e.eventId === id); prodigyMonthly(s); } return s.pending.find((e) => e.eventId === id); };
const answer = (s: GameState, id: string, i: number) => { s.pending = s.pending.filter((e) => e.eventId === id); return resolveEvent(s, i); };

it('a young man of rare talent is noticed by the greatest man of the day', () => {
  const s = prodigy(19);
  expect(until(s, 'prodigy_noticed')).toBeTruthy();
  answer(s, 'prodigy_noticed', 0);
  expect(s.sflags.prodigyPatron).toBeTruthy();
});

it('in a war Rome is losing, a young general may raise legions of his own', () => {
  const s = prodigy(24);
  s.world.wars = [{ id: 'wz', name: 'the Marsi', province: 'macedonia', enemyStrength: 60, startedYear: s.year - 3, progress: 5, severity: 2 }];
  s.player.money = 200_000;
  s.flags[`pd_prodigy_noticed_${s.playerId}`] = 1;
  expect(until(s, 'private_legion')).toBeTruthy();
  answer(s, 'private_legion', 0);
  expect(s.player.command?.legions).toBe(3);
  expect(s.player.command?.province).toBe('macedonia');
});

it('a dispensation lets him stand for consul years early and without the praetorship', () => {
  const s = prodigy(33);
  const pc = s.people[s.playerId];
  pc.offices = [{ office: 'quaestor', year: s.year - 4 }];
  expect(eligibility(s, pc, 'consul').ok).toBe(false);
  s.flags[`dispensation_${pc.id}`] = s.year;
  const e = eligibility(s, pc, 'consul');
  expect(e.reasons.filter((r) => /age|Requires/.test(r))).toEqual([]);
});

it('a triumph earns a name from the conquered land', () => {
  const s = prodigy(40);
  s.player.triumphs = 1; s.flags[`triumphs_${s.playerId}`] = 1;
  s.sflags.lastWarProv = 'africa';
  expect(until(s, 'agnomen', 2)).toBeTruthy();
  answer(s, 'agnomen', 0);
  expect(s.people[s.playerId].cognomen).toMatch(/Africanus/);
});

it('the Princeps is spared a private citizen\'s troubles', () => {
  const s = prodigy(45);
  s.era = 'principate';
  s.princepsId = s.playerId;
  for (let i = 0; i < 300; i++) {
    const e = pickRandomEvent(s);
    expect(['client_in_trouble', 'street_gang', 'chariot_races', 'poet'].includes(e?.eventId ?? '')).toBe(false);
    s.month = (s.month + 1) % 12;
  }
});

it('a master has nothing left to learn, and the game says so', () => {
  const s = prodigy(30);
  s.people[s.playerId].stats.martial = 20;
  const out = performAction(s, 'train_arms');
  expect(out).toMatch(/master/);
  expect(out).not.toMatch(/no improvement/);
});
