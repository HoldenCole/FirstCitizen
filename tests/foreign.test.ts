import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { cleanPending, EVENTS, resolveEvent } from '../src/engine/events';
import { ENVOY, envoyGift, envoyKind, foreignMonthly, foreignNewsFor, foreignYearly, raidChance } from '../src/engine/foreign';
import { foreignOf, STANCE_TARGET } from '../src/engine/foreignState';
import { POWER_DEFS, rulerIn } from '../src/data/powers';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { PROVINCES, enemiesFor } from '../src/data/world';
import type { GameState, RuleLevel } from '../src/engine/types';

const game = (seed = 3, scenario = 'social'): GameState => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario });
  s.pending = [];
  return s;
};
/** Run the January turn of a given year. */
// the year's turn in January, then the year's last month, by which the dated news and the successions have been told
const january = (s: GameState, year: number) => { s.year = year; s.month = 0; delete s.flags.foreignYear; foreignYearly(s); s.flags.foreignYear = year; s.month = 11; foreignMonthly(s); s.month = 0; };
const logged = (s: GameState, part: string) => s.log.filter((l) => l.text.includes(part)).length;

it('a new game seeds a record for every power that stands, with its ruler already seen', () => {
  const s = game();
  expect(s.foreign?.parthia).toBeDefined();
  expect(s.foreign?.parthia.rulerSeen).toBe(rulerIn(POWER_DEFS.parthia, s.year)?.name);
  expect(s.foreign?.numidia).toBeDefined();
});

it('a new King of Kings is announced once, and does not owe you his father\'s friendship', () => {
  const s = game();
  january(s, -58);
  expect(s.foreign!.parthia.rulerSeen).toBe('Phraates III');
  s.foreign!.parthia.you = 40;
  january(s, -57);
  expect(s.foreign!.parthia.rulerSeen).toBe('Orodes II');
  expect(logged(s, 'In Parthia, Orodes II now reigns as King of Kings.')).toBe(1);
  expect(s.foreign!.parthia.you).toBe(20);
  expect(s.log.some((l) => l.text.includes('falls from 40 to 20'))).toBe(true);
  january(s, -56);
  expect(logged(s, 'Orodes II now reigns')).toBe(1);
});

it('a court drifts towards its footing with Rome, and its might towards its strength', () => {
  const s = game();
  s.foreign!.parthia.attitude = -100;
  s.foreign!.parthia.might = 5;
  for (let y = -90; y <= -80; y++) january(s, y); // Parthia is Rome's friend from 96 BC (Sulla and Orobazus)
  expect(Math.abs(s.foreign!.parthia.attitude - STANCE_TARGET.friend)).toBeLessThan(25);
  expect(s.foreign!.parthia.might).toBeGreaterThan(40);
});

it('a hostile neighbour crosses the frontier more often with the frontiers dial high than low', () => {
  expect(enemiesFor(PROVINCES.africa, -110)).toContain('Numidian raiders');
  const wars = (level: RuleLevel): number => {
    let n = 0;
    for (let seed = 1; seed <= 4; seed++) {
      const s = game(seed);
      s.rules = { ...s.rules!, frontiers: level };
      s.flags.fasti_drift = 1; // off history's rails, where the dice send raiders (R541)
      for (let i = 0; i < 120; i++) {
        s.world.wars = [];
        delete s.sflags.fw_numidia;
        s.foreign!.numidia = { ...foreignOf(s, 'numidia'), attitude: -70, might: 55, gone: false };
        january(s, -110);
        if (s.world.wars.some((w) => w.name === 'Numidian raiders' && w.province === 'africa')) n++;
      }
    }
    return n;
  };
  const s = game();
  s.flags.fasti_drift = 1;
  s.foreign!.numidia.attitude = -70; s.foreign!.numidia.might = 55; s.year = -110; s.world.wars = [];
  s.rules = { ...s.rules!, frontiers: 'high' };
  const high = raidChance(s, 'numidia');
  s.rules = { ...s.rules!, frontiers: 'low' };
  expect(raidChance(s, 'numidia')).toBeLessThan(high);
  const hi = wars('high'), lo = wars('low');
  expect(hi).toBeGreaterThan(lo);
  expect(lo).toBeGreaterThan(0);
});

