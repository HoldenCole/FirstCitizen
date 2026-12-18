import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { hortensiaMonthly, herShare, levy, listedWoman, STRUCK_ODDS } from '../src/engine/hortensia';
import { netWorth } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

/** A rich man in Rome in 42 BC, everyone's age kept, no Caesar alive (the triumvirs rule). */
function rome42(seed = 371): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario: 'social' });
  s.pending = [];
  const shift = -42 - s.year;
  for (const p of Object.values(s.people)) { p.birthYear += shift; if (p.hist === 'caesar') p.alive = false; }
  s.year = -42; s.month = 1; s.era = 'republic';
  s.player.money = 300_000; s.player.inRome = true;
  delete s.flags.hortensiaAt;
  return s;
}
function drive(s: GameState): void {
  for (let k = 0; k < 400 && !s.pending.length; k++) hortensiaMonthly(s);
}

it('a rich man\'s widowed mother is on the triumvirs\' list in 42 BC; the Forum costs him the triumvirs\' favour', () => {
  const s = rome42();
  const her = listedWoman(s);
  expect(her?.who).toBe('mother');
  const antony = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  antony.hist = 'antony'; antony.opinion = 0;
  drive(s);
  expect(s.pending[0]?.eventId).toBe('hortensia_list');
  const c = s.pending[0].ctx;
  expect(c.who).toBe('mother');
  expect(EVENTS.hortensia_list.text(s, c)).toContain('Hortensia');
  // a woman of the Hortensii is kept apart from the speaker
  const namesake = EVENTS.hortensia_list.text(s, { ...c, name: 'Hortensia' });
  expect(namesake).toContain('her namesake Hortensia');
  expect(namesake).not.toContain('Hortensia asks');
  expect(EVENTS.hortensia_list.options[2].labelFn!(s, c)).toBe('Beg her not to go, and pay in full.');
  s.pending = [];
  const pop = s.player.popularity, money = s.player.money, share = herShare(s), op = her!.p.opinion;
  EVENTS.hortensia_list.options[0].effect(s, c);
  expect(s.player.popularity).toBe(Math.min(100, pop + 4));
  expect([money, money - share]).toContain(s.player.money);
  expect(antony.opinion).toBe(-6);
  expect(her!.p.opinion).toBe(Math.min(100, op + 5));
  expect(EVENTS.hortensia_list.options[0].hint!(s, c)).toContain(`${Math.round(STRUCK_ODDS * 100)}%`);
  // the next day: the men's levy
  expect(s.pending[0]?.eventId).toBe('hortensia_levy');
  const due = levy(s), before = s.player.money;
  expect(EVENTS.hortensia_levy.options[0].blocked!(s, {})).toBeNull();
  EVENTS.hortensia_levy.options[0].effect(s, {});
  expect(s.player.money).toBe(before - due);
  // it comes once
  s.pending = [];
  for (let k = 0; k < 200; k++) hortensiaMonthly(s);
  expect(s.pending.length).toBe(0);
});

it('forbidding a wife the Forum costs her regard and the full share; no triumvir in play moves the populares', () => {
  const s = rome42(372);
  const pc = s.people[s.playerId];
  const mother = s.people[pc.motherId!];
  // marry him to a woman of another house (a quick stand-in for family.ts#marry)
  const wife = Object.values(s.people).find((p) => p.alive && p.gender === 'f' && p.id !== mother?.id && !p.spouseId)!;
  pc.spouseId = wife.id; wife.spouseId = pc.id; wife.opinion = 50;
  for (const p of Object.values(s.people)) if (p.hist === 'antony' || p.hist === 'octavian') p.hist = undefined;
  drive(s);
  const c = s.pending[0].ctx;
  expect(c.who).toBe('wife');
  s.pending = [];
  const money = s.player.money, share = herShare(s), pop = s.player.standing.populares;
  EVENTS.hortensia_list.options[2].effect(s, c);
  expect(s.player.money).toBe(money - share);
  expect(wife.opinion).toBe(40);
  expect(s.player.standing.populares).toBe(pop + 2);
});

it('no edict outside 42 BC, nor for a poor house, nor with no woman to list', () => {
  const s = rome42(373);
  s.year = -40;
  for (let k = 0; k < 300; k++) hortensiaMonthly(s);
  expect(s.pending.length).toBe(0);
  s.year = -42; s.player.money = 0; s.player.properties = []; s.player.ventures = [];
  expect(netWorth(s)).toBeLessThan(100_000);
  for (let k = 0; k < 300; k++) hortensiaMonthly(s);
  expect(s.pending.length).toBe(0);
  s.player.money = 300_000;
  const pc = s.people[s.playerId];
  if (pc.motherId) s.people[pc.motherId].alive = false;
  pc.spouseId = undefined;
  for (const id of pc.childrenIds) s.people[id].alive = false;
  for (let k = 0; k < 300; k++) hortensiaMonthly(s);
  expect(s.pending.length).toBe(0);
  // the first months of 41 still serve if 42 had no room for it
  s.people[pc.motherId!].alive = true; s.year = -41; s.month = 1;
  drive(s);
  expect(s.pending[0]?.eventId).toBe('hortensia_list');
});
