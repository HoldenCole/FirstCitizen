import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/episcopus';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { episcopusMonthly, hearingOdds, courtFees, settleCost, secularRegard, dragRegard, churchGain } from '../src/engine/episcopus';
import { rel } from '../src/engine/religionState';
import { setStatus } from '../src/engine/faithState';
import type { GameState } from '../src/engine/types';

type Ctx = Record<string, string | number>;
const IDS = ['episc_hearing', 'episc_asylum', 'episc_penance', 'episc_manumit'];

function game(seed: number, faith: 'pagan' | 'christian', year = 340): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'constantine', faith });
  s.pending = []; s.year = year; s.month = 5;
  setStatus(s, year >= 380 ? 4 : 3);
  s.people[s.playerId].exiled = false;
  s.player.money = 50_000;
  return s;
}

/** drive the monthly hook (cooldown lifted each time) until the wanted scene comes up */
function until(s: GameState, id: string, want: (c: Ctx) => boolean = () => true): Ctx {
  for (let k = 0; k < 20_000; k++) {
    s.pending = []; delete s.flags.episcopusAt;
    episcopusMonthly(s);
    const ev = s.pending[0];
    if (ev?.eventId === id && want(ev.ctx)) { s.pending = []; return ev.ctx; }
  }
  throw new Error(`${id} never came`);
}

function quiet(s: GameState, months = 3000): number {
  let n = 0;
  for (let k = 0; k < months; k++) { s.pending = []; delete s.flags.episcopusAt; episcopusMonthly(s); n += s.pending.length; }
  return n;
}

it('the bishop\'s court opens with Constantine\'s law of 318, only while the Church has the emperor\'s favour', () => {
  const s = game(401, 'pagan', 317);
  expect(quiet(s)).toBe(0);
  s.year = 421; expect(quiet(s)).toBe(0);
  s.year = 340; setStatus(s, 2); expect(quiet(s)).toBe(0);
  setStatus(s, 3); expect(quiet(s)).toBeGreaterThan(0);
  // never for the emperor himself, a soldier, or a man too poor to have tenants
  s.princepsId = s.playerId; expect(quiet(s, 1000)).toBe(0);
});

it('a tenant takes you to the bishop: his verdict, the governor\'s court, or money', () => {
  const s = game(402, 'christian', 350);
  const ctx = until(s, 'episc_hearing');
  const claim = Number(ctx.claim);
  expect(claim).toBeGreaterThan(0);
  expect(EVENTS.episc_hearing.text(s, ctx)).toContain('either side may take a civil suit to the bishop');

  // the bishop's hearing: either nothing or the claim, and the Christians' regard +3
  rel(s).favour = 0;
  const m0 = s.player.money;
  EVENTS.episc_hearing.options[0].effect(s, ctx);
  expect([m0, m0 - claim]).toContain(s.player.money);
  expect(rel(s).favour).toBe(3);

  // the governor's court before 398: fees always, the claim if lost, and defiance costs 8
  const m1 = s.player.money, merit1 = s.flags.churchMerit ?? 0;
  EVENTS.episc_hearing.options[1].effect(s, ctx);
  expect([m1 - courtFees(claim), m1 - courtFees(claim) - claim]).toContain(s.player.money);
  expect(secularRegard(s)).toBe(8);
  expect(rel(s).favour).toBe(3 - 8);
  expect(s.flags.churchMerit ?? 0).toBe(Math.max(0, merit1 - 3));

  // settling costs exactly half
  const m2 = s.player.money;
  EVENTS.episc_hearing.options[2].effect(s, ctx);
  expect(s.player.money).toBe(m2 - settleCost(claim));
  expect(settleCost(claim)).toBe(claim / 2);

  // after 398 the bishop needs your consent, and refusing it costs less
  s.year = 400; setStatus(s, 4);
  expect(secularRegard(s)).toBe(4);
  expect(EVENTS.episc_hearing.options[1].labelFn!(s, ctx)).toMatch(/Refuse your consent/);
  expect(EVENTS.episc_hearing.text(s, ctx)).toContain('since the law of 398');
});

