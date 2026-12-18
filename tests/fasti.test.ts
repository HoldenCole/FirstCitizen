import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { consulship } from '../src/engine/fasti';
import { shortName } from '../src/engine/util';

it('the year is named after its consuls, and after you in your own year', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 44, scenario: 'social' });
  const ids = s.magistrates.consul ?? [];
  if (ids.length) expect(consulship(s)).toContain(shortName(s.people[ids[0]]));
  const other = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId)!;
  s.magistrates.consul = [s.playerId, other.id];
  expect(consulship(s)).toBe(`your consulship, with ${shortName(other)}`);
  s.magistrates.consul = [];
  expect(consulship(s)).toBe('');
});