it('a war under a power\'s name that Rome wins ends with the power suing for peace', () => {
  const s = game();
  s.year = -110; s.month = 3; s.flags.foreignYear = -110;
  s.world.wars = [{ id: 'wx', name: 'Numidian raiders', province: 'africa', enemyStrength: 50, startedYear: -110, progress: 40, severity: 2 }];
  foreignMonthly(s);
  expect(s.sflags.fw_numidia).toBe('wx|africa|2');
  const before = s.foreign!.numidia.might;
  s.world.wars = [];
  foreignMonthly(s);
  expect(s.sflags.fw_numidia).toBeUndefined();
  expect(s.log.filter((l) => l.text.startsWith('PEACE: ') && l.text.includes('Numidian raiders') && l.text.includes('the Numidians')).length).toBe(1);
  expect(s.foreign!.numidia.might).toBe(Math.max(0, before - 10));
});

it('commanding against a power costs your name at its court once a war; governing beside it in peace earns a little', () => {
  const s = game();
  s.year = -110; s.month = 3; s.flags.foreignYear = -110;
  s.player.command = { province: 'africa', legions: 2, loyalty: 60, untilYear: -108 } as GameState['player']['command'];
  s.world.wars = [{ id: 'wy', name: 'Numidian raiders', province: 'africa', enemyStrength: 50, startedYear: -110, progress: 0, severity: 2 }];
  foreignMonthly(s);
  foreignMonthly(s);
  expect(s.foreign!.numidia.you).toBe(-15);
  s.world.wars = [];
  foreignMonthly(s); // the war ends
  january(s, -109);
  expect(s.foreign!.numidia.you).toBe(-12);
});

it('a line of world news is heard once, in its year, while its power stands', () => {
  const s = game();
  const n = FOREIGN_NEWS.find((x) => x.id === 'babylon_falls')!;
  const might = foreignOf(s, 'parthia').might;
  s.year = n.year; s.flags.foreignYear = n.year;
  s.flags.fc_parthia = n.year; // Rome knows the Parthians here: an unmet court's news is only a rumour (Round 461)
  for (let m = 0; m < 12; m++) { s.month = m; foreignMonthly(s); }
  for (let m = 0; m < 12; m++) { s.month = m; foreignMonthly(s); }
  expect(logged(s, n.text)).toBe(1);
  expect(s.foreign!.parthia.might).toBe(Math.min(100, might + (n.might ?? 0)));
  expect(foreignNewsFor(s, 'parthia', 3).some((l) => l.text === n.text)).toBe(true);
  // every line names a year in the game's span and a month
  for (const x of FOREIGN_NEWS) { expect(x.year).toBeGreaterThanOrEqual(-218); expect(x.year).toBeLessThanOrEqual(350); }
  expect(new Set(FOREIGN_NEWS.map((x) => x.id)).size).toBe(FOREIGN_NEWS.length);
});

