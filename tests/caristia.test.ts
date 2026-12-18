import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { caristiaMonthly, estranged } from '../src/engine/caristia';

it('the Caristia comes in February only when a kinsman is estranged', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 53, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 35; s.month = 1; s.pending = [];
  for (const p of Object.values(s.people)) if (p.familyId === s.playerFamilyId) p.opinion = 20;
  caristiaMonthly(s); expect(s.pending).toEqual([]);
  const k = Object.values(s.people).find((p) => p.alive && p.familyId === s.playerFamilyId && p.id !== s.playerId && s.year - p.birthYear >= 16)!;
  k.opinion = -30;
  expect(estranged(s)?.id).toBe(k.id);
  caristiaMonthly(s); expect(s.pending[0]?.eventId).toBe('caristia');
  s.player.money = 1000;
  EVENTS.caristia.options[0].effect(s, { kid: k.id });
  expect(k.opinion).toBeGreaterThan(-30);
  expect(s.player.money).toBe(500);
});
