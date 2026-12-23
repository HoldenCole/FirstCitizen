// Round 414: allies and kin beyond the frontier (data/alliances.ts, engine/foreignBonds.ts, hooks in foreignWars.ts).
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import type { ForeignWar, GameState } from '../src/engine/types';
import { BONDS } from '../src/data/alliances';
import { POWER_DEFS, powerExists } from '../src/data/powers';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { RIVALRIES } from '../src/data/rivalries';
import { foreignOf } from '../src/engine/foreignState';
import { foreignWarLine, foreignWarSummary, foreignWarsMonthly, yearOdds } from '../src/engine/foreignWars';
import { knownToRome } from '../src/data/firstContact';
import {
  COOL, JOIN_CHANCE, JOIN_SHARE, SEND_ATT, SEND_CHANCE, allyIn, bondCard, bonded, bondsOf, foreignBondsMonthly, joinWar,
} from '../src/engine/foreignBonds';

const game = (seed = 7, scenario = 'social'): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario });
  s.world.wars = [];
  s.foreignWars = [];
  return s;
};
const BY_ID = Object.fromEntries(BONDS.map((b) => [b.id, b]));
const RIV = Object.fromEntries(RIVALRIES.map((r) => [r.id, r]));
const ids = (s: GameState, id: string) => bondsOf(s, id).map((b) => b.id);
const mithridatesWar = { id: 'wm', name: 'Mithridates of Pontus', hist: 'mithridates', province: 'asia', enemyStrength: 78, startedYear: -89, progress: 0, severity: 3 };
/** a fresh roll of the dice for the same state */
const reroll = (s: GameState, k: number) => { s.rng = (k * 2654435761) >>> 0 || 1; };

describe('R414: the bonds are history', () => {
  it('name two real powers that both stand in every year of the bond, with a kind, the news, a card line and a source', () => {
    expect(BONDS.length).toBeGreaterThanOrEqual(10);
    expect(BONDS.length).toBeLessThanOrEqual(24); // R429 added four imperial bonds (Armenia's Arsacids, the Roxolani, Callidromus, the Caucasus against Sasan)
    expect(new Set(BONDS.map((b) => b.id)).size).toBe(BONDS.length);
    for (const b of BONDS) {
      expect(POWER_DEFS[b.a], `${b.id}: ${b.a}`).toBeTruthy();
      expect(POWER_DEFS[b.b], `${b.id}: ${b.b}`).toBeTruthy();
      expect(b.a, b.id).not.toBe(b.b);
      expect(b.from <= b.to, b.id).toBe(true);
      for (let y = b.from; y <= b.to; y++) {
        if (y === 0) continue;
        expect(powerExists(POWER_DEFS[b.a], y), `${b.id}: ${b.a} in ${y}`).toBe(true);
        expect(powerExists(POWER_DEFS[b.b], y), `${b.id}: ${b.b} in ${y}`).toBe(true);
      }
      expect(['kin', 'ally']).toContain(b.kind);
      expect(b.source.length, b.id).toBeGreaterThan(5);
      expect(b.source, b.id).toMatch(/\d/);
      expect(b.how, b.id).toMatch(/^[A-Z].+\.$/);
      expect(b.card.length, b.id).toBeGreaterThan(10);
      expect(b.card, b.id).not.toMatch(/\.$/);
      // a bond whose beginning the world news already tells points at that line, in its year, of one of its powers
      if (b.news) {
        const n = FOREIGN_NEWS.find((x) => x.id === b.news);
        expect(n, b.id).toBeTruthy();
        expect(n!.year).toBe(b.from);
        expect([b.a, b.b]).toContain(n!.power);
      }
    }
    // both ages have them
    expect(BONDS.some((b) => b.to < -27)).toBe(true);
    expect(BONDS.some((b) => b.from > 14)).toBe(true);
  });
});

