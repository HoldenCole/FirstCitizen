import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { eligibility } from '../src/engine/elections';
import { triumphMonthly } from '../src/engine/triumph';

it('waiting for a triumph bars canvassing; a vetoed triumph can wait for January; the day settles the king', () => {
  const s = createNewGame({ praenomen: 'Lucius', nomen: 'Aemilius', background: 'patrician', seed: 41, scenario: 'social' });
  s.pending = [{ eventId: 'triumph_request', ctx: {} }]; s.player.money = 100_000;
  resolveEvent(s, 0);
  expect(s.flags.triumphPetition).toBe(1);
  expect(eligibility(s, s.people[s.playerId], 'quaestor').reasons.some((r) => r.includes('sacred boundary'))).toBe(true);
  // a tribune vetoes; we wait out his year
  const t = Object.values(s.people).find((p) => p.alive && p.familyId !== s.playerFamilyId)!;
  s.pending = [{ eventId: 'triumph_veto', ctx: { tid: t.id } }];
  const wait = EVENTS.triumph_veto.options.findIndex((o) => o.label.startsWith('Wait'));
  resolveEvent(s, wait);
  expect(s.flags.triumphDelayed).toBe(s.year);
  s.year += 1; s.month = 0; s.pending = [];
  triumphMonthly(s);
  expect(s.pending[0]?.eventId).toBe('triumph');
  const before = s.player.triumphs;
  resolveEvent(s, 1); // spare the king
  expect(s.player.triumphs).toBe(before + 1);
  expect(EVENTS.triumph.text(s, { verse: 0 })).toContain('bald adulterer');
});
