import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { backgroundDesc, BACKGROUNDS, createNewGame } from '../src/engine/newgame';
import { botMonth, type Persona } from '../src/sim/bots';
import { FASTI, readFasti } from '../src/data/fasti';
import { fastiInaugurated, fastiOnRails, fastiSeat, consulship } from '../src/engine/fasti';
import { namesakeClash, houseNameOk } from '../src/data/contemporaries';
import { historyCarriesSoon, makeLawMotion, resolveMotion, scheduleMotion } from '../src/engine/senate';
import { marriageCandidates, proposeMarriage } from '../src/engine/family';
import { femaleName } from '../src/data/names';
import { fullName, lawEnacted, shortName } from '../src/engine/util';
import type { GameState, Person } from '../src/engine/types';

const full = (p: Person) => [p.praenomen, p.nomen, p.cognomen].filter(Boolean).join(' ');
const real = (year: number) => FASTI[year].map((e) => readFasti(e).man).filter(Boolean).map((m) => [m!.praenomen, m!.nomen, m!.cognomen].filter(Boolean).join(' '));
const consuls = (s: GameState) => (s.magistrates.consul ?? []).map((id) => full(s.people[id])).sort();

/** Play a bot life until January of `year` (or the end), noting each January's consuls while history is on its rails. */
function liveTo(scenario: string, seed: number, year: number, persona: Persona = 'careerist', bg: 'nobilis' | 'plebs' = 'plebs'): { s: GameState; years: Record<number, string[]> } {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: bg, seed, scenario });
  const years: Record<number, string[]> = {};
  for (let i = 0; i < 12 * 80 && !s.gameOver && !(s.year === year && s.month === 0); i++) {
    if (s.month === 0 && fastiOnRails(s)) years[s.year] = consuls(s);
    botMonth(s, persona);
  }
  if (fastiOnRails(s)) years[s.year] = consuls(s);
  return { s, years };
}

describe('R527: the fasti name the real consuls while history runs true', () => {
  it('every Republican start opens under the year\'s real consuls', () => {
    for (const [sc, y] of [['hannibal', -218], ['gracchi', -140], ['social', -91], ['catiline', -63]] as const) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: 'plebs', seed: 11, scenario: sc });
      expect(s.year).toBe(y);
      expect(consuls(s)).toEqual(real(y).sort());
      // next year's real consuls are already in Rome, ready for the summer's elections
      expect(s.sflags[`fasti_${y + 1}`]?.split(',').filter((id) => s.people[id]).length).toBe(2);
    }
  });

  it('90 BC is the consulship of L. Julius Caesar and P. Rutilius Lupus, not of invented men', () => {
    let checked = 0;
    for (const seed of [1, 2, 3]) {
      const { years } = liveTo('social', seed, -86);
      for (const y of [-90, -89, -88, -87]) if (years[y]) { expect(years[y]).toEqual(real(y).sort()); checked++; }
      expect(years[-90]).toEqual(['Lucius Julius Caesar', 'Publius Rutilius Lupus']);
    }
    expect(checked).toBeGreaterThanOrEqual(9);
  }, 300_000);

  it('the Gracchan and Ciceronian years follow Broughton, and the year is named for them', () => {
    const g = liveTo('gracchi', 4, -134);
    for (const y of [-139, -138, -137, -136, -135]) if (g.years[y]) expect(g.years[y]).toEqual(real(y).sort());
    expect(Object.keys(g.years).length).toBeGreaterThanOrEqual(4);
    const c = liveTo('catiline', 5, -58);
    for (const y of [-62, -61, -60, -59]) if (c.years[y]) expect(c.years[y]).toEqual(real(y).sort());
    expect(c.years[-62]).toEqual(['Decimus Junius Silanus', 'Lucius Licinius Murena']);
    // the new-year line of the annals names them
    expect(c.s.log.some((l) => l.year === -62 && /A new year begins: 62 BC, the consulship of (D\. Junius Silanus and L\. Licinius Murena|L\. Licinius Murena and D\. Junius Silanus)\./.test(l.text))).toBe(true);
  }, 300_000);

  it('the fasti cover the years every start reaches, two consuls a year (one in 45 BC)', () => {
    for (const [a, b] of [[-218, -195], [-140, -100], [-91, -44], [68, 120]]) for (let y = a; y <= b; y++) {
      expect(FASTI[y], `${y}`).toBeTruthy();
      expect(FASTI[y].length).toBe(y === -45 ? 1 : 2);
    }
  });

  it('a consulship of the player\'s passes over one man of history, and the years after keep to theirs (R545d: it used to set the elections free for good)', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: 'nobilis', seed: 7, scenario: 'social' });
    const next = s.sflags['fasti_-90'].split(',');
    expect(fastiSeat(s, next[0], 'consul', -91)).toBe(true);
    s.year = -90;
    s.magistrates.consul = [s.playerId, next[1]];
    fastiInaugurated(s);
    expect(fastiOnRails(s)).toBe(true);
    expect(s.sflags['fastiOut_-90']).toBe(`${next[0]}~Lucius|Julius|Caesar~${s.playerId}`);
    expect(fastiSeat(s, next[1], 'consul', -91)).toBe(true);
    // the real men taking their own seats changes nothing
    const t = createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: 'nobilis', seed: 7, scenario: 'social' });
    t.year = -90;
    t.magistrates.consul = t.sflags['fasti_-90'].split(',');
    fastiInaugurated(t);
    expect(fastiOnRails(t)).toBe(true);
  });

  it('a throne off history\'s course ends the rails; one man\'s exile, the timeline\'s bookkeeping and the player\'s sides do not', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: 'plebs', seed: 8, scenario: 'gracchi' });
    expect(fastiOnRails(s)).toBe(true);
    s.sflags.tl_init = '1';
    s.sflags.tl_side = 'rome';
    expect(fastiOnRails(s)).toBe(true);
    // one famous man's exile is a divergence, but the fasti seat a living consul in his place
    s.sflags.tl_since = String(s.year);
    s.sflags.tl_off_macedonicus = `exiled:${s.year}`;
    expect(fastiOnRails(s)).toBe(true);
    // a throne off history's course ends them
    const usurper = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.gender === 'm' && (p.birthYear ?? 0) < s.year - 30)!;
    s.princepsId = usurper.id;
    usurper.currentOffice = 'princeps';
    s.sflags.tl_throne = usurper.id;
    s.sflags.tl_throneOn = '0';
    expect(fastiOnRails(s)).toBe(false);
  });

  it('under the emperors a year opened by an emperor bears his name', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: 'nobilis', seed: 9, scenario: 'trajan' });
    expect(consulship(s, true)).toBe('the consulship of Nerva and Trajan');
    expect(s.log.some((l) => l.text === 'The year bears the names of its consuls, Nerva and Trajan.')).toBe(true);
    const n = createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: 'nobilis', seed: 9, scenario: 'nero' });
    expect(consuls(n)).toEqual(['Publius Galerius Trachalus', 'Tiberius Catius Silius Italicus']);
  });
});

