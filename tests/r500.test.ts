// R500: history's wars, not the dice's (consultant review 37, L1 and proposal 2). From 27 BC the wars on the map come
// from a dated record of attested wars (data/limesRecord.ts): each begins in its month and ends by its date with
// history's outcome, or, in a war the player commands, as his war stands. No province rolls a war of its own under the
// emperors (engine/military.ts yearlyWars); what it rolls is a local incident for the man on the spot
// (engine/tumultus.ts), which never goes on the map. Severity 3 only for the wars history counts as grave, and the
// enemies' spans narrowed to the years the sources give (data/world.ts). Each day of such a war is told once: where
// the world's news, the House or a scene tells it, the record keeps only its effects. Caesar's own will may still make
// war out of a quiet frontier (engine/bellum.ts warTargets).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { frontierWarOdds, monthlyWars, newsDue, recordOf, startRecordWars, underEmperors, yearlyWars } from '../src/engine/military';
import { LIMES_RECORD, RECORD_BY_ID, recordEnd, recordStart } from '../src/data/limesRecord';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { POWER_DEFS } from '../src/data/powers';
import { newsMonth, raidTargets } from '../src/engine/foreign';
import { foreignOf } from '../src/engine/foreignState';
import { warTargets } from '../src/engine/bellum';
import { endMonth } from '../src/engine/turn';
import { HIST_WARS } from '../src/data/histwars';
import { WAR_ENDS } from '../src/data/peaces';
import { PROVINCES, enemiesFor, provinceNameIn } from '../src/data/world';
import { TUMULTUS_KINDS, kindsFor, localOf, spotOf, tumultusMonthly, tumultusOdds } from '../src/engine/tumultus';
import { DEFAULT_RULES } from '../src/engine/rules';
import type { GameState, War } from '../src/engine/types';

function game(scenario = 'trajan', seed = 500): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario } as never);
  s.pending = []; s.log = []; s.world.wars = [];
  s.player.command = undefined; s.player.soldier = undefined; s.player.staffPost = undefined; s.player.post = undefined;
  s.rules = { ...DEFAULT_RULES };
  return s;
}
/** Set the calendar to a month (0 = January). */
const at = (s: GameState, year: number, month: number): void => { s.year = year; s.month = month; };
/** Run the war month (engine/military.ts monthlyWars) from one month to another, inclusive, as the turn does. */
function runMonths(s: GameState, from: [number, number], to: [number, number]): void {
  for (let m = from[0] * 12 + from[1]; m <= to[0] * 12 + to[1]; m++) {
    at(s, Math.floor(m / 12), ((m % 12) + 12) % 12);
    s.pending = [];
    monthlyWars(s);
  }
}
/** Put a man of history on the throne for a test: in a year the calendar was moved to, the game's own Princeps is
 *  another man. */
function enthrone(s: GameState, hist: string): void {
  const base = Object.values(s.people).find((p) => p.id !== s.playerId)!;
  s.people[`pr_${hist}`] = { ...structuredClone(base), id: `pr_${hist}`, hist, alive: true };
  s.princepsId = `pr_${hist}`;
}
const lines = (s: GameState, re: RegExp): string[] => s.log.filter((l) => re.test(l.text)).map((l) => l.text);
const command = (province: string, war?: string) =>
  ({ province, legions: 3, loyalty: 50, untilYear: 9999, extorted: 0, war, months: 6, docket: 2, staff: [], roster: [], worksDone: [], campaign: { supply: 60, advance: 30, wins: 0 } }) as unknown as GameState['player']['command'];

/** The wars of history counted grave: the only ones the record makes a grave threat to the Empire. */
const GRAVE = ['illyricum6', 'varus9', 'boudica60', 'dacia85', 'barkokhba132', 'parthia161', 'marcomanni167', 'aquileia170', 'persia252', 'persia259', 'alamanni260', 'naissus268', 'iuthungi271', 'palmyra272', 'persia363', 'picts367', 'goths377'];

