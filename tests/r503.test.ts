// R503: history holds (consultant review 37, L6, L7, L12, two L13 slips). The Senate's decree holds the men of Cannae
// in Sicily against the winter's offers too; a great war the sources date breaks out in its year, not on a roll; a
// soldier's side in a civil war is his legion's, and a man under 25 or outside the Senate is neither relegated nor made
// rich by its end; the Metaurus is fought in the summer; and Rhodes' and Attalus' envoys report the kings' pact in 201 BC.
import { describe, expect, it } from 'vitest';
import '../src/engine/game'; // every module's scenes and actions
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import type { GameState, War } from '../src/engine/types';
import { HIST_BY_ID, HIST_WARS } from '../src/data/histwars';
import { histWarsMonthly, outbreak } from '../src/engine/histwars';
import { cannensesMonthly } from '../src/engine/cannenses';
import { decreeHolds } from '../src/engine/soldier';
import { seasonMonthly } from '../src/engine/season';
import { ACTIONS } from '../src/engine/actions';
import { beginCivilWar, endCivilWar } from '../src/engine/era';
import { SPARED, beneathNotice, civilWarMonthly, legionSide } from '../src/engine/civilwar';
import { governorOf } from '../src/engine/provstate';
import { BONDS } from '../src/data/alliances';
import { foreignBondsMonthly } from '../src/engine/foreignBonds';
import { knownToRome } from '../src/data/firstContact';
import { addYears, player } from '../src/engine/util';
import { botMonth } from '../src/sim/bots';

const start = (scenario: string, seed = 7, background = 'nobilis'): GameState =>
  createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario } as never);
const copy = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
/** a fresh roll of the dice for the same state */
const reroll = (s: GameState, k: number) => { s.rng = (k * 2654435761) >>> 0 || 1; };
/** Years from `from` to `to`, without a year 0. */
const years = (from: number, to: number): number[] => { const out: number[] = []; for (let y = from; y <= to; y = addYears(y, 1)) out.push(y); return out; };
/** The great wars alone, month by month, as engine/turn.ts runs them; `each` sets the month up first. */
function wars(s: GameState, from: number, to: number, each?: (s: GameState) => void): void {
  for (const y of years(from, to)) for (let m = 0; m < 12; m++) {
    s.year = y; s.month = m;
    each?.(s);
    histWarsMonthly(s);
    s.pending = [];
  }
}
/** When a line starting so was told: [year, month], or undefined. */
const toldAt = (s: GameState, prefix: string): [number, number] | undefined => {
  const l = s.log.find((x) => x.text.startsWith(prefix));
  return l ? [l.year, l.month] : undefined;
};

// ————— L6: the decree of Cannae holds past the first offer —————
/** A 215 BC game with the war on, and a soldier of the legions of Cannae in Sicily. */
function cannae(seed = 5): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'plebs', seed, scenario: 'hannibal', startAge: 22 } as never);
  s.year = -215; s.month = 11; s.pending = [];
  const def = HIST_BY_ID.hannibal;
  s.world.wars = s.world.wars.filter((w) => w.hist !== 'hannibal');
  s.world.wars.push({ id: 'w_h', name: def.name, province: def.province, enemyStrength: 60, startedYear: -218, progress: 30, severity: 3, hist: 'hannibal', chapter: 3, chapterAt: -1e6 } as War);
  s.player.soldier = { province: 'sicilia', rank: 3, renown: 60, regard: 50, bond: 50, campaigns: 7, wounds: 0, enlistedYear: -218, comrades: [], lastFight: -1e6 } as never;
  s.player.inRome = false;
  s.flags.cannensis = 1;
  s.flags.cd_decree = 1;
  return s;
}
const OUT = ['offer_follow', 'offer_crack', 'offer_prefect'];
/** The offers December brings, over many rolls of the dice. */
function winterOffers(base: GameState, n = 80): Set<string> {
  const seen = new Set<string>();
  for (let k = 1; k <= n; k++) {
    const t = copy(base); reroll(t, k); t.pending = [];
    seasonMonthly(t);
    for (const p of t.pending) seen.add(p.eventId);
  }
  return seen;
}

