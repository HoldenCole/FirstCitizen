import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { comradeMid } from '../src/engine/soldierState';
import { ACTIONS, masteredBlock } from '../src/engine/actions';
import { player } from '../src/engine/util';

it('a comrade called by his nickname closes the aside mid-sentence', () => {
  expect(comradeMid('Gaius, called the Mule')).toBe('Gaius, called the Mule,');
  expect(comradeMid('Gaius')).toBe('Gaius');
});

it('a master of arms is not offered training that can teach him nothing', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'novus', seed: 4 });
  const pc = player(s);
  pc.stats.martial = 3;
  expect(masteredBlock(s, 'martial')).toBeNull();
  pc.stats.martial = 18;
  const why = masteredBlock(s, 'martial'); // the odds of growth now sit at their floor
  expect(why).toContain('master');
  expect(ACTIONS.find((a) => a.id === 'train_arms')!.blocked!(s)).toBe(why);
});
