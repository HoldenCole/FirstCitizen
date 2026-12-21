// Save version 14 (R417): a v13 save in the middle of the Dacian war keeps its place when the chapters move to Dio's order.
import { it, expect } from 'vitest';
import '../src/engine/game';
import { migrate } from '../src/engine/game';
import { SAVE_VERSION, createNewGame } from '../src/engine/newgame';
import { HIST_WARS } from '../src/data/histwars';

it('remaps the next Dacian chapter of a v13 save to the same point in the new order', () => {
  const order = HIST_WARS.find((w) => w.id === 'dacia')!.chapters.map((c) => c.id);
  expect(order).toEqual(['tapae', 'winter_raid', 'bridge', 'sarmizegetusa']);
  // the v13 order was bridge, tapae, winter_raid, sarmizegetusa: what comes next there, and where it lands now
  const want: Record<number, string> = { 0: 'tapae', 1: 'tapae', 2: 'winter_raid', 3: 'sarmizegetusa' };
  for (const old of [0, 1, 2, 3]) {
    const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 5, scenario: 'trajan' } as never);
    s.version = 13;
    s.world.wars = [{ id: 'w1', name: 'King Decebalus of Dacia', province: 'pannonia', enemyStrength: 72, startedYear: 101, progress: 0, severity: 3, hist: 'dacia', chapter: old }];
    const m = migrate(JSON.parse(JSON.stringify(s)));
    expect(m.version).toBe(SAVE_VERSION);
    expect(order[m.world.wars[0].chapter!]).toBe(want[old]);
  }
  // other wars are untouched
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 5, scenario: 'trajan' } as never);
  s.version = 13;
  s.world.wars = [{ id: 'w2', name: 'the Parthians', province: 'syria', enemyStrength: 75, startedYear: 114, progress: 0, severity: 3, hist: 'parthia2', chapter: 1 }];
  expect(migrate(JSON.parse(JSON.stringify(s))).world.wars[0].chapter).toBe(1);
});
