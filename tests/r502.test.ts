// R502: pirates and brigands through the centuries, and every crossing thrown (consultant review 37, defect L8 and
// proposal 6). The raiders of other centuries hunt their own waters in their own years (Teuta's and Gentius' Illyrians,
// the Ligurians, the Balearic islanders, the Cilicians' first years, Sextus Pompeius, the Goths' later fleets, the Franks,
// the Saxons), and the world map draws the same eras the dice use. Every crossing a man makes is watched and thrown,
// a governor's, an envoy's and an old consular's embassy's included; a busy month holds the dice instead of losing them;
// a man who cannot be at sea is never thrown for; and the student's pirates share the life's one capture, counted only
// when it happens. On the roads of Italy, brigands, and in AD 205–207 Bulla Felix on the Appian Way.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, cleanPending, resolveEvent, type EventOption } from '../src/engine/events';
import { HOLD, crossingHint, crossingRaid, crossingsMonthly, lastCrossing, markTakenAtSea, raiderOn, seaFree, seaRaidOdds, studentSeaOdds, takenAtSea } from '../src/engine/praedones';
import { peregrinatioMonthly } from '../src/engine/peregrinatio';
import { bullaShare, robbedSum } from '../src/engine/iter';
import { placeAt } from '../src/engine/iterVitae';
import { rulerNow } from '../src/engine/foreignState';
import { RAIDERS, RAIDER_SEAS, raidShown } from '../src/data/raiderSeas';
import { SEAS } from '../src/data/mapRegions';
import { project } from '../src/data/mapPath';
import { mapLayout } from '../src/ui/map';
import type { GameState } from '../src/engine/types';

type Ctx = Record<string, string | number>;
const base: Record<string, GameState> = {};
/** A fresh game of the scenario (made once, cloned after), with nothing waiting. */
const game = (scenario: string, background = 'nobilis', seed = 502): GameState => {
  const k = `${scenario}|${background}|${seed}`;
  base[k] ??= createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background, seed, scenario } as never);
  const s: GameState = JSON.parse(JSON.stringify(base[k]));
  s.pending = []; s.log = [];
  return s;
};
/** A year reached by leaping there: after 44 BC Caesar has been murdered, or there is no Sextus and no Cassius (R584). */
const at = (s: GameState, year: number, month = 4): GameState => { s.year = year; s.month = month; if (year > -44 && year < 0) for (const p of Object.values(s.people)) if (p.hist === 'caesar') { p.alive = false; p.deathYear = -44; } return s; };
const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
const hintOf = (o: EventOption, s: GameState, c: Ctx): string => (typeof o.hint === 'function' ? o.hint(s, c) : o.hint ?? '');
const CAPTURES = new Set(['praedo_capti', 'praedo_gothi', 'pereg_pirates', 'pirates_taken']);
const BUSY = { eventId: 'iter_votum', ctx: {} };

/** In command of a province; home in Rome; on a season at a city; an envoy at a court. */
const govern = (s: GameState, province: string): void => { s.player.command = { province, legions: 0, loyalty: 50, untilYear: s.year + 1, extorted: 0 }; s.player.inRome = false; };
const home = (s: GameState): void => { delete s.player.command; delete s.sflags.seasonAt; delete s.sflags.abroadMission; s.player.inRome = true; };
const season = (s: GameState, at: string): void => { s.sflags.seasonAt = at; s.sflags.seasonWho = s.playerId; s.player.inRome = false; };
const month = (s: GameState): void => { s.stats.monthsPlayed++; crossingsMonthly(s); };
/** A crossing thrown until the raiders come: the capture scene, for the raiders of this year on this sea. */
function sceneFor(s: GameState, region: string, to = 'Somewhere'): { eventId: string; ctx: Ctx } {
  for (let seed = 1; seed < 3000; seed++) {
    delete s.sflags.praedoX; s.rng = seed;
    const r = crossingRaid(s, 'out', region, to);
    if (r && r !== 'taken') return r;
  }
  throw new Error(`no capture on ${region} in ${s.year}`);
}

