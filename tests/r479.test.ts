// Round 479: kings at war in the quiet centuries (data/rivalries.ts, data/foreignNews.ts) and the plea of a losing king in
// Caesar's council in those years (engine/foreignWars.ts); Trajan's road to the Danube (data/itinera.ts it_dacicus and
// it_dacicus2, engine/comitatus.ts); the Dacian war broken by the peace of 102 and fought again from 105 (data/histwars.ts
// `truce`, engine/histwars.ts, data/peaces.ts trajan_decebalus); the broad-stripe tribune sent to the great war's own
// province (engine/imperial.ts frontier); and the letter to a man whose people are not yet a people (engine/amiciExteri.ts).
import { describe, it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import type { ForeignWar, GameState, War } from '../src/engine/types';
import { RIVALRIES, type RivalryDef, type WarWindow } from '../src/data/rivalries';
import { POWER_DEFS, powerExists } from '../src/data/powers';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { HIST_BY_ID } from '../src/data/histwars';
import { WAR_ENDS, peaceWith } from '../src/data/peaces';
import { ITINERA, caesarAwayAt, iterAt } from '../src/data/itinera';
import { foreignWarsMonthly, heardOf, isDated } from '../src/engine/foreignWars';
import { foreignMonthly, newsMonth } from '../src/engine/foreign';
import { atWarWithRome, foreignOf } from '../src/engine/foreignState';
import { beatDue, chapterFought, histWarsMonthly, truceHolds } from '../src/engine/histwars';
import { visitorsMonthly, VISITS } from '../src/engine/romeVisitors';
import { comitatusMonthly } from '../src/engine/comitatus';
import { takePost } from '../src/engine/imperial';
import { beyondReach } from '../src/engine/amiciExteri';
import { knowExterus } from '../src/engine/exteri';
import { player } from '../src/engine/util';

const game = (scenario: string, seed = 7): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario } as never);
  s.foreignWars = [];
  s.pending = [];
  s.log = [];
  return s;
};
const RIV: Record<string, RivalryDef> = Object.fromEntries(RIVALRIES.map((r) => [r.id, r]));
const windowOf = (id: string, from: number): WarWindow => RIV[id].windows.find((w) => w.from === from)!;
const warOf = (s: GameState, id: string): ForeignWar | undefined => (s.foreignWars ?? []).find((w) => w.id === id);
const texts = (s: GameState): string[] => s.log.map((l) => l.text);
const reroll = (s: GameState, k: number) => { s.rng = (k * 2654435761) >>> 0 || 1; };
const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s)) as GameState;
const mo = (y: number, m: number) => y * 12 + m;
/** Januaries only: the kings' wars are fought and flare in January. */
const januaries = (s: GameState, from: number, to: number): void => {
  for (let y = from; y <= to; y++) { s.year = y; s.month = 0; foreignWarsMonthly(s); s.pending = []; }
};

