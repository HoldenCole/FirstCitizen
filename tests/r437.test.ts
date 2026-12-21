import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { foreignYearly, raidChance } from '../src/engine/foreign';
import { foreignOf, warTemper } from '../src/engine/foreignState';
import { yearlyWars } from '../src/engine/military';
import { applyChapter, beatDue, histWarsMonthly, WAR_LOST_DIGNITAS } from '../src/engine/histwars';
import { absMonth } from '../src/engine/courts';
import { DEFAULT_RULES } from '../src/engine/rules';
import { addYears } from '../src/engine/util';
import { END_MONTH, PEACES, WAR_ENDS, peaceOver, peaceWith } from '../src/data/peaces';
import { HIST_BY_ID, HIST_WARS } from '../src/data/histwars';
import { POWER_DEFS, footingIn, powerExists } from '../src/data/powers';
import { PROVINCES } from '../src/data/world';
import { LIMES_RECORD } from '../src/data/limesRecord';
import type { GameState, War } from '../src/engine/types';

// Round 437, peace that holds (consultant review 33, proposal 4): no random war with a power while a dated peace holds
// (data/peaces.ts), and a great war of data/histwars.ts that runs late ends by its date.

function game(scenario: string, seed = 7): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario } as never);
  s.pending = []; s.log = []; s.world.wars = [];
  s.player.command = undefined; s.player.soldier = undefined;
  s.rules = { ...DEFAULT_RULES };
  return s;
}
/** January of a year, with the power hating Rome as much as it can and as strong as it can be when the year's random
 *  wars are drawn: the powers' January (engine/foreign.ts foreignYearly, which ends with the raids across the frontier),
 *  then the provinces' yearly draw (engine/military.ts yearlyWars), as engine/turn.ts runs them. */
function hostileJanuary(s: GameState, year: number, power: string): void {
  s.year = year; s.month = 0;
  s.world.wars = []; s.world.militaryStrength = 50; s.world.slaveUnrest = 0;
  const f = foreignOf(s, power);
  f.attitude = -100; f.might = 100;
  foreignYearly(s);
  yearlyWars(s);
}
/** Years from `from` to `to`, without a year 0. */
const years = (from: number, to: number): number[] => { const out: number[] = []; for (let y = from; y <= to; y = addYears(y, 1)) out.push(y); return out; };
/** A great war already burning at a chapter of our choosing, broken out in `year` (as tests/r417.test.ts). */
function burning(s: GameState, id: string, chapter: string, year: number): War {
  const def = HIST_BY_ID[id];
  const war: War = { id: `w_${id}`, name: def.name, province: def.province, enemyStrength: def.strength, startedYear: year, progress: 0, severity: def.severity, hist: id, chapter: def.chapters.findIndex((c) => c.id === chapter), chapterAt: -1e6 };
  s.world.wars.push(war);
  s.sflags[`hw_${id}`] = String(year);
  return war;
}
const chapterOf = (id: string, ch: string) => HIST_BY_ID[id].chapters.find((c) => c.id === ch)!;
const command = (province: string, war: string, until: number) =>
  ({ province, legions: 4, loyalty: 50, untilYear: until, extorted: 0, war, months: 6, campaign: { supply: 60, advance: 30, wins: 0 } }) as unknown as GameState['player']['command'];

