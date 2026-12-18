import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { muneraCost, muneraMonthly } from '../src/engine/munera';

it('a decurion under the Empire is named to the council\'s burdens, and senators are exempt', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 330, scenario: 'social' });
  s.pending = []; s.era = 'principate'; s.year = 210; s.player.money = 20_000;
  const pc = s.people[s.playerId]; pc.birthYear = 180; pc.senator = true; pc.exiled = false;
  for (let k = 0; k < 500; k++) muneraMonthly(s);
  expect(s.pending.length).toBe(0);
  pc.senator = false;
  for (let k = 0; k < 3000 && !s.pending.length; k++) muneraMonthly(s);
  expect(s.pending[0]?.eventId).toBe('munera');
  expect(muneraCost(s)).toBe(3000);
  EVENTS.munera.options[0].effect(s, s.pending[0].ctx);
  expect(s.player.money).toBe(17_000);
  expect(EVENTS.munera.options[2].blocked!(s, {})).toBeTruthy();
});
