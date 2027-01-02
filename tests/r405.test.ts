import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { POWER_DEFS, footingIn, powerExists } from '../src/data/powers';
import { PROVINCES, isRomanIn } from '../src/data/world';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { TERMS, envoyYear, foreignMonthly, heardWithout, queueTerms } from '../src/engine/foreign';
import { foreignOf } from '../src/engine/foreignState';
import { EVENTS } from '../src/engine/events';
import { landOf } from '../src/engine/kings';
import { PROTECT, marchOdds, protectorMonthly } from '../src/engine/protector';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const pct = (p: number) => `${Math.round(p * 100)}%`;
type Ctx = Record<string, string | number>;

function terms(power: string, prov: string, year: number, seed = 11): { s: GameState; ctx: Ctx } {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed });
  s.year = year; s.month = 4; s.pending = [];
  s.world.wars = [];
  s.player.command = { province: prov, legions: 2, loyalty: 60, untilYear: year + 2, extorted: 0 } as never;
  queueTerms(s, POWER_DEFS[power], prov, 1);
  return { s, ctx: s.pending.find((x) => x.eventId === 'foreign_terms')!.ctx };
}
const ev = () => EVENTS.foreign_terms;
const easyLabel = (s: GameState, c: Ctx) => ev().options[0].labelFn!(s, c);
const hardLabel = (s: GameState, c: Ctx) => ev().options[1].labelFn!(s, c);

describe('Round 405: terms fit the foe', () => {
  it('a people of chiefs is offered hostages, a fort and a market, never a crown', () => {
    for (const [power, prov, year] of [['iberians', 'hispania_citerior', -120], ['celts', 'gallia_cisalpina', -115], ['iberians', 'hispania_citerior', -103]] as const) {
      const { s, ctx } = terms(power, prov, year);
      expect(ctx.foe).toBe('tribes');
      const all = [ev().text(s, ctx), easyLabel(s, ctx), hardLabel(s, ctx)].join(' ');
      expect(all, power).not.toMatch(/\bcrown|\bking\b|diadem|throne/i);
      expect(easyLabel(s, ctx)).toMatch(/hostages/);
      expect(easyLabel(s, ctx)).toMatch(/fort/);
      expect(easyLabel(s, ctx)).toMatch(/market/);
      expect(ev().text(s, ctx)).toContain('No one man rules');
      const f = foreignOf(s, power);
      f.attitude = 0; f.you = 0;
      const out = ev().options[0].effect(s, ctx);
      expect(out).toMatch(/hostages/);
      expect(out).toMatch(/fort/);
      expect(out).toMatch(/market/);
      expect(out).not.toMatch(/\bcrown|\bking\b/i);
      // the hint still matches the effect
      expect(ev().options[0].hint!(s, ctx)).toContain(`Their attitude to Rome +${TERMS.easyAtt}, their regard for you +${TERMS.easyYou}`);
      expect(f.attitude).toBe(TERMS.easyAtt);
      expect(f.you).toBe(TERMS.easyYou);
    }
  });

  it('a king is offered his crown back as a gift of the Roman people; a city its walls and laws', () => {
    const { s, ctx } = terms('numidia', 'africa', -130);
    expect(ctx.foe).toBe('king');
    expect(ctx.ruler).toBeTruthy();
    expect(easyLabel(s, ctx)).toMatch(/crown/);
    expect(ev().text(s, ctx)).toContain(String(ctx.ruler));
    const f = foreignOf(s, 'numidia');
    f.attitude = 0; f.you = 0;
    const out = ev().options[0].effect(s, ctx);
    expect(out).toMatch(/diadem/);
    expect(out).toContain('as a gift of the Roman people');
    expect(f.attitude).toBe(TERMS.easyAtt);
    const c = terms('carthage', 'africa', -150);
    expect(c.ctx.foe).toBe('city');
    expect(easyLabel(c.s, c.ctx)).toMatch(/walls, their laws/);
    expect(ev().text(c.s, c.ctx)).not.toMatch(/\bcrown\b/);
    const treasury = c.s.world.treasury;
    expect(ev().options[1].hint!(c.s, c.ctx)).toContain(`The treasury +${TERMS.hardGold.toLocaleString('en-US')} denarii`);
    expect(ev().options[1].effect(c.s, c.ctx)).toMatch(/warships/);
    expect(c.s.world.treasury - treasury).toBe(TERMS.hardGold);
  });

  it('the scene opens more than one way across lives, and the body names the foe', () => {
    const opens = new Set<string>();
    for (let seed = 1; seed <= 12; seed++) {
      const { s, ctx } = terms('numidia', 'africa', -130, seed);
      opens.add(ev().text(s, ctx).split('.')[0]);
    }
    expect(opens.size).toBeGreaterThan(2);
    // one life: two embassies in a row never open the same way
    const { s, ctx } = terms('iberians', 'hispania_citerior', -120);
    s.pending = [];
    queueTerms(s, POWER_DEFS.iberians, 'hispania_citerior', 1);
    expect(s.pending[0].ctx.o).not.toBe(ctx.o);
  });
});