describe('R437: the table of peaces and the dates of the great wars', () => {
  it('every peace is dated, sourced and binds a real power or people, never in a year its footing is war', () => {
    const ids = new Set<string>();
    for (const p of PEACES) {
      expect(ids.has(p.id), p.id).toBe(false);
      ids.add(p.id);
      expect(p.from <= p.to, p.id).toBe(true);
      expect(p.text, p.id).toMatch(/^[A-Z][^]*\.$/);
      expect(p.source.length, p.id).toBeGreaterThan(5);
      expect(!!p.power || !!p.foes?.length, p.id).toBe(true);
      for (const foe of p.foes ?? []) expect(Object.values(PROVINCES).some((pr) => pr.enemies.includes(foe)), `${p.id}: ${foe}`).toBe(true);
      if (!p.power) continue;
      const def = POWER_DEFS[p.power];
      expect(def, p.id).toBeDefined();
      for (const y of years(p.from, p.to)) if (powerExists(def, y)) expect(footingIn(def, y), `${p.id} in ${y}`).not.toBe('war');
    }
    // one peace at a time with a power
    for (const a of PEACES) for (const b of PEACES) {
      if (a !== b && a.power && a.power === b.power) expect(a.to < b.from || b.to < a.from, `${a.id} / ${b.id}`).toBe(true);
    }
    // the ones the consultant asked after
    expect(PEACES.map((p) => p.id)).toEqual(expect.arrayContaining(['hadrian_osroes', 'nisibis', 'augustus_phraates', 'commodus_180', 'constantine_goths', 'tigranes']));
  });

  it('every great war has its end: two years after its last battle (the slave war, one), as history ended it', () => {
    expect(Object.keys(WAR_ENDS).sort()).toEqual(HIST_WARS.map((d) => d.id).sort());
    for (const def of HIST_WARS) {
      const end = WAR_ENDS[def.id];
      const fin = def.chapters[def.chapters.length - 1];
      expect(fin.final, def.id).toBe(true);
      // the last battle's year, or for a war whose last battle has none, the year it comes in a war broken out late
      const last = fin.year ?? addYears(def.to, fin.at);
      if (def.id === 'spartacus') expect(end.by).toBe(addYears(last, 1)); // no life sees Spartacus in 69 BC
      else expect(end.by >= last && end.by <= addYears(last, 2), def.id).toBe(true);
      expect(end.by > def.to, def.id).toBe(true);
      expect(end.source.length, def.id).toBeGreaterThan(5);
    }
    expect(Object.entries(WAR_ENDS).filter(([, e]) => !e.won).map(([id]) => id).sort()).toEqual(['carrhae', 'goths']);
  });
});

