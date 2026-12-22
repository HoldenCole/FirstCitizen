import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { constantinopolisMonthly, templeCost } from '../src/engine/constantinopolis';
import { rel } from '../src/engine/religionState';
import { figuresFor } from '../src/data/contemporaries';

it('New Rome, the Altar of Victory, and Julian\'s temples and death', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 31, scenario: 'constantine' });
  s.pending = [];
  const pc = s.people[s.playerId];
  pc.senator = true; pc.exiled = false; s.player.inRome = true; s.player.money = 50_000;
  const emp = s.people[s.princepsId!];
  expect(emp).toBeTruthy();
  rel(s).cults = rel(s).cults.filter((c) => c !== 'christ');

  emp.hist = 'constantine'; s.year = 330; s.month = 4;
  constantinopolisMonthly(s);
  expect(s.pending[0]?.eventId).toBe('nova_roma');
  const before = emp.opinion;
  EVENTS.nova_roma.options[0].effect(s, {});
  expect(s.sflags.novaRoma).toBe('seat');
  expect(emp.opinion).toBeGreaterThan(before);

  s.pending = []; emp.hist = 'constantius_ii'; s.year = 357; s.month = 4;
  constantinopolisMonthly(s);
  expect(s.pending[0]?.eventId).toBe('altar_victory');
  expect(EVENTS.altar_victory.options[1].effect(s, {})).toContain('+6');

  s.pending = []; emp.hist = 'julian'; s.year = 362; s.month = 5;
  constantinopolisMonthly(s);
  expect(s.pending[0]?.eventId).toBe('julian_temples');
  const money = s.player.money, cost = templeCost(s);
  EVENTS.julian_temples.options[0].effect(s, {});
  expect(s.player.money).toBe(money - cost);
  expect(s.sflags.julianMan).toBe('restored');

  s.pending = []; s.year = 363; s.month = 7;
  constantinopolisMonthly(s);
  expect(s.pending[0]?.eventId).toBe('julian_dead');
  const p0 = rel(s).pietas;
  EVENTS.julian_dead.options[0].effect(s, {});
  expect(rel(s).pietas).toBeGreaterThanOrEqual(p0);
  expect(s.sflags.julianMan).toBeUndefined();
});

it('the emperors after Constantine are seated in their generation', () => {
  expect(figuresFor('i_335').find((f) => f.key === 'constantius_ii')?.reign).toBe(353); // master of Rome only after Magnentius; Constans holds it from 337
  expect(figuresFor('i_335').find((f) => f.key === 'constans')?.reign).toBe(337);
  expect(figuresFor('i_355').find((f) => f.key === 'julian')?.reign).toBe(361);
  expect(figuresFor('i_355').find((f) => f.key === 'valentinian')?.reign).toBe(364);
});

it('Adrianople, Symmachus\' plea, Eugenius and the Frigidus', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 32, scenario: 'constantine' });
  s.pending = [];
  const pc = s.people[s.playerId];
  pc.senator = true; s.player.inRome = true; s.player.money = 100_000;
  rel(s).cults = rel(s).cults.filter((c) => c !== 'christ');
  s.year = 378; s.month = 8;
  constantinopolisMonthly(s);
  expect(s.pending[0]?.eventId).toBe('adrianople');
  EVENTS.adrianople.options[0].effect(s, {});
  expect(s.player.money).toBe(97_000);

  s.pending = []; s.year = 384; s.month = 7;
  constantinopolisMonthly(s);
  expect(s.pending[0]?.eventId).toBe('altar_symmachus');
  EVENTS.altar_symmachus.options[0].effect(s, {});
  expect(s.sflags.altar384).toBe('signed');

  s.pending = []; s.year = 393; s.month = 6;
  constantinopolisMonthly(s);
  expect(s.pending[0]?.eventId).toBe('eugenius_rome');
  EVENTS.eugenius_rome.options[0].effect(s, {});
  expect(s.sflags.eugenius).toBe('joined');

  s.pending = []; s.year = 394; s.month = 9;
  constantinopolisMonthly(s);
  expect(s.pending[0]?.eventId).toBe('frigidus');
  const ev = EVENTS.frigidus;
  expect(ev.options[2].blocked!(s, {})).toBeTruthy();
  expect(ev.options[1].blocked!(s, {})).toBeNull();
  ev.options[1].effect(s, {});
  expect(s.sflags.eugenius).toBeUndefined();
});