describe('R502: the raiders of other centuries, their years and seas', () => {
  it('each era hunts its own waters in its own years, at the odds it states', () => {
    const cases: [string, number, number, string, number, string][] = [
      ['hannibal', -229, 4, 'illyrians', 0.06, 'teuta'],
      ['hannibal', -182, 4, 'massilia', 0.04, 'liguria'],
      ['hannibal', -175, 4, 'illyrians', 0.03, 'gentius'],
      ['hannibal', -175, 4, 'sicilia', 0, ''],
      ['gracchi', -120, 4, 'asia', 0.02, 'cilicia'],
      ['gracchi', -120, 4, 'sicilia', 0, ''],
      ['gracchi', -124, 4, 'hispania_citerior', 0.04, 'baleares'],
      ['catiline', -40, 4, 'sicilia', 0.05, 'sextus'],
      ['catiline', -36, 8, 'africa', 0.05, 'sextus'],
      ['catiline', -36, 9, 'sicilia', 0, ''], // Naulochus, September 36 BC
      ['catiline', -40, 4, 'asia', 0, ''],
      ['decius', 269, 4, 'athens', 0.08, 'armada'],
      ['decius', 269, 4, 'pontus', 0.08, 'goths'],
      ['decius', 272, 4, 'pontus', 0, ''],
      ['decius', 276, 4, 'bosporus', 0.05, 'maeotis'],
      ['decius', 280, 4, 'sicilia', 0.03, 'franks'],
      ['diocletian', 290, 4, 'britannia', 0.05, 'saxons'],
      ['diocletian', 300, 4, 'britannia', 0, ''],
      ['constantine', 366, 4, 'britannia', 0.05, 'saxons_late'],
    ];
    for (const [scen, y, m, region, p, id] of cases) {
      const s = at(game(scen), y, m);
      expect(seaRaidOdds(s, region), `${y} ${region}`).toBe(p);
      expect(raiderOn(s, region)?.id ?? '', `${y} ${region}`).toBe(id);
    }
  });

  it('the map and the dice agree: each raider\'s seas stand in its years, and each sea\'s hover states its raider\'s odds', () => {
    const s = game('social');
    for (const r of RAIDERS) {
      for (const id of r.seas) expect(RAIDER_SEAS.some((x) => x.id === id), `${r.id} ${id}`).toBe(true);
      for (let y = r.from; y <= r.to; y++) for (const m of [0, 4, 11]) {
        if (!raidShown(r, y, m)) continue;
        expect(r.seas.some((id) => raidShown(RAIDER_SEAS.find((x) => x.id === id)!, y, m)), `${r.id} ${y}/${m}`).toBe(true);
      }
    }
    for (const sea of RAIDER_SEAS) for (let y = sea.from; y <= sea.to; y++) for (const m of [0, 4, 11]) {
      if (!raidShown(sea, y, m)) continue;
      const r = raiderOn(at(s, y, m), sea.region);
      expect(r?.seas, `${sea.id} ${y}/${m}`).toContain(sea.id);
    }
  });

  it('a choice that sends a man over the sea states the raiders\' odds; a way by sea one time in two halves them; a road has none', () => {
    const s = at(game('social'), -70);
    expect(crossingHint(s, 'asia')).toBe('; the pirates own the sea: 10% that a crossing falls to them');
    expect(crossingHint(s, 'hispania_citerior')).toBe('; the pirates own the sea: 5% that a crossing falls to them');
    expect(crossingHint(s, 'gallia_transalpina')).toBe('');
    expect(crossingHint(at(s, -60), 'asia')).toBe('');
    expect(crossingHint(at(game('diocletian'), 290), 'britannia', 'the voyage home')).toBe('; Saxon raiders are out in the Ocean strait: 5% that the voyage home falls to them');
    // a line that opens on a name keeps its capital inside the sentence (R509)
    expect(crossingHint(at(game('catiline'), -40), 'sicilia')).toBe('; Sextus Pompeius\' ships hold the sea: 5% that a crossing falls to them');
  });
});

