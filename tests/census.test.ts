import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { censusMonthly, notaRisk } from '../src/engine/census';

it('the censors review a senator once a censorship; debts and enmity raise the risk of the mark', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Antonius', background: 'nobilis', seed: 14, scenario: 'social' });
  s.pending = [];
  const pc = s.people[s.playerId]; pc.senator = true;
  const c = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId && p.senator)!;
  s.magistrates.censor = [c.id];
  c.opinion = 0;
  const base = notaRisk(s);
  s.player.debts = [{ personId: c.id, amount: 100_000, due: 9999 }, { personId: c.id, amount: 100_000, due: 9999 }];
  c.opinion = -50;
  expect(notaRisk(s)).toBeCloseTo(base + 0.14 + 0.15);
  s.month = 3; s.flags.lastCensorElection = s.year;
  censusMonthly(s);
  expect(s.pending[0]?.eventId).toBe('lustrum');
  censusMonthly(s);
  expect(s.pending.length).toBe(1);
  s.pending = [{ eventId: 'nota_given', ctx: {} }];
  resolveEvent(s, 1);
  expect(pc.senator).toBe(false);
});