describe('R500: the record of attested wars', () => {
  it('every entry is dated within the Principate, in a province Rome holds, under one of its enemies of that year', () => {
    const ids = new Set<string>();
    for (const r of LIMES_RECORD) {
      expect(ids.has(r.id), r.id).toBe(false);
      ids.add(r.id);
      expect(r.from, r.id).toBeGreaterThanOrEqual(-27);
      expect(r.from <= r.to, r.id).toBe(true);
      expect(r.month >= 0 && r.month <= 11, r.id).toBe(true);
      expect(r.endMonth === undefined || (r.endMonth >= 0 && r.endMonth <= 11), r.id).toBe(true);
      expect(recordStart(r) < recordEnd(r), r.id).toBe(true);
      const p = PROVINCES[r.province];
      expect(p, r.id).toBeDefined();
      expect(p.from <= r.from && (p.to === undefined || r.to <= p.to), r.id).toBe(true);
      expect(p.enemies, r.id).toContain(r.name);
      for (let y = r.from; y <= r.to; y++) if (y !== 0) expect(enemiesFor(p, y), `${r.id} ${y}`).toContain(r.name);
      expect(['won', 'lost', 'peace'], r.id).toContain(r.outcome);
      expect(r.news, r.id).toMatch(/^[A-Z][^]*[.!]$/);
      // an end left unsaid is one the House or a summit always tells while the line holds as written
      if (r.end) expect(r.end, r.id).toMatch(/^[A-Z][^]*[.!]$/);
      else expect(r.endReigns, r.id).toBeDefined();
      if (r.blow) expect(r.blow.year * 12 + r.blow.month >= recordStart(r) && r.blow.year * 12 + r.blow.month < recordEnd(r), r.id).toBe(true);
    }
    expect(LIMES_RECORD.length).toBeGreaterThanOrEqual(120);
    expect(RECORD_BY_ID.chatti83.province).toBe('gallia_transalpina');
  });

  it('holds the review\'s wars: the Chatti, Decebalus, the Suebi and Sarmatians, Hadrian\'s accession, Bar Kokhba, the Alans, Pius, the Moors in Baetica, Tarraco, Lydius, the Bagaudae and Carausius, 332 and 334, Seleucia', () => {
    const want: [string, string, number][] = [
      ['chatti83', 'gallia_transalpina', 83], ['dacia85', 'moesia', 85], ['sarmatians92', 'pannonia', 92], ['moors118', 'africa', 118], ['britons117', 'britannia', 117],
      ['roxolani117', 'moesia', 117], ['moors122', 'africa', 122], ['barkokhba132', 'syria', 132], ['alans135', 'cilicia', 135], ['urbicus139', 'britannia', 139], ['moors145', 'africa', 145],
      ['moors171', 'hispania_ulterior', 171], ['moors177', 'hispania_ulterior', 177], ['franks260', 'hispania_citerior', 260], ['lydius278', 'cilicia', 278],
      ['bagaudae285', 'gallia_transalpina', 285], ['carausius286', 'britannia', 286], ['allectus293', 'britannia', 293], ['goths332', 'moesia', 332], ['sarmatians334', 'pannonia', 334], ['isauria353', 'cilicia', 353],
    ];
    for (const [id, prov, from] of want) {
      expect(RECORD_BY_ID[id]?.province, id).toBe(prov);
      expect(RECORD_BY_ID[id]?.from, id).toBe(from);
    }
  });

  it('one war at a time in a province, and none in a province and the years of a great war data/histwars.ts runs', () => {
    for (const a of LIMES_RECORD) for (const b of LIMES_RECORD) {
      if (a === b || a.province !== b.province) continue;
      expect(recordEnd(a) <= recordStart(b) || recordEnd(b) <= recordStart(a), `${a.id} and ${b.id}`).toBe(true);
    }
    for (const h of HIST_WARS.filter((d) => d.from >= -27)) {
      const last = WAR_ENDS[h.id]?.by ?? h.to;
      for (const r of LIMES_RECORD.filter((x) => x.province === h.province)) expect(r.to < h.from || r.from > last, `${r.id} in ${h.id}'s years`).toBe(true);
    }
  });

  it('a day the world\'s news tells is dated to that line\'s month, and the lines named are real', () => {
    let told = 0;
    for (const r of LIMES_RECORD) {
      const beats: [unknown, number][] = [[r.newsBy, recordStart(r)], [r.endBy, recordEnd(r)], [r.blow?.by, r.blow ? r.blow.year * 12 + r.blow.month : 0]];
      for (const [by, when] of beats) {
        if (typeof by !== 'string') continue;
        told++;
        const n = FOREIGN_NEWS.find((x) => x.id === by);
        expect(n, `${r.id} ${by}`).toBeDefined();
        expect(n!.year * 12 + newsMonth(n!), `${r.id} ${by}`).toBe(when);
        expect(newsDue(by), by).toEqual({ year: n!.year, month: newsMonth(n!) });
      }
      for (const id of r.days ?? []) {
        const n = FOREIGN_NEWS.find((x) => x.id === id);
        expect(n, `${r.id} ${id}`).toBeDefined();
        const when = n!.year * 12 + newsMonth(n!);
        expect(when > recordStart(r) && when < recordEnd(r), `${r.id} ${id}`).toBe(true);
      }
    }
    expect(told).toBeGreaterThanOrEqual(12);
    // the coordinator's cases: Sabinus opens Domitian's Dacian war, Fuscus is its blow in his month, Tapae a day of it
    expect(RECORD_BY_ID.dacia85.newsBy).toBe('sabinus_killed');
    expect(RECORD_BY_ID.dacia85.blow).toMatchObject({ year: 86, month: 5, by: 'fuscus_killed' });
    expect(RECORD_BY_ID.dacia85.days).toEqual(['tapae_julianus']);
    expect(RECORD_BY_ID.odaenathus262).toBeUndefined();
  });

  it('no line of the record tells an emperor\'s death, which is his own line', () => {
    const DEATH = /\b(dies|died|is killed|struck by lightning|blood vessel|hail(s)? (him|his son))\b/;
    for (const id of ['caledonia208', 'marcomanni177', 'naissus268', 'persia283', 'persia363', 'quadi374', 'picts305', 'persia238', 'persia337']) {
      const r = RECORD_BY_ID[id];
      for (const t of [r.news, r.end]) expect(DEATH.test(t), `${id}: ${t}`).toBe(false);
    }
  });

  it('severity 3, "a grave threat to the Empire", only for the wars history counts as grave', () => {
    expect(LIMES_RECORD.filter((r) => r.severity === 3).map((r) => r.id).sort()).toEqual([...GRAVE].sort());
  });

  it('no source in what the player reads', () => {
    const SOURCE = /\b(Dio|Tacitus|Suetonius(?! Paulinus)|Ammianus|Zosimus|Eutropius|Historia Augusta|Strabo|Josephus|Herodian|Orosius|Velleius|Panegyric|Jordanes)\b/;
    for (const r of LIMES_RECORD) for (const t of [r.news, r.end, r.blow?.text ?? '']) expect(SOURCE.test(t), `${r.id}: ${t}`).toBe(false);
  });
});