describe('R437: no random war with a power while a dated peace holds', () => {
  it('under Hadrian, 123–138, a Parthia that hates Rome neither raids nor rises in Syria', () => {
    for (const seed of [1, 2, 3]) {
      const s = game('trajan', seed);
      for (const y of years(123, 138)) {
        hostileJanuary(s, y, 'parthia');
        expect(peaceWith(s, 'parthia')?.id, String(y)).toBe('hadrian_osroes');
        expect(raidChance(s, 'parthia'), String(y)).toBe(0);
        expect(warTemper(s, 'Parthian raiders'), String(y)).toBe(0);
        expect(s.world.wars.filter((w) => w.name === 'Parthian raiders'), `seed ${seed}, ${y}`).toEqual([]);
        expect(s.sflags.fw_parthia, `seed ${seed}, ${y}`).toBeUndefined();
      }
      expect(s.log.some((l) => l.text.includes('Parthians') && l.text.startsWith('WAR:')), `seed ${seed}`).toBe(false);
    }
  });

  it('outside the peaces the Parthians still come: Marcus, Severus and Caracalla, 161–217', () => {
    let raids = 0, risings = 0;
    for (const seed of [1, 2, 3]) {
      const s = game('trajan', seed);
      for (const y of years(161, 217)) {
        hostileJanuary(s, y, 'parthia');
        expect(peaceWith(s, 'parthia'), String(y)).toBeUndefined();
        raids += s.log.filter((l) => l.year === y && l.text.startsWith('WAR: the Parthians')).length;
        risings += s.log.filter((l) => l.year === y && l.text.startsWith('WAR: Parthian raiders rise')).length;
      }
    }
    expect(raids, 'raids across the frontier').toBeGreaterThan(0);
    // R500: under the emperors no province rolls a war in January; the Parthian wars of these years (Vologaeses' war,
    // Severus', Caracalla's) come from the record of attested wars, each in its month (data/limesRecord.ts)
    expect(risings, 'no rising in the yearly draw under the emperors').toBe(0);
    expect(LIMES_RECORD.filter((r) => r.name === 'Parthian raiders' && r.from >= 161 && r.to <= 217).map((r) => r.from)).toEqual([161, 197, 216]);
  });

  it('under Constantine, 313–335, the peace of Nisibis holds against a Persia that hates Rome; after him the wars come', () => {
    let after = 0;
    for (const seed of [1, 2, 3]) {
      const s = game('constantine', seed);
      for (const y of years(313, 335)) {
        hostileJanuary(s, y, 'persia');
        expect(peaceWith(s, 'persia')?.id, String(y)).toBe('nisibis');
        expect(raidChance(s, 'persia'), String(y)).toBe(0);
        expect(warTemper(s, 'the Persians'), String(y)).toBe(0);
        expect(s.world.wars.filter((w) => w.name === 'the Persians'), `seed ${seed}, ${y}`).toEqual([]);
      }
      for (const y of years(337, 362)) {
        hostileJanuary(s, y, 'persia');
        expect(peaceWith(s, 'persia'), String(y)).toBeUndefined();
        after += s.world.wars.filter((w) => w.name === 'the Persians').length;
      }
    }
    expect(after).toBeGreaterThan(0);
  });

  it('a peace with no power binds its peoples by name: the Marcomanni and the Quadi under Commodus', () => {
    const s = game('trajan');
    for (const [y, held] of [[180, false], [181, true], [192, true], [193, false]] as const) {
      s.year = y;
      expect(!!peaceOver(s, 'the Marcomanni'), String(y)).toBe(held);
      expect(warTemper(s, 'the Quadi') === 0, String(y)).toBe(held);
    }
    expect(warTemper(s, 'the Iazyges')).toBeGreaterThan(0); // not a party to it
  });

  it('the envoys\' hints agree: no chance to cross the frontier while the peace holds, a stated one outside it', () => {
    const s = game('trajan');
    const hint = (year: number) => {
      s.year = year; s.month = 3; s.world.wars = [];
      const f = foreignOf(s, 'parthia');
      f.attitude = -60; f.might = 80;
      return String(EVENTS.foreign_envoys.options[1].hint!(s, { power: 'parthia', kind: 'complaint', open: 0 }));
    };
    expect(hint(130)).not.toContain('cross the frontier');
    // outside the peace and with the raiders in season (R465: Parthian raiders only in the years of history's raids and
    // wars, data/world.ts): Vologaeses IV's invasion of Armenia and Syria, AD 161–166 (Historia Augusta, Marcus 8.6; Dio
    // 71.2)
    expect(hint(162)).toMatch(/their chance to cross the frontier next January \d+% → \d+%/);
  });

  it('a peace the emperors made does not bind a Rome that never became the Principate', () => {
    const s = game('trajan');
    s.year = 130;
    expect(peaceWith(s, 'parthia')).toBeDefined();
    s.era = 'republic';
    expect(peaceWith(s, 'parthia')).toBeUndefined();
    s.year = -78;
    expect(peaceWith(s, 'pontus')?.id).toBe('pontus_dardanus'); // Sulla's peace with Mithridates needs no emperor
  });

  it('the peace of Dardanus holds only where this game\'s first war with Mithridates ended at Dardanus', () => {
    const s = game('social');
    s.year = -78;
    s.sflags.hw_mithridates = '-88';
    s.sflags.hwc_mithridates_dardanus = 'lost';
    expect(peaceWith(s, 'pontus')).toBeUndefined(); // Rome lost that war: no peace was sworn
    s.sflags.hwc_mithridates_dardanus = 'won';
    expect(peaceWith(s, 'pontus')?.id).toBe('pontus_dardanus');
    s.sflags.hw_mithridates = 'missed';
    delete s.sflags.hwc_mithridates_dardanus;
    expect(peaceWith(s, 'pontus')?.id).toBe('pontus_dardanus'); // the war never broke out here: history's peace stands
  });
});

