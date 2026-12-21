// R424: a king's son among the boys of Rome (engine/puerRegius.ts).
import { it, expect } from 'vitest';
import '../src/engine/game';
import type { GameState } from '../src/engine/types';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { foreignView } from '../src/engine/foreignState';
import { POWER_DEFS, powerExists, rulerIn } from '../src/data/powers';
import { PRINCES, PUER, princeNow, puerRegiusMonthly } from '../src/engine/puerRegius';
import { player } from '../src/engine/util';

/** A boy of the given age, a ward, in the given year. */
function boy(year: number, a = 10): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 5, scenario: 'gracchi' } as never);
  s.year = year; s.pending = [];
  player(s).birthYear = year - a;
  s.sflags.ward = s.playerId;
  return s;
}
const meet = (s: GameState) => { const ctx = EVENTS.child_prince.ctx!(s) as Record<string, string | number>; return ctx; };

it('every prince belongs to a court that stands in his years, and reigns under a name its list gives', () => {
  for (const p of PRINCES) {
    const d = POWER_DEFS[p.power];
    expect(d, p.id).toBeTruthy();
    for (let y = p.from; y <= p.to; y++) expect(powerExists(d, y), `${p.id} ${y}`).toBe(true);
    if (p.reigns) expect(d.rulers.some((r) => r.name === p.reigns && r.from > p.to - 1), p.id).toBe(true);
    else expect(p.dies).toBeTruthy();
  }
});

it('a ward of 8–15 meets the prince of his years once; a grown man or the wrong years never', () => {
  const s = boy(-175);
  expect(princeNow(s)?.id).toBe('demetrius_sel');
  expect(EVENTS.child_prince.weight!(s)).toBeGreaterThan(0);
  const ctx = meet(s);
  expect(ctx.id).toBe('demetrius_sel');
  expect(princeNow(s)).toBeUndefined(); // once
  expect(EVENTS.child_prince.text(s, ctx)).toContain('Demetrius, son of King Seleucus');
  expect(princeNow(boy(-100))).toBeUndefined();
  expect(princeNow(boy(-175, 30))).toBeUndefined();
  expect(princeNow(boy(-175, 6))).toBeUndefined();
  const t = boy(-175); delete t.sflags.ward;
  expect(princeNow(t)).toBeUndefined();
  expect(princeNow(boy(-35))?.id).toBe('juba');
  expect(princeNow(boy(1))?.id).toBe('agrippa');
  expect(princeNow(boy(25))?.id).toBe('thracians');
});

it('the friend he made remembers him when he reigns, once; the boys who mocked him are remembered too', () => {
  for (const [opt, d] of [[0, PUER.reignRegard], [1, -PUER.reignRegard]] as const) {
    const s = boy(-170);
    const ctx = meet(s);
    const y0 = foreignView(s, 'seleucids')!.you ?? 0;
    const hint = EVENTS.child_prince.options[opt].hint!(s, ctx);
    const first = opt === 0 ? PUER.friendRegard : PUER.mockRegard;
    const n2 = (v: number) => (v < 0 ? `−${-v}` : `${v}`);
    expect(hint).toContain(`${first < 0 ? '−' : '+'}${Math.abs(first)} (${n2(y0)} → ${n2(y0 + first)})`);
    EVENTS.child_prince.options[opt].effect(s, ctx);
    expect(foreignView(s, 'seleucids')!.you).toBe(y0 + first);
    // grown, in the years before he reigns: nothing yet
    s.year = -165; puerRegiusMonthly(s);
    expect(s.sflags.puerRegius).toBeTruthy();
    const reign = rulerIn(POWER_DEFS.seleucids, -161)!;
    expect(reign.name).toBe('Demetrius I');
    s.year = -161;
    const n = s.log.length;
    puerRegiusMonthly(s);
    expect(foreignView(s, 'seleucids')!.you).toBe(y0 + first + d);
    expect(s.log.slice(n).some((l) => /Demetrius, whom you (befriended|mocked) as a boy/.test(l.text))).toBe(true);
    puerRegiusMonthly(s);
    expect(s.log.length).toBe(n + 1);
    expect(s.sflags.puerRegius).toBeUndefined();
  }
});

it('Philip\'s son\'s end is told to the friend he made, and to no one else; an heir does not inherit the memory', () => {
  const s = boy(-194);
  const ctx = meet(s);
  expect(ctx.id).toBe('demetrius_mac');
  EVENTS.child_prince.options[0].effect(s, ctx);
  s.year = -180;
  const n = s.log.length;
  puerRegiusMonthly(s);
  expect(s.log.slice(n).some((l) => /Demetrius, King Philip's younger son/.test(l.text))).toBe(true);
  const m = boy(-194);
  EVENTS.child_prince.options[1].effect(m, meet(m));
  m.year = -180;
  const k = m.log.length;
  puerRegiusMonthly(m);
  expect(m.log.length).toBe(k);
  const h = boy(-170);
  EVENTS.child_prince.options[0].effect(h, meet(h));
  h.player.generation++;
  h.year = -161;
  const y = foreignView(h, 'seleucids')!.you;
  puerRegiusMonthly(h);
  expect(foreignView(h, 'seleucids')!.you).toBe(y);
  expect(h.sflags.puerRegius).toBeUndefined();
});
