import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { praevaricatioMonthly, purse, THROW } from '../src/engine/praevaricatio';

it('the defence offers a prosecutor money to lose; taking it costs the case', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 49, scenario: 'social' });
  const foe = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.familyId !== s.playerFamilyId)!;
  let m = s.month + 2; let y = s.year; if (m > 11) { m -= 12; y += 1; }
  s.player.trial = { id: 'tx', charge: 'repetundae', prosecutorId: s.playerId, defendantId: foe.id, month: m, year: y, playerRole: 'prosecutor', strength: 60, prepared: 0 } as typeof s.player.trial;
  s.pending = [];
  for (let k = 0; k < 200 && !s.pending.length; k++) praevaricatioMonthly(s);
  expect(s.pending[0]?.eventId).toBe('praevaricatio');
  s.pending = []; praevaricatioMonthly(s); expect(s.pending).toEqual([]); // once a trial
  const m0 = s.player.money;
  EVENTS.praevaricatio.options[2].effect(s, {});
  expect(s.player.money).toBe(m0 + purse(s));
  expect(s.player.trial!.edge).toBeCloseTo(-THROW);
});