describe('R500: the spans of the enemies', () => {
  const has = (prov: string, y: number, name: string) => enemiesFor(PROVINCES[prov], y).includes(name);
  it('the timeless enemies have spans: Sardinia in AD 6 and 19, Sicily under Gallienus, the Isaurians under Probus and in 353–354', () => {
    for (const y of [6, 7, 19, 20]) expect(has('sardinia', y, 'Sardinian hill tribes'), String(y)).toBe(true);
    for (const y of [50, 150, 300]) expect(has('sardinia', y, 'Sardinian hill tribes'), String(y)).toBe(false);
    expect(has('sicilia', 261, 'Sicilian brigands')).toBe(true);
    for (const y of [10, 105, 300]) expect(has('sicilia', y, 'Sicilian brigands'), String(y)).toBe(false);
    for (const y of [278, 280, 353, 354]) expect(has('cilicia', y, 'Isaurian brigands'), String(y)).toBe(true);
    for (const y of [69, 100, 300]) expect(has('cilicia', y, 'Isaurian brigands'), String(y)).toBe(false);
    for (const y of [109, 113, 122]) expect(has('gallia_transalpina', y, 'the Germans across the Rhine'), String(y)).toBe(false);
    expect(has('gallia_transalpina', 83, 'the Germans across the Rhine')).toBe(true);
    expect(has('syria', 76, 'Jewish rebels')).toBe(false);
    for (const y of [255, 280, 350]) expect(has('hispania_citerior', y, 'Moorish raiders') || has('hispania_ulterior', y, 'Moorish raiders'), String(y)).toBe(false);
    for (const name of ['the Gaetuli', 'Arab sheikhs', 'Alexandrian rioters', 'Sardinian hill tribes']) {
      const prov = Object.values(PROVINCES).find((p) => p.enemies.includes(name))!;
      expect(enemiesFor(prov, 200), name).not.toContain(name);
    }
  });

  it('the Republic\'s years are as they were', () => {
    expect(has('sicilia', -70, 'Sicilian brigands')).toBe(true);
    expect(has('sicilia', -40, 'Sicilian brigands')).toBe(true);
    expect(has('sardinia', -100, 'Sardinian hill tribes')).toBe(true);
    expect(has('cilicia', -60, 'Isaurian brigands')).toBe(true);
    expect(has('gallia_transalpina', -50, 'the Germans across the Rhine')).toBe(true);
    expect(has('africa', -110, 'Numidian raiders')).toBe(true);
    expect(has('africa', -100, 'the Gaetuli')).toBe(true);
    expect(has('syria', -50, 'Arab sheikhs')).toBe(true);
  });
});