describe('R503 L6: the decree of Cannae holds against the winter\'s offers', () => {
  it('no general takes a man of Cannae to another war, no veteran legion takes him, no officer\'s post ends his service', () => {
    const held = cannae();
    // without the decree the same man is offered a road out of Sicily (the repro: P. Popillius Laenas into Italy)
    const free = copy(held); delete free.flags.cannensis;
    expect(OUT.some((id) => winterOffers(free).has(id))).toBe(true);
    const seen = winterOffers(held);
    for (const id of OUT) expect(seen.has(id), id).toBe(false);
    // an offer queued before the decree came is not shown after it
    const gen = governorOf(held, 'italia') ?? Object.values(held.people).find((p) => p.alive && p.id !== held.playerId && p.gender === 'm')!;
    expect(EVENTS.offer_follow.valid!(held, { gen: gen.id, province: 'italia' })).toBe(false);
    expect(EVENTS.offer_crack.valid!(held, {})).toBe(false);
    expect(EVENTS.offer_prefect.valid!(held, { gen: gen.id })).toBe(false);
    expect(EVENTS.offer_follow.valid!(free, { gen: gen.id, province: 'italia' })).toBe(true);
    expect(EVENTS.offer_prefect.valid!(free, { gen: gen.id })).toBe(true);
    // ...nor are orders to march
    expect(EVENTS.soldier_orders.valid!(held, { to: 'italia' })).toBe(false);
  });

  it('a survivor awaiting the Senate\'s judgement is held under arms too: no discharge in the winter after Cannae', () => {
    const s = cannae();
    delete s.flags.cannensis; delete s.flags.cd_decree;
    s.year = -216; s.month = 11;
    s.player.soldier!.province = 'italia';
    s.flags.cannRanks = 1;
    expect(decreeHolds(s)).toMatch(/held under arms until the Senate decides/);
    expect(ACTIONS.find((a) => a.id === 'legion_leave')!.blocked!(s)).toMatch(/held under arms/);
    expect(EVENTS.soldier_discharge.options[0].blocked!(s, {})).toMatch(/held under arms/);
    for (const id of OUT) expect(winterOffers(s).has(id), id).toBe(false);
  });

  it('the scenes of Syracuse are Sicily\'s: a man of Cannae taken off the island is sent back before he sees them', () => {
    const s = cannae();
    s.year = -213; s.month = 5;
    s.player.soldier!.province = 'italia'; // a save from before R503: he followed a general into Italy in 214 BC
    expect(EVENTS.cann_engines.valid!(s, {})).toBe(false);
    cannensesMonthly(s);
    expect(s.player.soldier!.province).toBe('sicilia');
    expect(s.log.some((l) => l.text === 'The Senate\'s decree sends you back to Sicily with the legions of Cannae.')).toBe(true);
    expect(s.pending.map((p) => p.eventId)).toEqual(['cann_engines']);
    expect(EVENTS.cann_engines.valid!(s, {})).toBe(true);
    // the others too, and the release and the pay-off on the island
    const off = copy(s); off.player.soldier!.province = 'italia';
    for (const id of ['cann_petition', 'cann_artemis', 'cann_archimedes', 'cann_scipio']) expect(EVENTS[id].valid!(off, {}), id).toBe(false);
    off.year = -203; off.month = 10;
    expect(EVENTS.cann_release.valid!(off, {})).toBe(false);
    off.world.wars = [];
    expect(EVENTS.cann_home.valid!(off, {})).toBe(false);
    off.player.soldier!.province = 'sicilia';
    expect(EVENTS.cann_home.valid!(off, {})).toBe(true);
    // a man who crossed with Scipio is held in Africa, and paid off there
    const af = cannae(); af.flags.cannAfrica = 1; af.year = -203; af.month = 1; af.player.soldier!.province = 'sicilia';
    cannensesMonthly(af);
    expect(af.player.soldier!.province).toBe('africa');
  });

  it('a bot life in the ranks at Cannae stays in Sicily under the decree, and is offered no road out', () => {
    let lives = 0;
    for (const seed of [3714, 3722, 3724, 3726, 3736]) {
      const s = start('hannibal', seed, 'miles');
      while (!s.gameOver && (s.year < -216 || (s.year === -216 && s.month < 8))) botMonth(s, 'warlord');
      if (s.gameOver || !s.player.soldier || s.sflags.capt) continue;
      if (!s.flags.cannRanks && !s.flags.cannensis) s.flags.cannRanks = 1; // as if he had cut his way out of the ring
      lives++;
      const from = s.log.length;
      while (!s.gameOver && s.year < -205) {
        botMonth(s, 'warlord');
        const sol = s.player.soldier;
        if (s.flags.cannensis && sol && !s.flags.cannAfrica) expect(sol.province, `seed ${seed} ${s.year}/${s.month}`).toBe('sicilia');
      }
      const told = s.log.slice(from).map((l) => l.text);
      for (const t of ['Follow the General?:', 'A Veteran Legion:', 'An Officer\'s Post:']) expect(told.some((x) => x.startsWith(t)), `seed ${seed}: ${t}`).toBe(false);
    }
    expect(lives).toBeGreaterThan(0);
  }, 120_000);
});

