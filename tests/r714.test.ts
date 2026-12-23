import '../src/engine/game';
import { expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { acquaintancesMonthly, meet } from '../src/engine/acquaintances';
import { absMonth } from '../src/engine/courts';

it('an old acquaintance who falls due does not hold up the scenes of a reign', () => {
  const s = createNewGame({ seed: 5, scenario: 'trajan', background: 'patrician', praenomen: 'Gaius', nomen: 'Oppius' });
  s.pending = [];
  meet(s, 'centurion', 'on the road', 0).due = absMonth(s) - 1;
  acquaintancesMonthly(s);
  expect(s.pending.map((p) => p.eventId)).toEqual(['acq_back_centurion']);
  s.pending = [];
  s.princepsId = s.playerId;
  for (let i = 0; i < 24; i++) acquaintancesMonthly(s);
  expect(s.pending).toEqual([]);
});