describe('R500: no war of the dice under the emperors', () => {
  it('under the emperors from 27 BC, and in their civil wars; not before, nor in a Republic that never ended', () => {
    const s = game();
    at(s, 100, 0);
    expect(underEmperors(s)).toBe(true);
    s.year = -28;
    expect(underEmperors(s)).toBe(false);
    s.year = -27;
    expect(underEmperors(s)).toBe(true);
    s.year = 100; s.era = 'republic';
    expect(underEmperors(s)).toBe(false);
    s.era = 'civil_war'; s.sflags.cwFromPrincipate = '1';
    expect(underEmperors(s)).toBe(true);
  });

  it('no January rising, no slave war and no odds of a war: every war on the map in AD 98–260 is history\'s', () => {
    for (const seed of [1, 2]) {
      const s = game('trajan', seed);
      for (let y = 98; y <= 260; y++) {
        at(s, y, 0);
        s.world.slaveUnrest = 100;
        s.world.militaryStrength = 10;
        yearlyWars(s);
        for (const id of Object.keys(PROVINCES)) expect(frontierWarOdds(s, id), `${id} ${y}`).toBe(0);
      }
      expect(s.log.filter((l) => / rise in |SERVILE WAR/.test(l.text)), `seed ${seed}`).toEqual([]);
      expect(s.world.wars.every((w) => !!recordOf(s, w)), `seed ${seed}`).toBe(true);
    }
  });

  it('the Republic still draws its risings', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 3, scenario: 'gracchi' } as never);
    s.world.wars = [];
    expect(Object.keys(PROVINCES).some((id) => frontierWarOdds(s, id) > 0)).toBe(true);
  });
});

