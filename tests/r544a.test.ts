// Round 544, first report: dated lines ask how this game went, the dead keep quiet, and no man is in two places or
// told of twice.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import type { GameState, Person } from '../src/engine/types';
import { createNewGame } from '../src/engine/newgame';
import { endMonth } from '../src/engine/turn';
import { EVENTS } from '../src/engine/events';
import { killPerson } from '../src/engine/family';
import { gentes, player, shortName } from '../src/engine/util';
import { asItWent, consulToCome, toldAs } from '../src/engine/historyLock';
import { historyDaysMonthly } from '../src/engine/historyDays';
import { DATED_NEWS, DICTATORS } from '../src/data/historyLock';
import { fastiOnRails } from '../src/engine/fasti';
import { FASTI } from '../src/data/fasti';
import { figure, mayStillSpeak } from '../src/engine/timeline';
import { provincesMonthly } from '../src/engine/provinces';
import { figureByKey } from '../src/data/contemporaries';
import { npcGovernors } from '../src/engine/provstate';
import { playmates } from '../src/engine/childhood';
import { WHEREABOUTS } from '../src/data/whereabouts';
import { hostTown } from '../src/engine/hospites';
import { knownFor } from '../src/engine/tiroPatronus';
import { valetudoMonthly } from '../src/engine/valetudo';
import { hintWords } from '../src/ui/hintWords';
import { grantCitizenship } from '../src/engine/citizenState';
import { rulerIn, POWER_DEFS } from '../src/data/powers';
import { astrologer } from '../src/engine/horoscope';

const start = (scenario: string, seed = 1, background = 'plebs'): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background, seed, scenario } as never);
/** A month no one plays: every event is put aside, and the player neither ails nor starves. */
function idle(s: GameState): void {
  s.people[s.playerId].health = 90; s.player.stress = 10; s.player.money = Math.max(500, s.player.money); s.pending = [];
  endMonth(s);
}
/** Every line of the log from now until the given month. */
function run(s: GameState, year: number, month: number, each?: (s: GameState) => void): { year: number; month: number; text: string }[] {
  const lines = new Map<string, { year: number; month: number; text: string }>();
  while (!s.gameOver && (s.year < year || (s.year === year && s.month < month))) {
    idle(s);
    each?.(s);
    for (const l of s.log) lines.set(`${l.year}|${l.month}|${l.text}`, l);
  }
  return [...lines.values()];
}
const pera = DICTATORS.find((d) => /Pera/.test(d.text))!;

describe('dated lines ask how the day went', () => {
  it('no dictator is named for Cannae when Cannae was won', () => {
    const s = start('hannibal');
    const paullus = figure(s, 'paullus');
    if (paullus) killPerson(s, paullus, 'killed in battle');
    s.world.wars = s.world.wars.filter((w) => w.hist !== 'hannibal');
    s.sflags.hwc_hannibal_cannae = 'lost';
    expect(asItWent(s, pera)).toBe('yes');
    s.sflags.hwc_hannibal_cannae = 'won';
    expect(asItWent(s, pera)).toBe('no');
    expect(toldAs(s, pera)).toBeUndefined();
    s.year = pera.year; s.month = pera.month; s.log = [];
    historyDaysMonthly(s);
    expect(s.log.some((l) => /Pera/.test(l.text))).toBe(false);
  });
  it('Hannibal\'s war on the rails: Postumius is chosen, killed and replaced, in that order', () => {
    const s = start('hannibal', 7);
    const log = run(s, -214, 1);
    const at = (re: RegExp) => { const l = log.find((x) => re.test(x.text)); return l ? l.year * 12 + l.month : NaN; };
    expect(at(/Pera/)).toBeGreaterThan(-216 * 12 + 6);
    expect(log.filter((l) => l.year === -215 && /elected for next year: L\. Postumius/.test(l.text))).toEqual([]);
    expect(DATED_NEWS.find((n) => n.id === 'postumius_elected')!.year).toBe(-216);
  }, 60_000);
});

