// Round 434: the House votes Trajan as many triumphs as he wishes over peoples it cannot name (AD 116, Dio 68.29.2), a
// second nations' day inside a first life of the AD 98 start; it comes only when this game's Trajan took Ctesiphon.
import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { HEARINGS, curiaMonthly, holds } from '../src/engine/curiaGentium';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

function at116(opt: { won?: boolean; senator?: boolean } = {}): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 4, scenario: 'trajan' } as never);
  s.year = 116; s.month = 9; s.era = 'principate';
  s.world.wars = [];
  const pr = s.people[s.princepsId!];
  pr.hist = 'trajan_f'; pr.alive = true;
  const pc = player(s);
  pc.birthYear = 80; pc.birthMonth = 0; pc.senator = opt.senator ?? true; pc.exiled = false; pc.dignitas = 40;
  s.player.inRome = true; s.player.command = undefined; s.player.post = undefined; s.player.staffPost = undefined;
  if (opt.won ?? true) s.sflags.hwc_parthia2_ctesiphon = 'won';
  s.pending = []; s.log = [];
  return s;
}
const day = HEARINGS.find((h) => h.id === 'cg_parthicus')!;

it('comes to a senator in his seat in AD 116 when Trajan took Ctesiphon, and to no one otherwise', () => {
  const s = at116();
  expect(holds(s, day)).toBe(true);
  curiaMonthly(s);
  expect(s.pending.map((p) => p.eventId)).toContain('cg_parthicus');
  const t = at116({ won: false });
  expect(holds(t, day)).toBe(false);
  curiaMonthly(t);
  expect(t.pending.some((p) => p.eventId === 'cg_parthicus')).toBe(false);
  expect(t.log.some((e) => /triumphs/.test(e.text))).toBe(false);
  expect(t.flags.cg_parthicus).toBe(116);
});

it('a man outside the House hears the line, and every option runs and states its numbers', () => {
  const s = at116({ senator: false });
  curiaMonthly(s);
  expect(s.log.some((e) => /cannot pronounce them/.test(e.text))).toBe(true);
  for (let i = 0; i < EVENTS.cg_parthicus.options.length; i++) {
    const t = at116();
    const o = EVENTS.cg_parthicus.options[i];
    expect(o.hint?.(t, {})).toMatch(/\d/);
    const out = o.effect(t, {});
    expect(out).toMatch(/\d/);
    expect(out).not.toMatch(/undefined|NaN/);
  }
});
