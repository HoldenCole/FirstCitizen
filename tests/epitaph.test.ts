import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { cursus, epitaphMonthly, STONE } from '../src/engine/epitaph';

it('an old man chooses the words for his tomb; the boast needs a name to back it', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 46, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 66; s.player.money = 10000; s.pending = [];
  for (let k = 0; k < 3000 && !s.pending.length; k++) epitaphMonthly(s);
  expect(s.pending[0]?.eventId).toBe('epitaph');
  pc.offices = [{ office: 'consul', year: s.year - 20 }, { office: 'quaestor', year: s.year - 30 }, { office: 'praetor', year: s.year - 23 }] as typeof pc.offices;
  expect(cursus(s)).toEqual(['quaestor', 'praetor', 'consul']);
  pc.dignitas = 100; const pop = s.player.popularity;
  EVENTS.epitaph.options[1].effect(s, {});
  expect(s.player.popularity).toBeLessThan(pop);
  expect(s.player.money).toBe(10000 - STONE);
  expect(s.sflags.epitaph).toContain('best of good men');
  expect(EVENTS.epitaph.options[3].blocked!(s, {})).toBeTruthy();
});
