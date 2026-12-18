import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { wifeMonthly, wifeOf } from '../src/engine/wife';

function married() {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 12, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.player.money = 100_000;
  const pc = s.people[s.playerId];
  pc.dignitas = 80;
  let w = pc.spouseId ? s.people[pc.spouseId] : undefined;
  if (!w) { w = Object.values(s.people).find((p) => p.alive && p.gender === 'f' && !p.spouseId && p.familyId !== s.playerFamilyId)!; pc.spouseId = w.id; w.spouseId = pc.id; }
  return s;
}

it('a wife brings events of her own, and Caesar\'s answer ends the marriage', () => {
  const s = married();
  for (let i = 0; i < 3000 && !s.pending.length; i++) { s.stats.monthsPlayed++; wifeMonthly(s); }
  expect(['wife_rumour', 'wife_counsel', 'wife_quarrel']).toContain(s.pending[0]?.eventId);
  s.pending = [{ eventId: 'wife_rumour', ctx: { wid: wifeOf(s)!.id, lover: 'Publius Clodius' } }];
  const dig = s.people[s.playerId].dignitas;
  resolveEvent(s, 1);
  expect(wifeOf(s)).toBeUndefined();
  expect(s.people[s.playerId].dignitas).toBe(dig + 3);
});
