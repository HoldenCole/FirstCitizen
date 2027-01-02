import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { MARKET_SCENES } from '../src/data/mercatus';
import { DOORS } from '../src/data/ianua';
import { ACTIONS, actionBlocked, actionShown, performAction } from '../src/engine/actions';
import { DECISIONS } from '../src/engine/decisions';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { beginIanua, ianuaMonthly, LEAST, officesOpen } from '../src/engine/ianua';
import { isAlways, mayAlways, mosList, mosWhy, runMos, setAlways, TURNS } from '../src/engine/mos';
import { createNewGame } from '../src/engine/newgame';
import { declaring } from '../src/engine/romanYear';
import { endMonth } from '../src/engine/turn';
import type { GameState } from '../src/engine/types';
import { cardOf, restsOn } from '../src/ui/cards';
import * as fx from '../src/engine/effects';

// R895: no quiet months, a market that is never the same twice, great openings told in a window, a card on every choice, and
// "always do this".
const man = (age = 33, seed = 11): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'novus', seed, scenario: 'social' });
  const pc = s.people[s.playerId]; pc.birthYear = s.year - age; pc.health = 95; pc.dignitas = 80; s.player.stress = 0; s.player.money = 9000; s.player.inRome = true; s.pending = []; s.player.actionsLeft = 9; delete s.sflags.ward; return s;
};
const first = (s: GameState): void => { for (let k = 0; k < 20 && s.pending.length; k++) { const { eventId, ctx } = s.pending[0]; resolveEvent(s, Math.max(0, EVENTS[eventId].options.findIndex((o) => !o.hidden?.(s, ctx) && !o.blocked?.(s, ctx)))); } };

describe('market day', () => {
  it('never tells the same thing twice, and when all is told it is an afternoon without a window', () => {
    const s = man(), told: string[] = []; let strolls = 0;
    for (let i = 0; i < 70; i++) {
      s.stats.monthsPlayed += 3; s.player.actionsLeft = 9; s.pending = []; s.player.stress = 10; s.player.money = 9000;
      performAction(s, 'market_day'); const p = s.pending[0];
      if (!p) { strolls++; continue; }
      if (p.eventId !== 'cotidie') told.push(EVENTS[p.eventId].text(s, p.ctx));
      first(s);
    }
    expect(new Set(told).size).toBe(told.length); expect(strolls).toBeGreaterThan(5); expect(MARKET_SCENES.filter((w) => s.flags[`mkt_${w.id}`]).length).toBeGreaterThanOrEqual(9);
  });
  it('gives every scene a choice with something in it', () => { for (const w of MARKET_SCENES) { expect(w.opts.length, w.id).toBe(3); expect(w.opts.some((o) => o.k), w.id).toBe(w.opts.some((o) => o.bad)); } });
});

describe('a door opens', () => {
  it('offers an office that he could win, once, and again only when his chance is better', () => {
    const s = man(); beginIanua(s); while (!declaring(s)) { s.month++; if (s.month > 11) { s.month = 0; s.year++; } }
    s.people[s.playerId].dignitas = 600; s.player.popularity = 60;
    const open = officesOpen(s); expect(open.length).toBeGreaterThan(0);
    ianuaMonthly(s); expect(s.pending[0]?.eventId).toBe('ian_office'); expect(s.pending[0].ctx.o0).toBe(open[0]);
    const o = EVENTS.ian_office.options, n = o.findIndex((x) => x.label === 'Not this year.'); resolveEvent(s, n); expect(s.player.candidacy).toBeUndefined();
    ianuaMonthly(s); expect(s.pending.length).toBe(0);
    s.year++; ianuaMonthly(s); expect(s.pending.some((p) => p.eventId === 'ian_office')).toBe(false);
    s.ianua!.asked = { [open[0]]: LEAST }; delete s.ianua!.year; ianuaMonthly(s); expect(s.pending[0]?.eventId).toBe('ian_office');
    resolveEvent(s, 0); expect(s.player.candidacy?.office).toBe(s.ianua && officesOpen({ ...s, player: { ...s.player, candidacy: undefined } } as GameState)[0]);
  });
  it('is not heard of again when he says so, and never where the page has not asked for it', () => {
    const s = man(); while (!declaring(s)) { s.month++; if (s.month > 11) { s.month = 0; s.year++; } } s.people[s.playerId].dignitas = 600;
    ianuaMonthly(s); expect(s.pending.length).toBe(0); beginIanua(s); ianuaMonthly(s);
    resolveEvent(s, EVENTS.ian_office.options.findIndex((x) => /do not ask/.test(x.label))); const was = s.ianua!.never!; expect(was.length).toBeGreaterThan(0); for (const o of was) expect(officesOpen(s)).not.toContain(o);
  });
  it('names only actions that there are', () => { for (const d of DOORS) expect(ACTIONS.some((a) => a.id === d.id), d.id).toBe(true); });
});

