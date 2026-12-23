import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { ACTIONS } from '../src/engine/actions';
import { BATH_COST } from '../src/engine/leisure';
import { resolveEvent } from '../src/engine/events';

it('the baths cost a little and soothe; the races take bets', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 365, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.player.money = 10_000; s.player.stress = 30;
  s.people[s.playerId].birthYear = s.year - 30;
  const baths = ACTIONS.find((a) => a.id === 'go_baths')!;
  expect(baths.blocked!(s)).toBeNull();
  baths.run(s);
  expect(s.player.money).toBe(10_000 - BATH_COST);
  expect(s.player.stress).toBe(26);
  const races = ACTIONS.find((a) => a.id === 'go_races')!;
  const opts = races.arg!.options(s);
  expect(opts.length).toBe(12);
  const m = s.player.money;
  // the race is run in three scenes, and the bet is paid at the finish (engine/race.ts)
  s.pending = [];
  races.run(s, 'white:500');
  expect(s.player.money).toBe(m);
  for (const id of ['race_laps', 'race_turn', 'race_end']) { expect(s.pending[0].eventId).toBe(id); resolveEvent(s, 0); }
  expect(s.pending).toEqual([]);
  expect([m - 500, m + 5000]).toContain(s.player.money);
});