// ————— L7: a great war breaks out in its year —————
describe('R503 L7: a great war the sources date breaks out in its year, with no dice', () => {
  it('every war whose first chapter has a year is dated to it; only Eunus\' and Sertorius\' wars keep a roll', () => {
    for (const def of HIST_WARS) {
      const first = def.chapters[0];
      if (first.year === undefined) continue;
      const o = outbreak(def);
      expect(o, def.id).toBeDefined();
      expect(def.chance, def.id).toBe(1);
      // Numantia burns from the game's own 140 BC start, three years before Mancinus' trap
      // and the Batavians rise in August 69, but Vetera falls to them only in March 70 (Tacitus, Histories 4.12, 4.59-60)
      // and the consul Crassus crossed to Asia in 131 BC, a year before he was beaten near Leucae (Livy, Summary 59; R545d)
      expect(o!.year, def.id).toBe(def.id === 'numantia' ? -140 : def.id === 'aristonicus' ? -131 : def.id === 'batavi' ? 69 : first.year);
      expect(def.from <= def.to, def.id).toBe(true);
    }
    expect(HIST_WARS.filter((d) => !outbreak(d)).map((d) => d.id).sort()).toEqual(['sertorius', 'servile']);
    // a first chapter's month is the outbreak's where it falls in the same year: only the Trebia's
    expect(outbreak(HIST_BY_ID.hannibal)).toEqual({ year: -218, month: 11 });
    expect(outbreak(HIST_BY_ID.gaul)).toEqual({ year: -58, month: 0 });
    expect(outbreak(HIST_BY_ID.batavi)).toEqual({ year: 69, month: 7 });
  });

  it('Gaul breaks out in January 58 BC, the Cimbri in 113, Jugurtha in 111, Mithridates in 88, Spartacus in 73, every seed', () => {
    const want: [string, string, number, number, string][] = [
      ['gaul', 'social', -60, -57, 'The Conquest of Gaul'],
      ['cimbri', 'gracchi', -115, -112, 'The Cimbric War'],
      ['jugurtha', 'gracchi', -113, -110, 'The War with Jugurtha'],
      ['mithridates', 'social', -90, -87, 'The War with Mithridates'],
      ['lucullus', 'social', -76, -73, 'The War with Mithridates and Tigranes'],
      ['spartacus', 'social', -75, -72, 'The War of Spartacus'],
    ];
    for (const [id, sc, from, to, title] of want) {
      for (const seed of [1, 2, 3, 4, 5]) {
        const s = start(sc, seed); s.world.wars = []; s.pending = []; s.era = 'republic';
        wars(s, from, to);
        const y = outbreak(HIST_BY_ID[id])!.year;
        expect(s.sflags[`hw_${id}`], `${id} seed ${seed}`).toBe(String(y));
        expect(toldAt(s, `WAR: ${title} begins`), `${id} seed ${seed}`).toEqual([y, 0]);
      }
    }
    // Trajan's war in the East in AD 114, under the emperors
    const t = start('trajan', 3); t.world.wars = []; t.pending = [];
    wars(t, 112, 115);
    expect(t.sflags.hw_parthia2).toBe('114');
  });

  it('a dated war held back by a civil war breaks out in the month the civil war ends, and is missed only after its last year', () => {
    const s = start('social', 4); s.world.wars = []; s.pending = [];
    wars(s, -59, -58, (t) => { t.era = t.year === -58 && t.month >= 4 ? 'republic' : t.year === -58 ? 'civil_war' : 'republic'; });
    expect(s.sflags.hw_gaul).toBe('-58');
    expect(toldAt(s, 'WAR: The Conquest of Gaul begins')).toEqual([-58, 4]);
    // held all through 58 BC, it breaks out in January 57, inside its years (to 56 BC)
    const late = start('social', 4); late.world.wars = []; late.pending = [];
    wars(late, -58, -57, (t) => { t.era = t.year === -58 ? 'civil_war' : 'republic'; });
    expect(toldAt(late, 'WAR: The Conquest of Gaul begins')).toEqual([-57, 0]);
    // held past 56 BC, it is missed
    const gone = start('social', 4); gone.world.wars = []; gone.pending = [];
    wars(gone, -58, -55, (t) => { t.era = t.year >= -55 ? 'republic' : 'civil_war'; });
    expect(gone.sflags.hw_gaul).toBe('missed');
    expect(gone.world.wars.some((w) => w.hist === 'gaul')).toBe(false);
  });

  it('a game that reaches 140 BC finds the Numantine War: before, it was always missed', () => {
    const s = start('hannibal', 2); s.world.wars = []; s.pending = [];
    wars(s, -142, -140);
    expect(s.sflags.hw_numantia).toBe('-140');
    expect(s.world.wars.some((w) => w.hist === 'numantia' && w.province === 'hispania_citerior')).toBe(true);
  });

  it('Eunus\' rising keeps its roll inside 135–134 BC, and Enna falls to Rupilius in 132 (R545d)', () => {
    const got = new Set<string>();
    for (let seed = 1; seed <= 10; seed++) {
      const s = start('gracchi', seed); s.world.wars = []; s.pending = [];
      wars(s, -138, -134); // no year before 135
      expect(['-135', '-134'], `seed ${seed}`).toContain(s.sflags.hw_servile);
      got.add(s.sflags.hw_servile);
    }
    expect(got.size).toBeGreaterThan(1);
  });
});