describe('always do this', () => {
  it('does it as the month begins, with its points, and stops when told', () => {
    const s = man(); const a = ACTIONS.find((x) => x.id === 'go_baths')!; expect(actionShown(s, a) && !actionBlocked(s, a)).toBe(true);
    setAlways(s, 'go_baths'); expect(isAlways(s, 'go_baths')).toBe(true); const had = s.player.actionsLeft;
    expect(runMos(s).length).toBe(1); expect(s.player.actionsLeft).toBeLessThan(had); setAlways(s, 'go_baths'); expect(mosList(s)).toEqual([]); expect(runMos(s)).toEqual([]);
  });
  it('keeps the choice that was made, or takes them in turn', () => {
    const a = ACTIONS.find((x) => x.arg && mayAlways(x.id) && ((g) => actionShown(g, x) && !actionBlocked(g, x) && x.arg!.options(g).filter((o) => !o.disabled).length > 1)(man()))!; expect(a).toBeTruthy();
    const s = man(), v = a.arg!.options(s).filter((o) => !o.disabled)[1].value; setAlways(s, a.id, v); expect(runMos(s).length).toBe(1); setAlways(s, a.id, v); setAlways(s, a.id, TURNS); expect(mosWhy(s, { id: a.id, arg: TURNS }) ?? '').not.toMatch(/choose/);
  });
  it('rests when he is worn out, and lives through years of months', () => {
    const s = man(); setAlways(s, 'go_baths'); setAlways(s, 'market_day'); setAlways(s, 'rest'); expect(mosWhy(s, { id: 'rest' })).toMatch(/rested/);
    s.player.stress = 90; expect(mosWhy(s, { id: 'market_day' })).toMatch(/worn out/); expect(mosWhy(s, { id: 'rest' })).toBeUndefined();
    let did = 0; for (let m = 0; m < 24 && !s.gameOver; m++) { first(s); endMonth(s); did += s.player.mos?.did?.length ?? 0; } expect(did).toBeGreaterThan(12);
  });
  it('never does what ends something', () => { for (const id of ['enlist_ranks', 'purple_bid', 'proscribe', 'take_calling', 'leave_school']) expect(mayAlways(id), id).toBe(false); });
});

describe('the card on a choice', () => {
  it('can be made for every action and decision, and says what it takes', () => {
    const s = man(); for (const a of ACTIONS) if (actionShown(s, a)) expect(cardOf(s, `act:${a.id}`)?.lines.some((l) => l.k === 'Takes'), a.id).toBe(true);
    for (const d of DECISIONS) expect(() => cardOf(s, `dec:${d.id}`), d.id).not.toThrow();
    expect(cardOf(s, 'off:consul')?.head).toBe('Consul'); expect(cardOf(s, 'act:nothing')).toBeUndefined();
  });
  it('names the skill only where the sum says which', () => {
    const s = man(); expect(restsOn(() => fx.checkChance(s, 'oratory', 5))).toBe('oratory'); expect(restsOn(() => { fx.checkChance(s, 'oratory', 5); fx.checkChance(s, 'martial', 1); })).toBeUndefined(); expect(fx.WATCH.on).toBeUndefined();
    s.pending = [{ eventId: 'mkt_notary', ctx: {} }]; const c = cardOf(s, 'opt:0')!; expect(c.lines.find((l) => l.k === 'Rests on')?.t).toMatch(/Learning/);
  });
});