describe('R500: a war of the record runs from its month to its date', () => {
  it('Domitian\'s Chatti: begins in May 83, in the month of the world\'s line that tells it, is not ended by the dice, and ends in October in Roman victory', () => {
    const s = game();
    enthrone(s, 'domitian');
    s.world.militaryStrength = 0; // the dice would have lost it many times over
    runMonths(s, [83, 0], [83, 3]);
    expect(s.world.wars.find((w) => w.province === 'gallia_transalpina')).toBeUndefined();
    runMonths(s, [83, 4], [83, 4]);
    const war = s.world.wars.find((w) => w.province === 'gallia_transalpina')!;
    expect(war.name).toBe('the Germans across the Rhine');
    expect(recordOf(s, war)?.id).toBe('chatti83');
    // the world's line chatti_census is told later this month: the record waits to see whether it was
    expect(lines(s, /Domitian comes to the Rhine/)).toEqual([]);
    expect(s.sflags.lrt_chatti83_n).toBeDefined();
    runMonths(s, [83, 5], [83, 5]);
    // it was not (no world's news runs here), so the record tells the day itself, a month late
    expect(lines(s, /^WAR: Domitian comes to the Rhine/).length).toBe(1);
    expect(s.sflags.lrt_chatti83_n).toBeUndefined();
    runMonths(s, [83, 6], [83, 8]);
    expect(s.world.wars.includes(war)).toBe(true);
    expect(Math.abs(war.progress)).toBeLessThanOrEqual(85);
    const t0 = s.world.treasury;
    runMonths(s, [83, 9], [83, 9]);
    expect(s.world.wars.includes(war)).toBe(false);
    expect(lines(s, /^The Chatti sue for peace, and Domitian leaves the Rhine for Rome/).length).toBe(1);
    expect(s.world.treasury).toBeGreaterThan(t0 + 1_000_000);
    expect(s.sflags.lr_chatti83).toBe('done');
    expect(s.sflags[`lrw_${war.id}`]).toBeUndefined();
    // it never begins again
    runMonths(s, [83, 10], [84, 7]);
    expect(s.world.wars.some((w) => recordOf(s, w)?.id === 'chatti83')).toBe(false);
  });

  it('where the world\'s news tells a day, the record keeps only its effects: Sabinus, Fuscus', () => {
    const s = game();
    runMonths(s, [85, 4], [85, 4]);
    runMonths(s, [85, 5], [85, 5]);
    expect(s.world.wars.some((w) => recordOf(s, w)?.id === 'dacia85')).toBe(true);
    s.flags.fn_sabinus_killed = 85; // engine/foreign.ts told it this month
    runMonths(s, [85, 6], [86, 4]);
    expect(lines(s, /Dacians cross the Danube/)).toEqual([]);
    const st = s.world.stability, mil = s.world.militaryStrength;
    runMonths(s, [86, 5], [86, 5]);
    // the blow falls in Fuscus' month, as the world's line and Caesar's camp on the Danube have it
    expect(s.world.stability).toBeLessThan(st);
    expect(s.world.militaryStrength).toBeLessThan(mil);
    expect(s.sflags.lrb_dacia85).toBe('1');
    s.flags.fn_fuscus_killed = 86;
    runMonths(s, [86, 6], [87, 0]);
    expect(lines(s, /Fuscus/)).toEqual([]);
  });

  it('a scene that comes to some men only tells the day for them: a man with silver lent in Britain hears of Boudica in his own scene', () => {
    const s = game();
    s.flags.britLoan = 10_000;
    runMonths(s, [60, 4], [60, 5]);
    expect(s.world.wars.some((w) => recordOf(s, w)?.id === 'boudica60')).toBe(true);
    expect(lines(s, /Boudica/)).toEqual([]);
    const t = game();
    runMonths(t, [60, 4], [60, 4]);
    expect(lines(t, /^WAR: Queen Boudica of the Iceni/).length).toBe(1);
  });

  it('a grave war says so; a war history lost ends in disaster; a dated blow falls once, and is told once if no one else tells it', () => {
    const s = game();
    runMonths(s, [85, 5], [85, 6]);
    expect(lines(s, /^WAR: The Dacians cross the Danube/).filter((l) => l.endsWith('A grave threat to the Empire!')).length).toBe(1);
    const st = s.world.stability;
    runMonths(s, [85, 7], [86, 7]);
    expect(lines(s, /^DISASTER: Cornelius Fuscus/)).toEqual(['DISASTER: Cornelius Fuscus, prefect of the Praetorians, crosses the Danube into Dacia and is killed with his army; a standard is lost (stability −6, military strength −8).']);
    expect(s.world.stability).toBeLessThan(st);
    runMonths(s, [86, 8], [87, 0]);
    expect(lines(s, /Fuscus/).length).toBe(1);
    const s2 = game('trajan', 7);
    enthrone(s2, 'caracalla'); // R536: the march on Parthia is Caracalla's own, and comes only while he reigns
    runMonths(s2, [216, 2], [217, 9]);
    expect(lines(s2, /^DISASTER: After a drawn battle at Nisibis, Rome buys peace from King Artabanus/).length).toBe(1);
    expect(s2.world.wars.some((w) => w.province === 'syria' && recordOf(s2, w))).toBe(false);
  });

  it('a war that ended in terms ends in terms; a line names the emperor only while he reigns', () => {
    const s = game();
    enthrone(s, 'domitian');
    runMonths(s, [92, 4], [93, 0]);
    expect(lines(s, /^Domitian beats the Iazyges/).length).toBe(1);
    enthrone(s, 'hadrian');
    runMonths(s, [117, 7], [118, 9]);
    expect(lines(s, /^PEACE: Hadrian comes to Moesia himself/).length).toBe(1);
    // under another emperor (the game's own Trajan, in a year the calendar was moved to) the line is told plainly
    const t = game();
    runMonths(t, [92, 4], [93, 0]);
    expect(lines(t, /Domitian/)).toEqual([]);
    expect(lines(t, /^The war against the Iazyges in Pannonia ends in Roman victory\./).length).toBe(1);
  });

  it('a war the House tells ends without a line of its own while its emperor reigns, and plainly when he does not', () => {
    const s = game();
    enthrone(s, 'constantine');
    runMonths(s, [332, 0], [332, 4]);
    expect(s.sflags.lr_goths332).toBe('done');
    expect(lines(s, /hundred thousand Goths|Goths in Moesia ends/)).toEqual([]);
    const t = game();
    runMonths(t, [332, 0], [332, 4]);
    expect(lines(t, /^The war against the Goths in .+ ends in Roman victory/).length).toBe(1);
  });

  it('the end of a war under a power\'s name is told once, with what it does to that power\'s court', () => {
    const s = game();
    enthrone(s, 'domitian');
    runMonths(s, [83, 4], [83, 8]);
    const war = s.world.wars.find((w) => recordOf(s, w)?.id === 'chatti83')!;
    s.sflags.fw_germans = `${war.id}|gallia_transalpina|2`;
    s.flags.fw_germans = 10;
    const f = foreignOf(s, 'germans');
    f.attitude = -40; f.might = 50;
    runMonths(s, [83, 9], [83, 9]);
    expect(lines(s, /^The Chatti sue for peace/)).toEqual([`The Chatti sue for peace, and Domitian leaves the Rhine for Rome (${POWER_DEFS.germans.people}' attitude to Rome +15, their might −10).`]);
    expect([f.attitude, f.might]).toEqual([-25, 40]);
    // engine/foreign.ts watchWars no longer follows it, so its peace is not told again
    expect(s.sflags.fw_germans).toBeUndefined();
    expect(s.flags.fw_germans).toBeUndefined();
  });

  it('the war already burning in the province is taken over under history\'s name; a great war of history makes it wait', () => {
    const s = game();
    const odd: War = { id: 'w_odd', name: 'Rebels of Gallia', province: 'gallia_transalpina', enemyStrength: 40, startedYear: 82, progress: 10, severity: 1 };
    s.world.wars.push(odd);
    runMonths(s, [83, 4], [83, 5]);
    expect(odd.name).toBe('the Germans across the Rhine');
    // the war was called when it began: history's word on it comes without a second call to arms
    expect(lines(s, /take up arms against Rome in/).length).toBe(1);
    expect(lines(s, /^WAR:.*(Rhine|Chatti|Germans)/)).toEqual([]);
    expect(odd.severity).toBe(2);
    expect(recordOf(s, odd)?.id).toBe('chatti83');
    expect(s.world.wars.filter((w) => w.province === 'gallia_transalpina').length).toBe(1);

    const s2 = game();
    const great: War = { id: 'w_great', name: 'King Decebalus of Dacia', province: 'moesia', enemyStrength: 70, startedYear: 85, progress: 0, severity: 3, hist: 'dacia' };
    s2.world.wars.push(great);
    at(s2, 85, 5);
    startRecordWars(s2);
    expect(s2.world.wars.filter((w) => w.province === 'moesia')).toEqual([great]);
    expect(s2.sflags.lr_dacia85).toBeUndefined();
    s2.world.wars = [];
    at(s2, 85, 8);
    startRecordWars(s2);
    expect(s2.world.wars.some((w) => recordOf(s2, w)?.id === 'dacia85')).toBe(true);
  });

  it('the governor of the province takes the war as his own, hears it in the record\'s words and not the world\'s, and ends it by its date as it stands', () => {
    const s = game();
    s.player.command = command('moesia');
    runMonths(s, [85, 5], [85, 5]);
    const war = s.world.wars.find((w) => w.province === 'moesia')!;
    expect(s.player.command!.war).toBe(war.id);
    expect(lines(s, /^This war is yours to fight/).length).toBe(1);
    // the record tells his war's opening itself, and the world's line of another man's death as governor is not told
    expect(lines(s, /^WAR: The Dacians cross the Danube/).length).toBe(1);
    expect(s.flags.fn_sabinus_killed).toBe(85);
    runMonths(s, [85, 6], [88, 8]);
    // nor Fuscus' army lost, nor Tettius Julianus' victory: his war has its own days
    expect(s.flags.fn_fuscus_killed).toBe(86);
    expect(s.flags.fn_tapae_julianus).toBe(88);
    expect(s.world.wars.includes(war)).toBe(true);
    at(s, 89, 5);
    war.progress = 40;
    s.pending = [];
    monthlyWars(s);
    expect(s.world.wars.includes(war)).toBe(false);
    expect(s.log.some((l) => l.text.startsWith('VICTORY: the war against the Dacians in Moesia is won under your command'))).toBe(true);
    expect(s.flags.wonWarAsCommander).toBe(1);
    // no blow from history fell on his war
    expect(s.log.some((l) => l.text.startsWith('DISASTER: Cornelius Fuscus'))).toBe(false);

    const t = game();
    t.player.command = command('pannonia');
    runMonths(t, [92, 4], [92, 4]);
    expect(t.flags.fn_iazyges_legion).toBe(92);
    const w2 = t.world.wars.find((w) => w.province === 'pannonia')!;
    at(t, 93, 0);
    w2.progress = 0;
    monthlyWars(t);
    expect(t.world.wars.includes(w2)).toBe(false);
    expect(t.player.command!.war).toBeUndefined();
    expect(t.log.some((l) => l.text.startsWith('PEACE: the war against the Iazyges in Pannonia ends in terms'))).toBe(true);
  });

  it('a Princeps who is the player reads the war plainly, without the emperor of history', () => {
    const s = game();
    s.princepsId = s.playerId;
    runMonths(s, [83, 4], [83, 5]);
    const line = s.log.find((l) => l.text.startsWith('WAR: The Germans across the Rhine'))!.text;
    expect(line).not.toContain('Domitian');
    expect(line).toBe(`WAR: The Germans across the Rhine take up arms against Rome in ${provinceNameIn('gallia_transalpina', 83)}.`);
  });
});

