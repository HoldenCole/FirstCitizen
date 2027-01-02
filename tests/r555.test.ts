// R555: the one whom the freedman left in slavery, the letters and the neighbours of an exile, a conscript's first year and
// the battles he stands in, and what the first pages of other lives had promised: an enemy, a farm, a guardian.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { endMonth } from '../src/engine/turn';
import { cleanPending, EVENTS, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { saidBy } from '../src/engine/forma';
import { DAYS } from '../src/data/dayChoices';
import { LETTERS, REPLIES } from '../src/data/exsulEpistulae';
import { ITERUM, ORBIS, UPHEAVALS } from '../src/data/parvusOrbis';
import { FARM, TUTOR } from '../src/data/promissa';
import { INIM } from '../src/engine/inimicitiae';
import { kinDue, kinLine } from '../src/engine/libertusKin';
import { farmTally, promissaMonthly } from '../src/engine/promissa';
import { orbisLine } from '../src/engine/parvusOrbis';
import { handHouse } from '../src/engine/family';
import { player } from '../src/engine/util';
import type { GameState } from '../src/engine/types';
import { build, type Recipe } from './fixtures/eventStates';

const RECIPES = new Map((JSON.parse(readFileSync(new URL('./fixtures/allEvents.json', import.meta.url), 'utf8')) as Recipe[]).map((r) => [r.id, r]));
const scene = (id: string): GameState => build(RECIPES.get(id)!);
const start = (background: string, scenario: string, seed: number, more: Record<string, unknown> = {}): GameState => createNewGame({ praenomen: 'Marcus', nomen: 'Bellius', cognomen: '', background, seed, scenario, ...more } as never);
interface Read { id: string; y: number; m: number; text: string }
/** Plays the same man's life for some months, choosing by a fixed roll, and gives back all that he read. */
function live(s: GameState, months: number, seed = 1, each?: (s: GameState, m: number) => void): Read[] {
  const out: Read[] = [], me = s.playerId;
  let r = seed;
  const roll = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let m = 0; m < months && !s.gameOver && s.playerId === me; m++) {
    each?.(s, m);
    for (let k = 0; k < 40 && !s.gameOver; k++) {
      cleanPending(s);
      const pe = s.pending[0];
      if (!pe) break;
      const ev = EVENTS[pe.eventId];
      out.push({ id: pe.eventId, y: s.year, m: s.month, text: ev.text(s, pe.ctx) });
      const can = ev.options.map((o, i) => ({ o, i })).filter(({ o }) => !o.hidden?.(s, pe.ctx) && !o.blocked?.(s, pe.ctx));
      resolveEvent(s, can[Math.floor(roll() * can.length)]?.i ?? 0);
      if (s.pending[0] === pe) s.pending.shift();
    }
    if (!s.gameOver) endMonth(s);
  }
  return out;
}
const pick = (s: GameState, i: number): string => { const id = s.pending[0].eventId; const t = resolveEvent(s, i); expect(id).toBeTruthy(); return t; };

describe('small faults of the report', () => {
  it('a wife says "against my will"', () => {
    expect(saidBy({ t: 'you married her against her will', f: true })).toMatch(/against my will/);
  });
  it('no scene of these has two spaces together, or an empty answer', () => {
    for (const [id, r] of RECIPES) {
      if (!/^(novicius_|dies_|lib_kin_|orb_|exs_anulus|pater_(sig|epi|pro)|exile_letters|inim_|fundus_|tutor_)/.test(id)) continue;
      const s = build(r), e = EVENTS[id];
      expect(e.text(s, r.c), id).not.toMatch(/ {2}|\n /);
      for (const o of e.options) if (!o.hidden?.(s, r.c)) expect(o.hint!(s, r.c), `${id}: ${o.label}`).not.toBe('');
    }
  });
});

