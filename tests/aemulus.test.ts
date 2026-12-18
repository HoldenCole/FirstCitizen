import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { resolveEvent } from '../src/engine/events';
import { aemulus, aemulusMonthly, AEMULUS_FAME } from '../src/engine/aemulus';

it('a famous man is paired with a rival of his age, who keeps pace and brings events', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 16, scenario: 'social' });
  s.pending = []; s.player.inRome = true; s.player.money = 100_000;
  const pc = s.people[s.playerId];
  pc.dignitas = AEMULUS_FAME;
  aemulusMonthly(s);
  const r = aemulus(s);
  expect(r).toBeDefined();
  expect(r!.familyId).not.toBe(s.playerFamilyId);
  for (let i = 0; i < 3000 && !s.pending.length; i++) { s.stats.monthsPlayed++; aemulusMonthly(s); }
  expect(['aemulus_glory', 'aemulus_slight', 'aemulus_offer']).toContain(s.pending[0]?.eventId);
  const before = r!.opinion;
  const id = s.pending[0].eventId;
  resolveEvent(s, id === 'aemulus_glory' ? 1 : id === 'aemulus_offer' ? 0 : 2);
  if (id === 'aemulus_slight') expect(r!.opinion).toBeLessThan(before);
  else expect(r!.opinion).toBeGreaterThan(before);
});

it('when the rival dies, Rome speaks of you alone', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 17, scenario: 'social' });
  s.people[s.playerId].dignitas = AEMULUS_FAME;
  aemulusMonthly(s);
  aemulus(s)!.alive = false;
  aemulusMonthly(s);
  expect(s.sflags.aemulus).toBeUndefined();
  expect(s.flags.aemulusGone).toBe(s.year);
});

it('the rival’s death is a scene: staying away costs a sworn friend more', async () => {
  const { resolveEvent: res } = await import('../src/engine/events');
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Julius', background: 'patrician', seed: 28, scenario: 'social' });
  s.pending = [];
  const pc = s.people[s.playerId];
  pc.dignitas = AEMULUS_FAME;
  aemulusMonthly(s);
  s.flags.aemulusSworn = 1;
  aemulus(s)!.alive = false;
  aemulusMonthly(s);
  expect(s.pending[0]?.eventId).toBe('aemulus_dies');
  const d = pc.dignitas;
  res(s, 2);
  expect(pc.dignitas).toBe(d - 6);
});
