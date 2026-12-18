import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { canisMonthly } from '../src/engine/canis';

it('a grown man keeps a puppy; she grows old and dies', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 351, scenario: 'social' });
  s.pending = []; s.player.money = 1000;
  s.people[s.playerId].birthYear = s.year - 30;
  for (let k = 0; k < 3000 && !s.pending.length; k++) canisMonthly(s);
  const ev = s.pending.shift()!;
  expect(ev.eventId).toBe('canis_puppy');
  EVENTS.canis_puppy.options[0].effect(s, ev.ctx);
  expect(s.sflags.dogName).toBe(String(ev.ctx.name));
  s.stats.monthsPlayed += 12 * 15;
  canisMonthly(s);
  expect(s.pending[0]?.eventId).toBe('canis_mors');
  EVENTS.canis_mors.options[0].effect(s, {});
  expect(s.sflags.dogName).toBeUndefined();
  expect(s.player.money).toBe(700);
});

it('the boy\'s puppy from childhood lives on as Ferox', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 352, scenario: 'social' });
  s.pending = []; s.flags.childDog = 1;
  canisMonthly(s);
  expect(s.sflags.dogName).toBe('Ferox');
  expect(s.flags.childDog).toBe(2);
});