it('the bishop favours a Christian, a pious man and a friend of the Church; a pagan answers with courtesy', () => {
  const x = game(403, 'christian'), p = game(404, 'pagan');
  rel(x).pietas = rel(p).pietas = 35; rel(x).favour = rel(p).favour = 0;
  expect(hearingOdds(x)).toBeGreaterThan(hearingOdds(p));
  const base = hearingOdds(p);
  rel(p).favour = 60; expect(hearingOdds(p)).toBeGreaterThan(base);
  rel(p).pietas = 80; expect(hearingOdds(p)).toBeGreaterThan(base + 0.15);
  rel(p).favour = 0; rel(p).pietas = 35;
  const ctx = until(p, 'episc_hearing');
  expect(EVENTS.episc_hearing.text(p, ctx)).toContain('no conviction at all');
  expect(EVENTS.episc_hearing.options[0].labelFn!(p, ctx)).toMatch(/perfect courtesy/);
  const opt = p.player.standing.optimates;
  EVENTS.episc_hearing.options[0].effect(p, ctx);
  expect(p.player.standing.optimates).toBe(opt - 2);
});

it('a debtor at the altar: drag him out and a Christian is barred from communion; a pagan is only despised', () => {
  const x = game(405, 'christian', 360);
  const ctx = until(x, 'episc_asylum', (c) => c.kind === 'debtor');
  const sum = Number(ctx.sum);
  rel(x).favour = 20; x.people[x.playerId].dignitas = 50; x.player.stress = 20;
  const m0 = x.player.money, dig = x.people[x.playerId].dignitas;
  const out = EVENTS.episc_asylum.options[0].effect(x, ctx);
  expect(x.player.money).toBe(m0 + sum);
  expect(rel(x).favour).toBe(20 - dragRegard(x));
  expect(x.people[x.playerId].dignitas).toBe(dig - 2);
  expect(out).toMatch(/bars you from communion/);
  expect(x.pending[0]?.eventId).toBe('episc_penance');
  const st = x.player.stress, fav = rel(x).favour!, merit = x.flags.churchMerit ?? 0;
  EVENTS.episc_penance.options[0].effect(x, {});
  expect(x.player.stress).toBeGreaterThan(st);
  expect(rel(x).favour).toBe(fav + 6);
  expect(x.flags.churchMerit).toBe(Math.min(200, merit + churchGain(x, 4)));

  const p = game(406, 'pagan', 360);
  const pc = until(p, 'episc_asylum', (c) => c.kind === 'debtor');
  EVENTS.episc_asylum.options[0].effect(p, pc);
  expect(p.pending.length).toBe(0);

  // the bishop's peace: half the debt, and the regard of the Christians
  const half0 = p.player.money, f0 = rel(p).favour ?? 0, cl0 = p.player.clients;
  EVENTS.episc_asylum.options[1].effect(p, pc);
  expect(p.player.money).toBe(half0 + Number(pc.sum) / 2);
  expect(rel(p).favour).toBe(f0 + 6);
  expect(p.player.clients).toBe(cl0 + 1);
});

it('from 398 the law makes the clergy give up a debtor or pay; a runaway slave has no such law', () => {
  const s = game(407, 'pagan', 395);
  const d = until(s, 'episc_asylum', (c) => c.kind === 'debtor');
  const law = EVENTS.episc_asylum.options[3];
  expect(law.hidden!(s, d)).toBe(true);
  expect(law.blocked!(s, d)).toBeTruthy();
  expect(EVENTS.episc_asylum.text(s, d)).toContain('law of 392');
  s.year = 399;
  expect(law.hidden!(s, d)).toBe(false);
  expect(law.blocked!(s, d)).toBeNull();
  const m0 = s.player.money, f0 = rel(s).favour ?? 0;
  law.effect(s, d);
  expect(s.player.money).toBe(m0 + Number(d.sum));
  expect(rel(s).favour).toBe(f0 - 4);
  // the Church of the Empire's bishops have the emperor's ear: dragging costs more
  setStatus(s, 4); expect(dragRegard(s)).toBe(12);
  setStatus(s, 3); expect(dragRegard(s)).toBe(8);

  const sl = until(s, 'episc_asylum', (c) => c.kind === 'slave');
  expect(law.hidden!(s, sl)).toBe(true);
  expect(EVENTS.episc_asylum.text(s, sl)).toContain('Philemon');
  // waiting: either he comes home, or another man must be bought
  const m1 = s.player.money;
  EVENTS.episc_asylum.options[2].effect(s, sl);
  expect([m1, m1 - Number(sl.sum)]).toContain(s.player.money);
});

