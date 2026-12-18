import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { annalYearly, consulship } from '../src/engine/fasti';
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

it('at the turn of the year the annalist records what you did under the old consuls', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 47, scenario: 'social' });
  annalYearly(s); // first year: only the snapshot
  const n0 = s.log.length;
  s.stats.lawsPassed += 2; s.stats.battlesWon += 1; s.year += 1;
  annalYearly(s);
  const line = s.log.slice(n0).map((l) => l.text).find((t) => t.startsWith('The annals'));
  expect(line).toContain('carried 2 laws and won a battle');
  const n1 = s.log.length; s.year += 1;
  annalYearly(s);
  expect(s.log.slice(n1).some((l) => l.text.startsWith('The annals'))).toBe(false); // a quiet year leaves no line
});
