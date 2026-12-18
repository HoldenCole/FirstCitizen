import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { foeName } from '../src/engine/foeName';
import { privateSaluteOver } from '../src/engine/military';

it('a war is named mid-sentence as a sentence names it', () => {
  expect(foeName('Rebel slaves')).toBe('the rebel slaves');
  expect(foeName('Hannibal of Carthage')).toBe('Hannibal of Carthage');
  expect(foeName('the Cimbri')).toBe('the Cimbri');
});

it('after AD 22 no general but the emperor is hailed Imperator', () => {
  const t = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 26, scenario: 'trajan' });
  expect(t.era).toBe('principate');
  expect(t.princepsId).not.toBe(t.playerId);
  expect(privateSaluteOver(t)).toBe(true);
  t.princepsId = t.playerId;
  expect(privateSaluteOver(t)).toBe(false);
  const r = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 26, scenario: 'gracchi' });
  expect(privateSaluteOver(r)).toBe(false);
});

it('a legate goes forward with maniples before Marius, cohorts after him, regiments in the late empire', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 26, scenario: 'gracchi' });
  const hold = EVENTS.legate_trapped.options[2];
  const label = (y: number) => { s.year = y; return hold.labelFn ? hold.labelFn(s, {}) : hold.label; };
  expect(label(-150)).toContain('two maniples');
  expect(label(-50)).toContain('two cohorts');
  expect(label(320)).toContain('two regiments');
  const send = EVENTS.legate_trapped.options.find((o) => o.label.startsWith('Send the reserve'))!;
  s.year = -150;
  expect(send.labelFn!(s, {})).toBe('Send the reserve maniples.');
});