describe('R437: a great war ends by its date', () => {
  it('a Spartacus war held back from its chapters ends in October 70 BC, with the Silarus and the crosses on the Appian Way', () => {
    const s = game('social');
    burning(s, 'spartacus', 'vesuvius', -72);
    const inArms: number[] = [];
    for (const y of years(-72, -69)) for (let m = 0; m < 12; m++) {
      s.year = y; s.month = m;
      const w = s.world.wars.find((x) => x.hist === 'spartacus');
      if (w) w.chapterAt = absMonth(s); // no chapter is ever due: the war lingers
      histWarsMonthly(s);
      s.pending = [];
      if (s.world.wars.some((x) => x.hist === 'spartacus')) inArms.push(absMonth(s));
    }
    expect(Math.max(...inArms)).toBe(-70 * 12 + END_MONTH - 1); // still in arms in September 70 BC, not after
    const line = s.log.find((l) => l.text.startsWith('The Silarus: On the river Silarus, the slave army is destroyed.'))!;
    expect(line).toBeDefined();
    expect([line.year, line.month]).toEqual([-70, END_MONTH]);
    expect(line.text).toContain('crucified along the Appian Way');
    expect(s.log.some((l) => l.text.includes('ends in Roman victory'))).toBe(true);
    expect(s.sflags.hwc_spartacus_silarus).toBe('won');
    for (const ch of ['vesuvius', 'consuls_beaten', 'decimation']) expect(s.sflags[`hwc_spartacus_${ch}`], ch).toBeUndefined();
    expect(s.sflags.hw_spartacus).toBe('-72');
  });

  it('with the dice, a Spartacus war that broke out late is never in arms in 69 BC', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const s = game('social', seed);
      burning(s, 'spartacus', 'vesuvius', -72);
      for (const y of years(-72, -69)) for (let m = 0; m < 12; m++) {
        s.year = y; s.month = m;
        histWarsMonthly(s);
        s.pending = [];
        if (y === -69) expect(s.world.wars.some((w) => w.hist === 'spartacus'), `seed ${seed}, ${m}`).toBe(false);
      }
      expect(s.sflags.hwc_spartacus_silarus, `seed ${seed}`).toBeDefined();
    }
  });

  it('Carrhae, held back past 51 BC, is lost as history lost it, and its war ends with it', () => {
    const s = game('catiline');
    burning(s, 'carrhae', 'desert', -53);
    for (const y of years(-53, -50)) for (let m = 0; m < 12; m++) {
      s.year = y; s.month = m;
      const w = s.world.wars.find((x) => x.hist === 'carrhae');
      if (w) w.chapterAt = absMonth(s);
      histWarsMonthly(s);
      s.pending = [];
      if (absMonth(s) >= -51 * 12 + END_MONTH) expect(s.world.wars.some((x) => x.hist === 'carrhae'), `${y}/${m}`).toBe(false);
    }
    expect(s.sflags.hwc_carrhae_carrhae).toBe('lost');
    expect(s.log.some((l) => l.text.startsWith('Carrhae: Near Carrhae, the Parthian horse archers'))).toBe(true);
    expect(s.log.some((l) => l.text.startsWith('DISASTER:'))).toBe(true);
  });

  it('a lost last battle ends a war history lost, and is fought again in a war history won', () => {
    const s = game('catiline');
    const war = burning(s, 'carrhae', 'carrhae', -53);
    s.year = -53; s.month = 5;
    applyChapter(s, war, chapterOf('carrhae', 'carrhae'), false, 'Crassus', true);
    expect(s.world.wars.includes(war)).toBe(false);
    const t = game('trajan');
    const d = burning(t, 'dacia', 'sarmizegetusa', 101);
    t.year = 106; t.month = 5;
    applyChapter(t, d, chapterOf('dacia', 'sarmizegetusa'), false, 'Trajan', true);
    expect(t.world.wars.includes(d)).toBe(true);
  });

  it('the commander\'s scene at Carrhae says the war is lost with the battle, and takes what it says', () => {
    const s = game('catiline');
    const war = burning(s, 'carrhae', 'carrhae', -53);
    s.year = -53; s.month = 5;
    s.player.command = command('syria', war.id, -51);
    s.people[s.playerId].dignitas = 100;
    const ev = EVENTS.hwc_carrhae_carrhae;
    for (const o of ev.options) expect(o.hint!(s, { war: war.id })).toContain(`otherwise dignitas −4, the war is lost (dignitas −${WAR_LOST_DIGNITAS} more), loyalty −4`);
    expect(EVENTS.hwc_spartacus_silarus.options[0].hint!(s, { war: war.id })).toContain('otherwise dignitas −4, war −12, loyalty −4');
    let lost: GameState | undefined, out = '';
    for (let k = 1; k <= 300 && !lost; k++) {
      const t: GameState = JSON.parse(JSON.stringify(s));
      t.rng = k * 7919;
      const o = ev.options[0].effect(t, { war: war.id });
      if (t.sflags.hwc_carrhae_carrhae === 'lost') { lost = t; out = String(o); }
    }
    expect(lost).toBeDefined();
    expect(lost!.world.wars.some((w) => w.id === war.id)).toBe(false);
    expect(lost!.people[lost!.playerId].dignitas).toBe(100 - 4 - WAR_LOST_DIGNITAS);
    expect(out).toContain(`The war is lost with the battle: −${WAR_LOST_DIGNITAS} Dignitas`);
  });

  it('your own war: in its last year the last battle comes to you without two victories of your own, and in October it ends under you', () => {
    const s = game('social');
    const war = burning(s, 'spartacus', 'silarus', -72);
    s.player.command = command('italia', war.id, -69);
    for (let m = 0; m < 12; m++) { s.year = -71; s.month = m; histWarsMonthly(s); }
    expect(s.pending.some((p) => p.eventId === 'hwc_spartacus_silarus'), 'in 71 BC it waits for your victories').toBe(false);
    for (let m = 0; m < END_MONTH && !s.pending.length; m++) { s.year = -70; s.month = m; histWarsMonthly(s); }
    expect(s.pending.some((p) => p.eventId === 'hwc_spartacus_silarus'), 'in 70 BC it comes').toBe(true);
    // left unanswered (as a scene can be), the war still ends in October, under your command
    s.pending = [];
    s.year = -70; s.month = END_MONTH;
    histWarsMonthly(s);
    expect(s.world.wars.includes(war)).toBe(false);
    expect(s.sflags.hwc_spartacus_silarus).toBe('won');
    expect(s.sflags.hwy_spartacus_silarus).toBe('1');
    expect(s.log.some((l) => l.text.startsWith('VICTORY:'))).toBe(true);
  });

  it('a war ended by its date leaves the chapters it skipped unfought: what waited on them never comes, what waited on its end does', () => {
    const s = game('trajan');
    const war = burning(s, 'dacia', 'winter_raid', 101);
    // the Dacian war's end is 106, the year of Sarmizegetusa (R479: its two wars break out on their own dates)
    s.year = 106; s.month = END_MONTH - 1;
    war.chapterAt = absMonth(s);
    histWarsMonthly(s);
    expect(s.world.wars.includes(war), 'September 106: still burning').toBe(true);
    s.month = END_MONTH;
    histWarsMonthly(s);
    expect(s.world.wars.includes(war)).toBe(false);
    expect(s.sflags.hwc_dacia_sarmizegetusa).toBe('won');
    expect(s.sflags.hwc_dacia_winter_raid).toBeUndefined();
    expect(beatDue(s, { war: 'dacia', chapter: 'winter_raid' })).toBe('never');
    expect(beatDue(s, { war: 'dacia', chapter: 'sarmizegetusa' })).toBe('due');
    expect(s.log.some((l) => l.text.startsWith('Sarmizegetusa: Sarmizegetusa, the mountain capital, falls.'))).toBe(true);
  });
});