describe('R502: the captors of each era', () => {
  const eras: [string, number, string, string, string][] = [
    // scenario, year, region, raider, scene
    ['hannibal', -229, 'illyrians', 'teuta', 'praedo_capti'],
    ['hannibal', -182, 'massilia', 'liguria', 'praedo_capti'],
    ['hannibal', -175, 'macedonia', 'gentius', 'praedo_capti'],
    ['gracchi', -120, 'asia', 'cilicia', 'praedo_capti'],
    ['gracchi', -124, 'hispania_citerior', 'baleares', 'praedo_capti'],
    ['catiline', -40, 'sicilia', 'sextus', 'praedo_capti'],
    ['decius', 267, 'athens', 'heruli', 'praedo_gothi'],
    ['decius', 269, 'rhodes', 'armada', 'praedo_gothi'],
    ['decius', 276, 'pontus', 'maeotis', 'praedo_gothi'],
    ['decius', 280, 'sicilia', 'franks', 'praedo_gothi'],
    ['diocletian', 290, 'britannia', 'saxons', 'praedo_gothi'],
  ];
  it('each takes him to a place the map of a life can pin, in words of its own, with numbers in every hint', () => {
    for (const [scen, y, region, id, scene] of eras) {
      const s = at(game(scen), y);
      s.player.money = 100_000;
      const sc = sceneFor(s, region);
      expect(sc.eventId, id).toBe(scene);
      expect(sc.ctx.raider, id).toBe(id);
      expect(placeAt(String(sc.ctx.town), y) ?? placeAt(String(sc.ctx.pin), y), `${id} ${sc.ctx.town}`).toBeDefined();
      const e = EVENTS[scene];
      const text = e.text(s, sc.ctx);
      expect(text, id).not.toMatch(/undefined|NaN/);
      expect(text, id).toMatch(/^On the crossing to Somewhere,/);
      for (const o of e.options) if (!o.hidden?.(s, sc.ctx)) expect(hintOf(o, s, sc.ctx), `${id} ${o.label}`).toMatch(/\d/);
      // answered: the life's one capture, in the house's record by its captors' name
      const t = clone(s);
      t.pending = [sc];
      resolveEvent(t, 0);
      expect(takenAtSea(t), id).toBe(true);
      expect(t.player.houseHistory.at(-1), id).toContain(`was taken at sea by ${RAIDERS.find((r) => r.id === id)!.who}`);
    }
  });

  it('Sextus Pompeius\' captains are no men to come back and crucify', () => {
    const s = at(game('catiline'), -40);
    s.player.money = 100_000;
    const sc = sceneFor(s, 'sicilia');
    expect(EVENTS.praedo_capti.text(s, sc.ctx)).toContain('Sextus Pompeius');
    expect(EVENTS.praedo_capti.options[2].hidden?.(s, sc.ctx)).toBe(true);
    const pir = at(game('social'), -70);
    expect(EVENTS.praedo_capti.options[2].hidden?.(pir, sceneFor(pir, 'asia').ctx)).toBe(false);
  });
});

