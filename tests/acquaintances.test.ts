import { it, expect } from 'vitest';
import '../src/engine/game';
import { resolveEvent } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { acquaintanceLines, acquaintancesMonthly } from '../src/engine/acquaintances';
import { absMonth } from '../src/engine/courts';
import { EVENTS } from '../src/engine/events';
import type { GameState } from '../src/engine/types';

function man(seed = 5): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' });
  s.people[s.playerId].birthYear = s.year - 32;
  s.pending = [];
  s.player.inRome = true;
  s.player.money = 50000;
  return s;
}

it('a client whose case you won is met, remembered, and comes back when due', () => {
  const s = man();
  s.flags.casesWon = 3;
  for (let i = 0; i < 200 && !s.pending.length; i++) acquaintancesMonthly(s);
  expect(s.pending[0]?.eventId).toMatch(/^acq_meet_/);
  // force the client meeting so the test is about the return
  s.pending = [{ eventId: 'acq_meet_client', ctx: { name: 'Lucius Sextius', trade: 'fuller' } }];
  const clients = s.player.clients;
  resolveEvent(s, 0);
  expect(s.player.clients).toBe(clients + 1);
  expect(s.player.acquaintances?.length).toBe(1);
  expect(acquaintanceLines(s)[0]).toContain('Lucius Sextius');
  // he comes back when due
  s.player.acquaintances![0].due = absMonth(s);
  s.pending = [];
  acquaintancesMonthly(s);
  expect(s.pending[0]?.eventId).toBe('acq_back_client');
  resolveEvent(s, 0);
  expect(s.player.acquaintances![0].after).toBeTruthy();
  expect(acquaintanceLines(s)[0]).toContain(':');
  // and does not come back twice
  acquaintancesMonthly(s);
  expect(s.pending.find((p) => p.eventId.startsWith('acq_back_'))).toBeUndefined();
});

it('nobody new is met abroad, and none come back while you are away', () => {
  const s = man();
  s.flags.casesWon = 3;
  s.player.inRome = false;
  for (let i = 0; i < 200; i++) acquaintancesMonthly(s);
  expect(s.pending.length).toBe(0);
});

it('every meeting and every return resolves with every option', () => {
  for (const kind of ['client', 'poet', 'centurion', 'informer']) {
    for (let opt = 0; opt < EVENTS[`acq_meet_${kind}`].options.length; opt++) {
      for (const backOpt of [0, 1]) {
        const s = man();
        s.pending = [{ eventId: `acq_meet_${kind}`, ctx: { name: 'Marcus Vettius', trade: 'dyer' } }];
        expect(typeof resolveEvent(s, opt)).not.toBe('undefined');
        const a = s.player.acquaintances![0];
        a.due = absMonth(s);
        acquaintancesMonthly(s);
        expect(s.pending[0].eventId).toBe(`acq_back_${kind}`);
        // a man you sent away comes back with other answers than one you helped (R542b): those open to him, in turn
        const back = s.pending[0];
        const open = EVENTS[back.eventId].options.flatMap((o, i) => (o.hidden?.(s, back.ctx) ? [] : [i]));
        resolveEvent(s, open[Math.min(backOpt, open.length - 1)]);
        expect(a.after).toBeTruthy();
        expect(s.pending.length).toBe(0);
      }
    }
  }
});