it('a slave freed before the altar costs his replacement and makes a freedman client', () => {
  const x = game(408, 'christian', 330);
  const ctx = until(x, 'episc_manumit');
  const v = Number(ctx.sum);
  rel(x).favour = 0; rel(x).pietas = 40;
  const m0 = x.player.money, cl0 = x.player.clients;
  EVENTS.episc_manumit.options[0].effect(x, ctx);
  expect(x.player.money).toBe(m0 - v);
  expect(x.player.clients).toBe(cl0 + 3);
  expect(rel(x).favour).toBe(8);
  expect(rel(x).pietas).toBe(43);

  // a pagan is asked by a deacon, and may free him the old way instead
  const p = game(409, 'pagan', 330);
  const pc = until(p, 'episc_manumit');
  expect(EVENTS.episc_manumit.text(p, pc)).toContain('a touch of the rod');
  expect(EVENTS.episc_manumit.options[1].labelFn!(p, pc)).toMatch(/magistrate/);
  rel(p).favour = 0;
  const opt = p.player.standing.optimates, pm = p.player.money;
  EVENTS.episc_manumit.options[0].effect(p, pc);
  expect(rel(p).favour).toBe(10);
  expect(p.player.standing.optimates).toBe(opt - 2);
  expect(p.player.money).toBe(pm - Number(pc.sum));
  // too poor to replace him: freeing is blocked, declining never is
  p.player.money = 0;
  expect(EVENTS.episc_manumit.options[0].blocked!(p, pc)).toBeTruthy();
  expect(EVENTS.episc_manumit.options[2].blocked).toBeUndefined();
});

it('every option is hinted with its numbers, and no text or hint rolls dice', () => {
  const DICE = /(?:^|[^\w.])(?:fx\.)?(pick|rand|chance|randInt|shuffle|weightedPick|gauss|roll)\(s\b/;
  const TOUCHES = /\.(money|dignitas|popularity|influence|stress|health|clients|standing)\(/;
  const bad: string[] = [];
  for (const faith of ['pagan', 'christian'] as const) for (const year of [330, 395, 405, 419]) {
    const s = game(410, faith, year);
    const ctxs: Ctx[] = [{}, until(s, 'episc_hearing'), until(s, 'episc_asylum', (c) => c.kind === 'debtor'), until(s, 'episc_asylum', (c) => c.kind === 'slave'), until(s, 'episc_manumit')];
    for (const id of IDS) {
      const ev = EVENTS[id];
      expect(ev).toBeTruthy();
      for (const [where, fn] of [['title', ev.title], ['text', ev.text]] as const) if (DICE.test(String(fn))) bad.push(`${id} ${where}`);
      expect(ev.options.some((o) => !o.blocked)).toBe(true);
      ev.options.forEach((o, i) => {
        if (!o.hint) { bad.push(`${id}[${i}] no hint`); return; }
        for (const fn of [o.hint, o.labelFn, o.blocked, o.hidden]) if (fn && DICE.test(String(fn))) bad.push(`${id}[${i}] dice`);
        if (o.hidden && !o.blocked) bad.push(`${id}[${i}] hidden but not blockable`);
        for (const c of ctxs) {
          const h = o.hint(s, c);
          if (TOUCHES.test(String(o.effect)) && !/\d/.test(h)) bad.push(`${id}[${i}] ${h}`);
          if (/NaN|undefined/.test(h + (o.labelFn?.(s, c) ?? ''))) bad.push(`${id}[${i}] renders ${h}`);
        }
      });
    }
  }
  expect(bad).toEqual([]);
});
