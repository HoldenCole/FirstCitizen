// Round 541: while a game's history runs on its rails the dice do not contradict what is known (data/historyLock.ts,
// engine/historyLock.ts, engine/historyDays.ts, data/fasti.ts). Games no one plays, from every start, against the tables.
import { entryMonth } from '../src/engine/romanYear';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { endMonth } from '../src/engine/turn';
import { EVENTS } from '../src/engine/events';
import { eponyms, fastiOnRails, isFastiMan } from '../src/engine/fasti';
import { killPerson } from '../src/engine/family';
import { addYears, shortName } from '../src/engine/util';
import { chiefPriestOf, censorsDue, coloniesNow, deathOf, diceMayMove, electionNews, freeMen, lockedMortality, provinceFoe, realMan, seat } from '../src/engine/historyLock';
import { frontierWarOdds } from '../src/engine/military';
import { raidChance } from '../src/engine/foreign';
import { FASTI, readFasti } from '../src/data/fasti';
import { CENSORS, CHIEF_PRIESTS, COLONY_YEARS, DATED_LAWS, DEATHS, DICTATORS, FIRST_MEN, FREE_LAWS, NO_NAMES, PROVINCE_WARS, SUFFECTS } from '../src/data/historyLock';
import { figureOf, houseNameOk } from '../src/data/contemporaries';
import { SCENARIOS } from '../src/data/scenarios';
import { LAWS } from '../src/data/laws';
import { PROVINCES } from '../src/data/world';
import { ARCS } from '../src/engine/arcs';
import type { GameState, Person } from '../src/engine/types';

const start = (scenario: string, seed = 1): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Plautius', background: 'plebs', seed, scenario } as never);
/** A month no one plays: every event is put aside, and the player neither ails nor starves. */
function idle(s: GameState): void {
  s.people[s.playerId].health = 90; s.player.stress = 10; s.player.money = Math.max(500, s.player.money); s.pending = [];
  endMonth(s);
}
const key = (p: Pick<Person, 'praenomen' | 'nomen' | 'cognomen'>) => `${p.praenomen}|${p.nomen}|${p.cognomen ?? ''}`;
const bare = (e: string) => e.replace('!', '').split('@')[0];
const scripted = new Set(Object.values(ARCS).flatMap((a) => a.scripted ?? []));
/** laws an arc or the old dated beats carry in their own years */
const BEATS: Record<string, number[]> = { lex_agraria: [-133, -59], lex_frumentaria: [-123], lex_civitate: [-90], lex_cornelia_magistratibus: [-81], lex_tribunicia_limit: [-81], lex_gabinia: [-67], lex_repetundae: [-149] };

