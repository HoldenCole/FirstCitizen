import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { GAP_NEW, GAP_SAME, OPENINGS, caristiaMonthly, estranged } from '../src/engine/caristia';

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

it('the same quarrel comes back to the feast only after six years, and never opens the same way twice running', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Claudius', background: 'nobilis', seed: 53, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - 35; s.month = 1; s.pending = []; s.player.inRome = true;
  for (const p of Object.values(s.people)) if (p.familyId === s.playerFamilyId) p.opinion = 20;
  const kin = Object.values(s.people).filter((p) => p.alive && p.familyId === s.playerFamilyId && p.id !== s.playerId && s.year - p.birthYear >= 16);
  expect(kin.length).toBeGreaterThan(0);
  const k = kin[0];
  k.opinion = -40;
  caristiaMonthly(s);
  const first = s.pending[0];
  expect(first?.eventId).toBe('caristia');
  const text = EVENTS.caristia.text(s, first.ctx);
  expect(EVENTS.caristia.text(s, first.ctx)).toBe(text); // no dice in the text
  // the dinner goes wrong
  for (let i = 0; i < 200 && s.flags.caristiaEnd !== -1; i++) { s.rng = 77 + i * 131; k.opinion = -40; EVENTS.caristia.options[1].effect(s, first.ctx); }
  expect(s.flags.caristiaEnd).toBe(-1);
  k.opinion = -40;
  s.pending = [];
  const year0 = s.year;
  for (let y = 1; y < GAP_SAME; y++) { s.year = year0 + y; caristiaMonthly(s); expect(s.pending).toEqual([]); }
  s.year = year0 + GAP_SAME;
  caristiaMonthly(s);
  const again = s.pending[0];
  expect(again?.eventId).toBe('caristia');
  expect(again.ctx.op).not.toBe(first.ctx.op);
  expect(EVENTS.caristia.text(s, again.ctx)).toMatch(/shouting across the table/);
  expect(EVENTS.caristia.text(s, again.ctx)).toContain(`${GAP_SAME} years ago`);
  // a different kinsman's quarrel may come after three years
  if (kin.length > 1) {
    s.pending = []; k.opinion = 20; kin[1].opinion = -40;
    s.year = year0 + GAP_SAME + GAP_NEW;
    caristiaMonthly(s);
    expect(s.pending[0]?.ctx.kid).toBe(kin[1].id);
  }
  for (const o of OPENINGS) expect(typeof o.text).toBe('function');
});
