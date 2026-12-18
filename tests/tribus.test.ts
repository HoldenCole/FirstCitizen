import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { tribusMonthly } from '../src/engine/tribules';
import { rivalInTribe, tribus, tribusPart } from '../src/engine/tribus';

it('your tribe asks favours and repays them in votes while the tribes elect', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 323, scenario: 'social' });
  s.pending = []; s.player.money = 10_000; s.year = -80; s.people[s.playerId].birthYear = -110; s.rivals = [];
  expect(tribus(s)).toMatch(/^[A-Z]/);
  expect(tribusPart(s)).toBeUndefined();
  for (let k = 0; k < 2000 && !s.pending.length; k++) tribusMonthly(s);
  expect(s.pending[0]?.eventId).toBe('tribules');
  const ctx = s.pending[0].ctx;
  EVENTS.tribules.options[0].effect(s, ctx);
  expect(s.flags.tribeFavor).toBe(5);
  expect(tribusPart(s)?.[1]).toBe(1);
  s.flags.tribeFavor = 10; expect(tribusPart(s)?.[1]).toBe(4);
  s.flags.tribeFavor = 1; expect(tribusPart(s)?.[1]).toBe(-1);
  const fam = Object.values(s.families).find((f) => f.id !== s.playerFamilyId && f.nomen !== 'Plinius')!;
  fam.nomen = 'Plinius'; s.rivals = [{ famId: fam.id } as unknown as NonNullable<typeof s.rivals>[number]];
  if (rivalInTribe(s)) { s.flags.tribeFavor = 10; expect(tribusPart(s)?.[1]).toBe(3); expect(tribusPart(s)?.[0]).toContain('split'); }
  s.year = 20; s.flags.tribeFavor = 10; expect(tribusPart(s)).toBeUndefined();
});