// ————— L12: the first hour of AD 68 —————
/** The AD 68 start with Galba marching: the civil war's first hour waits in the queue. */
function galba(seed = 7, background = 'miles', province?: string): GameState {
  const s = start('nero', seed, background);
  s.pending = [];
  if (province && s.player.soldier) s.player.soldier.province = province;
  const id = s.sflags.pretender!;
  delete s.sflags.pretender;
  beginCivilWar(s, id, 'senate');
  // R526: a soldier of the legion in Galba's own province answers the rising there (eraEvents.ts tl_rising)
  expect(s.pending.map((p) => p.eventId)).toEqual([s.player.soldier?.province === 'hispania_citerior' ? 'tl_rising' : 'civil_war']);
  return s;
}
/** Galba wins (as in history): the new Princeps' word waits in the queue. */
function galbaWins(s: GameState): void {
  s.pending = [];
  endCivilWar(s, true);
  expect(s.pending.map((p) => p.eventId)).toContain('npc_princeps');
  s.pending = s.pending.filter((p) => p.eventId === 'npc_princeps');
}

describe('R503 L12: a soldier\'s side is his legion\'s, and a man beneath notice is spared', () => {
  it('a soldier\'s side is his legion\'s: Galba\'s own in Spain, the army that holds Rome in Italy, the rest waits on the news', () => {
    const spain = galba(7, 'miles', 'hispania_citerior');
    expect(legionSide(spain)).toBe('rebel');
    expect(EVENTS.civil_war.text(spain, {})).toMatch(/Your legion has chosen already: it is .*Galba's/);
    const italy = galba(7, 'miles', 'italia');
    expect(legionSide(italy)).toBe('loyalist');
    const syria = galba(7, 'miles', 'syria');
    expect(legionSide(syria)).toBe('neutral');
    expect(EVENTS.civil_war.text(syria, {})).toMatch(/the legion will swear to the winner/);
    // whatever he does in the first hour, his side is his legion's
    for (let i = 0; i < 3; i++) {
      // (Galba's own province answers in tl_rising, with a choice of its own: tests/r526.test.ts)
      for (const [prov, side] of [['italia', 'loyalist'], ['syria', 'neutral']] as const) {
        const s = galba(7, 'miles', prov);
        const o = EVENTS.civil_war.options[i];
        expect(o.hint!(s, {})).toMatch(/Your legion's side is yours/);
        expect(o.hint!(s, {})).toMatch(/\d/);
        resolveEvent(s, i);
        expect(s.sflags.cwSide, `${prov} option ${i}`).toBe(side);
      }
    }
    // a man who is not in the ranks still chooses
    const senator = galba(7, 'nobilis');
    expect(legionSide(senator)).toBeUndefined();
    resolveEvent(senator, 1);
    expect(senator.sflags.cwSide).toBe('rebel');
    // Constantine's legions in Gaul, 312: a soldier in Pannonia waits
    const c = start('constantine', 3, 'miles');
    const co = c.sflags.pretender!; delete c.sflags.pretender;
    beginCivilWar(c, co, 'senate');
    expect(legionSide(c)).toBe('neutral');
    c.player.soldier!.province = 'gallia_transalpina';
    expect(legionSide(c)).toBe('rebel');
  });

  it('a recruit in Syria who stood for Nero is not relegated; a sixteen-year-old in Galba\'s legion is not made rich', () => {
    for (let k = 1; k <= 30; k++) {
      const s = galba(7, 'miles', 'syria');
      resolveEvent(s, 0); // "Shout with the rest of the legion": the bots' answer that once made him Nero's man
      galbaWins(s);
      reroll(s, k);
      expect(EVENTS.npc_princeps.text(s, s.pending[0].ctx)).toMatch(/Your legion swore to him when the news came/);
      resolveEvent(s, 0);
      expect(player(s).exiled, `roll ${k}`).toBeFalsy();
    }
    const s = galba(7, 'miles', 'hispania_citerior');
    resolveEvent(s, 0);
    galbaWins(s);
    expect(s.pending[0].ctx.won).toBe(1);
    const pc = player(s); pc.dignitas = 50;
    const money = s.player.money;
    expect(EVENTS.npc_princeps.text(s, s.pending[0].ctx)).not.toMatch(/You chose the winning side/);
    expect(EVENTS.npc_princeps.options[0].hint!(s, s.pending[0].ctx)).toBe(`Dignitas +${SPARED.winDig}; his opinion of you becomes ${SPARED.winOpinion}`);
    resolveEvent(s, 0);
    expect(s.player.money).toBe(money);
    expect(player(s).dignitas).toBe(50 + SPARED.winDig);
    expect(s.people[s.princepsId!].opinion).toBe(SPARED.winOpinion);
  });

  it('a sixteen-year-old who stood for Nero is spared relegation and fine; a senator of forty is not', () => {
    for (let k = 1; k <= 30; k++) {
      const s = galba(7, 'nobilis');
      expect(beneathNotice(s)).toBe(true);
      resolveEvent(s, 0); // stand with those who hold Rome
      galbaWins(s);
      const ctx = s.pending[0].ctx;
      expect(EVENTS.npc_princeps.text(s, ctx)).toMatch(/a man of your years is beneath it/);
      expect(EVENTS.npc_princeps.options[1].blocked!(s, ctx)).toMatch(/a man of your years/);
      reroll(s, k);
      const money = s.player.money;
      resolveEvent(s, 0);
      expect(player(s).exiled, `roll ${k}`).toBeFalsy();
      expect(s.player.money).toBe(money);
      expect(s.people[s.princepsId!].opinion).toBe(SPARED.loseOpinion);
    }
    let exiled = 0;
    for (let k = 1; k <= 30; k++) {
      const s = galba(7, 'nobilis');
      const pc = player(s); pc.senator = true; pc.birthYear = s.year - 40;
      expect(beneathNotice(s)).toBe(false);
      resolveEvent(s, 0);
      galbaWins(s);
      expect(EVENTS.npc_princeps.options[0].hint!(s, s.pending[0].ctx)).toMatch(/30%/);
      reroll(s, k);
      resolveEvent(s, 0);
      if (player(s).exiled) exiled++;
    }
    expect(exiled).toBeGreaterThan(0);
  });

  it('the Republic\'s victory spares the young man who backed the rebel, and does not make him great', () => {
    for (let k = 1; k <= 20; k++) {
      const s = start('social', 3); s.pending = [];
      const rebel = Object.values(s.people).find((p) => p.alive && p.id !== s.playerId && p.senator && p.familyId !== s.playerFamilyId)!;
      beginCivilWar(s, rebel.id, 'senate');
      s.pending = [];
      s.sflags.cwSide = 'rebel';
      endCivilWar(s, false);
      s.pending = s.pending.filter((p) => p.eventId === 'republic_saved');
      expect(EVENTS.republic_saved.text(s, s.pending[0].ctx)).toMatch(/not on them/);
      reroll(s, k);
      const money = s.player.money;
      resolveEvent(s, 0);
      expect(player(s).exiled, `roll ${k}`).toBeFalsy();
      expect(s.player.money).toBe(money);
    }
  });

  it('no man is pressed to choose before he has answered the first hour, nor asked again after; no soldier at all', () => {
    // the repro: a patrician joins Galba's march, and "No Neutrals" came the same month
    const s = galba(7, 'patrician');
    for (let k = 1; k <= 60; k++) { reroll(s, k); civilWarMonthly(s); }
    expect(s.pending.map((p) => p.eventId)).toEqual(['civil_war']);
    resolveEvent(s, 1); // join the march
    s.pending.push({ eventId: 'cw_pressure', ctx: {} }); // one queued before (a save from before R503)
    expect(EVENTS.cw_pressure.valid!(s, {})).toBe(false);
    resolveEvent(s, 0);
    expect(s.sflags.cwSide).toBe('rebel');
    // a man who sat it out is pressed, in the words of his years: the emperor, not the consuls
    const n = galba(7, 'patrician');
    resolveEvent(n, 2);
    expect(n.sflags.cwSide).toBe('neutral');
    expect(EVENTS.cw_pressure.valid!(n, {})).toBe(true);
    const text = EVENTS.cw_pressure.text(n, {});
    expect(text).not.toMatch(/the consuls/);
    expect(text).toMatch(/Nero/);
    // a soldier is pressed by no one and sold no legion
    const sol = galba(7, 'miles', 'syria');
    resolveEvent(sol, 2);
    for (let k = 1; k <= 60; k++) { reroll(sol, k); civilWarMonthly(sol); }
    expect(sol.pending.filter((p) => p.eventId.startsWith('cw_'))).toEqual([]);
    expect(EVENTS.cw_pressure.valid!(sol, {})).toBe(false);
    expect(EVENTS.cw_defector.valid!(sol, {})).toBe(false);
  });
});

// ————— L13: two slips —————
describe('R503 L13: the Metaurus in the summer, and the kings\' pact reported in 201 BC', () => {
  it('the Metaurus is fought in June 207 BC, not in March', () => {
    expect(HIST_BY_ID.hannibal.chapters.find((c) => c.id === 'metaurus')!.month).toBe(5);
    for (const seed of [1, 2, 3]) {
      const s = start('hannibal', seed);
      const war = s.world.wars.find((w) => w.hist === 'hannibal')!;
      for (const c of ['trebia', 'trasimene', 'cannae', 'delay']) s.sflags[`hwc_hannibal_${c}`] = c === 'delay' ? 'won' : 'lost';
      war.chapter = HIST_BY_ID.hannibal.chapters.findIndex((c) => c.id === 'metaurus');
      war.chapterAt = -208 * 12;
      war.progress = 60; // past its gate: before, the dice could bring it in the spring
      s.pending = [];
      wars(s, -208, -207);
      expect(toldAt(s, 'The Metaurus: '), `seed ${seed}`).toEqual([-207, 5]);
    }
  });

  it('Rhodes\' and Attalus\' envoys report the pact in 201 BC, not in 202', () => {
    const b = BONDS.find((x) => x.id === 'philip_antiochus')!;
    const s = start('hannibal', 7); s.world.wars = []; s.foreignWars = [];
    s.year = -202;
    expect(knownToRome(s, 'seleucids')).toBe(false);
    for (let m = 0; m < 12; m++) { s.month = m; foreignBondsMonthly(s); }
    expect(s.log.some((l) => l.text === b.rumour)).toBe(false);
    s.year = -201;
    for (let m = 0; m < 12; m++) { s.month = m; foreignBondsMonthly(s); }
    expect(s.log.filter((l) => l.text === b.rumour).map((l) => l.year)).toEqual([-201]);
  });
});