describe('the conscript', () => {
  it('has a scene of his own in every month of his first campaign, and none twice', () => {
    for (const seed of [9, 4]) {
      const read = live(start('miles', 'hannibal', seed), 13, seed);
      const own = read.filter((x) => /^(novicius_|cas_|contub_|soldier_fight|soldier_battle|aevi_)/.test(x.id)); // since R892 the camp's own days (cas_) and his fights come between the recruit's; the elephant of his own start is one of them (R585), and so is the death of a man of his tent
      for (let m = 4; m <= 11; m++) expect(own.some((x) => x.y === -218 && x.m === m), `seed ${seed}, month ${m + 1}`).toBe(true);
      const t = own.map((x) => x.text);
      expect(new Set(t).size).toBe(t.length);
    }
  });
  it('Trebia, Trasimene and Cannae ask three things each, and no two battles ask the same', () => {
    for (const k of ['trebia', 'trasimene', 'cannae']) expect(DAYS[`hannibal.${k}`]).toHaveLength(3);
    const says = Object.values(DAYS).flatMap((d) => d.map((x) => x.say));
    expect(new Set(says).size).toBe(says.length);
  });
  it('the day comes back to him', () => {
    const s = scene('dies_redit');
    expect(EVENTS.dies_redit.valid!(s, s.pending[0].ctx)).toBe(true);
    delete s.sflags.dies;
    expect(EVENTS.dies_redit.valid!(s, s.pending[0].ctx)).toBe(false);
  });
});

describe('the one left in slavery', () => {
  it('comes back every year or two until it is settled, and the last page says what became of her', () => {
    const s = start('libertus', 'social', 5), read = live(s, 400, 1);
    const kin = read.filter((x) => x.id.startsWith('lib_kin_'));
    expect(kin.length).toBeGreaterThan(2);
    expect(new Set(kin.map((x) => x.text)).size).toBe(kin.length);
    expect(s.sflags.libKinDid).toBeTruthy();
    expect(kinLine(s) || s.player.houseHistory.join()).toMatch(/slave|free|sold to a dealer/);
  });
  it('is never spoken of again as a slave once she is free', () => {
    const s = scene('lib_kin_after');
    s.pending = [];
    for (let n = 0; n < 200; n += 5) expect(kinDue(s, s.year * 12 + n)?.id ?? 'lib_kin_after').toBe('lib_kin_after');
    expect(kinLine(s)).toMatch(/free/);
  });
  it('his son may buy her after him', () => {
    const s = scene('lib_kin_son');
    expect(EVENTS.lib_kin_son.valid!(s, s.pending[0].ctx)).toBe(true);
    expect(EVENTS.lib_kin_son.text(s, s.pending[0].ctx)).toMatch(/Philo/);
  });
});

describe('exile', () => {
  const banish = (years: number) => (s: GameState, m: number) => {
    if (m !== 3) return;
    player(s).exiled = true; s.player.inRome = false; s.flags.exileUntil = s.year + years; s.sflags.exsAt = 'rhodes';
  };
  it('ten years of it: no letter twice, neighbours, and the great days', () => {
    const s = start('nobilis', 'social', 11);
    player(s).birthYear -= 24;
    const read = live(s, 130, 1, banish(14));
    const letters = read.filter((x) => x.id === 'exile_letters').map((x) => x.text);
    expect(letters.length).toBeGreaterThan(5);
    expect(new Set(letters).size).toBe(letters.length);
    for (const t of letters) expect(t).not.toMatch(/ {2}/);
    const orb = read.filter((x) => x.id.startsWith('orb_'));
    expect(orb.length).toBeGreaterThan(7);
    expect(new Set(orb.map((x) => x.id)).size).toBe(orb.length);
    expect(orb.some((x) => ['orb_social', 'orb_vesperae', 'orb_sulla', 'orb_marius'].includes(x.id))).toBe(true);
  });
  it('the letters and the answers to them are all different', () => {
    const t = { w: 'Livia', me: 'Marcus', f: true, town: 'Rhodes', exile: true };
    const all = Object.values(LETTERS).flat().map((f) => f(t));
    expect(new Set(all).size).toBe(all.length);
    const back = Object.values(REPLIES).flat();
    expect(new Set(back).size).toBe(back.length);
  });
  it('the house can be handed over by letter while he lives, and he writes to his heir', () => {
    const s = scene('exs_anulus'), old = s.playerId;
    expect(EVENTS.exs_anulus.valid!(s, {})).toBe(true);
    handHouse(s, false, true);
    expect(s.playerId).not.toBe(old);
    expect(s.people[old].alive && s.people[old].exiled).toBe(true);
    expect(s.pending.some((p) => p.eventId === 'pater_sigillum')).toBe(true);
    s.pending = [];
    const read = live(s, 30, 2);
    expect(read.some((x) => x.id === 'pater_epistula')).toBe(true);
  });
  it('the same small world serves a man who has gone to the country', () => {
    const s = start('nobilis', 'gracchi', 8);
    player(s).birthYear -= 40;
    const read = live(s, 70, 2, (x, m) => { if (m === 3) x.flags.otium = 1; });
    expect(read.filter((x) => x.id.startsWith('orb_')).length).toBeGreaterThan(3);
    expect(orbisLine(s) || s.player.houseHistory.join()).toMatch(/in the country, out of affairs/);
  });
  it('a second town does not open with the same words', () => {
    const s = scene('orb_ficus'), first = EVENTS.orb_ficus.text(s, {});
    pick(s, 0);
    expect(EVENTS.orb_ficus.text(s, {})).not.toBe(first);
    for (const k of Object.keys(ITERUM)) expect(ORBIS.some((x) => x.id === k)).toBe(true);
  });
  it('Greek is spoken at Rhodes, and not at the court of Numidia', () => {
    const s = scene('orb_ficus');
    s.sflags.exsAt = 'rhodes';
    expect(EVENTS.orb_ficus.text(s, {})).toMatch(/Theron/);
    s.sflags.refugeCourt = 'numidia';
    expect(EVENTS.orb_ficus.text(s, {})).toMatch(/Vettius/);
  });
  it('each great day has its own scene', () => {
    for (const k of ['social', 'sulla', 'marius', 'tabulae', 'caesar', 'idus', 'actium']) expect(UPHEAVALS[k]).toBeTruthy();
  });
});