describe('R502: every crossing is watched, and its dice are held, not lost', () => {
  it('a governor\'s way out is thrown; a busy month holds it as long as he is there, and the next free month throws it', () => {
    const s = at(game('social'), -70);
    crossingsMonthly(s); // in Rome
    govern(s, 'asia');
    s.pending = [BUSY];
    month(s);
    expect(lastCrossing(s)).toMatchObject({ dir: 'out', state: 'held', region: 'asia', kind: 'province', to: 'Asia', raider: 'pirates', p: 0.1 });
    for (let i = 0; i < 6; i++) month(s);
    expect(lastCrossing(s)?.state).toBe('held');
    s.pending = [];
    month(s);
    expect(['safe', 'taken']).toContain(lastCrossing(s)?.state);
  });

  it('a way home waits at most HOLD months for a free one', () => {
    const s = at(game('social'), -70);
    govern(s, 'asia');
    crossingsMonthly(s); // the watch starts abroad: no crossing seen
    expect(lastCrossing(s)).toBeUndefined();
    home(s);
    s.pending = [BUSY];
    month(s);
    expect(lastCrossing(s)).toMatchObject({ dir: 'home', state: 'held' });
    for (let i = 1; i < HOLD; i++) { month(s); expect(lastCrossing(s)?.state).toBe('held'); }
    month(s);
    expect(['safe', 'taken']).toContain(lastCrossing(s)?.state);
  });

  it('never for a man who cannot be at sea: a prisoner when the dice fall due, or one in his captors\' hands', () => {
    const s = at(game('social'), -70);
    crossingsMonthly(s);
    govern(s, 'asia');
    s.pending = [BUSY];
    month(s);
    expect(lastCrossing(s)?.state).toBe('held');
    s.sflags.capt = '1'; s.sflags.captId = s.playerId;
    s.pending = [];
    month(s);
    expect(lastCrossing(s)?.state).toBe('void');
    expect(s.pending).toEqual([]);
    // carried off as a prisoner and brought back: no crossing of his own either way
    home(s); delete s.sflags.capt; delete s.sflags.praedoX;
    month(s);
    s.sflags.capt = '1'; s.sflags.captId = s.playerId;
    month(s);
    delete s.sflags.capt;
    month(s);
    expect(lastCrossing(s)).toBeUndefined();
  });

  it('a crossing its own scene throws is not thrown again by the watch, nor one the watch threw by its scene', () => {
    const s = at(game('social'), -70);
    crossingsMonthly(s);
    crossingRaid(s, 'out', 'rhodes', 'Rhodes'); // the season's own scene, first
    const rec = { ...lastCrossing(s) };
    expect(['safe', 'taken']).toContain(rec.state);
    season(s, 'rhodes');
    month(s);
    expect(lastCrossing(s)).toEqual(rec);
    // the watch first, in a free month; then the season's scene answers from its record
    const t = at(game('social'), -70);
    crossingsMonthly(t);
    season(t, 'rhodes');
    month(t);
    const rec2 = { ...lastCrossing(t) };
    expect(['safe', 'taken']).toContain(rec2.state);
    expect(crossingRaid(t, 'out', 'rhodes', 'Rhodes')).toBe(rec2.state === 'taken' ? 'taken' : undefined);
    expect(lastCrossing(t)).toEqual(rec2);
    // held by a busy month: the scene throws it
    const u = at(game('social'), -70);
    crossingsMonthly(u);
    season(u, 'rhodes');
    u.pending = [BUSY];
    month(u);
    expect(lastCrossing(u)?.state).toBe('held');
    crossingRaid(u, 'out', 'rhodes', 'Rhodes');
    expect(['safe', 'taken']).toContain(lastCrossing(u)?.state);
  });

  it('an envoy\'s way out to a court is a crossing too', () => {
    const s = at(game('social'), -70);
    crossingsMonthly(s);
    s.sflags.abroadMission = 'pontus'; s.player.inRome = false;
    s.pending = [BUSY];
    month(s);
    expect(lastCrossing(s)).toMatchObject({ dir: 'out', state: 'held', region: 'pontus', kind: 'embassy' });
  });

  it('a governor is taken on his coast in his purple, after he has landed; the mark is set when he answers', () => {
    const b = at(game('social'), -70);
    b.player.money = 100_000;
    crossingsMonthly(b);
    let found: { s: GameState; sc: { eventId: string; ctx: Ctx } } | undefined;
    for (let seed = 1; seed < 600 && !found; seed++) {
      const s = clone(b); s.rng = seed;
      govern(s, 'asia');
      month(s);
      const sc = s.pending.find((e) => e.eventId === 'praedo_capti');
      if (sc) found = { s, sc };
    }
    const { s, sc } = found!;
    expect(sc.ctx).toMatchObject({ how: 'coast', kind: 'province', to: 'Asia', raider: 'pirates', who: s.playerId });
    const text = EVENTS.praedo_capti.text(s, sc.ctx);
    expect(text).toContain('On a voyage along the coast of Asia to hold the assizes in its towns');
    expect(text).toContain('They take your lictors too');
    expect(takenAtSea(s)).toBe(false); // queued, not yet answered
    expect(seaFree(s)).toBe(false); // and no other crossing is thrown while it waits
    resolveEvent(s, 0);
    expect(takenAtSea(s)).toBe(true);
    expect(s.player.houseHistory.at(-1)).toMatch(/was taken at sea by pirates, and ransomed/);
  });

  it('once in a life, over three hundred crossings', () => {
    const s = at(game('social'), -70);
    s.player.money = 1_000_000; s.rng = 502;
    crossingsMonthly(s);
    let caps = 0;
    for (let i = 0; i < 300; i++) {
      if (i % 2 === 0) govern(s, 'asia'); else home(s);
      s.stats.monthsPlayed += 2;
      crossingsMonthly(s);
      for (let k = 0; k < 4 && s.pending.length; k++) { if (CAPTURES.has(s.pending[0].eventId)) caps++; resolveEvent(s, 0); }
      expect(s.pending).toEqual([]);
    }
    expect(caps).toBe(1);
    expect(s.player.houseHistory.filter((h) => h.includes('was taken at sea')).length).toBe(1);
  });
});

