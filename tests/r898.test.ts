import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { GROUPS, SIDE, SIDES } from '../src/data/parerga';
import { COURSES } from '../src/data/schools';
import { CALLINGS } from '../src/data/trades';
import { ACTIONS, actionBlocked, performAction } from '../src/engine/actions';
import { callingPay } from '../src/engine/commerce';
import { trialBonus } from '../src/engine/education';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { setAlways, runMos } from '../src/engine/mos';
import { createNewGame } from '../src/engine/newgame';
import { dropSide, endOdds, ready, sideOf, sideOpen, sidesDone, SITTINGS } from '../src/engine/parergon';
import { dropPersonal } from '../src/engine/successionKeys';
import { forecast } from '../src/engine/turn';
import type { GameState } from '../src/engine/types';
import { player } from '../src/engine/util';

const game = (startAge = 26, background = 'plebs', seed = 5): GameState => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Gavius', background, scenario: 'gracchi', seed, startAge } as never) as GameState; s.pending = []; s.player.money = 20000; s.player.actionsLeft = 9; return s; };
/** Sits at it, month after month, and answers with the first choice, until the last day stands before him. */
function toEnd(s: GameState): number {
  let m = 0;
  while (!s.pending.some((e) => e.eventId === 'par_end')) {
    if (++m > 30) throw new Error('never finished');
    for (let i = 0; i < SITTINGS; i++) { s.player.actionsLeft = 9; if (actionBlocked(s, ACTIONS.find((a) => a.id === 'side_work')!)) break; performAction(s, 'side_work'); while (s.pending.length && s.pending[0].eventId !== 'par_end') resolveEvent(s, EVENTS[s.pending[0].eventId].options.findIndex((o) => !o.blocked?.(s, {}))); }
    s.stats.monthsPlayed++;
  }
  return m;
}
describe('side projects', () => {
  it('are whole: two turning points of three choices, real courses and callings, something for life', () => {
    expect(SIDES.length).toBeGreaterThanOrEqual(20);
    for (const x of SIDES) {
      const sc = x.scenes('Q. Fabius'); expect(sc.length).toBe(2); for (const t of sc) { expect(t.opts.length, x.id).toBe(3); expect(t.text.length, x.id).toBeLessThan(420); expect(EVENTS[`par_${x.id}_1`]).toBeDefined(); }
      for (const c of x.helps ?? []) expect(COURSES[c], c).toBeDefined(); for (const c of x.edge.pay?.of ?? []) expect(CALLINGS[c], c).toBeDefined(); expect(Object.keys(x.edge).length, x.id).toBeGreaterThan(0);
    }
    for (const g of Object.keys(GROUPS)) expect(SIDES.filter((x) => x.group === g).length, g).toBeGreaterThanOrEqual(4);
  });
  it('a boy of twelve has some, a grown man has most, and work for a senator names him', () => {
    const boy = game(12); expect(SIDES.filter((x) => sideOpen(boy, x)).length).toBeGreaterThanOrEqual(3);
    const s = game(30); expect(SIDES.filter((x) => sideOpen(s, x)).length).toBeGreaterThanOrEqual(12);
    performAction(s, 'side_begin', 'letters'); expect(s.people[sideOf(s)!.who!].senator).toBe(true);
  });
  it('takes some months, twice a month at most, decides twice, and leaves its mark for life', () => {
    const s = game(30), x = ACTIONS.find((a) => a.id === 'side_work')!; s.player.diplomas = ['law']; s.player.calling = { id: 'jurist', xp: 50, since: s.year } as never;
    const pay = callingPay(s), t = trialBonus(s);
    expect(performAction(s, 'side_begin', 'lawbook')).toMatch(/begun/); performAction(s, 'side_work'); performAction(s, 'side_work'); expect(actionBlocked(s, x)).toMatch(/this month/); s.stats.monthsPlayed++;
    const m = toEnd(s); expect(m).toBeGreaterThanOrEqual(3); expect(m).toBeLessThanOrEqual(9); expect(ready(sideOf(s)!)).toBe(true); expect(endOdds(s, sideOf(s)!)).toBeGreaterThan(0);
    expect(EVENTS.par_end.options[0].hint!(s, {})).toMatch(/\d+%/); expect(resolveEvent(s, 0)).toMatch(/For good: trials \+4%/);
    expect(sidesDone(s).length).toBe(1); expect(sideOpen(s, SIDE.lawbook)).toBe(false); expect(callingPay(s)).toBeGreaterThan(pay); expect(trialBonus(s)).toBeCloseTo(t + 0.04);
  });
  it('what is sold is not kept; a vineyard that is kept pays each month', () => {
    const run = (i: number) => { const s = game(30); s.player.properties.push({ id: 'z', type: 'farm', condition: 90 } as never); performAction(s, 'side_begin', 'vines'); toEnd(s); const was = s.player.money; resolveEvent(s, i); return { s, got: s.player.money - was }; };
    const kept = run(0), sold = run(1); expect(forecast(kept.s).income.find(([k]) => /side/.test(k))?.[1]).toBe(60); expect(sold.got).toBeGreaterThan(1500); expect(forecast(sold.s).income.some(([k]) => /side/.test(k))).toBe(false);
  });
  it('can be done always, given up, and dies with the man', () => {
    const s = game(30); performAction(s, 'side_begin', 'stars'); setAlways(s, 'side_work'); s.player.actionsLeft = 6; runMos(s); expect(sideOf(s)!.done).toBeGreaterThan(0);
    expect(dropSide(s)).toMatch(/give up/); expect(sideOf(s)).toBeUndefined(); performAction(s, 'side_begin', 'stars'); dropPersonal(s, s.playerId, player(s)); expect(s.player.side).toBeUndefined();
  });
});