it('envoys come before the Senate when you sit in it, and every answer resolves', () => {
  const s = game();
  const pc = s.people[s.playerId];
  pc.senator = true; s.player.inRome = true; s.player.command = undefined; pc.exiled = false;
  s.year = -91; s.month = 2; s.flags.foreignYear = -91;
  s.flags.fasti_drift = 1; // on history's rails no neighbour raids by the dice (R541)
  for (let i = 0; i < 2000 && !s.pending.some((e) => e.eventId === 'foreign_envoys'); i++) { s.pending = []; foreignMonthly(s); }
  const pe = s.pending.find((e) => e.eventId === 'foreign_envoys')!;
  expect(pe).toBeDefined();
  expect(['friendship', 'complaint', 'demand', 'grievance', 'offer']).toContain(pe.ctx.kind);
  expect(pe.ctx.kind).toBe(envoyKind(s, String(pe.ctx.power)));
  const ev = EVENTS.foreign_envoys;
  expect(ev.text(s, pe.ctx).length).toBeGreaterThan(50);
  for (const kind of ['friendship', 'complaint', 'demand']) for (let open = 0; open < 3; open++) expect(ev.text(s, { power: 'numidia', kind, open })).not.toMatch(/undefined|NaN/);
  for (let opt = 0; opt < 4; opt++) {
    s.pending = [{ eventId: 'foreign_envoys', ctx: { power: 'numidia', kind: 'complaint', open: 1 } }];
    const f = foreignOf(s, 'numidia');
    f.attitude = 0; f.you = 0;
    const money = s.player.money, risk = s.player.bribeRisk;
    const out = resolveEvent(s, opt);
    expect(s.pending.length).toBe(0);
    if (opt === 0) { expect(f.attitude).toBe(ENVOY.att); expect(f.you).toBe(ENVOY.forYou); }
    if (opt === 1) { expect(f.attitude).toBe(-ENVOY.att); expect(f.you).toBe(ENVOY.againstYou); }
    if (opt === 2) { expect(s.player.money).toBe(money + envoyGift(s, 'numidia')); expect(s.player.bribeRisk).toBe(risk + ENVOY.giftRisk); expect(f.you).toBe(ENVOY.giftYou); }
    if (opt === 3) { expect(f.attitude).toBe(0); expect(f.you).toBe(0); }
    expect(out).not.toMatch(/undefined|NaN/);
  }
  // a hostile court's envoys defy Rome, and defying them back pleases the crowd
  s.pending = [{ eventId: 'foreign_envoys', ctx: { power: 'numidia', kind: 'demand', open: 0 } }];
  const pop = s.player.popularity;
  resolveEvent(s, 1);
  expect(s.player.popularity).toBe(Math.min(100, pop + ENVOY.defiance));
  // a hostile neighbour's envoys: the hint says how an answer moves its chance to cross the frontier
  s.year = -110; s.world.wars = [];
  s.foreign!.numidia.attitude = -45; s.foreign!.numidia.might = 55;
  const against = EVENTS.foreign_envoys.options[1].hint!(s, { power: 'numidia', kind: 'demand', open: 0 });
  expect(against).toMatch(/cross the frontier next January \d+% → \d+%/);
  expect(against).toContain('popularity +2');
  // the scene is dropped if the power is gone while it waits
  s.pending = [{ eventId: 'foreign_envoys', ctx: { power: 'numidia', kind: 'friendship', open: 0 } }];
  s.foreign!.numidia.gone = true;
  cleanPending(s);
  expect(s.pending.length).toBe(0);
});

it('the next embassy of a kind opens differently, and a man out of the Senate only hears of it', () => {
  const s = game();
  s.year = -91; s.month = 2; s.flags.foreignYear = -91;
  const pc = s.people[s.playerId];
  pc.senator = false;
  const lines = s.log.length;
  for (let i = 0; i < 400 && s.log.length === lines; i++) { delete s.flags.fenvAt; foreignMonthly(s); }
  expect(s.pending.some((e) => e.eventId === 'foreign_envoys')).toBe(false);
  expect(s.log.some((l) => /^Envoys of .+ are heard by the Senate\.$/.test(l.text))).toBe(true);
  pc.senator = true; s.player.inRome = true; s.player.command = undefined;
  const opens: number[] = [];
  for (let y = -91; y < -60 && opens.length < 6; y++) {
    s.year = y; s.flags.foreignYear = y;
    for (let i = 0; i < 400; i++) {
      s.pending = [];
      delete s.flags.fenvAt;
      foreignMonthly(s);
      const pe = s.pending.find((e) => e.eventId === 'foreign_envoys');
      if (pe) { if (pe.ctx.kind === 'complaint') opens.push(Number(pe.ctx.open)); break; }
    }
  }
  for (let i = 1; i < opens.length; i++) expect(opens[i]).not.toBe(opens[i - 1]);
});

it('a power past its last year is marked gone, once, with a line in the annals\' voice', () => {
  const s = game();
  january(s, -46);
  expect(s.foreign!.numidia.gone).toBeFalsy();
  january(s, -45);
  expect(s.foreign!.numidia.gone).toBe(true);
  expect(logged(s, 'Numidia is a kingdom no longer')).toBe(1);
  january(s, -44);
  expect(logged(s, 'Numidia is a kingdom no longer')).toBe(1);
});
