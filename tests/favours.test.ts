import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { performAction } from '../src/engine/actions';
import { resolveEvent } from '../src/engine/events';
import { meet } from '../src/engine/acquaintances';
import { favoursMonthly } from '../src/engine/favours';

const game = () => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 11, scenario: 'social' }); s.pending = []; s.player.inRome = true; return s; };

it('a poet who owes you pays in verses, or refuses and owes nothing', () => {
  const s = game();
  const a = meet(s, 'poet', 'whom you paid for an epigram', 4);
  const pop = s.player.popularity;
  performAction(s, 'call_favour', a.id);
  if (a.owed === 2) expect(s.player.popularity).toBeGreaterThan(pop); else expect(a.owed).toBe(0);
});

it('a friend asks something back, and refusing too often turns him', () => {
  const s = game();
  const a = meet(s, 'client', 'whose case you won', 1);
  for (let i = 0; i < 2000 && !s.pending.length; i++) { s.stats.monthsPlayed += 1; favoursMonthly(s); }
  expect(s.pending[0]?.eventId).toBe('favour_asked');
  resolveEvent(s, 1);
  expect(a.after).toMatch(/^turned/);
});