describe('Round 405: the Mauretanian king is a king of Africa', () => {
  function client(name: string, pid: string, year: number): GameState {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 5 });
    s.year = year; s.pending = [];
    s.sflags.kingClient = name; s.sflags.kingKey = name; s.sflags.kingPid = pid; s.flags.kingSince = year - 3;
    return s;
  }
  it('abandoning Bocchus speaks of Africa, Tigranes of the East', () => {
    const s = client('Bocchus', 'mauri', -104);
    expect(landOf(s)).toBe('Africa');
    const opt = EVENTS.king_needs.options[2];
    const hint = opt.hint!(s, { kind: 'debt' });
    expect(hint).toContain('Africa hears what your friendship is worth');
    expect(hint).not.toContain('the East');
    expect(opt.effect(s, { kind: 'debt' })).toContain('Africa hears');
    const t = client('Tigranes', 'armenia', -64);
    expect(EVENTS.king_needs.options[2].hint!(t, { kind: 'debt' })).toContain('the East hears');
  });
});

/** A client or allied kingdom beside a Roman province in a year, if any. */
function pair(year: number): { power: string; prov: string } | undefined {
  for (const d of Object.values(POWER_DEFS)) {
    if (d.kind !== 'kingdom' || !powerExists(d, year) || !['client', 'ally'].includes(footingIn(d, year))) continue;
    const prov = d.borders.find((b) => PROVINCES[b] && isRomanIn(PROVINCES[b], year));
    if (prov && d.rulers.some((r) => r.from <= year && year <= r.to)) return { power: d.id, prov };
  }
  return undefined;
}
function governor(martial: number): { s: GameState; ctx: Ctx; power: string } {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 3, scenario: 'catiline' });
  const p = pair(-51)!;
  s.year = -51; s.pending = []; s.world.wars = [];
  s.player.inRome = false;
  s.player.command = { province: p.prov, legions: 2, loyalty: 60, untilYear: -50, extorted: 0 } as never;
  const pc = player(s);
  pc.traits = []; pc.health = 100; pc.stats.martial = martial;
  return { s, ctx: { power: p.power, prov: p.prov, open: 0 }, power: p.power };
}

