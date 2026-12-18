import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { dynastMonthly } from '../src/engine/dynast';
import { dynastPart, ledger, myDynast } from '../src/engine/dynastState';

it('the great man offers friendship, calls in favours, and canvasses by the ledger', () => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 326, scenario: 'social' });
  s.pending = []; s.player.money = 50_000;
  const g = Object.values(s.people).find((p) => p.alive && p.hist && p.familyId !== s.playerFamilyId)!;
  g.hist = 'caesar'; s.year = -55; s.people[s.playerId].birthYear = -90;
  for (let k = 0; k < 3000 && !s.pending.length; k++) dynastMonthly(s);
  expect(s.pending[0]?.eventId).toBe('dynast_offer');
  const offered = String(s.pending[0].ctx.pid);
  EVENTS.dynast_offer.options[0].effect(s, s.pending[0].ctx); s.pending = [];
  expect(myDynast(s)?.id).toBe(offered);
  expect(g.hist).toBe('caesar');
  expect(dynastPart(s)?.[1]).toBe(2);
  EVENTS.dynast_call.options[0].effect(s, { key: 'loan' });
  EVENTS.dynast_call.options[0].effect(s, { key: 'law' });
  expect(ledger(s)).toBe(2);
  expect(dynastPart(s)?.[1]).toBe(4);
  for (let i = 0; i < 3; i++) EVENTS.dynast_call.options[1].effect(s, { key: 'law' });
  expect(dynastPart(s)?.[1]).toBe(-2);
  EVENTS.dynast_call.options[2].effect(s, { key: 'law' });
  expect(myDynast(s)).toBeUndefined();
});

it('the civil war settles the account with your great man', async () => {
  const { dynastCivilWar } = await import('../src/engine/dynastState');
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 333, scenario: 'social' });
  const g = Object.values(s.people).find((p) => p.alive && p.familyId !== s.playerFamilyId)!;
  g.exiled = false; s.sflags.dynastOf = g.id; s.flags.dynastLedger = 0; s.sflags.cwRebel = g.id;
  dynastCivilWar(s, 'rebel');
  expect(ledger(s)).toBe(2);
  dynastCivilWar(s, 'loyalist');
  expect(myDynast(s)).toBeUndefined();
});

it('the great man keeps the heir at half the account', async () => {
  const { inheritDynast } = await import('../src/engine/dynastState');
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 335, scenario: 'social' });
  const g = Object.values(s.people).find((p) => p.alive && p.familyId !== s.playerFamilyId)!;
  g.exiled = false; s.sflags.dynastOf = g.id; s.flags.dynastLedger = 5;
  expect(inheritDynast(s)).toContain('half');
  expect(ledger(s)).toBe(2);
});

it('a rival house with its own great man canvasses against you, unless you share him', async () => {
  const { rivalDynastPart } = await import('../src/engine/dynastState');
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 336, scenario: 'social' });
  const g = Object.values(s.people).find((p) => p.alive && p.familyId !== s.playerFamilyId)!;
  const fam = Object.values(s.families).find((f) => f.id !== s.playerFamilyId)!;
  g.exiled = false; s.sflags.rivalDynastOf = g.id; s.sflags.rivalDynastFam = fam.id; s.era = 'republic';
  expect(rivalDynastPart(s)?.[1]).toBe(-2);
  s.sflags.dynastOf = g.id;
  expect(rivalDynastPart(s)).toBeUndefined();
});