describe('R479: wars between kings, AD 64–226 (data/rivalries.ts)', () => {
  it('the new windows lie between AD 64 and 226, inside both sides\' years, and the gap is closed', () => {
    const NEW: [string, number][] = [['alani_armenia', 72], ['dacia_iazyges', 103], ['armenia_parthia', 112], ['alani_media', 135], ['bosporus_siraces', 190]];
    for (const [id, from] of NEW) {
      const r = RIV[id], w = windowOf(id, from);
      expect(w, `${id} ${from}`).toBeDefined();
      for (let y = w.from; y <= w.to; y++) expect(powerExists(POWER_DEFS[r.a], y) && powerExists(POWER_DEFS[r.b], y), `${id} ${y}`).toBe(true);
      // citations live in the source field and comments, never in the lines the player reads
      for (const line of [w.begin, w.end]) if (line) expect(line, `${id} ${from}`).not.toMatch(/\(\w+ \d|\d+\.\d+/);
    }
    // a king's war can flare somewhere in each reign of the long peace: AD 64–226 is no longer empty
    const inWindow = (y: number) => RIVALRIES.some((r) => r.windows.some((w) => w.from <= y && y <= w.to));
    expect([72, 103, 112, 135, 190].every(inWindow)).toBe(true);
  });

  it('the dated wars begin in their own years with their own lines, and end in theirs', () => {
    const cases: [string, number, string, string, string | undefined][] = [
      ['alani_armenia', 72, 'nero', 'sarmatians', 'sarmatians'],
      ['dacia_iazyges', 103, 'trajan', 'dacians', 'dacians'],
      ['armenia_parthia', 112, 'trajan', 'parthia', 'parthia'],
      ['alani_media', 135, 'trajan', 'sarmatians', undefined],
    ];
    for (const [id, from, scenario, by, victor] of cases) {
      const s = game(scenario, 2);
      const win = windowOf(id, from);
      expect(win.dated, id).toBe(true);
      januaries(s, from - 1, from);
      const w = warOf(s, id)!;
      expect(w, `${id} ${from}`).toBeDefined();
      expect([w.started, w.by], id).toEqual([from, by]);
      expect(isDated(s, w), id).toBe(win);
      expect(heardOf(s, w), id).toBe('both');
      expect(s.log.some((l) => l.text === win.begin && l.year === from), `${id}: its line in ${from}`).toBe(true);
      januaries(s, from + 1, win.to);
      expect(warOf(s, id), `${id}: over by ${win.to}`).toBeUndefined();
      const end = s.log.find((l) => l.text.startsWith(win.end!))!;
      expect(end?.year, id).toBe(win.to);
      expect(end.text, id).toBe(victor ? `${win.end}: the war over ${RIV[id].over} ends in ${POWER_DEFS[victor].name}'s favour.` : `${win.end}.`);
    }
    // Osroes' war agrees with the Armenian kings of the record: Exedares before it, Parthamasiris after
    const arm = POWER_DEFS.armenia.rulers;
    expect(arm.find((r) => r.from <= 112 && 112 <= r.to)?.name).toMatch(/Exedares/);
    expect(arm.find((r) => r.from <= 113 && 113 <= r.to)?.name).toMatch(/Parthamasiris/);
  });

  it('the news of the legion lost to the Iazyges comes in 92, and Vologaeses\' complaint only in a year the Alans\' war was fought', () => {
    const n92 = FOREIGN_NEWS.find((n) => n.id === 'iazyges_legion')!;
    const s = game('nero', 6);
    s.year = 92; s.month = newsMonth(n92); s.flags.foreignYear = 92; s.flags.fwYear = 92;
    s.people[s.princepsId!].hist = 'domitian';
    foreignMonthly(s);
    expect(texts(s)).toContain(n92.text);
    const n136 = FOREIGN_NEWS.find((n) => n.id === 'vologaeses_pharasmanes')!;
    expect(n136.war).toBe('alani_media');
    const at = (fought: boolean): boolean => {
      const t = game('trajan', 6);
      t.year = 136; t.month = newsMonth(n136); t.flags.foreignYear = 136; t.flags.fwYear = 136;
      t.people[t.princepsId!].hist = 'hadrian';
      if (fought) t.flags.fwRest_alani_media = 136; // the war ended in January, as the dated war does
      foreignMonthly(t);
      return texts(t).includes(n136.text);
    };
    expect(at(true)).toBe(true);
    expect(at(false)).toBe(false);
    for (const n of [n92, n136]) expect(n.text).not.toMatch(/\(\w+ \d/);
  });
});

/** A praetorian senator of 45 in Rome, whom Commodus regards well, in January of `year`, with no war of Rome's on the
 *  books, the Bosporan king well disposed to Rome, and the frontiers lively. */
function councillor(year: number): GameState {
  const s = game('trajan', 3);
  s.year = year; s.month = 0;
  const pc = player(s);
  pc.birthYear = year - 45; pc.birthMonth = 0; pc.senator = true; pc.exiled = false; pc.alive = true;
  pc.offices.push({ office: 'praetor', year: year - 5 } as never);
  const p = s.player;
  p.inRome = true; p.command = undefined; p.post = undefined; p.staffPost = undefined; p.soldier = undefined;
  const pr = s.people[s.princepsId!];
  pr.hist = 'commodus'; pr.alive = true; pr.opinion = 30;
  delete s.flags.consiliumYear;
  s.world.wars = [];
  foreignOf(s, 'bosporus').attitude = 40;
  s.rules = { ...(s.rules ?? {}), frontiers: 'high' } as GameState['rules'];
  return s;
}

describe('R479: a losing king\'s plea reaches Caesar\'s council in the Antonine age', () => {
  it('the Bosporan king, losing his war on the steppe in 190–192, sends to Commodus, and a senator in his council hears it', () => {
    const base = councillor(190);
    let found: { s: GameState; ctx: Record<string, string | number> } | undefined;
    let flared = 0;
    for (let k = 1; k <= 300 && !found; k++) {
      const s = clone(base);
      reroll(s, k);
      for (const y of [190, 191, 192]) {
        s.year = y; s.month = 0;
        foreignWarsMonthly(s); // the engine's own January: the quarrel flares by its window's odds, and is fought
        const w = warOf(s, 'bosporus_siraces');
        if (w?.started === y) { flared++; expect(isDated(s, w)).toBeUndefined(); }
        let pe = s.pending.find((e) => e.eventId === 'fw_plea_caesar');
        if (!pe && w?.plea === 'due') { s.month = 10; foreignWarsMonthly(s); pe = s.pending.find((e) => e.eventId === 'fw_plea_caesar'); }
        if (pe) { found = { s, ctx: pe.ctx }; break; }
        s.pending = [];
      }
    }
    expect(flared).toBeGreaterThan(0);
    expect(found, 'a plea in the council').toBeDefined();
    const { s, ctx } = found!;
    expect([ctx.war, ctx.ally, ctx.foe, ctx.lean]).toEqual(['bosporus_siraces', 'bosporus', 'sarmatians', 'peace']); // Commodus
    expect(warOf(s, 'bosporus_siraces')!.score).toBeLessThan(0); // the king who marched is losing
    expect(s.flags.fwCaesarYear).toBe(s.year);
    const ev = EVENTS.fw_plea_caesar;
    expect(ev.valid!(s, ctx)).toBe(true);
    const text = ev.text(s, ctx);
    expect(text).toMatch(/Bospor/);
    expect(text).not.toMatch(/undefined|NaN/);
    for (const o of ev.options) expect(o.hint!(s, ctx), o.label).toMatch(/\d/);
  });
});

/** A senator of a start date away from Rome, so that every visit is told in a dated line of the log. */
function away(scenario: string, seed: number): GameState {
  const s = game(scenario, seed);
  const pc = player(s);
  pc.senator = true; pc.exiled = false; pc.alive = true;
  s.player.inRome = false; s.player.command = undefined; s.player.staffPost = undefined; s.player.post = undefined; s.player.soldier = undefined;
  s.world.wars = [];
  return s;
}

describe('R479: the Dacian war broken by the peace of 102', () => {
  const T = HIST_BY_ID.dacia.truce!;
  const PEACE = `PEACE: ${T.made}`;
  const ENVOYS = VISITS.find((v) => v.id === 'vis_dacians')!.away;
  it('is written as history broke it: a peace after the winter raid in 102, war again in 105, the capital by 106', () => {
    expect([T.after, T.year, T.again]).toEqual(['winter_raid', 102, 105]);
    expect(WAR_ENDS.dacia.by).toBe(106);
    for (const t of [T.made, T.broken]) expect(t).not.toMatch(/\(\w+ \d/);
  });

  it('the first war ends in September 102, the peace holds through 104, the second war breaks out in January 105, and the capital falls by October 106', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const s = away('trajan', seed);
      let begins: Record<string, string | number> | undefined;
      for (let y = 101; y <= 107; y++) for (let m = 0; m < 12; m++) {
        s.year = y; s.month = m;
        histWarsMonthly(s);
        foreignMonthly(s);
        foreignWarsMonthly(s);
        visitorsMonthly(s);
        const t = mo(y, m), at = `seed ${seed} ${y}/${m + 1}`;
        const war = s.world.wars.find((w) => w.hist === 'dacia');
        if (t < mo(102, 8)) {
          expect(!!war, `${at}: the first war burns`).toBe(true);
          expect(peaceWith(s, 'dacians'), at).toBeUndefined();
        } else if (t < mo(105, 0)) {
          expect(war, `${at}: at peace`).toBeUndefined();
          expect(truceHolds(s, 'dacia'), at).toBe(true);
          expect(atWarWithRome(s, 'dacians'), at).toBe(false);
          expect(beatDue(s, { war: 'dacia', chapter: 'sarmizegetusa' }), `${at}: the capital waits for the second war`).toBe('wait');
          expect(peaceWith(s, 'dacians')?.id, at).toBe('trajan_decebalus');
        } else if (t < mo(106, 9)) {
          expect(!!war || s.sflags.hwc_dacia_sarmizegetusa === 'won', `${at}: the second war`).toBe(true);
          expect(peaceWith(s, 'dacians'), at).toBeUndefined();
        }
        else expect(war, `${at}: over by October 106`).toBeUndefined();
        const b = s.pending.find((e) => e.eventId === 'hw_begins' && e.ctx.hw === 'dacia' && e.ctx.again);
        if (b) { expect(t, `${at}: the second war's scene in January 105`).toBe(mo(105, 0)); begins = b.ctx; }
        s.pending = [];
      }
      // the peace, once, in its month; the envoys before the Senate after it, in December
      expect(s.log.filter((l) => l.text === PEACE).map((l) => mo(l.year, l.month)), `seed ${seed}`).toEqual([mo(102, 8)]);
      const envoys = s.log.find((l) => l.text === ENVOYS)!;
      expect(mo(envoys.year, envoys.month), `seed ${seed}`).toBe(mo(102, 11));
      expect([s.sflags.hwt_dacia, s.sflags.hwr_dacia], `seed ${seed}`).toEqual(['102', '105']);
      expect(chapterFought(s, 'dacia', 'tapae') && chapterFought(s, 'dacia', 'winter_raid'), `seed ${seed}`).toBe(true);
      // the second war, in its own words, at its first chapter after the peace
      const again = s.log.find((l) => l.text === 'WAR: The Second Dacian War begins in Moesia.')!;
      expect(mo(again.year, again.month), `seed ${seed}`).toBe(mo(105, 0));
      expect(begins, `seed ${seed}`).toBeDefined();
      expect(EVENTS.hw_begins.title(s, begins!)).toBe('The Second Dacian War');
      expect(EVENTS.hw_begins.text(s, begins!).startsWith(T.broken)).toBe(true);
      expect(s.sflags.hwc_dacia_bridge, `seed ${seed}`).toBeDefined();
      expect(s.sflags.hwc_dacia_sarmizegetusa, `seed ${seed}`).toBe('won');
      // in the peace no ally of Decebalus' sends men against Rome and no court turns Rome away for his war, while he
      // falls on the Iazyges in a war of his own (data/rivalries.ts dacia_iazyges)
      const peaceYears = s.log.filter((l) => l.year === 103 || l.year === 104);
      expect(peaceYears.filter((l) => /against Rome|Rome is at war with/.test(l.text) && /Decebalus|Dacia/.test(l.text)).map((l) => l.text), `seed ${seed}`).toEqual([]);
      const iaz = windowOf('dacia_iazyges', 103);
      expect(s.log.find((l) => l.text === iaz.begin)?.year, `seed ${seed}`).toBe(103);
      expect(s.log.find((l) => l.text.startsWith(iaz.end!))?.year, `seed ${seed}`).toBe(104);
    }
  });
});

describe('R479: Trajan\'s road to the Danube (data/itinera.ts)', () => {
  it('Trajan is on the road from March 101 to December 102 and from June 105, and in Rome between', () => {
    const leg = (id: string) => ITINERA.find((x) => x.id === id)!;
    expect([leg('it_dacicus').from, leg('it_dacicus').home]).toEqual([[101, 2], [102, 11]]);
    expect([leg('it_dacicus2').from, leg('it_dacicus2').home]).toEqual([[105, 5], [106, 11]]);
    const on = (y: number, m: number) => iterAt(y, m, 'trajan_f')?.id;
    expect([on(101, 1), on(101, 2), on(102, 10), on(102, 11), on(103, 6), on(104, 6), on(105, 4), on(105, 5), on(106, 8)])
      .toEqual([undefined, 'it_dacicus', 'it_dacicus', undefined, undefined, undefined, undefined, 'it_dacicus2', 'it_dacicus2']);
    expect(caesarAwayAt(101, 1, 'trajan_f')).toBeUndefined(); // the Arval Brothers' vows for his return, 25 March 101
    expect(caesarAwayAt(101, 3, 'trajan_f')).toBe('on the road to the Danube');
    expect(caesarAwayAt(101, 4, 'trajan_f')).toBe('in his camp on the Danube');
    expect(caesarAwayAt(102, 5, 'trajan_f')).toBe('in the mountains of Dacia');
    expect(caesarAwayAt(102, 11, 'trajan_f')).toBeUndefined(); // home for his triumph
    expect(caesarAwayAt(103, 6, 'trajan_f')).toBeUndefined();
    expect(caesarAwayAt(105, 6, 'trajan_f')).toBe('on the road to the Danube');
    expect(caesarAwayAt(106, 6, 'trajan_f')).toBe('in the mountains of Dacia');
  });

  it('a senator who rides with Trajan sees Fuscus\' standard and the king on his knees in 102, the deserters and Longinus in 105, beside the war as it is fought', () => {
    const s = game('trajan', 5);
    s.year = 101; s.month = 0;
    s.world.wars = [];
    const pr = s.people[s.princepsId!];
    pr.hist = 'trajan_f'; pr.alive = true; pr.opinion = 50;
    const pc = player(s);
    pc.birthYear = 61; pc.birthMonth = 0; pc.senator = true; pc.exiled = false; pc.alive = true; pc.currentOffice = undefined; pc.health = 90; pc.dignitas = 50;
    const p = s.player;
    p.command = undefined; p.post = undefined; p.staffPost = undefined; p.candidacy = undefined; p.trial = undefined; p.soldier = undefined;
    p.board = undefined; p.inRome = true; p.stress = 50; p.money = 50000;
    delete s.sflags.abroadMission;
    const seen: Record<string, number> = {};
    const asked: Record<string, string> = {};
    for (let y = 101; y <= 106; y++) for (let m = 0; m < 12; m++) {
      s.year = y; s.month = m; s.stats.monthsPlayed += 1;
      histWarsMonthly(s); // the war first, as engine/turn.ts runs it
      comitatusMonthly(s);
      for (const e of s.pending) {
        if (e.eventId === 'comes_invitatio') {
          asked[String(e.ctx.it)] = EVENTS.comes_invitatio.text(s, e.ctx);
          seen[`ask_${e.ctx.it}`] = mo(y, m);
          EVENTS.comes_invitatio.options[0].effect(s, e.ctx);
        } else if (e.eventId.startsWith('comes_')) {
          const ev = EVENTS[e.eventId];
          expect(ev.valid!(s, e.ctx), e.eventId).toBe(true);
          expect(`${ev.title(s, e.ctx)} ${ev.text(s, e.ctx)}`, e.eventId).not.toMatch(/undefined|NaN|null/);
          expect(ev.options[2].effect(s, e.ctx), e.eventId).toMatch(/\d/);
          seen[e.eventId] = mo(y, m);
        }
      }
      s.pending = [];
    }
    expect(seen).toEqual({
      ask_it_dacicus: mo(101, 2), comes_signum: mo(102, 5), comes_supplex: mo(102, 8),
      ask_it_dacicus2: mo(105, 5), comes_insidiae: mo(105, 9), comes_longinus: mo(105, 11),
    });
    expect(asked.it_dacicus).toMatch(/Decebalus/);
    expect(asked.it_dacicus).toMatch(/Arval Brothers/);
    expect(asked.it_dacicus2).toMatch(/enemy of the Roman people again/);
    // the king kneels in the month the peace is made, after it
    const peace = s.log.find((l) => l.text === `PEACE: ${HIST_BY_ID.dacia.truce!.made}`)!;
    expect(mo(peace.year, peace.month)).toBe(mo(102, 8));
    expect(s.log.some((l) => /has left Rome for the Danube, against King Decebalus\.$/.test(l.text) && mo(l.year, l.month) === mo(101, 2))).toBe(true);
    const home1 = s.log.find((l) => l.text.startsWith('You are home from Trajan\'s first war in Dacia'))!;
    expect(mo(home1.year, home1.month)).toBe(mo(102, 11));
    const home2 = s.log.find((l) => l.text.startsWith('You are home from Trajan\'s second war in Dacia'))!;
    expect(mo(home2.year, home2.month)).toBe(mo(106, 11));
  });
});

describe('R479: the broad-stripe tribune goes to the great war\'s own province (engine/imperial.ts)', () => {
  it('named while the Dacian war and a lesser war both burn, he is sent to Moesia every time', () => {
    const wars = (): War[] => [
      { id: 'w_b', name: 'the Britons', province: 'britannia', enemyStrength: 40, startedYear: 104, progress: 0, severity: 1 },
      { id: 'w_d', name: HIST_BY_ID.dacia.name, province: 'moesia', enemyStrength: 72, startedYear: 101, progress: 0, severity: 3, hist: 'dacia', chapter: 2 },
    ];
    const places = new Set<string>();
    for (let seed = 1; seed <= 12; seed++) {
      const s = game('trajan', seed);
      s.year = 105; s.month = 6;
      s.world.wars = wars();
      s.player.post = undefined;
      takePost(s, 'trib_lat');
      expect(s.player.post!.province, `seed ${seed}`).toBe('moesia');
      // without the great war, the lesser war's province is the only one left
      const t = game('trajan', seed);
      t.year = 105; t.month = 6;
      t.world.wars = wars().slice(0, 1);
      t.player.post = undefined;
      takePost(t, 'trib_lat');
      places.add(t.player.post!.province!);
    }
    expect([...places]).toEqual(['britannia']);
  });
});

describe('R479: a letter to a people not yet a people (engine/amiciExteri.ts)', () => {
  it('says "not yet" before the people\'s years begin, and "no longer" after they end or while they are broken off', () => {
    const s = game('trajan', 4);
    s.year = 200;
    const ard = knowExterus(s, 'persia', 'Ardashir', 'friend');
    expect(beyondReach(s, ard)).toBe('The Persians are not yet a people of their own, and no letter can find him.');
    s.year = 110;
    const mal = knowExterus(s, 'nabataeans', 'Malichus', 'friend');
    expect(beyondReach(s, mal)).toBe('The Nabataeans are no longer a people of their own, and no letter can find him.');
    s.year = 116; // Armenia a Roman province, AD 115–117
    const arm = knowExterus(s, 'armenia', 'Sanatruces', 'friend');
    expect(beyondReach(s, arm)).toBe('The Armenians are no longer a people of their own, and no letter can find him.');
  });
});