const YEARS = 16;
describe('a game no one plays keeps to the record', () => {
  for (const sc of SCENARIOS) {
    it(`${sc.id}: ${YEARS} years`, () => {
      const s = start(sc.id, 541);
      const lines = new Map<string, { year: number; month: number; text: string }>();
      const inForce = new Map(s.laws.map((l) => [l.id, l.enactedYear]));
      let checked = 0;
      const wrong: string[] = [];
      const say = (cond: boolean, t: string) => { if (!cond) wrong.push(`${s.year}/${s.month + 1}: ${t}`); };
      for (let m = 0; m < YEARS * 12 && !s.gameOver; m++) {
        idle(s);
        for (const l of s.log) lines.set(`${l.year}|${l.month}|${l.text}`, l);
        say(fastiOnRails(s), `off the rails: ${s.sflags.fasti_driftWhy ?? 'the throne'}`);
        for (const l of s.laws) if (!inForce.has(l.id)) {
          inForce.set(l.id, l.enactedYear);
          const years = [...DATED_LAWS.filter((d) => d.id === l.id && d.act === 'law').map((d) => d.year), ...(BEATS[l.id] ?? [])];
          say(FREE_LAWS.has(l.id) || l.id === 'lex_de_imperio' || years.includes(l.enactedYear), `${l.id} enacted in ${l.enactedYear}`);
        }
        // the month after they enter office: April before 153 BC, February after; in 53 and 52 BC they came in July and August (R610)
        if (s.month !== (({ [-53]: 7, [-52]: 8 } as Record<number, number>)[s.year] ?? entryMonth(s.year) + 1)) continue;
        // the consuls of the year, as the city names it
        const list = FASTI[s.year];
        const men = list.map((e) => readFasti(e).man).filter((x) => !!x).map((x) => `${x!.praenomen}|${x!.nomen}|${x!.cognomen ?? ''}`);
        const sat = Object.values(s.people).filter((p) => p.offices.some((o) => o.office === 'consul' && o.year === s.year)).map(key);
        for (const k of men) say(sat.includes(k), `${k} is not consul`);
        if (men.length === list.length && s.year < -27) say(sat.length === list.length || !!SUFFECTS[s.year], `consuls ${sat.join(', ')}`);
        checked++;
        // the censors of the Republic
        const cens = Object.values(s.people).filter((p) => p.offices.some((o) => o.office === 'censor' && o.year === s.year)).map(key).sort();
        if (s.year < -27) say(JSON.stringify(cens) === JSON.stringify((CENSORS[s.year] ?? []).map(bare).sort()), `censors ${cens.join(', ')}`);
        // the first man of the Senate is one the censors named
        const ps = s.senate.princepsSenatus && s.people[s.senate.princepsSenatus];
        if (ps && s.year < -27) say(Object.values(FIRST_MEN).some((n) => bare(n) === key(ps)), `first man ${key(ps)}`);
        const pm = s.magistrates.pontifex_maximus?.[0];
        if (pm && s.year < -27) say(CHIEF_PRIESTS.some(([, n]) => bare(n) === key(s.people[pm])) || !!s.people[pm].hist, `chief priest ${key(s.people[pm])}`);
      }
      // the dead died when they died, and no one outlives his year
      for (const p of Object.values(s.people)) {
        const f = figureOf(p), d = deathOf(s, p);
        const dies = p.hist ? (f?.diesIn || scripted.has(p.hist) ? undefined : f?.dies) : d && !d.after && !d.battle ? d.dies : undefined;
        if (dies === undefined || dies < sc.year) continue;
        if (p.alive) { if (dies < s.year) wrong.push(`${key(p)} is alive, and died in ${dies}`); } else if (p.deathYear !== dies) wrong.push(`${key(p)} died in ${p.deathYear}, not ${dies}`);
      }
      for (const l of lines.values()) {
        const law = /^PASSED[^:]*: (Repeal (?:of )?)?(.*?) — /.exec(l.text);
        const id = law && Object.values(LAWS).find((x) => l.text.includes(x.name))?.id;
        if (id && !FREE_LAWS.has(id)) wrong.push(`${l.year}: ${l.text}`);
        const war = /^WAR: (.*?) rises? in (.*?)(?: —|\.|$)/.exec(l.text);
        if (war && l.year < -27 && !PROVINCE_WARS.some((w) => w.from <= l.year && l.year <= w.to && w.foe === war[1])) wrong.push(`${l.year}: ${l.text}`);
        if (/^REVOLT:|^SERVILE WAR:|cross into [^.]*!|Grant a Triumph/.test(l.text)) wrong.push(`${l.year}: ${l.text}`);
        const c = /Censure (.*?) for Misgovernment|Build (.*?)'s Temple/.exec(l.text);
        if (c && Object.values(s.people).some((p) => shortName(p) === (c[1] ?? c[2]) && (p.hist || isFastiMan(s, p.id)) && !Object.values(s.people).some((q) => q !== p && !q.hist && !isFastiMan(s, q.id) && shortName(q) === shortName(p)))) wrong.push(`${l.year}: ${l.text}`);
        // the summer's news never names a man who does not take office, and from 284 no one is elected
        if (/consuls elected for next year/.test(l.text) && l.year >= 284) wrong.push(`${l.year}: ${l.text}`);
      }
      expect(wrong).toEqual([]);
      expect(checked).toBe(YEARS);
    }, 240_000);
  }
});

describe('the consuls', () => {
  it('has every year the starts reach and forty after', () => {
    for (const sc of SCENARIOS) for (let i = 0, y = sc.year; i <= 40; i++, y = addYears(y, 1)) expect(FASTI[y], `${sc.id} ${y}`).toBeTruthy();
    expect(FASTI[253]).toEqual(['*volusianus=Volusianus', 'Lucius|Valerius|Poplicola Balbinus Maximus']);
    expect(FASTI[314]).toEqual(['Gaius|Ceionius|Rufius Volusianus', '|Petronius|Annianus']);
    expect(FASTI[-69].join()).toContain('Hortensius');
  });
  it('the summer names the men of January, or no one', () => {
    const s = start('nero');
    while (!(s.year === 68 && s.month === 7)) idle(s);
    expect(s.log.some((l) => l.text === 'The consuls elected for next year: Galba and T. Vinius Rufinus.')).toBe(true);
    const d = start('decius');
    while (!(d.year === 253 && d.month === 7)) idle(d);
    const said = d.log.filter((l) => l.month === 6 && /next year/.test(l.text)).map((l) => l.text);
    expect(said).toEqual(['The consuls elected for next year: Decius and Herennius Etruscus.', 'The consuls elected for next year: Gallus and Volusianus.', 'The consuls elected for next year: Volusianus and L. Valerius Poplicola Balbinus Maximus.', NO_NAMES[254]]);
  });
  it('from Diocletian on the emperors name them', () => {
    const s = start('constantine');
    s.year = 313; s.month = 6;
    expect(electionNews(s, 'consul', ['A', 'B'], false)).toMatch(/^The emperors have named the consuls for next year: /);
    s.year = 330;
    expect(electionNews(s, 'consul', ['A', 'B'], false)).toMatch(/^The emperor has named/);
    // a poll the player stood in is told by its own result
    expect(electionNews(s, 'consul', ['A', 'B'], true)).toContain('A and B');
  });
  it('no text of the tables decorates itself or cites its source', () => {
    for (const t of [...Object.values(NO_NAMES), ...DATED_LAWS.map((x) => x.text), ...DICTATORS.map((x) => x.text), ...DEATHS.map((x) => x.how)]) expect(t).not.toMatch(/ [—–] |Livy|Appian|Plutarch|\bcf\./);
  });
});