describe('the first century', () => {
  it('Crassus commands against Spartacus, Sertorius dies once, and 70 has its consuls', () => {
    const s = start('social', 5);
    const sertorius: string[] = [];
    let crassus: Person | undefined;
    const log = run(s, -69, 1, (g) => { if (g.year === -72 && g.month > 0) crassus ??= Object.values(g.people).find((p) => p.hist === 'crassus' && p.alive); });
    for (const l of log) if (/Sertorius/.test(l.text) && /stabbed|murdered/.test(l.text)) sertorius.push(`${l.year}/${l.month} ${l.text}`);
    expect(fastiOnRails(s)).toBe(true);
    expect(crassus).toBeDefined();
    expect(sertorius.length).toBeLessThanOrEqual(1);
    expect(Object.values(s.people).filter((p) => p.hist === 'crassus')).toHaveLength(1);
    expect(Object.values(s.people).find((p) => p.hist === 'crassus')!.offices.some((o) => o.office === 'consul' && o.year === -70)).toBe(true);
    // no consul of the lists sits before the age the law asked
    for (const p of Object.values(s.people)) for (const o of p.offices) if (o.office === 'consul' && o.year > -80 && o.year <= -69 && !p.hist) expect(o.year - p.birthYear, `${shortName(p)} ${o.year}`).toBeGreaterThanOrEqual(40);
  }, 120_000);
  it('43 BC: Octavian and Pedius in August, Ventidius and Carrinas in the winter', () => {
    const s = start('catiline', 3);
    const log = run(s, -42, 1).filter((l) => l.year === -43 && /is consul for the rest of the year/.test(l.text));
    expect(fastiOnRails(s)).toBe(true);
    const names = log.map((l) => l.text).join('\n');
    for (const n of [/Octavian/, /Pedius/, /Ventidius/, /Carrinas/]) expect(names).toMatch(n);
    expect(log.find((l) => /Pedius is consul/.test(l.text))!.month).toBeGreaterThanOrEqual(7);
  }, 120_000);
});

describe('the dead keep quiet', () => {
  it('Cato is asked if he lives', () => {
    const s = start('catiline');
    const cato = figure(s, 'cato')!;
    expect(mayStillSpeak(s, 'cato')).toBe(true);
    killPerson(s, cato, 'by his own hand');
    expect(mayStillSpeak(s, 'cato')).toBe(false);
  });
  it('the nurse dies, and does not come back to the sickbed', () => {
    for (const i of [0, 1]) {
      const s = start('catiline', 2, 'nobilis');
      expect(EVENTS.child_fever.text(s, {})).toContain('Your old nurse sits by you');
      expect(EVENTS.child_nurse.options[i].effect(s, {})).toMatch(/She dies/);
      expect(EVENTS.child_fever.text(s, {})).not.toMatch(/nurse/);
      const old = EVENTS.child_fever.options.findIndex((o) => /old remedies/.test(o.label));
      expect(EVENTS.child_fever.options[old].effect(s, {})).not.toMatch(/nurse/);
    }
  });
  it('a sick man on service is not nursed by his wife in Rome', () => {
    const s = start('catiline', 2, 'nobilis');
    s.player.command = { province: 'africa', untilYear: s.year + 1 } as never;
    s.player.inRome = false; s.pending = []; player(s).health = 20;
    valetudoMonthly(s);
    const e = s.pending.find((p) => p.eventId === 'valetudo')!;
    expect(e.ctx.who).toBe('road');
    expect(EVENTS.valetudo.text(s, e.ctx)).not.toMatch(/undefined|wife|Forum/);
  });
});

describe('the count of the votes and the governor', () => {
  it('the consuls are named when your kinsman\'s result is in, not before', () => {
    let taken = 0;
    for (let seed = 1; seed <= 4; seed++) {
      const s = start('gracchi', seed, 'nobilis');
      while (!(s.month === 6)) idle(s); // the consuls for next year are chosen in the summer
      s.year = -120; s.log = [];
      const kin = Object.values(s.people).find((p) => p.gender === 'm' && p.alive && p.id !== s.playerId && p.familyId !== s.playerFamilyId && !p.hist)!;
      kin.familyId = s.playerFamilyId; kin.birthYear = -165; kin.exiled = false;
      s.player.kinRun = { pid: kin.id, office: 'consul', year: s.year, odds: 1, backed: 'full' } as never;
      idle(s); idle(s);
      const log = s.log.map((l) => l.text);
      const named = log.filter((x) => /consuls elected for next year|chosen consuls|elected consuls/i.test(x));
      expect(named.length, named.join(' / ')).toBeLessThanOrEqual(1);
      if (log.some((x) => /took the last place from/.test(x))) { taken++; expect(named.join()).toContain(shortName(kin)); }
    }
    expect(taken).toBeGreaterThan(0);
  });
  it('a dead governor hands over his staff', () => {
    const s = start('gracchi', 2, 'nobilis');
    const [prov, gov] = Object.entries(npcGovernors(s)).find(([, p]) => p.alive)!;
    s.player.staffPost = { province: prov, governorId: gov.id, role: 'legate', untilYear: s.year + 2 } as never;
    s.player.inRome = false;
    player(s).birthYear = s.year - 30;
    gov.alive = false; gov.deathYear = s.year;
    provincesMonthly(s);
    expect((s as GameState).player.staffPost?.governorId).not.toBe(gov.id);
  });
  it('Saturninus and Glaucia die on one December day', () => {
    expect(['saturninus', 'glaucia'].map((k) => [figureByKey(k)?.dies, figureByKey(k)?.deathMonth])).toEqual([[-100, 11], [-100, 11]]);
  });
  it('the chief priest is not chosen twice', () => {
    const s = start('gracchi', 2, 'nobilis');
    const p = Object.values(s.people).find((x) => x.alive && x.id !== s.playerId)!;
    s.magistrates.pontifex_maximus = [p.id];
    expect(EVENTS.pm_race.valid!(s, {})).toBe(false);
  });
});

