import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { deditioMonthly, disgraced } from '../src/engine/deditio';

it('a beaten general who hates you can be handed over to the enemy', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 52, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.senator = true; s.player.inRome = true; s.pending = [];
  const g = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.familyId !== s.playerFamilyId && !p.hist)!;
  g.opinion = -30; g.dignitas = 200;
  s.world.wars = [{ id: 'wq', name: 'the Numantines', province: 'hispania_citerior', enemyStrength: 60, startedYear: s.year, progress: -10, severity: 2, commanderId: g.id }];
  expect(disgraced(s)).toBeUndefined(); // not beaten yet
  s.world.wars[0].progress = -50;
  for (let k = 0; k < 200 && !s.pending.length; k++) deditioMonthly(s);
  expect(s.pending[0]?.eventId).toBe('deditio');
  s.pending = []; for (let k = 0; k < 200; k++) deditioMonthly(s);
  expect(s.pending).toEqual([]); // once per war
  EVENTS.deditio.options[0].effect(s, { gid: g.id, foe: 'the Numantines' });
  expect(g.dignitas).toBe(160);
  expect(s.world.wars[0].commanderId).toBeUndefined();
});
