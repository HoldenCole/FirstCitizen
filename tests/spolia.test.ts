import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { kingOf, spoliaMonthly } from '../src/engine/spolia';

it('under the Republic, a general who kills the king may carry the spolia opima up the Capitol', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 36, scenario: 'social' });
  s.player.command = { province: 'gallia_cisalpina', legions: 2, loyalty: 50, untilYear: s.year + 1, extorted: 0 } as never;
  const d0 = s.people[s.playerId].dignitas;
  const opt = EVENTS.spolia_claim.options.find((o) => !o.blocked?.(s, {}))!;
  opt.effect(s, {});
  expect(s.people[s.playerId].dignitas).toBeGreaterThan(d0);
  expect(s.player.houseHistory.some((h) => h.includes('spolia opima'))).toBe(true);
});

it('no king rides out of a slave army or a provincial revolt; a real king is named', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 37, scenario: 'social' });
  s.people[s.playerId].birthYear = s.year - 40;
  s.world.wars = [{ id: 'wx', name: 'Rebel slaves', province: 'sicilia', enemyStrength: 50, startedYear: s.year, progress: 0, severity: 2 }];
  s.player.command = { province: 'sicilia', legions: 2, loyalty: 50, untilYear: s.year + 1, extorted: 0, war: 'wx' } as unknown as typeof s.player.command;
  for (let k = 0; k < 2000; k++) { s.pending = []; spoliaMonthly(s); }
  expect(s.flags.spoliaSeen).toBeUndefined();
  s.world.wars[0].name = 'the Scordisci';
  for (let k = 0; k < 2000 && !s.flags.spoliaSeen; k++) { s.pending = []; spoliaMonthly(s); }
  expect(s.flags.spoliaSeen).toBe(1);
  expect(EVENTS.spolia_challenge.text(s, s.pending[0].ctx)).toContain('the Scordisci');
});

it('kings are named as kings; pirates and rioters send no champion', () => {
  expect(kingOf('King Decebalus of Dacia')).toBe('King Decebalus of Dacia');
  expect(kingOf('Jugurtha of Numidia')).toBe('Jugurtha of Numidia');
  expect(kingOf('the Scordisci')).toBe('a king of the Scordisci');
});