describe('R469: a bond between courts Rome has not both met comes as Rome heard it', () => {
  // R503: in 201 BC, the year the envoys came (Livy 31.2), not 202
  it('the pact of Philip and Antiochus in 201 BC is the Rhodians\' and Attalus\' report, not the plain line', () => {
    const b = BONDS.find((x) => x.id === 'philip_antiochus')!;
    const s = game();
    s.year = -201;
    expect(knownToRome(s, 'seleucids')).toBe(false);
    for (let m = 0; m < 12; m++) { s.month = m; foreignBondsMonthly(s); }
    expect(s.log.some((l) => l.text === b.how)).toBe(false);
    expect(s.log.filter((l) => l.text === b.rumour).length).toBe(1);
    expect(b.rumour).not.toMatch(/Antiochus/);
  });
});

describe('R414: a bond comes into force with one line of world news', () => {
  it('in its first year, once, however many months pass; not before', () => {
    for (const b of BONDS.filter((x) => !x.news)) {
      const s = game();
      s.year = b.from - 1 === 0 ? -1 : b.from - 1;
      for (let m = 0; m < 12; m++) { s.month = m; foreignBondsMonthly(s); }
      expect(s.log.filter((l) => l.text === b.how).length, `${b.id} before`).toBe(0);
      s.year = b.from;
      // told as written once Rome knows both courts, else as Rome heard it (R461's rule, R469's bond rumours)
      const told = knownToRome(s, b.a) && knownToRome(s, b.b) ? b.plan ?? b.how : b.rumour; // a wedding of this year is told as one to come (R701a)
      for (let m = 0; m < 12; m++) { s.month = m; foreignBondsMonthly(s); }
      if (!told) { expect(s.log.filter((l) => l.text === b.how).length, `${b.id} untold`).toBe(0); continue; }
      const lines = s.log.filter((l) => l.text === told);
      expect(lines.length, b.id).toBe(1);
      expect(lines[0].kind).toBe('world');
      expect(lines[0].year).toBe(b.from);
      s.year = b.from + 1 === 0 ? 1 : b.from + 1;
      for (let m = 0; m < 12; m++) { s.month = m; foreignBondsMonthly(s); }
      expect(s.log.filter((l) => l.text === told).length, `${b.id} after`).toBe(1);
    }
  });

  it('is told through the foreign wars\' month (wired), and a bond the news already tells has no line of its own', () => {
    const s = game();
    s.year = -94; s.month = 0;
    foreignWarsMonthly(s);
    expect(s.log.filter((l) => l.text === BY_ID.tigranes_cleopatra.plan).length).toBe(1);
    const t = game(3, 'hannibal');
    t.year = -215;
    for (let m = 0; m < 12; m++) { t.month = m; foreignBondsMonthly(t); }
    expect(t.log.some((l) => l.text === BY_ID.philip_hannibal.how)).toBe(false);
    expect(t.flags.fbOn_philip_hannibal).toBe(-215);
  });
});

