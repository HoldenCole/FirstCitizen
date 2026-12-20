import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import '../src/engine/vicinus';
import { createNewGame } from '../src/engine/newgame';
import { POWER_DEFS, bordersIn, footingIn, powerExists } from '../src/data/powers';
import { PROVINCES, isRomanIn } from '../src/data/world';
import { ASK, ASK_CHANCE, MARKET, PART, RAID, VIC_COURT_GAP, VIC_FIRST, VIC_FRIEND, VIC_GAP, neighbours, recallOdds, strikeOdds, tokenDue, vicinusMonthly } from '../src/engine/vicinus';
import { CASES, KING_COURT, kingNeighbour } from '../src/engine/provinces';
import { foreignOf, rulerNow } from '../src/engine/foreignState';
import { hostNames } from '../src/engine/hospites';
import { provState } from '../src/engine/provstate';
import { EVENTS } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const absMonth = (s: GameState) => s.year * 12 + s.month;

function governor(year: number, prov: string, seed = 3): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'catiline' });
  s.year = year; s.month = 0; s.pending = [];
  s.world.wars = [];
  s.player.inRome = false;
  s.player.money = 100_000;
  s.player.command = { province: prov, legions: 2, loyalty: 60, untilYear: year + 2, extorted: 0 } as never;
  return s;
}
/** Run the module month by month for `n` months, clearing the queue as a player would; the scenes queued, in order. */
function months(s: GameState, n: number): { id: string; t: number; year: number; month: number; ctx: Record<string, string | number> }[] {
  const out: { id: string; t: number; year: number; month: number; ctx: Record<string, string | number> }[] = [];
  for (let i = 0; i < n; i++) {
    s.stats.monthsPlayed++;
    vicinusMonthly(s);
    for (const p of s.pending) out.push({ id: p.eventId, t: s.stats.monthsPlayed, year: s.year, month: s.month, ctx: p.ctx });
    s.pending = [];
    s.month++;
    if (s.month > 11) { s.month = 0; s.year++; }
  }
  return out;
}
const CTX = (s: GameState) => ({ power: 'gauls', name: hostNames(s, 'gauls')[0], prov: 'gallia_transalpina', o: 0 });

/** A client or allied kingdom with a king beside a Roman province in a year, if any. */
function kingPair(year: number): { power: string; prov: string } | undefined {
  for (const d of Object.values(POWER_DEFS)) {
    if (d.kind !== 'kingdom' || !powerExists(d, year) || !['client', 'ally'].includes(footingIn(d, year))) continue;
    const r = d.rulers.find((x) => x.from <= year && year <= x.to);
    const prov = bordersIn(d, year).find((b) => PROVINCES[b] && isRomanIn(PROVINCES[b], year));
    if (prov && r && !r.queen) return { power: d.id, prov };
  }
  return undefined;
}