describe('the promises of other first pages', () => {
  it('the enemy of the house is met, and the enmity ended or handed on', () => {
    const s = scene('inim_finis');
    s.sflags.inimDid = 'balneum:greeted|funus:went';
    s.sflags.nemesis = s.sflags.inheritedFoe;
    s.families[s.sflags.inheritedFoe].relation = -40;
    expect(EVENTS.inim_finis.text(s, {})).toMatch(/sit down/);
    const foe = s.sflags.inheritedFoe;
    expect(pick(s, 0)).toMatch(/The feud with the Claudii is over/);
    expect(s.sflags.nemesis).toBeUndefined();
    expect(s.families[foe].relation).toBeGreaterThanOrEqual(20);
    const t = scene('inim_finis');
    expect(EVENTS.inim_finis.text(t, {})).toMatch(/They have sent you a list/);
    expect(INIM).toHaveLength(5);
  });
  it('the enemy comes in the course of a noble life', () => {
    const read = live(start('nobilis', 'gracchi', 11), 120, 5);
    // his first years with them are one long matter now (engine/lis.ts, R703); if it ends in terms, the feud has ended with it
    expect(read.filter((x) => /^(inim_|lis_)/.test(x.id)).length).toBeGreaterThan(1);
    expect(read.some((x) => x.id.startsWith('inim_'))).toBe(true);
  });
  it('the farm that he left is there if he sent to it, and a vineyard if he did not', () => {
    const s = scene('fundus_limen');
    expect(EVENTS.fundus_limen.text(s, {})).toMatch(/We kept it/);
    s.sflags.fundusDid = 'bos:none|vicinus:none';
    expect(farmTally(s)).toBe(-2);
    expect(EVENTS.fundus_limen.text(s, {})).toMatch(/vineyard/);
    pick(s, 1);
    expect(s.sflags.fundusEnd).toBe('perdit');
    expect(s.player.houseHistory.join()).toMatch(/rich man's vineyard/);
    expect(FARM).toHaveLength(4);
  });
  it('the guardian is met again, and his death settles it', () => {
    const s = start('nobilis', 'gracchi', 7, { startAge: 12 });
    const g = s.sflags.guardian;
    expect(g).toBeTruthy();
    const read = live(s, 60, 3);
    expect(read.some((x) => x.id === 'child_toga')).toBe(true);
    if (s.people[g].alive) expect(s.sflags.tutorFuit).toBeTruthy();
    const t = scene('tutor_testamentum');
    expect(EVENTS.tutor_testamentum.text(t, {})).toMatch(/3,200 denarii/);
    t.flags.tutorTook = 0;
    expect(EVENTS.tutor_testamentum.text(t, {})).toMatch(/he laughed at the goose/);
    pick(t, 1);
    expect(t.sflags.tutorFuit).toBeUndefined();
    t.pending = [];
    promissaMonthly(t);
    expect(t.pending).toEqual([]);
    expect(TUTOR).toHaveLength(2);
  });
});
