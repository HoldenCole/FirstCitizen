// R422: a king's gold in a rival's purse (engine/regisAurum.ts).
import { it, expect } from 'vitest';
import '../src/engine/game';
import type { GameState } from '../src/engine/types';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { foreignView } from '../src/engine/foreignState';
import { headOf } from '../src/engine/rivalState';
import { GOLD, GOLD_GAP, goldGift, regisAurumMonthly } from '../src/engine/regisAurum';
import { player } from '../src/engine/util';

/** A senator of 40 in Rome with one rival house whose head sits in the Senate, in the given year. */
function house(sc: string, year: number, seed = 3): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: sc } as never);
  s.year = year; s.pending = []; s.world.wars = [];
  const pc = player(s);
  pc.birthYear = s.year - 40; pc.senator = true; pc.exiled = false; pc.dignitas = 20;
  s.player.inRome = true; s.player.command = undefined; s.player.trial = undefined; s.player.money = 10_000;
  const fam = Object.values(s.families).find((f) => !f.isPlayer && headOf(s, f));
  if (!fam) throw new Error('no rival house');
  headOf(s, fam)!.senator = true;
  s.rivals = [{ famId: fam.id, plan: 'coalition', progress: 40, since: 0, memory: [], tags: [] }];
  return s;
}
/** Months until the scene comes, or -1. */
function until(s: GameState, n = 2000): number {
  for (let i = 0; i < n; i++) { s.stats.monthsPlayed++; regisAurumMonthly(s); if (s.pending.some((p) => p.eventId === 'regis_aurum')) return i; }
  return -1;
}

it('comes to a senator with a rival in the Senate in the Republic, once in six years at most', () => {
  const s = house('gracchi', -130);
  expect(until(s)).toBeGreaterThanOrEqual(0);
  const ev = s.pending[0];
  expect(EVENTS.regis_aurum.valid!(s, ev.ctx)).toBe(true);
  expect(EVENTS.regis_aurum.text(s, ev.ctx)).toMatch(/envoys/);
  const first = s.stats.monthsPlayed;
  s.pending = [];
  const k = until(s, 400);
  expect(k).toBeGreaterThanOrEqual(0);
  expect(s.stats.monthsPlayed - first).toBeGreaterThanOrEqual(GOLD_GAP);
  // no rival in the Senate, no senator, the Empire: never
  const a = house('gracchi', -130); a.rivals = [];
  expect(until(a, 600)).toBe(-1);
  const b = house('gracchi', -130); player(b).senator = false;
  expect(until(b, 600)).toBe(-1);
  const c = house('trajan', 100);
  expect(until(c, 600)).toBe(-1);
});

it('leaves Numidia to Jugurtha\'s story in its years', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const s = house('gracchi', -115, seed);
    if (until(s, 3000) < 0) continue;
    expect(s.pending[0].ctx.pid).not.toBe('numidia');
  }
});

it('each answer does what its hint says', () => {
  const s = house('gracchi', -130);
  until(s);
  const ctx = s.pending[0].ctx;
  const pid = String(ctx.pid);
  const sign = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
  // expose: success or failure, each with its stated numbers
  let wins = 0, losses = 0;
  for (let k = 0; k < 40; k++) {
    const t: GameState = structuredClone(s);
    t.rng = (s.rng + k * 7919) >>> 0;
    const y0 = foreignView(t, pid)!.you ?? 0, d0 = player(t).dignitas, p0 = t.rivals![0].progress;
    const hint = EVENTS.regis_aurum.options[0].hint!(t, ctx);
    expect(hint).toContain(`his plan ${sign(GOLD.exposePlan)} (40 → 15)`);
    EVENTS.regis_aurum.options[0].effect(t, ctx);
    const dy = (foreignView(t, pid)!.you ?? 0) - y0, dd = player(t).dignitas - d0, dp = t.rivals![0].progress - p0;
    if (dp < 0) { wins++; expect([dy, dd, dp]).toEqual([GOLD.exposeRegard, GOLD.exposeDig, GOLD.exposePlan]); }
    else { losses++; expect([dy, dd, dp]).toEqual([GOLD.failRegard, GOLD.failDig, GOLD.failPlan]); }
  }
  expect(wins).toBeGreaterThan(0);
  expect(losses).toBeGreaterThan(0);
  // take the gifts: the money and regard the hint states, and a charge at about the stated rate
  let charged = 0;
  for (let k = 0; k < 200; k++) {
    const t: GameState = structuredClone(s);
    t.rng = (s.rng + k * 104729) >>> 0;
    const g = goldGift(t, pid), m0 = t.player.money, y0 = foreignView(t, pid)!.you ?? 0;
    expect(EVENTS.regis_aurum.options[1].hint!(t, ctx)).toContain(`+${g.toLocaleString('en-US')} denarii`);
    EVENTS.regis_aurum.options[1].effect(t, ctx);
    expect(t.player.money - m0).toBe(g);
    expect((foreignView(t, pid)!.you ?? 0) - y0).toBe(Math.min(100, y0 + GOLD.takeRegard) - y0);
    if (t.player.trial) { charged++; expect(t.player.trial.charge).toBe('repetundae'); }
  }
  expect(charged / 200).toBeGreaterThan(0.15);
  expect(charged / 200).toBeLessThan(0.35);
  // a case already waiting blocks the gifts
  const busy: GameState = structuredClone(s);
  busy.player.trial = { id: 't', charge: 'vis', prosecutorId: 'x', defendantId: busy.playerId, playerRole: 'defendant', strength: 40, month: 0, year: busy.year, prepared: 0 } as never;
  expect(EVENTS.regis_aurum.options[1].blocked!(busy, ctx)).toMatch(/case/);
  // let it pass
  const t: GameState = structuredClone(s);
  expect(EVENTS.regis_aurum.options[2].hint!(t, ctx)).toContain(`${sign(GOLD.passPlan)} (40 → 50)`);
  EVENTS.regis_aurum.options[2].effect(t, ctx);
  expect(t.rivals![0].progress).toBe(50);
});
