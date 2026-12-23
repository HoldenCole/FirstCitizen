// Round 586: the soldier under the emperors lives in a fort; twenty-five years of it; the men of the cohorts have the names
// of their peoples; the river has more to bring and none of it more than twice; the great news lived at the post.
import { describe, expect, it } from 'vitest';
import { endMonth } from '../src/engine/game';
import { readFileSync } from 'node:fs';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { DAYS, hingeDaysMonthly } from '../src/engine/hingeDays';
import { castraMonthly, FORT_SCENES } from '../src/engine/vitaCastrensis';
import { POST_SCENES } from '../src/engine/statio';
import { cohortWords, fortWords } from '../src/engine/castellumWords';
import { inFort, served } from '../src/engine/castellumState';
import { dischargeHint, promotionBlock, rankIn, soldierMonthly } from '../src/engine/soldier';
import { makeComrade } from '../src/engine/soldierState';
import { RIPA_TWICE, ripaMonthly, STANDING_SCENES } from '../src/engine/ripa';
import { isCitizen } from '../src/engine/citizenState';
import { tellDay } from '../src/engine/dayTell';
import { SOURCES } from '../src/data/sources';
import { ACTIONS, actionDesc } from '../src/engine/actions';
import { build, type Recipe } from './fixtures/eventStates';
import type { GameState } from '../src/engine/types';

const life = (scenario: string, background: string, seed = 5): GameState =>
  createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background, seed, scenario } as Parameters<typeof createNewGame>[0]);
const RECIPES = new Map((JSON.parse(readFileSync('tests/fixtures/allEvents.json', 'utf8')) as Recipe[]).map((r) => [r.id, r]));
const show = (s: GameState, id: string, c = {}): string => { const e = EVENTS[id]; return [e.title(s, c), e.text(s, c), ...e.options.filter((o) => !o.hidden?.(s, c)).map((o) => `${o.labelFn?.(s, c) ?? o.label} ${o.hint?.(s, c) ?? ''}`)].join('\n'); };
const quiet = (s: GameState): GameState => { s.world.wars = []; s.pending = []; return s; };

