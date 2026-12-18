import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { seianusMonthly, denounceCost } from '../src/engine/seianus';

it('Sejanus courts a senator; his fall in October 31 comes for his friends', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 363, scenario: 'social' });
  s.pending = []; s.year = 26; s.player.inRome = true;
  const pc = s.people[s.playerId]; pc.senator = true;
  const proto = Object.values(s.people).find((p) => p.gender === 'm' && p.id !== s.playerId)!;
  s.people.sejx = { ...structuredClone(proto), id: 'sejx', hist: 'sejanus', alive: true, exiled: false };
  s.people.tibx = { ...structuredClone(proto), id: 'tibx', hist: 'tiberius_c', alive: true, exiled: false };
  s.era = 'principate'; s.princepsId = 'tibx';
  for (let k = 0; k < 3000 && !s.pending.length; k++) seianusMonthly(s);
  expect(s.pending.shift()?.eventId).toBe('seianus_offer');
  EVENTS.seianus_offer.options[0].effect(s, {});
  s.year = 31; s.month = 10;
  seianusMonthly(s);
  expect(s.pending.shift()?.eventId).toBe('seianus_fall');
  expect(s.people.sejx.alive).toBe(false); // strangled the day the letter is read
  const d = pc.dignitas;
  EVENTS.seianus_fall.options[1].effect(s, {});
  expect(pc.dignitas).toBe(Math.max(0, d - denounceCost));
});
