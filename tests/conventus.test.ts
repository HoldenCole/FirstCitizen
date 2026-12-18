import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { conventusMonthly, verdictTake, caseGift, CIRCUIT_COST, EXPOSED_RISK, REFUSE_OPINION } from '../src/engine/conventus';
import { provState } from '../src/engine/provstate';
import type { GameState } from '../src/engine/types';

function governing(seed: number, scenario = 'social'): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario });
  s.pending = [];
  s.player.inRome = false;
  s.player.money = 50_000;
  s.player.command = { province: 'sicilia', legions: 1, loyalty: 60, untilYear: s.year + 1, extorted: 0, months: 3, docket: 4 };
  return s;
}
function until(s: GameState, id: string): void {
  for (let k = 0; k < 3000 && !s.pending.length; k++) conventusMonthly(s);
  expect(s.pending[0]?.eventId).toBe(id);
}

it('the year\'s circuit: ridden in full it costs the governor and clears the roll; sold, it fills his purse and his record', () => {
  const s = governing(51);
  until(s, 'conventus_tour');
  const ctx = s.pending[0].ctx;
  const ps = provState(s, 'sicilia');
  const rep = ps.rep, money = s.player.money;
  EVENTS.conventus_tour.options[0].effect(s, ctx);
  expect(s.player.money).toBe(money - CIRCUIT_COST);
  expect(s.player.command!.docket).toBe(0);
  expect(ps.rep).toBeCloseTo(rep + 8);
  // once a year only
  s.pending = [];
  for (let k = 0; k < 500; k++) conventusMonthly(s);
  expect(s.pending.some((e) => e.eventId === 'conventus_tour')).toBe(false);

  const v = governing(73);
  until(v, 'conventus_tour');
  const m = v.player.money, risk = v.player.repetundaeRisk;
  EVENTS.conventus_tour.options[2].effect(v, v.pending[0].ctx);
  expect(v.player.money).toBe(m + verdictTake(v));
  expect(v.player.command!.extorted).toBe(verdictTake(v));
  expect(v.player.command!.docket).toBe(0);
  expect([risk, risk + EXPOSED_RISK]).toContain(v.player.repetundaeRisk);
});

it('a hard case: the strong pay, the weak are grateful', () => {
  const s = governing(7);
  s.flags.conventusTourYear = s.year;
  until(s, 'conventus_case');
  const ctx = s.pending[0].ctx;
  const ps = provState(s, 'sicilia');
  const rep = ps.rep;
  EVENTS.conventus_case.options[1].effect(s, ctx);
  expect(ps.rep).toBeCloseTo(rep + (ctx.kind === 'tithe' ? 7 : 6));
  const money = s.player.money, rep2 = ps.rep;
  EVENTS.conventus_case.options[0].effect(s, { ...ctx, kind: 'tithe' });
  expect(s.player.money).toBe(money + caseGift(s));
  expect(ps.rep).toBeCloseTo(rep2 - 6);
});

it('a citizen appeals to Caesar only under the emperors; refusing him costs the Princeps\' favour', () => {
  const r = governing(9);
  r.flags.conventusTourYear = r.year;
  r.flags.conventusCaseAt = r.stats.monthsPlayed;
  for (let k = 0; k < 3000; k++) conventusMonthly(r);
  expect(r.pending.length).toBe(0);

  const s = governing(11, 'trajan');
  s.flags.conventusTourYear = s.year;
  s.flags.conventusCaseAt = s.stats.monthsPlayed;
  const pr = s.people[s.princepsId!];
  expect(pr?.alive).toBe(true);
  pr.opinion = 20;
  until(s, 'conventus_appeal');
  const ctx = s.pending[0].ctx;
  expect(EVENTS.conventus_appeal.valid!(s, ctx)).toBe(true);
  EVENTS.conventus_appeal.options[1].effect(s, ctx);
  expect(pr.opinion).toBe(20 - REFUSE_OPINION);
});

it('nothing happens to a man who is not governing, and every choice states its numbers', () => {
  const s = governing(3);
  delete s.player.command;
  for (let k = 0; k < 2000; k++) conventusMonthly(s);
  expect(s.pending.length).toBe(0);

  const bare = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 1, scenario: 'social' });
  const gov = governing(5);
  for (const id of ['conventus_tour', 'conventus_case', 'conventus_appeal']) {
    for (const o of EVENTS[id].options) {
      expect(o.hint, `${id}: ${o.label}`).toBeTruthy();
      expect(o.hint!(bare, {}), `${id}: ${o.label}`).toMatch(/\d/);
      for (const kind of ['land', 'tithe', 'riot', 'christian']) expect(o.hint!(gov, { province: 'sicilia', town: 'Syracuse', kind })).toMatch(/\d/);
    }
  }
});