describe('Hannibal\'s war', () => {
  it('gives 217 its suffect, Cannae its dictator and no suffect, and 214 its censors', () => {
    const s = start('hannibal', 7);
    while (!(s.year === -213 && s.month === 2)) idle(s);
    const consuls = (y: number) => Object.values(s.people).filter((p) => p.offices.some((o) => o.office === 'consul' && o.year === y)).map(key).sort();
    expect(consuls(-217)).toEqual(['Gaius|Flaminius|', 'Gnaeus|Servilius|Geminus', 'Marcus|Atilius|Regulus']);
    expect(consuls(-216)).toEqual(['Gaius|Terentius|Varro', 'Lucius|Aemilius|Paullus']);
    expect(Object.values(s.people).filter((p) => p.offices.some((o) => o.office === 'dictator' && o.year === -216)).map(key).sort()).toEqual(['Marcus|Fabius|Buteo', 'Marcus|Junius|Pera']);
    const geminus = Object.values(s.people).find((p) => key(p) === 'Gnaeus|Servilius|Geminus' && p.offices.some((o) => o.office === 'consul' && o.year === -217))!;
    expect(geminus.alive).toBe(false);
    expect(geminus.deathYear).toBe(-216);
    // one Regulus: the suffect of 217 is the censor of 214
    expect(Object.values(s.people).filter((p) => key(p) === 'Marcus|Atilius|Regulus' && isFastiMan(s, p.id)).length).toBe(1);
    expect(s.magistrates.censor ?? []).toEqual([]); // Philus is dead, and Regulus has laid the office down
    expect(s.laws.map((l) => l.id)).toEqual(expect.arrayContaining(['lex_claudia', 'lex_oppia']));
  }, 60_000);
  it('has its chief priest from the first day', () => {
    const s = start('hannibal');
    expect(key(s.people[s.magistrates.pontifex_maximus![0]])).toBe('Lucius|Cornelius|Lentulus Caudinus');
  });
});

describe('men of history and the dice', () => {
  it('a recorded death is certain in its year and impossible before it', () => {
    const s = start('hannibal');
    const g = Object.values(s.people).find((p) => key(p) === 'Gnaeus|Servilius|Geminus' && isFastiMan(s, p.id))!;
    expect(deathOf(s, g)?.dies).toBe(-216);
    expect(lockedMortality(s, g)).toBe(0);
    expect(realMan(s, g)).toBe(true);
    expect(freeMen(s, [g])).toEqual([]);
    s.flags.fasti_drift = 1; // history has left its rails
    expect(lockedMortality(s, g)).toBeUndefined();
    expect(freeMen(s, [g])).toEqual([g]);
  });
  it('a man dead in this game is not made again', () => {
    const s = start('social');
    const m = seat(s, 'Quintus|Mucius|Scaevola@-95', -89)!;
    expect(m.alive).toBe(true);
    killPerson(s, m);
    expect(seat(s, 'Quintus|Mucius|Scaevola@-95', -89)).toBeUndefined();
  });
  it('meeting a man of the tables moves no dice and no ids', () => {
    const s = start('gracchi');
    const before = [s.rng, s.nextId];
    seat(s, CENSORS[-136][0], -136);
    chiefPriestOf(s);
    expect([s.rng, s.nextId]).toEqual(before);
  });
  it('Lupus lives if Rome won his battle', () => {
    const s = start('social');
    while (!(s.year === -90 && s.month === 3)) idle(s);
    const l = Object.values(s.people).find((p) => key(p) === 'Publius|Rutilius|Lupus')!;
    s.sflags.hwc_social_consul_dead = 'won';
    s.year = -89; // his own year is past
    expect(lockedMortality(s, l)).toBeUndefined();
  });
  it('great names come in their time', () => {
    expect(houseNameOk('Plinius', 'Caecilius', 48)).toBe(false);
    expect(houseNameOk('Aurelius', 'Symmachus', 248)).toBe(false);
    expect(houseNameOk('Aurelius', 'Symmachus', 340)).toBe(true);
    for (const sc of ['nero', 'decius', 'diocletian']) for (const seed of [1, 2, 3]) {
      const s = start(sc, seed);
      const bad = Object.values(s.people).filter((p) => p.gender === 'm' && !p.hist && !isFastiMan(s, p.id) && p.familyId !== s.playerFamilyId && !houseNameOk(p.nomen, p.cognomen, s.year)).map(key);
      expect(bad, `${sc} ${seed}`).toEqual([]);
    }
  });
  it('no stranger was consul in a year whose consuls are known', () => {
    for (const sc of ['social', 'catiline']) {
      const s = start(sc);
      for (const p of Object.values(s.people)) if (!p.hist && !isFastiMan(s, p.id) && p.id !== s.playerId) for (const o of p.offices) if (o.office === 'consul' && o.year < s.year && p.id !== s.sflags.heirFather) expect(FASTI[o.year], `${key(p)} ${o.year}`).toBeUndefined();
    }
  });
});