describe('R527: no namesake holds a famous man\'s offices', () => {
  const man = (praenomen: string, nomen: string, cognomen?: string): Person => ({ praenomen, nomen, cognomen, gender: 'm' } as Person);

  it('the reported anachronisms are caught', () => {
    expect(namesakeClash(man('Marcus', 'Calpurnius', 'Bibulus'), -135)).toBeTruthy();
    expect(namesakeClash(man('Gaius', 'Appuleius', 'Saturninus'), -70)).toBeTruthy();
    expect(namesakeClash(man('Gaius', 'Sempronius', 'Gracchus'), -91)).toBeTruthy();
    expect(namesakeClash({ ...man('Marcus', 'Calpurnius', 'Bibulus'), hist: 'bibulus' }, -59)).toBeUndefined();
    expect(namesakeClash(man('Marcus', 'Calpurnius', 'Bibulus'), -59, true)).toBeUndefined(); // a real man of the fasti
    expect(namesakeClash(man('Lucius', 'Calpurnius', 'Piso'), -70)).toBeUndefined();
    expect(houseNameOk('Sempronius', 'Gracchus', -140)).toBe(true);
    expect(houseNameOk('Sempronius', 'Gracchus', -91)).toBe(false);
  });

  it('houses are not founded out of their years', () => {
    for (const [sc, bad] of [['gracchi', 'Bibulus'], ['social', 'Gracchus'], ['catiline', 'Saturninus']] as const) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: 'plebs', seed: 3, scenario: sc });
      expect(Object.values(s.families).some((f) => !f.isPlayer && f.cognomen === bad), `${sc} ${bad}`).toBe(false);
    }
  });

  it('bot lives: every office any man holds fits the famous men\'s real careers', () => {
    const hits: string[] = [];
    for (const [sc, seed, persona] of [['gracchi', 21, 'careerist'], ['social', 22, 'demagogue'], ['catiline', 23, 'careerist'], ['hannibal', 24, 'random'], ['nero', 25, 'careerist']] as const) {
      const s = createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: 'nobilis', seed, scenario: sc });
      const start = s.year;
      for (let i = 0; i < 12 * 30 && !s.gameOver; i++) botMonth(s, persona);
      for (const p of Object.values(s.people)) {
        if (p.gender !== 'm' || p.id === s.playerId || s.families[p.familyId]?.isPlayer) continue;
        for (const o of p.offices) {
          if (o.year < start || o.office === 'princeps') continue;
          const why = namesakeClash(p, o.year, !!s.sflags[`fastiMan_${p.id}`]);
          if (why) hits.push(`${sc}: ${fullName(p)} ${o.office} ${o.year} (${why})`);
        }
      }
    }
    expect(hits).toEqual([]);
  }, 600_000);
});

