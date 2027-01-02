import { describe, expect, it } from 'vitest';
import { CASES } from '../src/data/negotia';
import { STREET } from '../src/data/plebs';
import { ACTIONS, actionBlocked, actionShown, performAction } from '../src/engine/actions';
import { cellaWays } from '../src/engine/cella';
import { escapeOdds } from '../src/engine/captivitas';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { tellWays, wordOf } from '../src/engine/institor';
import { allMen } from '../src/engine/institorState';
import { BETWEEN } from '../src/engine/negotia';
import { createNewGame } from '../src/engine/newgame';
import { ASKS, askWays, dayWays, daysNow, plain, streetName } from '../src/engine/plebs';
import { endMonth } from '../src/engine/turn';
import type { GameState } from '../src/engine/types';
import { player } from '../src/engine/util';

// What the played lives showed (R893): a freedman who never wrote, a plain man with nothing of his own to do, a calling with no
// cases, and a prisoner with no days
const game = (o = {}) => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Gavius', background: 'plebs', scenario: 'gracchi', seed: 3, startAge: 24, ...o } as never) as GameState; s.pending = []; return s; };
const clean = (t: string) => { expect(t).not.toMatch(/undefined|NaN|[{}]|\.\.|  /); return t; };
const ready = (s: GameState) => { s.player.actionsLeft = 9; s.pending = []; return s; };
const act = (s: GameState, id: string, arg?: string) => clean(performAction(ready(s), id, arg));
const answer = (s: GameState, seen: string[] = []) => { for (let k = 0; s.pending.length && k < 60; k++) { const pe = s.pending[0], d = EVENTS[pe.eventId]; seen.push(pe.eventId); const i = d ? d.options.findIndex((o) => !o.hidden?.(s, pe.ctx ?? {}) && !o.blocked?.(s, pe.ctx ?? {})) : -1; if (i >= 0) resolveEvent(s, i); if (s.pending[0] === pe) s.pending.shift(); } return seen; };

describe('a freedman sent abroad', () => {
  it('writes within three months, is never silent for much more than a year, and his first money is a scene', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = game({ seed, startAge: 30 }); s.player.money = 60_000;
      act(s, 'institor_send', 'rhodes');
      let first = 0, longest = 0, money = 0;
      for (let m = 1; m <= 60 && allMen(s).length && !s.gameOver; m++) {
        s.player.money = Math.max(s.player.money, 20_000); endMonth(s);
        const seen = answer(s);
        if (!first && seen.some((x) => x === 'inst_letter')) first = m;
        if (seen.includes('inst_rationes')) money++;
        const a = allMen(s)[0]; if (a && !a.held) longest = Math.max(longest, wordOf(s, a).quiet);
      }
      expect(first).toBeGreaterThan(0); expect(first).toBeLessThanOrEqual(3);
      expect(longest).toBeLessThanOrEqual(15); expect(money).toBe(1);
    }
  });
  it('can be written to, sent more, told to keep the profit, and called home', () => {
    const s = game({ startAge: 30 }); s.player.money = 200_000;
    act(s, 'institor_send', 'rhodes');
    const m = () => allMen(s)[0], was = m().regard;
    expect(act(s, 'institor_tell', '1:write')).toMatch(/his answer/); expect(m().regard).toBe(was + 4); expect(s.pending).toEqual([]);
    expect(tellWays(s, m()).find((w) => w.id === '1:write')!.why).toMatch(/on its way/);
    const stake = m().stake, good = wordOf(s, m()).good; act(s, 'institor_tell', '1:more'); expect(m().stake).toBeGreaterThan(stake); expect(wordOf(s, m()).good).toBeGreaterThan(good);
    act(s, 'institor_tell', '1:keep'); expect(wordOf(s, m()).keep).toBe(true); act(s, 'institor_tell', '1:keep'); expect(wordOf(s, m()).keep).toBe(false);
    const purse = s.player.money, big = m().stake; act(s, 'institor_tell', '1:home'); expect(s.player.money).toBe(purse + Math.round(big * 0.8)); expect(allMen(s)).toEqual([]);
  });
});