describe('R500: local trouble, never a war', () => {
  it('odds only under the emperors, where no war burns, for the man on the spot', () => {
    const s = game();
    at(s, 120, 3);
    expect(tumultusOdds(s, 'cilicia')).toBeGreaterThan(tumultusOdds(s, 'sicilia'));
    expect(tumultusOdds(s, 'sicilia')).toBeGreaterThanOrEqual(0.12);
    s.world.wars.push({ id: 'w_x', name: 'Isaurian brigands', province: 'cilicia', enemyStrength: 40, startedYear: 120, progress: 0, severity: 1 });
    expect(tumultusOdds(s, 'cilicia')).toBe(0);
    s.era = 'republic';
    expect(tumultusOdds(s, 'sicilia')).toBe(0);
    s.era = 'principate';
    expect(spotOf(s)).toBeUndefined();
    s.player.command = command('africa');
    expect(spotOf(s)).toEqual({ prov: 'africa', who: 'gov' });
    expect(kindsFor(s, 'africa', 'gov')).toEqual(['latrones', 'seditio', 'milites']);
    expect(kindsFor(s, 'sardinia', 'gov')).toContain('incursio');
    expect(kindsFor(s, 'asia', 'gov')).toEqual(['latrones', 'seditio']);
    for (const id of Object.keys(PROVINCES).filter((p) => !PROVINCES[p].theatre)) expect(localOf(id, 150), id).toBeDefined();
  });

  it('an incident falls due, waits for a quiet month, names its village, road and culprit, and puts nothing on the map', () => {
    const s = game();
    at(s, 120, 3);
    s.player.command = command('sardinia');
    s.flags.tumultusDue = s.stats.monthsPlayed;
    s.pending = [{ eventId: 'letter', ctx: {} }];
    tumultusMonthly(s);
    expect(s.pending.length).toBe(1);
    s.pending = [];
    tumultusMonthly(s);
    const e = s.pending[0];
    expect(e.eventId).toMatch(/^tumultus_/);
    expect(e.ctx.prov).toBe('sardinia');
    expect(localOf('sardinia', 120)!.villages).toContain(e.ctx.village);
    expect(String(e.ctx.road)).toContain('Karales');
    expect(String(e.ctx.culprit).length).toBeGreaterThan(2);
    expect(s.world.wars).toEqual([]);
    // one a year at most
    s.pending = [];
    s.flags.tumultusDue = s.stats.monthsPlayed;
    tumultusMonthly(s);
    expect(s.pending).toEqual([]);
  });

  it('every answer of every incident, for a governor, an officer and a soldier, states its numbers and leaves the wars alone', () => {
    const kinds = [...TUMULTUS_KINDS.map((k) => `tumultus_${k}`), 'tumultus_index'];
    for (const id of kinds) {
      const ev = EVENTS[id];
      expect(ev, id).toBeDefined();
      expect(ev.valid, id).toBeDefined();
      for (const who of ['gov', 'officer', 'soldier'] as const) {
        if (id === 'tumultus_index' && who === 'soldier') continue;
        for (let i = 0; i < ev.options.length; i++) {
          const s = game('trajan', 11 + i);
          at(s, 120, 4);
          s.player.money = 1_000_000;
          if (who === 'gov') s.player.command = command('sardinia');
          if (who === 'officer') s.player.staffPost = { governorId: 'x', province: 'sardinia', role: 'tribune', untilYear: 130 };
          if (who === 'soldier') s.player.soldier = { rank: 'miles', renown: 10, regard: 50, bond: 50, province: 'sardinia' } as unknown as GameState['player']['soldier'];
          const l = localOf('sardinia', 120)!;
          const c = { prov: 'sardinia', who, kind: id.slice(9), road: l.road, village: l.villages[0], city: l.city, fort: l.fort!, hills: l.hills!, culprit: l.names[0], v: 1, months: 5 };
          expect(ev.valid!(s, c), `${id} ${who}`).toBe(true);
          const o = ev.options[i];
          expect(o.hint, `${id} ${i}`).toBeDefined();
          expect(o.hint!(s, c), `${id} ${who} ${i}`).toMatch(/\d/);
          expect(o.blocked?.(s, c) ?? null, `${id} ${who} ${i}`).toBeNull();
          const text = o.effect(s, c);
          expect(text, `${id} ${who} ${i}: ${text}`).toMatch(/\d|bruises/);
          expect(text, `${id} ${who} ${i}`).not.toMatch(/undefined|NaN/);
          expect(s.world.wars, `${id} ${who} ${i}`).toEqual([]);
          expect(ev.text(s, c), `${id} ${who}`).not.toMatch(/undefined|NaN/);
        }
      }
    }
  });

  it('the scene is dropped once its man has left, or once a war comes to the province', () => {
    const s = game();
    at(s, 120, 4);
    s.player.command = command('africa');
    const c = { prov: 'africa', who: 'gov', village: 'Thugga', culprit: 'Miggin', road: 'the road', city: 'Carthage' };
    expect(EVENTS.tumultus_latrones.valid!(s, c)).toBe(true);
    s.world.wars.push({ id: 'w_y', name: 'the Moorish tribes', province: 'africa', enemyStrength: 50, startedYear: 120, progress: 0, severity: 2 });
    expect(EVENTS.tumultus_latrones.valid!(s, c)).toBe(false);
    s.world.wars = [];
    s.player.command = command('syria');
    expect(EVENTS.tumultus_latrones.valid!(s, c)).toBe(false);
  });
});