describe('R502: the student\'s pirates share the one capture', () => {
  const student = (seed: number): GameState => {
    const s = at(game('gracchi'), -80, 3);
    s.rng = seed; s.player.money = 20_000;
    s.player.schooling = { course: 'rhodes', months: 1 };
    return s;
  };
  const queued = (): GameState => {
    for (let seed = 1; seed < 200; seed++) {
      const s = student(seed);
      peregrinatioMonthly(s);
      if (s.pending.some((e) => e.eventId === 'pereg_pirates')) return s;
    }
    throw new Error('no student taken');
  };
  it('answered, it is the life\'s capture: the record, the map, and no crossing takes him again', () => {
    const s = queued();
    expect(s.pending[0].ctx.who).toBe(s.playerId);
    expect(takenAtSea(s)).toBe(false);
    expect(seaFree(s)).toBe(false);
    resolveEvent(s, 0);
    expect(takenAtSea(s)).toBe(true);
    expect(s.player.houseHistory.at(-1)).toMatch(/was taken at sea by Cilician pirates, and ransomed/);
    expect(s.player.journeys?.some((j) => j.what === 'captive' && j.place === 'Pharmacussa')).toBe(true);
    delete s.player.schooling;
    s.player.money = 1_000_000;
    let caps = 0;
    for (let i = 0; i < 100; i++) {
      if (i % 2 === 0) govern(s, 'asia'); else home(s);
      s.stats.monthsPlayed += 2;
      crossingsMonthly(s);
      for (const e of s.pending) if (CAPTURES.has(e.eventId)) caps++;
      s.pending = [];
    }
    expect(caps).toBe(0);
  });

  it('a student\'s capture that never came to pass does not count', () => {
    const s = queued();
    delete s.player.schooling; // he never reached his school: the scene goes
    cleanPending(s);
    expect(s.pending.some((e) => e.eventId === 'pereg_pirates')).toBe(false);
    expect(takenAtSea(s)).toBe(false);
    expect(seaFree(s)).toBe(true);
  });

  it('a man taken once is not taken by the student\'s pirates of either kind', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = student(seed);
      markTakenAtSea(s);
      peregrinatioMonthly(s);
      expect(s.pending.some((e) => e.eventId === 'pereg_pirates')).toBe(false);
      expect(s.pending.some((e) => e.eventId === 'pirates_taken')).toBe(false);
    }
    // and the older scene, once queued, is the life's capture (it is never dropped)
    let hit: GameState | undefined;
    for (let seed = 1; seed < 200 && !hit; seed++) {
      const t = student(seed);
      peregrinatioMonthly(t);
      if (t.pending.some((e) => e.eventId === 'pirates_taken')) hit = t;
    }
    expect(takenAtSea(hit!)).toBe(true);
  });

  it('one throw for the crossing to school, at the odds of its years (R509): never both tellings, and half as often as before', () => {
    const odds = (y: number) => studentSeaOdds(at(game('gracchi'), y, 3), 'Rhodes');
    expect([odds(-130), odds(-90), odds(-70), odds(-60), odds(-160)]).toEqual([0.08, 0.16, 0.35, 0, 0]);
    let taken = 0, both = 0;
    const N = 400;
    for (let seed = 1; seed <= N; seed++) {
      const s = student(seed);
      peregrinatioMonthly(s);
      const kinds = s.pending.filter((e) => e.eventId === 'pirates_taken' || e.eventId === 'pereg_pirates').length;
      if (kinds) taken++;
      if (kinds > 1) both++;
    }
    expect(both).toBe(0);
    // 80 BC: 16%, where the two old throws together took about half of all students
    expect(taken / N).toBeGreaterThan(0.1);
    expect(taken / N).toBeLessThan(0.22);
  });
});