describe('a fort is not a marching camp', () => {
  it('the scenes of the camp speak of rooms and doors in a fort, and of tents on campaign and in the Republic', () => {
    const s = quiet(life('trajan', 'miles'));
    s.month = 6;
    s.world.wars = [{ id: 'wy', province: 'syria', name: 'a war far off' } as never];
    expect(inFort(s)).toBe(true);
    for (const id of ['novicius_tent', 'novicius_theft', 'camp_fever', 'camp_dice_brawl', 'moment_guard', 'tent_silver', 'tent_saving', 'offer_follow', 'contub_fallen', 'season_muster']) {
      const t = show(s, id, { name: s.player.soldier!.comrades[0], how: 'fever', v: 0, gen: Object.keys(s.people)[1], province: 'syria' });
      expect(t, id).not.toMatch(/\btents?\b|[Tt]entmate|leather|quaestor/i);
    }
    s.world.wars = [{ id: 'wx', province: s.player.soldier!.province, name: 'a war' } as never];
    expect(inFort(s)).toBe(false);
    expect(show(s, 'novicius_tent')).toMatch(/The tent is leather/);
    s.month = 0;
    expect(inFort(s)).toBe(true); // back in the fort for the winter
    expect(show(quiet(life('hannibal', 'miles')), 'novicius_tent')).toMatch(/The tent is leather/);
  });
  it('what an answer says is dressed too, also where it is one of the later words of a stock answer', () => {
    const s = quiet(life('trajan', 'miles'));
    s.pending = [{ eventId: 'offer_crack', ctx: {} }];
    s.stats.monthsPlayed = 30;
    for (let i = 0; i < 6; i++) {
      s.pending = [{ eventId: 'camp_dice_brawl', ctx: {} }]; s.stats.monthsPlayed++;
      expect(resolveEvent(s, i % 2)).not.toMatch(/\btent\b|tentmate/i);
    }
    expect(fortWords('contub_fallen', 'They pitch their tents outside the rampart.')).toMatch(/tents/); // a punishment, and it is canvas
  });
  it('a man of a cohort is in no legion', () => {
    const s = quiet(life('trajan', 'provincial'));
    for (const a of ACTIONS.filter((x) => x.category === 'camp')) expect(actionDesc(s, a), a.id).not.toMatch(/\b(?:the|your) legion\b|legion's/i);
    expect(cohortWords('No man in the legion knows the Third Legion of Augustus.')).toBe('No man in the cohort knows the Third Legion of Augustus.');
    const sol = s.player.soldier!;
    sol.rank = 5;
    expect(rankIn(sol).title).not.toMatch(/legion/);
    expect(promotionBlock(s)).toMatch(/cohort/);
  });
});

describe('the names of the cohorts', () => {
  it('a provincial\'s messmates are called by their peoples, and no two by the same name', () => {
    for (const [sc, seed] of [['trajan', 1], ['trajan', 2], ['nero', 3], ['tiberius', 4], ['catiline', 5]] as const) {
      const s = life(sc, 'provincial', seed), c = s.player.soldier!.comrades;
      expect(c).toHaveLength(3);
      for (const n of c) expect(n).toMatch(/^\S+ the [A-Z][a-z]+, called /);
      expect(new Set(c.map((n) => n.split(' ')[0])).size).toBe(3);
      if (s.year < 106) expect(c.join()).not.toMatch(/Dacian/);
      expect(makeComrade(s)).toMatch(/ the [A-Z]/);
    }
  });
  it('they are Aurelii after 212; the Italian allies and the legions keep their Latin names', () => {
    expect(life('decius', 'provincial').player.soldier!.comrades.every((n) => n.startsWith('Aurelius '))).toBe(true);
    expect(life('social', 'socius').player.soldier!.comrades.join()).not.toMatch(/ the (?:Spaniard|Thracian|Gaul)/);
    expect(life('trajan', 'miles').player.soldier!.comrades.join()).not.toMatch(/ the (?:Spaniard|Thracian|Syrian)/);
  });
});

describe('twenty-five years', () => {
  it('the scenes of the fort come once each, apart, and never under canvas', () => {
    const s = quiet(life('nero', 'miles'));
    s.year = 72; s.player.soldier!.enlistedYear = 70; s.people[s.playerId].stats.learning = 5;
    const seen: [string, number][] = [];
    for (let m = 0; m < 12 * 20; m++) {
      s.stats.monthsPlayed++; s.month = (s.month + 1) % 12; if (!s.month) s.year++;
      if (served(s) >= 25) break;
      castraMonthly(s);
      for (const p of s.pending) { seen.push([p.eventId, s.stats.monthsPlayed]); }
      s.player.money = 500;
      if (s.pending.length) { resolveEvent(s, 0); s.pending = []; }
    }
    const ids = seen.map((x) => x[0]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(11);
    for (let i = 1; i < seen.length; i++) expect(seen[i][1] - seen[i - 1][1]).toBeGreaterThanOrEqual(8);
    expect(ids).toContain('cst_child');
    const r = life('hannibal', 'miles'); r.pending = []; r.stats.monthsPlayed = 60; r.player.soldier!.enlistedYear -= 5;
    castraMonthly(r);
    expect(r.pending).toEqual([]);
  });
  it('an auxiliary who has served his time has the bronze, whatever he fought, and may marry the woman at the gate', () => {
    const s = build(RECIPES.get('cst_roll')!);
    s.player.soldier!.campaigns = 0;
    expect(isCitizen(s)).toBe(false);
    expect(dischargeHint(s)).toMatch(/the citizenship/);
    const had = s.people[s.playerId].childrenIds.length;
    const out = resolveEvent(s, 1);
    expect(out).toMatch(/Roman citizen \(by the bronze diploma/);
    expect(s.player.soldier).toBeUndefined();
    const me = s.people[s.playerId];
    expect(s.people[me.spouseId!].gender).toBe('f');
    expect(me.childrenIds.length).toBe(had + 1);
  });
  it('the call is not missed at the end of the term, and not repeated for three years to a man who stays', () => {
    const s = build(RECIPES.get('cst_roll')!); s.pending = [];
    castraMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toEqual(['cst_roll']);
    resolveEvent(s, 2);
    for (const y of [1, 2]) { s.year = 123 + y; s.pending = []; castraMonthly(s); expect(s.pending.map((p) => p.eventId)).not.toContain('cst_roll'); }
    s.year = 126; s.pending = []; castraMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toEqual(['cst_roll']);
  });
  it('a centurion is still asked after twenty-five years, for no roll call comes to him', () => {
    const s = quiet(life('trajan', 'miles')), sol = s.player.soldier!;
    sol.campaigns = 7; sol.rank = 3; sol.enlistedYear = 90; s.year = 116; s.month = 11;
    soldierMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toContain('soldier_discharge');
    expect(EVENTS.soldier_discharge.text(s, {})).not.toMatch(/of the twenty-five/);
  });
  it('the early discharge is offered once in three Decembers, not every one', () => {
    const s = quiet(life('trajan', 'miles')), sol = s.player.soldier!;
    sol.campaigns = 7; s.year = 110; s.month = 11;
    let asked = 0;
    for (let i = 0; i < 9; i++) {
      s.pending = []; soldierMonthly(s);
      if (s.pending.some((p) => p.eventId === 'soldier_discharge')) { asked++; s.pending = [{ eventId: 'soldier_discharge', ctx: {} }]; resolveEvent(s, 1); }
      s.year++;
    }
    expect(asked).toBe(3);
  });
});

describe('the river', () => {
  it('has twice the everyday scenes, and none comes to one man more than twice', () => {
    expect(STANDING_SCENES.length).toBeGreaterThanOrEqual(14);
    const s = quiet(life('trajan', 'miles')), sol = s.player.soldier!;
    sol.rank = 3; sol.province = 'pannonia'; s.year = 120;
    const n: Record<string, number> = {};
    for (let m = 0; m < 12 * 25; m++) {
      s.world.wars = [];
      ripaMonthly(s);
      for (const p of s.pending) n[p.eventId] = (n[p.eventId] ?? 0) + 1;
      s.pending = []; s.stats.monthsPlayed++;
      s.month = (s.month + 1) % 12; if (!s.month) s.year++;
      if (m === 150) sol.province = 'moesia'; // another river does not begin the count again
    }
    expect(Object.keys(n).length).toBeGreaterThanOrEqual(12);
    for (const [k, v] of Object.entries(n)) expect(v, k).toBeLessThanOrEqual(RIPA_TWICE);
  });
});

describe('the great news, lived at the post', () => {
  it('each day finds the man who is there, once, and no one in Rome', () => {
    const ids = DAYS.filter((d) => d.id.startsWith('st_')).map((d) => d.id);
    expect(ids.length).toBeGreaterThanOrEqual(12);
    for (const id of POST_SCENES) {
      const s = build(RECIPES.get(id)!);
      expect(EVENTS[id].valid!(s, {}), id).toBe(true);
      const t = show(s, id);
      expect(t, id).not.toMatch(/undefined|NaN|\[object/);
      expect(EVENTS[id].options.filter((o) => !o.hidden?.(s, {}) && !o.blocked?.(s, {})).length, id).toBeGreaterThanOrEqual(2);
      expect(SOURCES[id]?.src, id).toBeTruthy();
      delete s.player.soldier; s.player.inRome = true;
      expect(EVENTS[id].valid!(s, {}), `${id} in Rome`).toBe(false);
    }
  });
  it('the calendar brings them: a game played up to the day, with a man at his post', () => {
    const till = (scenario: string, province: string, until: number): string[] => {
      const s = life(scenario, 'miles', 3), sol = JSON.stringify(s.player.soldier), got: string[] = [];
      while (s.year <= until && !s.gameOver) {
        const me = s.people[s.playerId]; me.health = 95; me.birthYear = s.year - 30;
        s.player.soldier = { ...(s.player.soldier ?? JSON.parse(sol)), province }; s.player.inRome = false; delete s.player.staffPost;
        got.push(...s.pending.map((p) => p.eventId).filter((id) => id.startsWith('hg_st_')));
        s.pending = []; endMonth(s);
      }
      return got;
    };
    expect(till('gracchi', 'hispania_citerior', -133)).toEqual(['hg_st_numantia']);
    expect(till('catiline', 'hispania_citerior', -44)).toEqual(['hg_st_ides']);
    expect(till('tiberius', 'pannonia', 37)).toEqual(['hg_st_sejanus', 'hg_st_oath']);
    expect(till('nero', 'hispania_citerior', 96)).toEqual(['hg_st_letters69', 'hg_st_oath', 'hg_st_chisel']);
    expect(till('trajan', 'africa', 128)).toEqual(['hg_st_oath', 'hg_st_hadrian']);
    expect(till('decius', 'moesia', 260)).toEqual(['hg_st_valerian']);
    expect(till('diocletian', 'britannia', 306)).toEqual(['hg_st_york']);
  }, 180_000);
  it('the oath to a new Caesar is lived once; the edict comes after the edict', () => {
    const s = life('nero', 'miles'); quiet(s);
    s.flags.hgx_oath = 1;
    const days = DAYS.filter((d) => d.id.startsWith('st_oath'));
    expect(days).toHaveLength(10);
    for (const d of days) expect(d.scenes(s)).toEqual([]);
    const a = build(RECIPES.get('hg_st_aurelii')!); a.pending = [];
    hingeDaysMonthly(a);
    expect(a.pending.map((p) => p.eventId)).not.toContain('hg_st_aurelii');
    a.flags.edict212 = 1; hingeDaysMonthly(a);
    expect(a.pending.map((p) => p.eventId)).toContain('hg_st_aurelii');
  });
  it('a man who lives the death of Caesar at his post has no letter about it as well', () => {
    const s = build(RECIPES.get('hg_st_ides')!); s.pending = [];
    expect(tellDay(s, 'id_ides')).toBe(false);
    s.player.soldier!.province = 'italia';
    expect(tellDay(s, 'id_ides')).toBe(true);
  });
  it('in Syria there was no portrait to take down; elsewhere there was', () => {
    const s = build(RECIPES.get('hg_st_sejanus')!);
    expect(show(s, 'hg_st_sejanus')).toMatch(/Hold the lamp/);
    s.player.soldier!.province = 'syria';
    expect(show(s, 'hg_st_sejanus')).not.toMatch(/Hold the lamp/);
    expect(show(s, 'hg_st_sejanus')).toMatch(/never put one up/);
  });
  it('every scene of the fort has its fixture and is drawn', () => { for (const id of FORT_SCENES) expect(RECIPES.has(id), id).toBe(true); });
});