describe('R500: each day of a war told once, in a whole game', () => {
  // the coordinator's case (consultant review 37, L1): Domitian's Dacian war was told twice, once by the record and once
  // by the world's news (data/foreignNews.ts sabinus_killed, fuscus_killed, tapae_julianus)
  it('a game going through AD 83–89 tells the Chatti, Sabinus\' death, Fuscus\' death, Tapae and the peace once each', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 85, scenario: 'nero' } as never);
    s.rules = { ...DEFAULT_RULES };
    const seen = new Set(s.log);
    const told: GameState['log'] = [];
    while (s.year < 90 && !s.gameOver) {
      const pc = s.people[s.playerId];
      pc.health = 100; pc.alive = true;
      s.pending = [];
      endMonth(s);
      for (const e of s.log) if (!seen.has(e)) { seen.add(e); told.push(e); }
    }
    expect(s.year).toBe(90);
    const count = (...res: RegExp[]) => told.filter((e) => res.every((re) => re.test(e.text))).map((e) => `${e.year}/${e.month} ${e.text}`);
    expect(count(/Fuscus/, /killed/), 'Fuscus').toHaveLength(1);
    // his death (he is also consul of AD 84 on the fasti now, R527: those lines are not his death)
    expect(count(/Oppius Sabinus/, /killed|slain|death|dies/), 'Sabinus').toHaveLength(1);
    expect(count(/Dacians/, /cross(ed)? the Danube/), 'the Dacians cross').toHaveLength(1);
    expect(count(/Tapae/), 'Tapae').toHaveLength(1);
    expect(count(/peace with Decebalus|war against the Dacians in .+ ends in terms/), 'the peace').toHaveLength(1);
    expect(told.filter((e) => e.year === 83 && /Domitian comes to the Rhine|Caesar left for Gaul this spring|Germans across the Rhine take up arms/.test(e.text)), 'the Chatti').toHaveLength(1);
    expect(count(/Chatti sue for peace|war against the Germans across the Rhine in .+ ends in Roman victory/), 'the Chatti\'s end').toHaveLength(1);
    // the day falls in Fuscus' month, as the world's line has it
    expect(told.find((e) => /Fuscus/.test(e.text) && /killed/.test(e.text))).toMatchObject({ year: 86, month: 5 });
    // and the war is over by its date
    expect(s.sflags.lr_dacia85).toBe('done');
  }, 60_000);
});

describe('R500: Caesar\'s own war', () => {
  // the record leaves Trajan's Dacia quiet in AD 98 (data/world.ts: the Dacians' years are 85–89 and 101–106), so no raid
  // opens it; but a Caesar may will a war where no one raided, as Claudius did in Britain and Trajan in Dacia
  it('a quiet frontier is no raid\'s target, but Caesar may still make war on it; a consul may not', () => {
    const s = game('trajan');
    const def = POWER_DEFS.dacians;
    expect(raidTargets(s, def)).toEqual([]);
    expect(warTargets(s, def)).toEqual([]);
    s.princepsId = s.playerId;
    expect(warTargets(s, def).map((p) => p.id)).toContain('moesia');
    // nor while Rome already fights there
    s.world.wars.push({ id: 'wq', name: 'the Iazyges', province: 'moesia', enemyStrength: 40, startedYear: 98, progress: 0, severity: 1 } as War);
    expect(warTargets(s, def).map((p) => p.id)).not.toContain('moesia');
  });
});