describe('laws, colonies and wars', () => {
  it('the dice move only laws of a kind passed many times', () => {
    const s = start('catiline');
    expect(diceMayMove(s, 'lex_tribunicia_limit')).toBe(false);
    expect(diceMayMove(s, 'lex_aurelia')).toBe(false);
    expect(diceMayMove(s, 'lex_viae')).toBe(true);
    expect(s.laws.map((l) => l.id)).toEqual(expect.arrayContaining(['lex_aurelia', 'lex_papia']));
    s.flags.fasti_drift = 1;
    expect(diceMayMove(s, 'lex_aurelia')).toBe(true);
  });
  it('the law you carried is not carried again, nor taken away', () => {
    const s = start('hannibal');
    while (!(s.year === -196 && s.month === 11)) idle(s);
    const oppia = s.laws.find((l) => l.id === 'lex_oppia')!;
    oppia.proposerId = s.playerId;
    for (let i = 0; i < 8; i++) idle(s);
    expect(s.laws.filter((l) => l.id === 'lex_oppia').length).toBe(1);
  }, 120_000);
  it('colonies come in their years', () => {
    const s = start('catiline');
    expect(coloniesNow(s)).toEqual([]); // no Neptunia in 63 BC
    s.year = -122;
    expect(coloniesNow(s)).toContain('Neptunia at Tarentum');
    expect(COLONY_YEARS.every(([, y]) => y < -90)).toBe(true);
  });
  it('a province fights the people it fought, in the years it fought them', () => {
    const s = start('catiline');
    s.world.wars = [];
    s.year = -60;
    expect(provinceFoe(s, 'gallia_transalpina')).toBeNull();
    expect(frontierWarOdds(s, 'gallia_transalpina')).toBe(0);
    expect(provinceFoe(s, 'hispania_ulterior')).toBe('the Lusitanians');
    expect(frontierWarOdds(s, 'hispania_ulterior')).toBeGreaterThan(0.2);
    for (const w of PROVINCE_WARS) { expect(PROVINCES[w.province], w.province).toBeTruthy(); expect(w.from).toBeLessThanOrEqual(w.to); }
    const c = start('constantine');
    c.year = 316;
    for (const id of Object.keys(c.foreign ?? {})) expect(raidChance(c, id, -100), id).toBe(0);
  });
  it('Constantine\'s wars with Licinius are news', () => {
    const s = start('constantine', 3);
    while (!(s.year === 324 && s.month === 10)) idle(s);
    const seen = (y: number, re: RegExp) => s.log.some((l) => l.year === y && re.test(l.text));
    expect(seen(316, /Cibalae/)).toBe(true);
    expect(seen(317, /Serdica/)).toBe(true);
    expect(seen(324, /Hadrianopolis/)).toBe(true);
    expect(seen(324, /Chrysopolis/)).toBe(true);
    expect(s.log.some((l) => /^WAR: .*(Goth|Moesia)/.test(l.text) && l.year >= 313 && l.year <= 321)).toBe(false);
  }, 120_000);
});

describe('the player stays free', () => {
  it('off the rails the old rounds hold', () => {
    const s = start('gracchi');
    expect(censorsDue(s, -137)).toBe(true);
    expect(censorsDue(s, -138)).toBe(false);
    s.flags.fasti_drift = 1;
    expect(censorsDue(s, -137)).toBeUndefined();
    expect(provinceFoe(s, 'macedonia')).toBeUndefined();
    expect(eponyms(s)).toBeUndefined();
  });
  it('a bill of debts passes against your voice only off the rails', () => {
    const s = start('catiline');
    const hint = () => EVENTS.tabulae_novae.options.find((o) => /Speak against/.test(o.label))!.hint!(s, {});
    expect(hint()).toContain('0% it passes');
    s.flags.fasti_drift = 1;
    expect(hint()).toContain('20% it passes');
  });
});