describe('R414: bondsOf, by year', () => {
  it('holds a bond from its first year to its last, and only while both powers stand', () => {
    const s = game();
    const at = (y: number, id: string) => { s.year = y; return ids(s, id); };
    expect(at(-95, 'armenia')).toEqual([]);
    expect(at(-94, 'armenia')).toEqual(['tigranes_cleopatra']);
    expect(at(-66, 'pontus')).toEqual(['tigranes_cleopatra']);
    expect(at(-65, 'armenia')).toEqual([]);
    // Round 451: the wedding waits for Carrhae (data/alliances.ts `after`); with no war it keeps the battle's month, June
    // 53 BC, and comes with its line
    expect(at(-53, 'armenia')).toEqual([]);
    s.month = 5; foreignBondsMonthly(s);
    expect(ids(s, 'armenia')).toEqual(['pacorus_wedding']);
    expect(s.log.filter((l) => l.text === BY_ID.pacorus_wedding.how).length).toBe(1);
    s.month = 0;
    expect(at(-38, 'parthia')).toEqual(['pacorus_wedding']);
    expect(at(-37, 'parthia')).toEqual([]);
    expect(at(45, 'armenia')).toEqual(['pharasmanes_brother']);
    expect(at(55, 'armenia')).toEqual(['tiridates']);
    expect(at(60, 'armenia')).toEqual([]);
    expect(at(66, 'parthia')).toEqual(['tiridates_rhandeia']);
    expect(at(-107, 'mauri')).toEqual(['bocchus_jugurtha']);
    expect(at(-105, 'mauri')).toEqual([]);
    expect(at(-190, 'ptolemies')).toEqual(['cleopatra_syra']);
    expect(at(-200, 'macedon')).toEqual(['philip_antiochus']);
    expect(at(-210, 'carthage').sort()).toEqual(['gauls_hannibal', 'philip_hannibal']);
    expect(at(378, 'sarmatians')).toEqual(['alans_goths']);
    // a power gone ends the bond
    s.year = -80;
    expect(bonded(s, 'armenia', 'pontus')).toBe(true);
    foreignOf(s, 'pontus').gone = true;
    expect(ids(s, 'armenia')).toEqual([]);
    expect(bonded(s, 'pontus', 'armenia')).toBe(false);
  });

  it('gives the people\'s card its line, with the other court and the source', () => {
    expect(bondCard(BY_ID.tigranes_cleopatra, 'armenia')).toBe('Kin to the court of Sinope: Tigranes married Cleopatra, Mithridates\' daughter (Justin 38.3).');
    expect(bondCard(BY_ID.tigranes_cleopatra, 'pontus')).toMatch(/^Kin to the court of Artaxata: /);
    expect(bondCard(BY_ID.gauls_hannibal, 'carthage')).toMatch(/^Sworn allies of the Gauls: the Boii/);
    expect(bondCard(BY_ID.gauls_hannibal, 'gauls')).toMatch(/^Sworn allies of Carthage: .*\(Polybius 3\.34, 3\.40\)\.$/);
  });
});