describe('R527: the Senate does not vote on what history has already made law', () => {
  it('a bill overtaken by history is dropped, not rejected', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: 'nobilis', seed: 31, scenario: 'social' });
    const consul = s.people[s.magistrates.consul![0]];
    s.senate.motion = makeLawMotion(s, 'lex_civitate', consul);
    s.laws.push({ id: 'lex_civitate', enactedYear: s.year, proposerId: '' }); // the Lex Julia passes while the House debates
    const n = s.log.length;
    expect(resolveMotion(s)).toBe(false);
    const said = s.log.slice(n).map((l) => l.text).join(' ');
    expect(said).toMatch(/dropped without a vote: the .* is already law\./);
    expect(said).not.toMatch(/REJECTED/);
    expect(s.senate.history.some((h) => /Civitate|citizenship/i.test(h.title) && !h.passed && h.year === s.year)).toBe(false);
  });

  it('no senator moves a law history is about to carry', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: 'nobilis', seed: 32, scenario: 'social' });
    s.year = -90; s.month = 2;
    expect(historyCarriesSoon(s, 'lex_civitate')).toBe(true);
    s.year = -93;
    expect(historyCarriesSoon(s, 'lex_civitate')).toBe(false);
    s.year = -90;
    for (let i = 0; i < 400; i++) { s.senate.motion = undefined; scheduleMotion(s); expect((s.senate as { motion?: { lawId?: string } }).motion?.lawId).not.toBe('lex_civitate'); }
  });

  it('the powers of the Princeps are voted on his accession, never refused, never moved again', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: 'nobilis', seed: 33, scenario: 'nero' });
    scheduleMotion(s);
    expect(lawEnacted(s, 'lex_de_imperio')).toBe(true);
    const nero = s.princepsId!;
    const galba = s.sflags.pretender!;
    s.princepsId = galba;
    const n = s.log.length;
    scheduleMotion(s);
    expect(s.log.slice(n).some((l) => l.text.startsWith(`The Senate votes ${shortName(s.people[galba])} all the powers`))).toBe(true);
    expect(nero).not.toBe(galba);
    for (let i = 0; i < 300; i++) { s.senate.motion = undefined; scheduleMotion(s); expect((s.senate as { motion?: { lawId?: string } }).motion?.lawId).not.toBe('lex_de_imperio'); }
    // a bot life through the Year of the Four Emperors: no vote against it
    const t = createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: 'nobilis', seed: 34, scenario: 'nero' });
    for (let i = 0; i < 12 * 4 && !t.gameOver; i++) botMonth(t, 'careerist');
    expect(t.senate.history.filter((h) => /Lex de Imperio/.test(h.title) && !h.passed)).toEqual([]);
  }, 120_000);
});

describe('R527: a woman bears her father\'s name and is given by his house', () => {
  it('a widow is offered by the house of her birth, not her late husband\'s', () => {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: 'nobilis', seed: 41, scenario: 'social' });
    s.people[s.playerId].birthYear = s.year - 24; // nobody marries before eighteen (R701a)
    // make every wife of another house a widow of marriageable age
    for (const w of Object.values(s.people)) {
      const fam = s.families[w.familyId];
      if (w.gender !== 'f' || fam.isPlayer || femaleName(fam.nomen) === w.nomen || !w.spouseId) continue;
      const h = s.people[w.spouseId]; h.spouseId = undefined; w.spouseId = undefined; w.birthYear = s.year - 25;
    }
    const list = marriageCandidates(s, s.playerId);
    const widows = list.filter((m) => femaleName(s.families[m.person.familyId].nomen) !== m.person.nomen);
    expect(widows.length).toBeGreaterThan(0);
    for (const m of list) {
      const house = s.families[m.houseId!];
      const ok = femaleName(house.nomen) === m.person.nomen || m.familyName.endsWith('(widow of the house)');
      expect(ok, `${m.person.nomen} of ${m.familyName}`).toBe(true);
    }
    const back = widows.find((m) => m.houseId !== m.person.familyId)!;
    expect(back).toBeTruthy();
    s.player.actionsLeft = 3;
    proposeMarriage(s, s.playerId, back.person.id);
    expect(femaleName(s.families[back.houseId!].nomen)).toBe(back.person.nomen);
  });
});

describe('R527: the start text knows its age', () => {
  it('no "natural rulers of the Republic" under the emperors, and the Republic keeps its line', () => {
    expect(backgroundDesc('nobilis', 'nero')).not.toMatch(/Republic/);
    expect(backgroundDesc('nobilis', 'constantine')).not.toMatch(/Republic/);
    expect(backgroundDesc('nobilis', 'social')).toBe(BACKGROUNDS.nobilis.desc);
    expect(backgroundDesc('heir', 'trajan')).toMatch(/^Your father was consul four years ago/);
    expect(backgroundDesc('heir', 'gracchi')).toBe(BACKGROUNDS.heir.desc);
  });
});
