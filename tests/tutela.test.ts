import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { tutelaMonthly, skimSum } from '../src/engine/tutela';

it("a dead friend's son becomes your ward; skimming shows at his coming of age", () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 310, scenario: 'social' });
  s.pending = []; s.people[s.playerId].birthYear = s.year - 45; s.player.money = 50_000;
  const boy = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.familyId !== s.playerFamilyId && p.id !== s.playerId)!;
  boy.birthYear = s.year - 8;
  EVENTS.tutela_named.options[0].effect(s, { boy: boy.id, dead: boy.id });
  expect(s.sflags.tutelaOf).toBe(boy.id);
  const n = skimSum(s); const m = s.player.money;
  EVENTS.tutela_year.options[1].effect(s, {});
  expect(s.player.money).toBe(m + n);
  expect(s.flags.tutelaSkim).toBe(n);
  boy.birthYear = s.year - 17; s.pending = [];
  tutelaMonthly(s); expect(s.pending[0]?.eventId).toBe('tutela_account');
  EVENTS.tutela_account.options[0].effect(s, {});
  expect(s.sflags.tutelaOf).toBeUndefined();
});
