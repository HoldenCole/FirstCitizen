import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { famaMonthly, nextName } from '../src/engine/fama';

it('Rome names you for what you did; a bad name can be fought', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 347, scenario: 'social' });
  s.pending = []; s.player.money = 50_000;
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 35; pc.traits = pc.traits.filter((t) => t !== 'greedy' && t !== 'brave');
  s.stats.battlesWon = 0; s.stats.trialsWon = 0; s.player.repetundaeRisk = 40; s.player.bribeRisk = 5;
  expect(nextName(s)?.trait).toBe('greedy');
  for (let k = 0; k < 3000 && !s.pending.length; k++) famaMonthly(s);
  const ev = s.pending[0];
  expect(ev?.eventId).toBe('fama_name');
  expect(EVENTS.fama_name.options[1].blocked!(s, ev.ctx)).toBeNull();
  EVENTS.fama_name.options[1].effect(s, ev.ctx);
  expect(s.player.money).toBe(46_000);
  expect(pc.traits).not.toContain('greedy');
  expect(nextName(s)?.trait).not.toBe('greedy');
  s.stats.battlesWon = 5;
  EVENTS.fama_name.options[0].effect(s, { trait: 'brave' });
  expect(pc.traits).toContain('brave');
});
