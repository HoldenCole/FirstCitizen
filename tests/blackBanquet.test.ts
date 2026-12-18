import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { blackBanquetMonthly, GIFTS } from '../src/engine/blackBanquet';

it("Domitian's black banquet comes once to a senator, AD 85-96, and ends in gifts", () => {
  const s = createNewGame({ praenomen: 'Gnaeus', nomen: 'Julius', background: 'nobilis', seed: 90, scenario: 'social' });
  s.pending = []; s.era = 'principate'; s.year = 90; s.people[s.playerId].senator = true;
  const pr = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId)!; s.princepsId = pr.id;
  for (let k = 0; k < 1000 && !s.pending.length; k++) blackBanquetMonthly(s);
  expect(s.pending[0]?.eventId).toBe('black_banquet');
  s.pending = []; blackBanquetMonthly(s); expect(s.pending.length).toBe(0);
  const m = s.player.money; EVENTS.black_banquet.options[1].effect(s, {});
  expect(s.player.money).toBe(m + GIFTS);
  const t = createNewGame({ praenomen: 'Gnaeus', nomen: 'Julius', background: 'nobilis', seed: 91, scenario: 'social' });
  t.pending = []; for (let k = 0; k < 1000; k++) blackBanquetMonthly(t); expect(t.pending.length).toBe(0);
});
