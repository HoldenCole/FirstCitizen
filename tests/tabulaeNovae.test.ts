import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { tabulaeNovaeMonthly, RECALL } from '../src/engine/tabulaeNovae';

it('a bill to cancel debts in a crisis year; a creditor can call in his loans first', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Caelius', background: 'nobilis', seed: 64, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 40; pc.senator = true; s.player.inRome = true; s.pending = [];
  s.year = -48;
  for (let k = 0; k < 2000 && !s.pending.length; k++) { delete s.flags.tabulaeAt; tabulaeNovaeMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('tabulae_novae');
  const d = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId)!;
  s.player.loans = [{ personId: d.id, amount: 10000, year: s.year }];
  const m0 = s.player.money;
  EVENTS.tabulae_novae.options[2].effect(s, {});
  expect(s.player.money).toBe(m0 + 10000 * RECALL);
  expect(s.player.loans).toEqual([]);
  expect(EVENTS.tabulae_novae.options[2].blocked!(s, {})).toBeTruthy();
});