describe('R502: an embassy\'s voyage and an envoy\'s mission', () => {
  it('the old consular\'s embassy states the odds of the voyage home, and the raiders may take him on it', () => {
    const s = at(game('social'), -70);
    s.player.money = 100_000;
    const c: Ctx = { pid: 'pontus', ruler: rulerNow(s, 'pontus') ?? '' };
    const e = EVENTS.elder_embassy;
    expect(hintOf(e.options[0], s, c)).toContain('Health −5 for the voyage; the pirates own the sea: 10% that the voyage home falls to them.');
    expect(hintOf(e.options[1], s, c)).toMatch(/; the pirates own the sea: 10% that the voyage home falls to them$/);
    expect(hintOf(e.options[1], at(game('social'), -60), c)).not.toContain('pirates');
    let caps = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const t = clone(s); t.rng = seed;
      e.options[1].effect(t, c);
      const sc = t.pending.find((x) => x.eventId === 'praedo_capti');
      if (!sc) continue;
      caps++;
      expect(sc.ctx).toMatchObject({ how: 'home', dir: 'home', to: 'Italy', kind: 'embassy' });
      expect(EVENTS.praedo_capti.text(t, sc.ctx)).toMatch(/^On the crossing home to Italy,/);
    }
    expect(caps).toBeGreaterThan(12);
    expect(caps).toBeLessThan(55);
    // a man taken once sails home in peace
    const taken = clone(s);
    markTakenAtSea(taken);
    for (let seed = 1; seed <= 60; seed++) { taken.rng = seed; delete taken.sflags.praedoX; e.options[1].effect(taken, c); }
    expect(taken.pending.some((x) => CAPTURES.has(x.eventId))).toBe(false);
  });

  it('an envoy\'s offer states the raiders\' odds of a crossing', () => {
    const s = at(game('social'), -70);
    expect(hintOf(EVENTS.abroad_legatio_offer.options[0], s, { pid: 'pontus' })).toContain('health −3 for the journey; the pirates own the sea: 10% that a crossing falls to them.');
    expect(hintOf(EVENTS.abroad_legatio_offer.options[0], at(game('social'), -60), { pid: 'pontus' })).not.toContain('pirates');
  });
});

describe('R502: brigands on the roads of Italy', () => {
  const road = (scenario: string, year: number, roadId = 'flaminia'): { s: GameState; c: Ctx } => {
    const s = at(game(scenario), year);
    s.player.money = 50_000; s.player.inRome = true;
    return { s, c: { who: s.playerId, dir: 'home', prov: 'gallia_cisalpina', what: 'staff', season: 'open', long: 0, port: 'Brundisium', road: roadId, town: 'Narnia', days: 5 } };
  };
  const e = () => EVENTS.iter_latrones;
  it('each age has its band, with numbers in every hint', () => {
    const words: [string, number, string][] = [['hannibal', -200, 'drove roads'], ['social', -80, 'since the civil wars'], ['nero', 68, 'road posts'], ['decius', 250, 'deserters'], ['trajan', 206, 'road posts']];
    for (const [scen, y, w] of words) {
      const { s, c } = road(scen, y);
      expect(e().title(s, c)).toBe('Brigands');
      const text = e().text(s, c);
      expect(text, String(y)).toContain(w);
      expect(text, String(y)).not.toMatch(/undefined|NaN/);
      for (const o of e().options) expect(hintOf(o, s, c), `${y} ${o.label}`).toMatch(/\d/);
    }
  });
  it('Bulla Felix holds the Appian Way in AD 205–207, and takes half', () => {
    const { s, c } = road('trajan', 206, 'appia');
    expect(e().title(s, c)).toBe('Bulla Felix');
    expect(e().text(s, c)).toContain('six hundred men');
    expect(e().options[0].labelFn?.(s, c)).toBe('Give Bulla his share.');
    for (const o of e().options) expect(hintOf(o, s, c)).toMatch(/\d/);
    const m = s.player.money, n = bullaShare(s);
    s.pending = [{ eventId: 'iter_latrones', ctx: c }];
    resolveEvent(s, 0);
    expect(s.player.money).toBe(m - n);
    const late = road('trajan', 208, 'appia');
    expect(e().title(late.s, late.c)).toBe('Brigands');
  });
  it('paying the brigands costs what the hint says', () => {
    const { s, c } = road('nero', 68);
    const m = s.player.money, n = robbedSum(s);
    expect(hintOf(e().options[0], s, c)).toContain(`−${n.toLocaleString('en-US')} denarii`);
    s.pending = [{ eventId: 'iter_latrones', ctx: c }];
    resolveEvent(s, 0);
    expect(s.player.money).toBe(m - n);
  });
});