describe('a plain man', () => {
  const poor = (seed = 3) => { const s = game({ seed }); s.player.money = 200; s.player.properties = []; delete s.player.calling; player(s).dignitas = 5; return s; };
  it('has three days\' work each month, not those of the month before, and better pay for a better name', () => {
    const s = poor(); expect(plain(s)).toBe(true);
    const a = daysNow(s).map((d) => d.id); expect(a).toHaveLength(3);
    for (const id of a) act(s, 'plebs_day', id);
    expect(streetName(s)).toBeGreaterThan(0); expect(actionBlocked(ready(s), ACTIONS.find((x) => x.id === 'plebs_day')!)).toMatch(/all the work/);
    s.month = (s.month + 1) % 12; if (!s.month) s.year++;
    expect(daysNow(s).some((d) => a.includes(d.id))).toBe(false); expect(dayWays(s).every((w) => !w.why)).toBe(true);
  });
  it('can ask more of his street the better it knows him, and asking takes nothing', () => {
    const s = poor(); expect(askWays(s).every((w) => w.why)).toBe(true); expect(askWays(s)).toHaveLength(2);
    for (const a of ASKS) { const t = poor(); t.flags.plb_name = 100; act(t, 'plebs_ask', a.id); expect(streetName(t)).toBeGreaterThanOrEqual(100); }
    const t = poor(); t.flags.plb_name = 100; act(t, 'plebs_ask', 'shop'); expect(t.player.properties).toHaveLength(1); expect(askWays(t).some((w) => w.id === 'shop')).toBe(false);
  });
  it('is not a knight, a soldier or a rich man', () => { const s = poor(); s.player.money = 50_000; expect(plain(s)).toBe(false); s.player.money = 10; s.flags.equestrian = 1; expect(plain(s)).toBe(false); });
  it('has things happen on his stairs, and not all of them in one life', () => {
    const lives = [1, 2, 3].map((seed) => { const s = poor(seed), seen: string[] = []; for (let m = 0; m < 72 && !s.gameOver; m++) { s.player.money = 200; s.player.properties = []; player(s).dignitas = 5; player(s).health = 80; endMonth(s); answer(s, seen); } return [...new Set(seen.filter((x) => x.startsWith('plb_')))]; });
    for (const l of lives) { expect(l.length).toBeGreaterThanOrEqual(4); expect(l.length).toBeLessThan(STREET.length); }
    expect(lives[0].join()).not.toBe(lives[1].join());
  });
});

describe('a calling', () => {
  it('has five cases each, and a month given to it brings one, never two months running', () => {
    for (const [id, list] of Object.entries(CASES)) {
      expect(list.length).toBeGreaterThanOrEqual(5);
      const s = game(); s.player.calling = { id, xp: 20, since: s.year } as never; const got: string[] = [];
      for (let m = 0; m < 14; m++) { ready(s); performAction(s, 'practise_calling'); const e = s.pending.find((p) => p.eventId.startsWith('neg_')); if (e) { got.push(e.eventId); expect(m % BETWEEN).toBe(0); } s.month++; if (s.month > 11) { s.month = 0; s.year++; } }
      if (got.length) expect(new Set(got).size).toBe(Math.min(list.length, Math.ceil(14 / BETWEEN)));
    }
  });
});

describe('a prisoner', () => {
  const held = () => { const s = game(); s.sflags.capt = 'gaul'; s.sflags.captId = s.playerId; s.sflags.captWho = 'the Gauls'; s.sflags.captAt = 'a hill-fort'; s.flags.captPrice = 4000; s.player.inRome = false; return s; };
  it('has days of his own, and what he makes ready helps him out', () => {
    const s = held(), a = ACTIONS.find((x) => x.id === 'capt_day')!;
    expect(actionShown(s, a)).toBe(true); expect(actionBlocked(ready(s), a)).toBeNull();
    const before = escapeOdds(s); expect(cellaWays(s).find((w) => w.id === 'go')!.why).toMatch(/not ready/);
    for (let m = 0; m < 12 && (s.flags.captEdge ?? 0) < 10; m++) { for (const w of cellaWays(s)) if (!w.why && w.id !== 'go') act(s, 'capt_day', w.id); s.month++; if (s.month > 11) { s.month = 0; s.year++; } }
    expect(escapeOdds(s)).toBeGreaterThan(before); expect(s.flags.captPrice).toBeLessThan(4000);
    expect(cellaWays(s).find((w) => w.id === 'go')!.why).toBeUndefined(); act(s, 'capt_day', 'go'); expect(s.flags.captEdge).toBeUndefined();
  });
  it('can do nothing else', () => { const s = held(); expect(ACTIONS.filter((a) => a.id !== 'capt_day' && actionShown(s, a) && !actionBlocked(ready(s), a))).toEqual([]); });
});
