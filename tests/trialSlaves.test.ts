import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { scheduleTrial } from '../src/engine/courts';
import { MANUMIT } from '../src/engine/courtsEve';

it('freeing your slaves before trial costs money and buys an edge', () => {
  const s = createNewGame({ praenomen: 'Titus', nomen: 'Annius', background: 'novus', seed: 30, scenario: 'social' });
  const foe = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  scheduleTrial(s, { charge: 'vis', prosecutorId: foe.id, defendantId: s.playerId, playerRole: 'defendant', strength: 60 });
  s.player.money = 10000;
  const ev = EVENTS.trial_slaves;
  expect(ev.valid?.(s, {})).toBe(true);
  ev.options[0].effect(s, {});
  expect(s.player.money).toBe(10000 - MANUMIT);
  expect(s.player.trial!.edge).toBeCloseTo(0.04);
});
