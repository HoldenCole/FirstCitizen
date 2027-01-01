import { describe, expect, it } from 'vitest';
import { FAVOURS, MOST_UPS, NAMES, PARTING, WARM, type Role } from '../src/data/noti';
import { DIES } from '../src/data/notiDies';
import { REGIONS } from '../src/data/vicus';
import { ACTIONS } from '../src/engine/actions';
import { isWard } from '../src/engine/childState';
import { playWith } from '../src/engine/childhood';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import * as N from '../src/engine/noti';
import type { GameState } from '../src/engine/types';
import * as V from '../src/engine/vicus';

// The people of a boyhood (R887, by the month since R891): two or three things a month answered in one press, remembered, and repaid
const boyOf7 = (seed: number, o = {}) => createNewGame({ praenomen: 'Marcus', nomen: 'Gavius', background: 'plebs', scenario: 'hannibal', seed, startAge: 7, ...o } as never) as GameState;
const answer = (s: GameState) => { for (let k = 0; s.pending.length && k < 60; k++) { const pe = s.pending[0], d = EVENTS[pe.eventId]; if (d && (!d.valid || d.valid(s, pe.ctx))) resolveEvent(s, Math.max(0, d.options.findIndex((o) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx)))); else s.pending.shift(); } };
function live(s: GameState, each: (v: NonNullable<GameState['vicus']>) => void) {
  for (let k = 0; k < 130 && !s.gameOver; k++) { answer(s); if (!isWard(s)) break; const v = V.openStreet(s); if (!v) break; N.dealDays(s); each(v); V.letThem(s); V.takeIn(s, undefined); V.passMonth(s); }
}

describe('what they are up to', () => {
  it('is written whole: two or three ways each, a bad end for every risk, and a thing it can come back from', () => {
    expect(new Set(DIES.map((d) => d.id)).size).toBe(DIES.length); expect(DIES.length).toBeGreaterThan(120);
    const spots = new Set(REGIONS.flatMap((r) => r.places.map((p) => p.id as string)));
    for (const d of DIES) {
      expect(d.ways.length, d.id).toBeGreaterThan(1); expect(d.ways.length, d.id).toBeLessThan(4); expect(d.text.split(' ').length, d.id).toBeLessThan(50);
      if (d.who === 'via') expect(spots.has(d.at!), d.id).toBe(true);
      for (const w of d.ways) { expect(w.p === undefined, `${d.id}: ${w.say}`).toBe(!w.bad); expect(w.say.length, d.id).toBeLessThan(46); expect(w.then.split(' ').length, d.id).toBeLessThan(44); }
      if (d.after) { const [id, k] = d.after.split(':'), b = DIES.find((x) => x.id === id); expect(b, d.id).toBeTruthy(); if (k) expect(b!.ways.some((w) => w.k === k || w.kBad === k), d.id).toBe(true); }
    }
  });
  it('gives him one to four of them a month to the end, never one twice, with every name filled in', () => {
    for (const o of [{}, { background: 'patrician' }, { origin: { alone: true } }]) { const s = boyOf7(41, o), seen = new Set<string>(); let n = 0, few = 0, last = 0;
      live(s, (v) => { if (v.noti!.n === last) return; last = v.noti!.n; n++; if (!v.noti!.now.length) few++; expect(v.noti!.now.length).toBeLessThan(5); for (const a of v.noti!.now) { expect(seen.has(a.id)).toBe(false); seen.add(a.id); const d = N.dayOf(a.id); expect(N.fill(s, v, [d.text, ...d.ways.map((w) => w.say + w.then + (w.bad ?? ''))].join(' '))).not.toMatch(/[{}]|undefined/); if (d.who !== 'via') expect(N.nameOf(s, v, d.who)).toBeTruthy(); } const w = v.noti!.now.map((x) => x.id).join(); expect(N.dealDays(s)).toBe(false); expect(v.noti!.now.map((x) => x.id).join()).toBe(w); });
      expect(n).toBeGreaterThan(95); expect(seen.size / n).toBeGreaterThan(1.3); expect(few).toBeLessThan(16); }
  });
  it('is answered once, costs none of his actions, and is remembered', () => {
    const s = boyOf7(5); answer(s); const v = V.openStreet(s)!; N.dealDays(s); const left = s.player.actionsLeft, a = v.noti!.now[0], got = N.answerDay(s, a.id, 0);
    expect(got?.r).toBeTruthy(); expect(s.player.actionsLeft).toBe(left); expect(N.answerDay(s, a.id, 1)).toBeUndefined(); expect(a.id in v.noti!.did).toBe(true); expect(s.sflags.notiTold).toContain(a.id);
    expect(JSON.parse(JSON.stringify(s)).vicus.noti.now[0].r).toBe(got!.r);
  });
});

describe('what they think of him', () => {
  it('brings favours, which are asked for again only later and cost a little of it', () => {
    const s = boyOf7(6); answer(s); const v = V.openStreet(s)!; N.dealDays(s); const n = v.noti!;
    expect(N.askFavour(s, 'copa')).toBeUndefined(); n.bond.copa = WARM; n.bond.comes = WARM; v.band[0].hurt = 1;
    expect(N.askFavour(s, 'copa')).toBeTruthy(); expect(v.band[0].hurt).toBeUndefined(); expect(n.bond.copa).toBe(WARM - 1); n.bond.copa = 9; expect(N.askFavour(s, 'copa')).toBeUndefined();
    expect(N.askFavour(s, 'comes')).toBeUndefined(); v.gone = 1; expect(N.askFavour(s, 'comes')).toBeTruthy(); expect(v.more).toBe(1);
    for (const r of Object.keys({ ...FAVOURS, ...PARTING, ...NAMES }) as Role[]) expect(N.nameOf(s, v, r) || r === 'tutor' || r === 'puer').toBeTruthy();
  });
  it('teaches him a good deal and not everything', () => {
    const s = boyOf7(7), at = { ...s.people[s.playerId].stats }; let ups: Record<string, number> = {};
    live(s, (v) => { for (const a of [...v.noti!.now]) { const d = N.dayOf(a.id), i = d.ways.findIndex((w) => !N.wayShut(s, w)); N.answerDay(s, a.id, i); } for (const r of N.known(s, v)) N.askFavour(s, r); ups = { ...(v.noti!.ups as Record<string, number>) }; });
    expect(Object.values(at).length).toBe(5); expect(Object.values(ups).reduce((a, b) => a + b, 0)).toBeGreaterThan(5); for (const u of Object.values(ups)) expect(u).toBeLessThanOrEqual(MOST_UPS);
  });
});

it('lets a boy play with the one he is nearest to, without being asked whom', () => {
  const s = boyOf7(8); answer(s); const o = ACTIONS.find((a) => a.id === 'child_play')!.arg!.options(s).filter((x) => !x.disabled); expect(o.length).toBeGreaterThan(1);
  s.flags[`fr_${o[1].value}`] = 2; expect(playWith(s)!.value).toBe(o[1].value); expect(playWith(s)!.name).toContain('(2 of 3)');
});
