import { describe, expect, it } from 'vitest';
import { EXILE_DAYS, EXILE_SCENES } from '../src/data/exul';
import { ACTIONS, actionBlocked, actionShown, performAction } from '../src/engine/actions';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { EXILE_ASKS, exileAsks, exileDays, exileWays, exul, fama, yearOdds } from '../src/engine/exul';
import { exileTerm, settleExile } from '../src/engine/exsiliumState';
import { createNewGame } from '../src/engine/newgame';
import { endMonth } from '../src/engine/turn';
import type { GameState } from '../src/engine/types';
import { player } from '../src/engine/util';

// An exile's days (R894): the played lives had shown four things to do, for years together
const clean = (t: string) => { expect(t).not.toMatch(/undefined|NaN|[{}]|\.\.|  /); return t; };
const away = (at: string, seed = 3, o = {}) => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Gavius', background: 'nobilis', scenario: 'gracchi', seed, startAge: 35, ...o } as never) as GameState; s.pending = []; player(s).exiled = true; player(s).exiledUntil = s.year + 6; s.flags.exileUntil = s.year + 6; s.player.inRome = false; settleExile(s, at); return s; };
const ready = (s: GameState) => { s.player.actionsLeft = 9; s.pending = []; return s; };
const act = (s: GameState, id: string, arg?: string) => clean(performAction(ready(s), id, arg));

describe('an exile', () => {
  it('has five things to do each month, each once, and others on an island than in a town', () => {
    const t = away('town:Aquileia'), i = away('pandateria');
    for (const s of [t, i]) {
      expect(exul(s)).toBe(true); const a = ACTIONS.find((x) => x.id === 'exul_day')!; expect(actionShown(s, a)).toBe(true); expect(actionBlocked(ready(s), a)).toBeNull();
      s.player.money = 5000; const list = exileDays(s); expect(list.length).toBe(5); for (const d of list) act(s, 'exul_day', d.id); expect(actionBlocked(ready(s), a)).toMatch(/all that there is/); expect(fama(s)).toBeGreaterThanOrEqual(0);
    }
    expect(exileDays(t).every((d) => d.where !== 'island')).toBe(true); expect(exileDays(i).every((d) => d.where !== 'town')).toBe(true);
    i.player.money = 0; i.flags = { ...i.flags }; for (const d of EXILE_DAYS) delete i.flags[`exd_d_${d.id}`]; expect(exileWays(i).filter((w) => w.why).every((w) => /money/.test(w.why!))).toBe(true);
  });
  it('may ask more the more Rome speaks of him, and asking takes nothing from it', () => {
    const s = away('town:Aquileia'); expect(exileAsks(s).every((w) => /It wants/.test(w.why ?? ''))).toBe(true); const low = yearOdds(s);
    s.flags.exd_fama = 80; expect(yearOdds(s)).toBeGreaterThan(low); expect(exileAsks(s).every((w) => !w.why)).toBe(true);
    for (const a of EXILE_ASKS) { act(s, 'exul_ask', a.id); expect(fama(s)).toBe(80); } expect(exileAsks(s).every((w) => /Not for another/.test(w.why ?? ''))).toBe(true);
    let off = 0; for (const seed of [1, 2, 3, 4, 5, 6]) { const t = away('town:Aquileia', seed); t.flags.exd_fama = 90; const was = exileTerm(t)!; act(t, 'exul_ask', 'year'); if (exileTerm(t)! < was) off++; } expect(off).toBeGreaterThan(0);
  });
  it('has scenes of his own, not all of them, and every answer is a clean one', () => {
    for (const w of EXILE_SCENES) for (const [k] of w.opts.entries()) for (const seed of [1, 2, 3]) { const s = away(w.where === 'island' ? 'pandateria' : 'town:Aquileia', seed); s.player.money = 900; s.pending = [{ eventId: `exd_${w.id}`, ctx: {} }]; expect(EVENTS[`exd_${w.id}`].valid!(s, {})).toBe(true); clean(EVENTS[`exd_${w.id}`].text(s, {})); clean(resolveEvent(s, k)); }
    const s = away('town:Aquileia', 4), seen: string[] = [];
    for (let m = 0; m < 50 && player(s).exiled && !s.gameOver; m++) { player(s).health = 90; endMonth(s); for (let k = 0; s.pending.length && k < 40; k++) { const pe = s.pending[0]; seen.push(pe.eventId); const d = EVENTS[pe.eventId], i = d ? d.options.findIndex((o) => !o.hidden?.(s, pe.ctx ?? {}) && !o.blocked?.(s, pe.ctx ?? {})) : -1; if (i >= 0) resolveEvent(s, i); if (s.pending[0] === pe) s.pending.shift(); } }
    const his = seen.filter((x) => x.startsWith('exd_')); expect(his.length).toBeGreaterThanOrEqual(4); expect(new Set(his).size).toBe(his.length);
  });
  it('leaves it behind when he is home, and nobody else has it', () => {
    const s = away('town:Aquileia'); s.flags.exd_fama = 50; player(s).exiled = false; delete player(s).exiledUntil; s.player.inRome = true; endMonth(s); expect(s.flags.exd_fama).toBeUndefined(); expect(exul(s)).toBe(false);
    const t = away('town:Aquileia'); t.flags.withdrawn = 1; expect(exul(t)).toBe(false);
  });
});