describe('R414: a partner comes into a losing partner\'s war', () => {
  const base = game();
  /** the same game, its dice rolled afresh: Pontus marched on Cappadocia and is losing; Armenia, its king's kin, may come in */
  const setUp = (k: number) => {
    const s = base;
    s.year = -90; s.month = 0;
    const w: ForeignWar = { id: 'pontus_cappadocia', by: 'pontus', on: 'cappadocia', started: -91, score: -1 };
    s.foreignWars = [w];
    for (const key of Object.keys(s.sflags)) if (key.startsWith('fbAlly_')) delete s.sflags[key];
    s.log = [];
    reroll(s, k);
    return { s, w };
  };

  it(`at the stated rate (${JOIN_CHANCE} a year), and the war's lines name the partner`, () => {
    const N = 600;
    let joined = 0;
    for (let k = 1; k <= N; k++) {
      const { s, w } = setUp(k);
      joinWar(s, w);
      if (!allyIn(s, w, 'pontus')) {
        expect(s.log.some((l) => / come into the war /.test(l.text))).toBe(false);
        continue;
      }
      joined++;
      expect(allyIn(s, w, 'pontus')).toBe('armenia');
      expect(s.log.filter((l) => l.kind === 'world' && l.text === 'The Armenians come into the war over the throne of Cappadocia beside the men of Pontus: the two royal houses are kin.').length).toBe(1);
      // the map's line and the card's line
      expect(foreignWarSummary(w, s)).toBe('Pontus marched on Cappadocia in 91 BC, over the throne of Cappadocia; the Cappadocians have the better of it, though the Armenians fight beside the men of Pontus.');
      w.score = 1;
      expect(foreignWarSummary(w, s)).toContain('the men of Pontus have the better of it, with the Armenians beside them.');
      expect(foreignWarLine(s, w, 'cappadocia')).toContain('with the Armenians beside them');
      // without the state the map's old line is unchanged
      expect(foreignWarSummary(w)).not.toContain('Armenians');
      // one partner at most beside a side: a second roll does nothing
      w.score = -1;
      const n = s.log.length;
      joinWar(s, w);
      expect(s.log.length).toBe(n);
    }
    expect(joined / N).toBeGreaterThan(JOIN_CHANCE - 0.07);
    expect(joined / N).toBeLessThan(JOIN_CHANCE + 0.07);
  });

  it('adds its share of might to that side\'s odds, and goes home when the war ends', () => {
    const { s, w } = setUp(1);
    foreignOf(s, 'pontus').might = 30; foreignOf(s, 'cappadocia').might = 40; foreignOf(s, 'armenia').might = 40;
    const before = yearOdds(s, w);
    s.sflags[`fbAlly_${w.id}_pontus`] = `armenia|${w.started}`;
    expect(yearOdds(s, w)).toBeCloseTo(before + Math.round(JOIN_SHARE * 40) / 120, 6);
    // a flag left from an earlier war over the same quarrel counts for nothing
    s.sflags[`fbAlly_${w.id}_pontus`] = 'armenia|-99';
    expect(allyIn(s, w, 'pontus')).toBeUndefined();
    expect(yearOdds(s, w)).toBeCloseTo(before, 6);
  });

  it('stays out when the side is winning or even, when it fights a war of its own, or in the quarrel\'s last year', () => {
    for (let k = 1; k <= 60; k++) {
      const { s, w } = setUp(k);
      w.score = 1; joinWar(s, w);
      w.score = 0; joinWar(s, w);
      expect(allyIn(s, w, 'pontus')).toBeUndefined();
      expect(allyIn(s, w, 'cappadocia')).toBeUndefined();
      w.score = -1;
      s.foreignWars!.push({ id: 'armenia_parthia', by: 'parthia', on: 'armenia', started: -91, score: 0 });
      joinWar(s, w);
      expect(allyIn(s, w, 'pontus')).toBeUndefined();
      s.foreignWars = [w];
      s.year = RIV.pontus_cappadocia.to;
      joinWar(s, w);
      expect(allyIn(s, w, 'pontus')).toBeUndefined();
    }
  });

  it('comes in through the January of the foreign wars, and the war line says so', () => {
    let seen = 0;
    for (let k = 1; k <= 40 && seen < 3; k++) {
      const { s, w } = setUp(k);
      delete s.flags.fwYear;
      foreignWarsMonthly(s);
      if (!s.log.some((l) => l.text.startsWith('The Armenians come into the war over the throne of Cappadocia'))) continue;
      seen++;
      // still at war: the ally is named; at peace: the ally has gone home
      if ((s.foreignWars ?? []).includes(w)) expect(foreignWarSummary(w, s)).toContain('the Armenians');
      else expect(s.sflags[`fbAlly_${w.id}_pontus`]).toBeUndefined();
    }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('R414: kin and allies do not fall out', () => {
  const flares = (year: number, tries: number) => {
    const s = game(11);
    s.rules = { ...(s.rules ?? {}), frontiers: 'high' } as GameState['rules'];
    let n = 0;
    for (let k = 0; k < tries; k++) {
      s.foreignWars = [];
      s.year = year; s.month = 0;
      delete s.flags.fwYear;
      for (const key of Object.keys(s.flags)) if (key.startsWith('fwRest_')) delete s.flags[key];
      foreignWarsMonthly(s);
      if ((s.foreignWars ?? []).some((w) => w.id === 'armenia_parthia')) n++;
    }
    return n;
  };

  it('the Armenians and the Parthians do not go to war while Tiridates, the King of Kings\' brother, holds Armenia', () => {
    expect(bonded({ year: 55, foreign: {} } as unknown as GameState, 'armenia', 'parthia')).toBe(true);
    expect(flares(55, 80)).toBe(0);
    expect(flares(-45, 80)).toBe(0);
    // between the bonds (AD 59–62) the old quarrel may flare again, in the years Tacitus gives its war (Annals 15.1–6:
    // Round 452, data/rivalries.ts windows)
    expect(flares(61, 80)).toBeGreaterThan(0);
  });

  it('the Seleucids and the Ptolemies keep the peace while Cleopatra is queen in Alexandria', () => {
    const s = game(5);
    s.rules = { ...(s.rules ?? {}), frontiers: 'high' } as GameState['rules'];
    for (let k = 0; k < 80; k++) {
      s.foreignWars = [];
      s.year = -185; s.month = 0;
      delete s.flags.fwYear;
      foreignWarsMonthly(s);
      expect((s.foreignWars ?? []).some((w) => w.id === 'syria_egypt')).toBe(false);
    }
  });
});

describe('R414: Rome at war with one partner', () => {
  const atWar = () => {
    const s = game();
    s.year = -88; s.month = 3;
    s.world.wars = [{ ...mithridatesWar }];
    foreignOf(s, 'armenia').attitude = 20;
    return s;
  };
  const coldLines = (s: GameState) => s.log.filter((l) => l.kind === 'world' && /^The Armenians turn away Roman traders and envoys: Rome is at war with Mithridates VI of Pontus/.test(l.text));

  it(`turns the other cold once for the war (attitude −${COOL}), with a line`, () => {
    const s = atWar();
    for (let m = 3; m < 12; m++) { s.month = m; foreignBondsMonthly(s); }
    expect(foreignOf(s, 'armenia').attitude).toBe(20 - COOL);
    expect(coldLines(s).length).toBe(1);
    expect(coldLines(s)[0].text).toContain(`Armenia's attitude to Rome −${COOL}.`);
    // Pontus, at war with Rome itself, is not cooled over Armenia
    expect(s.log.some((l) => /^The men of Pontus turn away/.test(l.text))).toBe(false);
    // the war ends; a new war cools again, once
    s.world.wars = [];
    s.month = 0; s.year = -84; foreignBondsMonthly(s);
    expect(s.flags.fbCool_tigranes_cleopatra_armenia).toBeUndefined();
    s.world.wars = [{ ...mithridatesWar, id: 'wm2', startedYear: -83 }];
    for (let m = 1; m < 12; m++) { s.month = m; foreignBondsMonthly(s); }
    expect(coldLines(s).length).toBe(2);
    expect(foreignOf(s, 'armenia').attitude).toBe(20 - 2 * COOL);
  });

  it(`sends men at the stated rate each January (${SEND_CHANCE}; attitude −${SEND_ATT}), and nothing once the bond has ended`, () => {
    const N = 600;
    let sent = 0;
    const s = atWar();
    s.month = 3; foreignBondsMonthly(s); // turned cold
    for (let k = 1; k <= N; k++) {
      reroll(s, k);
      // Round 436: Tigranes sends men to his father-in-law only from 70 BC (data/alliances.ts bindsFrom), so 68 BC
      s.year = -68; s.month = 0;
      delete s.flags.fbYear;
      foreignOf(s, 'armenia').attitude = 0;
      const n = s.log.length;
      foreignBondsMonthly(s);
      const lines = s.log.slice(n).filter((l) => /men to fight beside Mithridates VI of Pontus against Rome|sent men to Mithridates VI of Pontus, to fight against Rome/.test(l.text));
      if (lines.length) {
        sent++;
        expect(lines.length).toBe(1);
        expect(foreignOf(s, 'armenia').attitude).toBe(-SEND_ATT);
        expect(lines[0].text).toContain(`Armenia's attitude to Rome −${SEND_ATT}.`);
      } else expect(foreignOf(s, 'armenia').attitude).toBe(0);
    }
    expect(sent / N).toBeGreaterThan(SEND_CHANCE - 0.06);
    expect(sent / N).toBeLessThan(SEND_CHANCE + 0.06);
    // 65 BC: Tigranes has yielded to Pompey; Rome's war with Mithridates moves Armenia no more
    const t = game();
    t.year = -65; t.month = 2;
    t.world.wars = [{ ...mithridatesWar }];
    foreignOf(t, 'armenia').attitude = 20;
    for (let m = 2; m < 12; m++) { t.month = m; foreignBondsMonthly(t); }
    t.year = -64; t.month = 0; foreignBondsMonthly(t);
    expect(foreignOf(t, 'armenia').attitude).toBe(20);
  });
});
