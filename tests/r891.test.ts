import { describe, expect, it } from 'vitest';
import { INCEPTA } from '../src/data/incepta';
import { isWard } from '../src/engine/childState';
import { EVENTS, resolveEvent } from '../src/engine/events';
import * as I from '../src/engine/incepta';
import { createNewGame } from '../src/engine/newgame';
import * as N from '../src/engine/noti';
import { BOY_MONTH, monthGives } from '../src/engine/puncta';
import type { GameState } from '../src/engine/types';
import { age, player } from '../src/engine/util';
import * as V from '../src/engine/vicus';

// Boyhood month by month (R891): ten points in each, and things of his own to get done with them
const boyOf7 = (seed: number, o = {}) => createNewGame({ praenomen: 'Marcus', nomen: 'Gavius', background: 'plebs', scenario: 'hannibal', seed, startAge: 7, ...o } as never) as GameState;
const answer = (s: GameState) => { for (let k = 0; s.pending.length && k < 60; k++) { const pe = s.pending[0], d = EVENTS[pe.eventId]; if (d && (!d.valid || d.valid(s, pe.ctx))) resolveEvent(s, Math.max(0, d.options.findIndex((o) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx)))); if (s.pending[0] === pe) s.pending.shift(); } };
const open = (s: GameState) => { answer(s); const v = V.openStreet(s)!; N.dealDays(s); I.dealWorks(s); return v; };

describe('what he is working on', () => {
  it('is written whole: five goes each, a bad end for every risk, and something worth having at the end', () => {
    expect(new Set(INCEPTA.map((x) => x.id)).size).toBe(INCEPTA.length); expect(INCEPTA.length).toBeGreaterThan(20);
    for (const x of INCEPTA) { expect(x.goes.length, x.id).toBe(5); expect(Object.keys(x.g).length, x.id).toBeGreaterThan(0); expect(x.name.length, x.id).toBeLessThan(48); for (const g of x.goes) { expect(g.p === undefined, `${x.id}: ${g.say}`).toBe(!g.bad); expect(g.say.length, g.say).toBeLessThan(46); expect(g.then.split(' ').length, g.say).toBeLessThan(44); } }
    for (let a = 7; a < 16; a++) expect(INCEPTA.filter((x) => a >= x.ages[0] && a <= x.ages[1]).length, `${a}`).toBeGreaterThan(5);
  });
  it('takes a go a month, costs points, is tried again when it goes wrong, and is his in the end', () => {
    const s = boyOf7(4), v = open(s); expect(v.work!.now.length).toBe(2); const w = v.work!.now[0], d = I.inceptumOf(w); let bad = 0;
    for (let m = 0; m < 40 && !w.over; m++) {
      answer(s); s.player.actionsLeft = 5; const at = w.at; expect(I.goAt(s, w.id)).toBe(w); expect(s.player.actionsLeft).toBe(5 - d.cost / 2); expect(w.said).not.toMatch(/[{}]|undefined/); if (w.bad) { bad++; expect(w.at).toBe(at); } else expect(w.at).toBe(at + 1);
      expect(I.goAt(s, w.id)).toBeUndefined(); if (!w.over) { expect(I.goShut(s, w)).toMatch(/enough for this month/); V.passMonth(s); }
    }
    expect(w.over).toBe(1); expect(w.f!.length).toBeGreaterThan(0); expect(v.work!.done).toContain(w.id); expect(s.sflags.inceptaTold).toContain(w.id); answer(s); V.passMonth(s); answer(s); expect(v.work!.now.some((x) => x.id === w.id)).toBe(false); expect(JSON.parse(JSON.stringify(s)).vicus.work.done).toContain(w.id);
  });
});
describe('a month of a boyhood', () => {
  it('is a month, brings ten points, and has more in it than he can do', () => {
    const s = boyOf7(12), v = open(s); expect(monthGives(s, 0)).toBe(BOY_MONTH); s.player.actionsLeft = 0; const was = s.month; V.passMonth(s); answer(s); expect((s.month - was + 12) % 12).toBe(1); expect(s.player.actionsLeft).toBe(5); expect(v.noti!.now.length + v.work!.now.length).toBeGreaterThan(2);
  });
  it('a king who is too young for the next part of the city has somebody new to fight, and is paid for a crown once', () => {
    const s = boyOf7(21), v = open(s); v.own = [1, 1, 1, 1, 1, 0]; s.player.actionsLeft = 5; V.goOut(s, 5); v.game!.over = 'won'; V.closeGame(s); expect(v.crowns).toEqual([0]); expect(V.kingOf(v)).toBe(true); expect(V.nextAt(v)).toBe(9);
    const first = v.foe.n; for (let m = 0; m < 24 && !v.rival && age(s, player(s)) < 9; m++) { answer(s); V.passMonth(s); } answer(s); expect(v.rival).toBe(1); expect(v.region).toBe(0); expect(v.foe.n).not.toBe(first); expect(V.kingOf(v)).toBe(false);
    v.own = [1, 1, 1, 1, 1, 0]; delete v.raid; delete v.gone; s.player.actionsLeft = 5; V.goOut(s, 5); v.game!.over = 'won'; V.closeGame(s); expect(V.kingOf(v)).toBe(true); expect(v.crowns).toEqual([0]);
  });
  it('a place that the others hold is taken from them first, and is his the second time', () => {
    const s = boyOf7(9), v = open(s); delete v.raid; v.own[3] = -1; s.player.actionsLeft = 5; for (const want of [0, 1]) { V.goOut(s, 3); v.game!.over = 'won'; V.closeGame(s); delete v.offer; expect(v.own[3]).toBe(want); }
  });
  it('a save from a season still opens, and goes on by the month', () => {
    const s = boyOf7(31), v = open(s); v.gone = 1; v.noti!.key = -655; delete v.work; v.off = 1; const t = JSON.parse(JSON.stringify(s)) as GameState; const w = V.openStreet(t)!; expect(w.off).toBeUndefined(); expect(N.dealDays(t)).toBe(true); expect(I.dealWorks(t)).toBe(true); expect(isWard(t)).toBe(true); expect(V.passMonth(t).months).toBe(1);
  });
});