describe('R502: the new seas on the world map', () => {
  type Box = [number, number, number, number];
  const overlaps = (a: Box, b: Box): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const textBox = (x: number, y: number, text: string, size: number, anchor: string, k: number): Box => {
    const w = text.length * size * k;
    const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
    return [x0, y - size * 0.75, x0 + w, y + size * 0.2];
  };
  // the eastern seas are named in the eastern frame too; the Channel lies beyond the Mediterranean frame
  const cases: [string, number, string[], ('known' | 'mediterranean' | 'east')[]][] = [
    ['hannibal', -229, ['illyrians_teuta'], ['known', 'mediterranean']],
    ['hannibal', -181, ['ligurians', 'illyrians_gentius'], ['known', 'mediterranean']],
    ['hannibal', -172, ['illyrians_gentius'], ['known', 'mediterranean']],
    ['gracchi', -124, ['pirates_cilicia', 'balearic'], ['known', 'mediterranean']],
    ['gracchi', -110, ['pirates_cilicia'], ['known', 'mediterranean', 'east']],
    ['catiline', -40, ['sextus'], ['known', 'mediterranean']],
    ['decius', 269, ['goths_euxine', 'goths_armada'], ['known', 'mediterranean', 'east']],
    ['decius', 276, ['goths_pontus'], ['known', 'mediterranean', 'east']],
    ['decius', 280, ['franks'], ['known', 'mediterranean', 'east']],
    ['diocletian', 290, ['saxons'], ['known']],
    ['constantine', 366, ['saxons_late'], ['known']],
  ];
  it('each is drawn in its years, and its name finds a place clear of the seas\' names and the marks\' names', () => {
    for (const [scen, y, ids, frames] of cases) for (const frame of frames) {
      const s = at(game(scen), y);
      const L = mapLayout(s, frame, 'wars');
      const known = frame !== 'mediterranean', z = frame === 'east' ? 0.5 : 1;
      const seaNames: Box[] = SEAS.filter((n) => (known || !n.wide) && !n.rotate).map((n) => { const [x, yy] = project(...n.at); return textBox(x, yy, n.name, known ? Math.round(n.size * 1.3 * z) : n.size, 'middle', 0.62); });
      const words: Box[] = L.raid.marks.filter((mk) => mk.word).map((mk) => textBox(mk.word!.x, mk.word!.y, mk.name, mk.fs, mk.word!.a, 0.55));
      for (const id of ids) {
        const sea = L.raid.seas.find((x) => x.id === id);
        const def = RAIDER_SEAS.find((x) => x.id === id)!;
        expect(sea?.name, `${y} ${frame} ${id}`).toBe(def.name);
        const b = textBox(sea!.x, sea!.y, def.name!, sea!.fs * 1.05, 'middle', 0.58);
        for (const q of [...seaNames, ...words]) expect(overlaps(b, q), `${y} ${frame} ${id}`).toBe(false);
      }
      for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) expect(overlaps(words[i], words[j]), `${y} ${frame}`).toBe(false);
    }
  });
});

