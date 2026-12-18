import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { feriaeMonthly, prefectSon } from '../src/engine/feriae';

it('a consul goes up the Alban Mount once a year; a flaw means doing it again', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 41, scenario: 'social' });
  const pc = s.people[s.playerId];
  feriaeMonthly(s);
  expect(s.pending.some((p) => p.eventId === 'feriae')).toBe(false); // not consul
  pc.currentOffice = 'consul'; s.month = 3; s.pending = [];
  feriaeMonthly(s);
  expect(s.pending.map((p) => p.eventId)).toEqual(['feriae']);
  s.pending = []; feriaeMonthly(s);
  expect(s.pending).toEqual([]); // once a year
  // the hurried rite, many times: some flaws are found
  let flaws = 0;
  for (let k = 0; k < 200; k++) { s.pending = []; EVENTS.feriae.options[1].effect(s, {}); if (s.pending.some((p) => p.eventId === 'feriae_flaw')) flaws++; }
  expect(flaws).toBeGreaterThan(40); expect(flaws).toBeLessThan(120);
  pc.dignitas = 100; const d0 = pc.dignitas;
  EVENTS.feriae_flaw.options[1].effect(s, {});
  expect(pc.dignitas).toBe(d0 - 3);
  // the Christian option is hidden and blocked for a pagan
  expect(EVENTS.feriae.options[2].blocked!(s, {})).toBeTruthy();
  expect(prefectSon(s) === undefined || prefectSon(s)!.gender === 'm').toBe(true);
});