describe('Round 410: the neighbour across the river', () => {
  it('a governor beside a standing power at peace gets one neighbour and one go-between, never the ruler', () => {
    const s = governor(-70, 'gallia_transalpina');
    expect(neighbours(s, 'gallia_transalpina')).toContain('gauls');
    vicinusMonthly(s);
    const id = String(s.sflags.vicPower);
    expect(neighbours(s, 'gallia_transalpina')).toContain(id);
    expect(s.sflags.vicProv).toBe('gallia_transalpina');
    expect(hostNames(s, id)).toContain(s.sflags.vicName);
    // one neighbour per command: later months keep him
    months(s, 20);
    expect(s.sflags.vicPower).toBe(id);
    // across many seeds and years, the go-between is a noble of that court and never the man who reigns
    for (const [year, prov] of [[-70, 'gallia_transalpina'], [-30, 'syria'], [60, 'pannonia'], [130, 'syria'], [-150, 'hispania_citerior']] as const) {
      for (let seed = 1; seed <= 12; seed++) {
        const t = governor(year, prov, seed);
        vicinusMonthly(t);
        const p = t.sflags.vicPower;
        if (!p) { expect(neighbours(t, prov)).toEqual([]); continue; }
        expect(t.sflags.vicName).not.toBe(rulerNow(t, p));
        expect(hostNames(t, p)).toContain(t.sflags.vicName);
      }
    }
  });

  it('no neighbour in a province with none, while Rome fights in the province, or a people at war with Rome', () => {
    const s = governor(-70, 'sicilia');
    expect(neighbours(s, 'sicilia')).toEqual([]);
    expect(months(s, 40)).toEqual([]);
    expect(s.sflags.vicPower).toBeUndefined();
    const w = governor(-70, 'gallia_transalpina');
    w.world.wars.push({ id: 'w1', name: 'Rebels of Transalpine Gaul', province: 'gallia_transalpina', enemyStrength: 40, startedYear: -70, progress: 0, severity: 1 } as never);
    expect(months(w, 40)).toEqual([]);
    expect(w.sflags.vicPower).toBeUndefined();
    const g = governor(-70, 'gallia_transalpina');
    g.world.wars.push({ id: 'w2', name: POWER_DEFS.gauls.warName!, province: 'gallia_cisalpina', enemyStrength: 40, startedYear: -70, progress: 0, severity: 1 } as never);
    expect(neighbours(g, 'gallia_transalpina')).not.toContain('gauls');
    const r = governor(-70, 'gallia_transalpina');
    r.player.inRome = true;
    expect(months(r, 40)).toEqual([]);
  });

  it('his scenes are spaced, at most one of each, the request only late in the command, and the parting at its end', () => {
    let asks = 0, parts = 0, all = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const s = governor(-70, 'gallia_transalpina', seed);
      const ev = months(s, 36);
      const start = s.flags.vicStart!;
      const beats = ev.filter((e) => e.id.startsWith('vicinus_'));
      all += beats.length;
      expect(new Set(beats.map((e) => e.id)).size).toBe(beats.length); // one of each
      expect(beats.length).toBeLessThanOrEqual(3);
      beats.forEach((e, i) => {
        expect(e.t - start).toBeGreaterThanOrEqual(VIC_FIRST);
        if (i) expect(e.t - beats[i - 1].t).toBeGreaterThanOrEqual(VIC_GAP);
        expect(e.ctx.name).toBe(s.sflags.vicName);
      });
      const ask = beats.find((e) => e.id === 'vicinus_ask');
      if (ask) {
        asks++;
        expect(ask.year).toBeGreaterThanOrEqual(-70 + 2);
        expect(ask.month).toBeGreaterThanOrEqual(6);
        expect(beats.indexOf(ask)).toBeGreaterThan(0);
      }
      // the court's last scene is marked, as foreign.ts does
      if (beats.length) expect(foreignOf(s, String(s.sflags.vicPower)).lastAt).toBeDefined();
      // the command ends: the parting, once, if he ever came; and the state is cleared
      const had = beats.length > 0;
      s.player.command = undefined;
      s.player.inRome = true;
      const after = months(s, 3);
      expect(after.filter((e) => e.id === 'vicinus_farewell').length).toBe(had ? 1 : 0);
      if (had) parts++;
      expect(s.sflags.vicPower).toBeUndefined();
      expect(s.flags.vicBeats).toBeUndefined();
    }
    expect(all).toBeGreaterThan(60);
    expect(asks).toBeGreaterThan(0);
    expect(asks).toBeLessThan(60); // not every command gets all three
    expect(parts).toBeGreaterThan(0);
    expect(ASK_CHANCE).toBeGreaterThan(0);
  });

  it('an heir does not take his leave of a man his father met', () => {
    const s = governor(-70, 'gallia_transalpina');
    vicinusMonthly(s);
    s.flags.vicBeats = 1;
    s.player.command = undefined;
    s.playerId = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId)!.id;
    expect(months(s, 2).filter((e) => e.id === 'vicinus_farewell')).toEqual([]);
    expect(s.sflags.vicPower).toBeUndefined();
  });

  it('a people with no single ruler speaks through its chiefs, in the plural', () => {
    const s = governor(-70, 'gallia_transalpina');
    const c = CTX(s);
    if (!rulerNow(s, 'gauls')) {
      expect(EVENTS.vicinus_market.text(s, c)).toContain(`The chiefs of the Gauls stand behind the request`);
      expect(EVENTS.vicinus_raid.text(s, { ...c, o: 1 })).toContain('the chiefs of the Gauls want no war with Rome');
    }
    const t = governor(-60, 'gallia_transalpina');
    const d = CTX(t);
    expect(rulerNow(t, 'gauls')).toBeDefined();
    expect(EVENTS.vicinus_market.text(t, d)).toContain(`${rulerNow(t, 'gauls')} of the Gauls stands behind the request`);
  });

  it('no scene of his within the court gap of another scene of that court', () => {
    const s = governor(-70, 'gallia_transalpina');
    vicinusMonthly(s);
    const id = String(s.sflags.vicPower);
    let n = 0;
    for (let i = 0; i < 60; i++) {
      foreignOf(s, id).lastAt = absMonth(s) - (VIC_COURT_GAP - 1);
      n += months(s, 1).length;
    }
    expect(n).toBe(0);
  });

  it('the market: each answer does what its hint says', () => {
    const s = governor(-70, 'gallia_transalpina');
    const c = CTX(s);
    const ev = EVENTS.vicinus_market;
    expect(ev.valid!(s, c)).toBe(true);
    expect(ev.text(s, c)).toContain(String(c.name));
    const f = foreignOf(s, 'gauls'); const ps = provState(s, 'gallia_transalpina');
    f.you = 0; f.attitude = 0; ps.prosperity = 50; ps.rep = 0; ps.unrest = 30;
    const tr = s.world.treasury;
    expect(ev.options[0].hint!(s, c)).toContain(`+${MARKET.toll.toLocaleString('en-US')} denarii`);
    ev.options[0].effect(s, c);
    expect(s.world.treasury - tr).toBe(MARKET.toll);
    expect(ps.prosperity).toBe(50 + MARKET.guardProsp);
    expect([f.you, f.attitude]).toEqual([MARKET.guardYou, MARKET.guardAtt]);
    expect(ev.options[2].hint!(s, c)).toContain(`their regard for you −${-MARKET.shutYou}`);
    f.you = 0; f.attitude = 0; ps.rep = 0;
    ev.options[2].effect(s, c);
    expect([f.you, f.attitude, ps.rep]).toEqual([MARKET.shutYou, MARKET.shutAtt, MARKET.shutRep]);
    // the free market: the stated risk is the rolled one
    expect(ev.options[1].hint!(s, c)).toContain(`${Math.round(MARKET.openRisk * 100)}% chance`);
    let bad = 0; const N = 3000;
    for (let i = 0; i < N; i++) {
      s.rng = 1000 + i * 7919;
      f.you = 0; f.attitude = 0; ps.prosperity = 50; ps.rep = 0; ps.unrest = 30;
      ev.options[1].effect(s, c);
      expect([f.you, f.attitude, ps.prosperity]).toEqual([MARKET.openYou, MARKET.openAtt, 50 + MARKET.openProsp]);
      if (ps.rep !== 0) { bad++; expect([ps.rep, ps.unrest]).toEqual([MARKET.openRiskRep, 30 + MARKET.openRiskUnrest]); }
    }
    expect(Math.abs(bad / N - MARKET.openRisk)).toBeLessThan(0.03);
  });

  it('the young men: each answer does what its hint says, and the strike and the recall roll the odds they state', () => {
    const s = governor(-70, 'gallia_transalpina');
    const c = CTX(s);
    const ev = EVENTS.vicinus_raid;
    const f = foreignOf(s, 'gauls'); const ps = provState(s, 'gallia_transalpina');
    f.you = 0; f.attitude = 0; ps.rep = 0; ps.prosperity = 50;
    ev.options[0].effect(s, c);
    expect([f.you, f.attitude, ps.rep, ps.prosperity]).toEqual([RAID.payYou, RAID.payAtt, RAID.payRep, 50 + RAID.payProsp]);
    f.you = 0; f.attitude = 0;
    const dig = player(s).dignitas;
    expect(ev.options[1].hint!(s, c)).toContain(`Dignitas +${RAID.hostDig}`);
    ev.options[1].effect(s, c);
    expect([f.you, f.attitude, player(s).dignitas - dig]).toEqual([RAID.hostYou, RAID.hostAtt, RAID.hostDig]);
    expect(s.flags.vicHostage).toBe(1);
    f.you = 0; ps.rep = 0;
    ev.options[3].effect(s, c);
    expect([f.you, ps.rep]).toEqual([RAID.passYou, RAID.passRep]);
    // the strike: the odds in the hint are the odds rolled; no recall under the Republic
    expect(recallOdds(s)).toBe(0);
    const odds = strikeOdds(s);
    expect(ev.options[2].hint!(s, c)).toContain(`Martial check (${Math.round(odds * 100)}%)`);
    expect(ev.options[2].hint!(s, c)).not.toContain('Caesar');
    let won = 0; const N = 3000;
    for (let i = 0; i < N; i++) {
      s.rng = 77 + i * 104729;
      f.you = 0; f.attitude = 0; ps.prosperity = 50; s.player.command!.loyalty = 60;
      const d0 = player(s).dignitas;
      ev.options[2].effect(s, c);
      if (f.you === RAID.winYou) { won++; expect([f.attitude, s.player.command!.loyalty, player(s).dignitas - d0]).toEqual([RAID.winAtt, 60 + RAID.winLoyalty, RAID.winDig]); }
      else expect([f.you, s.player.command!.loyalty, ps.prosperity]).toEqual([RAID.failYou, 60 + RAID.failLoyalty, 50 + RAID.failProsp]);
    }
    expect(Math.abs(won / N - odds)).toBeLessThan(0.03);
    // under Caesar: the stated chance of a recall, and his opinion
    const t = governor(50, 'gallia_transalpina');
    t.era = 'principate';
    player(t).stats.martial = 14; // odds near even, so the recall is rolled often
    const pr = Object.values(t.people).find((p) => p.alive && p.gender === 'm' && p.id !== t.playerId)!;
    t.princepsId = pr.id;
    const tc = { ...CTX(t), power: 'germans', name: hostNames(t, 'germans')[0] };
    expect(recallOdds(t)).toBe(RAID.recall);
    expect(ev.options[2].hint!(t, tc)).toContain(`${Math.round(RAID.recall * 100)}% chance Caesar calls you back`);
    expect(ev.options[2].hint!(t, tc)).toContain('Corbulo');
    expect(ev.text(t, tc)).toContain('Corbulo');
    expect(ev.text(s, c)).not.toContain('Corbulo'); // not in 70 BC
    const tf = foreignOf(t, 'germans');
    let wins = 0, back = 0;
    for (let i = 0; i < 4 * N; i++) {
      t.rng = Math.imul(i + 1, 2654435761) | 0;
      tf.you = 0; pr.opinion = 0;
      ev.options[2].effect(t, tc);
      if (tf.you === RAID.winYou) { wins++; if (pr.opinion !== 0) { back++; expect(pr.opinion).toBe(RAID.recallOp); } }
      else expect(pr.opinion).toBe(0);
    }
    expect(wins).toBeGreaterThan(1000);
    expect(Math.abs(back / wins - RAID.recall)).toBeLessThan(0.04);
  });

  it('his own hour: each request costs what its hint says', () => {
    const s = governor(-70, 'gallia_transalpina');
    s.year = -68; s.month = 8;
    const ev = EVENTS.vicinus_ask;
    const f = foreignOf(s, 'gauls');
    for (const ask of ['word', 'son', 'quarrel']) {
      const c = { ...CTX(s), ask };
      f.you = 0; f.attitude = 0;
      const m = s.player.money, l = s.player.command!.loyalty;
      s.player.influence = 20;
      const h = ev.options[0].hint!(s, c);
      expect(h).toContain(`their regard for you +${ASK.grantYou}`);
      ev.options[0].effect(s, c);
      expect([f.you, f.attitude]).toEqual([ASK.grantYou, ASK.grantAtt]);
      if (ask === 'son') { expect(s.player.money - m).toBe(-ASK.sonCost); expect(h).toContain(`−${ASK.sonCost.toLocaleString('en-US')} denarii`); }
      if (ask === 'quarrel') { expect(s.player.command!.loyalty - l).toBe(ASK.quarrelLoyalty); expect(h).toContain(`the legions' loyalty −${-ASK.quarrelLoyalty}`); }
      if (ask === 'word') { expect(s.player.influence).toBe(20 + ASK.wordInf); expect(h).toContain(`influence −${-ASK.wordInf}`); }
      f.you = 0;
      ev.options[1].effect(s, c);
      expect(f.you).toBe(ASK.offYou);
    }
    const poor = { ...CTX(s), ask: 'son' };
    s.player.money = 10;
    expect(ev.options[0].blocked!(s, poor)).toBeTruthy();
  });

  it('the parting: a guest-friend only when their regard is high and none exists', () => {
    const s = governor(-70, 'gallia_transalpina');
    s.player.command = undefined;
    const c = { ...CTX(s), hostage: 0 };
    const ev = EVENTS.vicinus_farewell;
    const f = foreignOf(s, 'gauls');
    f.friend = undefined;
    f.you = VIC_FRIEND - 1;
    expect(tokenDue(s, c)).toBe(false);
    expect(ev.options[0].hidden!(s, c)).toBe(true);
    expect(ev.options[0].blocked!(s, c)).toBeTruthy();
    f.you = VIC_FRIEND;
    expect(ev.valid!(s, c)).toBe(true);
    expect(tokenDue(s, c)).toBe(true);
    expect(ev.text(s, c)).toContain('two hands clasped');
    ev.options[0].effect(s, c);
    expect(f.friend).toBe(c.name);
    expect(f.you).toBe(VIC_FRIEND + PART.tokenYou);
    expect(s.log.some((l) => l.kind === 'world' && l.text.includes('guest-friend'))).toBe(true);
    // a guest-friend already there: no token, and he is not replaced
    f.friend = 'Cotus';
    const d = { ...c, name: 'Moritasgus' };
    expect(tokenDue(s, d)).toBe(false);
    expect(ev.options[0].hidden!(s, d)).toBe(true);
    expect(ev.text(s, d)).toContain('Cotus');
    ev.options[0].effect(s, d);
    expect(f.friend).toBe('Cotus');
    const m = s.player.money; f.you = 0;
    ev.options[1].effect(s, c);
    expect([s.player.money - m, f.you]).toEqual([-PART.gift, PART.giftYou]);
    f.you = -40;
    expect(ev.text(s, c)).toContain('does not come himself');
    expect(ev.text(s, { ...c, hostage: 1 })).toContain('goes home with the messenger');
    f.you = 50; f.friend = String(c.name);
    expect(ev.text(s, c)).toContain('your guest-friend, rides with you');
    expect(tokenDue(s, c)).toBe(false);
  });

  it("the client king's quarrel names the real kingdom beside the province, and keeps the old telling where there is none", () => {
    const year = -51;
    const p = kingPair(year)!;
    expect(p).toBeDefined();
    const s = governor(year, p.prov);
    const k = kingNeighbour(s, p.prov);
    expect(k.kp).toBeDefined();
    expect(POWER_DEFS[String(k.kp)].kind).toMatch(/kingdom|empire/);
    expect(k.k1).not.toBe(rulerNow(s, String(k.kp)));
    if (k.k2) { expect(k.k2).not.toBe(k.k1); expect(k.k2).not.toBe(rulerNow(s, String(k.kp))); }
    // queued by the assizes: every other case is on its cooldown
    for (const c of CASES) if (c.id !== 'king') s.flags[`case_${c.id}`] = absMonth(s);
    s.player.command!.docket = 3;
    ACTIONS.find((a) => a.id === 'hold_assizes')!.run(s);
    const q = s.pending.find((e) => e.eventId === 'case_king')!;
    expect(q).toBeDefined();
    expect(q.ctx.kp).toBeDefined();
    const ev = EVENTS.case_king;
    for (const v of [0, 1, 2]) {
      const ctx = { ...q.ctx, v };
      const text = ev.text(s, ctx);
      expect(text).toContain(POWER_DEFS[String(q.ctx.kp)].name);
      expect(text).toContain(rulerNow(s, String(q.ctx.kp))!);
      expect(text).toContain(String(q.ctx.k1));
    }
    const ctx = { ...q.ctx, v: 0 };
    const f = foreignOf(s, String(q.ctx.kp));
    f.you = 0; f.attitude = 0;
    expect(ev.options[0].hint!(s, ctx)).toContain(`their regard for you +${KING_COURT.rightYou}`);
    const dig = player(s).dignitas;
    ev.options[0].effect(s, ctx);
    expect([f.you, f.attitude, player(s).dignitas - dig]).toEqual([KING_COURT.rightYou, KING_COURT.rightAtt, 4]);
    f.you = 0; f.attitude = 0;
    const m = s.player.money;
    expect(ev.options[1].hint!(s, ctx)).toContain(`their attitude to Rome −${-KING_COURT.payAtt}`);
    ev.options[1].effect(s, ctx);
    expect([f.you, f.attitude, s.player.money - m]).toEqual([KING_COURT.payYou, KING_COURT.payAtt, 40_000]);
    f.you = 0;
    ev.options[2].effect(s, ctx);
    expect(f.you).toBe(KING_COURT.referYou);
    // no kingdom beside the province: the old telling and the old numbers
    const t = governor(-70, 'sicilia');
    expect(kingNeighbour(t, 'sicilia')).toEqual({});
    const g = { city: 'Syracuse', v: 0 };
    expect(ev.text(t, g)).toContain('the old king is dead');
    expect(ev.options[0].hint!(t, g)).toBe('Dignitas +4');
    expect(ev.options[1].hint!(t, g)).toBe('+40,000 denarii; extortion (repetundae) risk +8');
    expect(ev.options[2].hint!(t, g)).toBe('Influence +3');
    expect(ev.text(t, { city: 'Syracuse', v: 2 })).toContain('A chieftain beyond the frontier');
  });
});
