import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent, EVENTS } from '../src/engine/events';
import { lettersMonthly } from '../src/engine/letters';

it('a friend abroad writes, and his next letter remembers what you did with the last', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 17, scenario: 'social' });
  s.pending = []; s.player.money = 100_000;
  s.people[s.playerId].birthYear = s.year - 30;
  for (let i = 0; i < 500 && !s.pending.length; i++) { s.stats.monthsPlayed++; lettersMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('letter');
  const kind = String(s.pending[0].ctx.kind);
  resolveEvent(s, 1);
  expect(s.sflags.letterLast).toBeTruthy();
  s.pending = [{ eventId: 'letter', ctx: { kind: 'counsel' } }];
  const text = EVENTS.letter.text(s, { kind: 'counsel' });
  expect(text).toMatch({ tip: /grain/, gossip: /gossip/, statues: /Hermes/, counsel: /advice/ }[kind]!);
});