// The lead's hooks after R502: the sea's hover names the man's own captors, the raiders' holds are towns on the map of a
// life, and the other choices that send a man across the sea state the raiders' odds.
describe('R502 hooks: the captors named, the holds on the map, the odds on every sea choice', () => {
  it('names the captors on their own sea, and who took him on any other', async () => {
    const { seaLine } = await import('../src/ui/mapSeas');
    const { captured, takenBy } = await import('../src/engine/praedones');
    const s = at(game('catiline'), -40);
    expect(seaLine(s, 'sextus')).toMatch(/A crossing of these waters this year: 5% to fall to them/);
    captured(s, { raider: 'sextus', camp: 'Messana', town: 'Messana' });
    expect(takenBy(s)).toBe('sextus');
    expect(seaLine(s, 'sextus')).toMatch(/You have been their captive once\.$/);
    // years later, the Cilicians' sea names Sextus' men, and gives no odds that are no longer his
    at(s, -70);
    expect(seaLine(s, 'pirates_all')).toMatch(/You were taken at sea once already, by the ships of Sextus Pompeius\.$/);
    // a student's capture names no era: the Cilicians' seas are his captors'
    const t = at(game('catiline'), -70);
    markTakenAtSea(t);
    expect(takenBy(t)).toBeUndefined();
    expect(seaLine(t, 'pirates_all')).toMatch(/You have been their captive once\.$/);
    at(t, -40);
    expect(seaLine(t, 'sextus')).toMatch(/You were taken at sea once already, by pirates\.$/);
  });
  it('pins the raiders\' holds as towns on the map of a life', () => {
    for (const town of ['Rhizon', 'Albingaunum', 'the Balearic Isles', 'Messana', 'Gesoriacum']) expect(placeAt(town, -40), town).toBeDefined();
  });
  it('states the odds on the tribune\'s posting and the generals at the muster, and none in a quiet year', () => {
    const s = at(game('catiline'), -70);
    const posting = EVENTS.tribune_posting.options[0];
    expect(hintOf(posting, s, { province: 'asia', gov: s.playerId })).toMatch(/; the pirates own the sea: 10% that the crossing falls to them$/);
    expect(hintOf(posting, at(clone(s), -60), { province: 'asia', gov: s.playerId })).not.toMatch(/pirates/);
    const gen = EVENTS.tribune_general.options[0];
    expect(hintOf(gen, s, { g0: s.playerId, p0: 'sicilia' })).toMatch(/the pirates own the sea: 10% that the crossing falls to them\.$/);
  });
  it('states the odds on a refuge abroad, by the friend\'s waters', () => {
    const s = at(game('catiline'), -70);
    const go = EVENTS.abroad_refuge.options[0];
    expect(hintOf(go, s, { pid: 'ptolemies' })).toMatch(/10% that the crossing falls to them$/);
    expect(hintOf(go, s, { pid: 'germans' })).not.toMatch(/falls to them/); // by road: no crossing
  });
});

describe('R502 hooks: the student\'s Cilicians keep their years, and an heir meets them in his own life', () => {
  it('never takes a student before 140 BC or after Pompey\'s sweep', async () => {
    const { piratesAbroad } = await import('../src/engine/pirates');
    expect(piratesAbroad(at(game('hannibal'), -150))).toBe(false);
    expect(piratesAbroad(at(game('gracchi'), -140))).toBe(true);
    expect(piratesAbroad(at(game('gracchi'), -100))).toBe(true);
    expect(piratesAbroad(at(game('catiline'), -66))).toBe(false);
  });
  it('clears the father\'s crossing when his son takes up the house', async () => {
    const { makePerson } = await import('../src/engine/newgame');
    const { playerDies } = await import('../src/engine/family');
    const { player } = await import('../src/engine/util');
    const s = at(game('gracchi'), -100);
    s.flags.piratesSeen = 1;
    const son = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - 20, nomen: player(s).nomen, praenomen: 'Lucius', faction: 'moderates', fatherId: s.playerId });
    player(s).childrenIds.push(son.id);
    playerDies(s, 'of a fever');
    expect(s.playerId).toBe(son.id);
    expect(s.flags.piratesSeen).toBeUndefined();
  });
});