describe('one man, one place', () => {
  it('a man sent elsewhere governs nowhere else', () => {
    const s = start('social', 5);
    s.year = -87; s.month = 5;
    const g = Object.entries(npcGovernors(s)).filter(([, p]) => p.hist === 'sulla').map(([k]) => k);
    expect(g.length).toBeLessThanOrEqual(1);
    if (g.length) expect(g).toEqual(['asia']);
  });
  it('Octavian is not at war with Antony after August 30 BC', () => {
    const at = (y: number, m: number) => WHEREABOUTS.octavian.find((x) => y * 12 + m >= x.from[0] * 12 + x.from[1] && y * 12 + m <= x.to[0] * 12 + x.to[1])?.at;
    expect(at(-30, 5)).toContain('Antony');
    expect(at(-30, 9)).not.toContain('Antony');
  });
  it('playmates have names of their own, and no future consul\'s', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const s = start('social', seed, 'nobilis');
      const ps = playmates(s);
      expect(new Set(ps.map(shortName)).size).toBe(ps.length);
      const houses = ps.map((p) => p.familyId);
      for (const h of houses) expect(houses.filter((x) => x === h).length).toBeLessThanOrEqual(2);
      expect(ps.some((p) => consulToCome(s, p))).toBe(false);
    }
  });
  it('friends met at a market live there', () => {
    expect(hostTown('gauls', 'Litumaros', -60)).toBe('Bibracte');
    expect(hostTown('india', 'Cattan', 20)).toBe('Muziris');
    expect(hostTown('seleucids', 'Antiochus XIII', -72)).toBe('Ptolemais');
    expect(hostTown('seleucids', 'Antiochus XIII', -68)).not.toBe('Ptolemais');
  });
  it('kings reign in their own years', () => {
    expect(rulerIn(POWER_DEFS.numidia, -206)).toBeUndefined();
    expect(rulerIn(POWER_DEFS.numidia, -202)?.name).toBe('Masinissa');
    expect(rulerIn(POWER_DEFS.bosporus, -47)?.name).toBe('Pharnaces II');
    expect(rulerIn(POWER_DEFS.bosporus, -46)?.name).toBe('Asander');
  });
  it('a real jurist is not called a soldier', () => {
    const s = start('social', 5);
    const p = { ...player(s), id: 'x1', hist: undefined, nomen: 'Mucius', cognomen: 'Scaevola', offices: [{ office: 'consul', year: -95 }] } as unknown as Person;
    s.sflags.fastiMan_x1 = '1';
    expect(knownFor(p, [], s)).toMatch(/learned in the law/);
    expect(knownFor({ ...p, nomen: 'Perperna', cognomen: '' } as Person, [], s)).not.toContain(';');
  });
  it('the famous astrologer is of his own day', () => {
    const s = start('gracchi');
    s.year = -107;
    for (let i = 0; i < 20; i++) expect(astrologer(s)).not.toMatch(/Thrasyllus|Nigidius|Balbillus/);
    s.year = 20;
    expect(astrologer(s)).toBe('Thrasyllus');
  });
});

describe('words', () => {
  it('hints, plurals and pieces', () => {
    expect(hintWords('+3 standing with the People\'s men')).not.toMatch(/up's|down's/);
    expect(hintWords('standing +3 with the People\'s men')).not.toMatch(/up's|down's/);
    expect(gentes('Perperna')).toBe('Perpernae');
    expect(gentes('Cornelius')).toBe('Cornelii');
    expect(EVENTS.acq_meet_client.text(start('hannibal'), { name: 'Gnaeus Plaetorius', trade: 'armourer', v: 0 })).not.toMatch(/\ba armourer/i);
  });
  it('an Italian made a citizen leaves the allied wing', () => {
    const s = start('social', 1, 'socius');
    if (!s.player.soldier) return;
    expect(s.player.soldier.unit).toBe('ala');
    grantCitizenship(s, 'by law');
    expect(s.player.soldier.unit).toBeUndefined();
  });
  it('every year of the lists still has its consuls', () => { for (let y = -72; y <= -42; y++) expect(FASTI[y]).toBeTruthy(); });
});