describe('Round 405: the king next door is no free win', () => {
  it('the march is a real check for a good general, and its odds are in the hint', () => {
    for (const m of [18, 20, 22]) {
      const { s, ctx } = governor(m);
      const p = marchOdds(s);
      expect(p, `martial ${m}`).toBeGreaterThanOrEqual(0.55);
      expect(p).toBeLessThanOrEqual(0.75);
      const hint = EVENTS.protector_plea.options[0].hint!(s, ctx);
      expect(hint).toContain(`Martial check (${pct(p)})`);
      expect(hint).toContain(`${pct(PROTECT.charge)} chance your enemies charge you with treason`);
    }
    expect(marchOdds(governor(30).s)).toBe(PROTECT.marchCap);
  });

  it('it succeeds at the stated odds, failure costs men and name, and success can bring a charge at the stated odds', () => {
    const { s, ctx } = governor(20);
    const p = marchOdds(s);
    const N = 600;
    let wins = 0, charged = 0, fails = 0;
    for (let i = 0; i < N; i++) {
      const f = foreignOf(s, String(ctx.power));
      f.you = 0;
      s.player.command!.loyalty = 60;
      delete s.sflags.protCharge;
      player(s).dignitas = 100; // (a man with none has none to lose)
      const dig = player(s).dignitas;
      const out = EVENTS.protector_plea.options[0].effect(s, ctx);
      if (f.you === PROTECT.winYou) {
        wins++;
        if (s.sflags.protCharge) { charged++; expect(out).toContain('charge you with treason'); }
        expect(player(s).dignitas - dig).toBe(PROTECT.winDig);
      } else {
        fails++;
        expect(f.you).toBe(PROTECT.failYou);
        expect(player(s).dignitas - dig).toBe(PROTECT.failDig);
        expect(s.player.command!.loyalty).toBe(60 + PROTECT.failLoyalty);
        expect(s.sflags.protCharge).toBeUndefined();
        expect(out).toContain(`the legions' loyalty −${-PROTECT.failLoyalty}`);
      }
    }
    expect(fails).toBeGreaterThan(0);
    expect(Math.abs(wins / N - p)).toBeLessThan(0.07);
    expect(Math.abs(charged / wins - PROTECT.charge)).toBeLessThan(0.08);
  });

  it('the charge is laid as treason when the governor is home without his command', () => {
    const { s, power } = governor(20);
    s.sflags.protCharge = power;
    protectorMonthly(s);
    expect(s.player.trial).toBeUndefined(); // still governing: no governor is tried in his province
    s.player.command = undefined;
    s.player.inRome = true;
    protectorMonthly(s);
    expect(s.player.trial?.charge).toBe('maiestas');
    expect(s.player.trial?.defendantId).toBe(s.playerId);
    expect(s.sflags.protCharge).toBeUndefined();
    expect(s.log.some((l) => l.text.includes('lays a charge of treason against you'))).toBe(true);
  });

  it('the other answers each have a reason: the letter is safe, the price pays, staying out keeps the law', () => {
    const { s, ctx } = governor(20);
    const opts = EVENTS.protector_plea.options;
    expect(opts[1].hint!(s, ctx)).toContain(`+${PROTECT.letterYou}`);
    expect(opts[2].hint!(s, ctx)).toMatch(/\+[\d,]+ denarii/);
    const away = opts[3].hint!(s, ctx);
    expect(away).toContain(`+${PROTECT.awayOpt} standing with the`);
    s.player.standing.optimates = 0;
    opts[3].effect(s, ctx);
    expect(s.player.standing.optimates).toBe(PROTECT.awayOpt);
  });
});

describe('Round 405: envoys heard by Caesar are told once a year', () => {
  it('the year\'s embassies come together in one line in December, and nothing is told before', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 7, scenario: 'nero' });
    s.year = 70; s.era = 'principate';
    const n = s.log.length;
    s.month = 2; heardWithout(s, POWER_DEFS.parthia, false);
    s.month = 5; heardWithout(s, POWER_DEFS.armenia, false);
    s.month = 8; heardWithout(s, POWER_DEFS.bosporus, true);
    expect(s.log.length).toBe(n);
    s.month = 10;
    expect(envoyYear(s)).toBe('');
    s.month = 11;
    const line = envoyYear(s);
    expect(s.log.length).toBe(n + 1);
    expect(line).toMatch(/Parthia|Parthians/);
    expect(line).toMatch(/Armenia|Armenians/);
    expect(line).toMatch(/Bosporan/);
    expect(line).toContain('Senate');
    expect(envoyYear(s)).toBe('');
    // before AD 14 the Senate's audience is told as it happens
    const r = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 7 });
    r.year = -100;
    const m = r.log.length;
    heardWithout(r, POWER_DEFS.numidia, false);
    expect(r.log.length).toBe(m + 1);
  });

  it('a life under the emperors hears at most one envoy line a year, never the old drumbeat', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 9, scenario: 'nero' });
    s.year = 70; s.month = 0; s.era = 'principate';
    s.player.inRome = false; s.pending = [];
    for (const x of FOREIGN_NEWS) s.flags[`fn_${x.id}`] = 0; // the dated news is not what we count
    const start = s.log.length;
    for (let i = 0; i < 12 * 30; i++) {
      delete s.flags.fenvAt; // an embassy may come any month: more than one a year
      s.pending = [];
      foreignMonthly(s);
      s.month = (s.month + 1) % 12;
      if (s.month === 0) s.year++;
    }
    const lines = s.log.slice(start).filter((l) => /envoys|embass/i.test(l.text));
    expect(lines.some((l) => /are received by Caesar|wait on Caesar's pleasure|Caesar gives audience to envoys/.test(l.text))).toBe(false);
    const perYear = new Map<number, number>();
    for (const l of lines) perYear.set(l.year, (perYear.get(l.year) ?? 0) + 1);
    expect(lines.length).toBeGreaterThan(5);
    expect(Math.max(...perYear.values())).toBeLessThanOrEqual(2);
    expect(lines.some((l) => /, | and /.test(l.text.replace(/ and the House| and went home| and Caesar answered/g, '')))).toBe(true); // some year heard several embassies
  });
});
