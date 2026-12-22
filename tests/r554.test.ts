// R554: taking the throne on the full stage, the boy who inherits it, and the emperor's daily voice.
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { endMonth } from '../src/engine/game';
import { ACTIONS, actionShown, performAction } from '../src/engine/actions';
import { courtMonthly } from '../src/engine/court';
import { cleanPending, EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { goesOn, stageView } from '../src/engine/stage';
import { throneMonthly } from '../src/engine/acclamatio';
import { puerGoals, puerMonthly } from '../src/engine/puerAugustus';
import { boyPrinceps, regentKind } from '../src/engine/puerState';
import { voxMonthly } from '../src/engine/voxPrincipis';
import { lifeDeeds } from '../src/engine/highPoints';
import { dropPersonal } from '../src/engine/successionKeys';
import { battleOdds, beginUsurpation, takeThrone } from '../src/engine/purple';
import { lastWords } from '../src/engine/vitaeState';
import { howOf, THRONE_SCENES } from '../src/engine/throneRoad';
import { decisionVisible, DECISIONS } from '../src/engine/decisions';
import { giveCommand } from '../src/engine/military';
import { forHim, mayMeet } from '../src/engine/whoNow';
import type { GameState } from '../src/engine/types';
import { build, type Recipe } from './fixtures/eventStates';

const RECIPES = JSON.parse(readFileSync(new URL('./fixtures/allEvents.json', import.meta.url), 'utf8')) as Recipe[];
const state = (id: string): GameState => build(RECIPES.find((r) => r.id === id)!);
const ids = (s: GameState): string[] => s.pending.map((e) => e.eventId);
/** Answer until nothing of the road is left; the views of its steps in order. */
function walk(s: GameState, pick = 0): { id: string; step: number; of: number }[] {
  const out: { id: string; step: number; of: number }[] = [];
  let last = undefined as ReturnType<typeof stageView>;
  for (let g = 0; g < 30 && s.pending.length && !s.gameOver; g++) {
    cleanPending(s);
    const pe = s.pending[0]; if (!pe) break;
    const v = stageView(s, pe), ev = EVENTS[pe.eventId];
    if (THRONE_SCENES.has(pe.eventId)) { expect(v?.kind, pe.eventId).toBe('throne'); if (last) expect(goesOn(last, v), pe.eventId).toBe(true); out.push({ id: pe.eventId, step: v!.step, of: v!.of }); last = v; }
    const open = ev.options.map((_o, i) => i).filter((i) => !ev.options[i].hidden?.(s, pe.ctx) && !ev.options[i].blocked?.(s, pe.ctx));
    expect(resolveEvent(s, open[Math.min(pick, open.length - 1)]).length, pe.eventId).toBeGreaterThan(30);
  }
  return out;
}
function general(): GameState {
  const s = state('throne_field');
  s.sflags = {}; s.pending = [];
  const old = s.people.x1; old.alive = true; old.currentOffice = 'princeps'; s.princepsId = old.id;
  delete s.people[s.playerId].currentOffice;
  giveCommand(s, 'consul', 'pannonia', { legions: 3 }); s.player.command!.loyalty = 90;
  beginUsurpation(s, 'promised'); s.sflags.purpleWith = 'danube,rhine,east';
  s.sflags.purple = 'battle'; s.pending = [{ eventId: 'purple_battle', ctx: {} }];
  return s;
}

describe('taking the throne', () => {
  it('the day of battle counts every legion that follows him, and leans as the odds say', () => {
    const s = general(), v = stageView(s, s.pending[0])!;
    expect(Number(/^(\d+) legions$/.exec(v.us[0].role)![1])).toBeGreaterThan(10);
    expect(v.tide).toBeCloseTo(Math.min(0.96, battleOdds(s, 'steady')), 2);
    expect(v.tide).toBeGreaterThan(0.7);
  });
  it('by war: one stage from the field to somebody who knew him before', () => {
    const s = general();
    s.pending = []; takeThrone(s, 'battle');
    const seen = walk(s);
    expect(seen.map((x) => x.id)).toEqual(['throne_field', 'throne_gate', 'purple_guard', 'purple_fallen', 'purple_memory', 'purple_senate', 'palat_night', 'throne_known']);
    expect(seen.map((x) => x.step)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(s.flags.thr_seen).toBeUndefined();
    expect(s.sflags.thr_fate).toBe('hand');
    expect(lifeDeeds(s).join('|')).toMatch(/took the empire by the sword at .* gave him an hour/);
  });
  it('the Guard, the envoys and the bed of a dead man have shorter roads of their own', () => {
    const g = general(); g.pending = []; takeThrone(g, 'guard'); expect(ids(g)[0]).toBe('throne_ring'); expect(ids(g)).not.toContain('throne_field');
    const v = general(); v.pending = []; takeThrone(v, 'vacant'); expect(ids(v)[0]).toBe('throne_envoys');
    for (const s of [g, v]) walk(s, 1);
    expect(lifeDeeds(g).join('|')).toContain('the Guard sold him the empire'); expect(lifeDeeds(v).join('|')).toContain('the Senate came out to his camp');
  });
  it('what he did with the beaten man comes back in its month, and the year is remembered', () => {
    const want = ['throne_dagger', 'throne_reward', 'throne_bones', 'throne_exile'];
    want.forEach((id, pick) => {
      const s = general(); s.pending = []; takeThrone(s, 'battle');
      while (s.pending.length && !s.gameOver) resolveEvent(s, s.pending[0].eventId === 'purple_fallen' ? pick : 0);
      const back: string[] = [];
      for (let m = 0; m < 30; m++) { s.stats.monthsPlayed++; s.pending = []; throneMonthly(s); back.push(...ids(s)); }
      expect(back.slice(0, 2), id).toEqual([id, 'throne_day']); expect(back[2]).toBe('throne_again'); expect(back).toHaveLength(3);
    });
  });
  it('a conspirator who gave the body back is not asked for a stone', () => {
    for (const [fate, id] of [['given', 'throne_reward'], ['kept', 'throne_reward'], ['night', 'throne_bones'], ['river', 'throne_bones']]) {
      const s = general(); s.pending = []; takeThrone(s, 'battle'); s.sflags.thr_how = 'plot'; s.sflags.thr_fate = fate;
      const back: string[] = [];
      for (let m = 0; m < 12 && !back.length; m++) { s.stats.monthsPlayed++; s.pending = []; throneMonthly(s); back.push(...ids(s)); }
      expect(back, fate).toEqual([id]);
    }
  });
  it('nobody is told that he is Princeps before the old emperor has died in front of him', () => {
    const s = state('purple_passes'), dead = { ...s.people[s.playerId], id: 'dad', alive: false, familyId: s.playerFamilyId };
    s.people.dad = dead; s.princepsId = 'dad'; s.era = 'principate'; s.flags.legionLoyalty = 95; s.people[s.playerId].dignitas = 900;
    let took = false;
    for (let rng = 1; rng < 60 && !took; rng++) {
      const t = JSON.parse(JSON.stringify(s)) as GameState; t.rng = rng * 7919;
      t.pending = [{ eventId: 'mors_lectus', ctx: {} }, { eventId: 'succession', ctx: {} }, { eventId: 'omen', ctx: {} }];
      courtMonthly(t);
      if (t.princepsId !== t.playerId) continue;
      took = true;
      expect(ids(t)).toEqual(['mors_lectus', 'succession', 'purple_passes', 'throne_box', 'throne_known', 'omen']); expect(howOf(t)).toBe('heir');
    }
    expect(took).toBe(true);
  });
  it('a man from the other side comes to his grave', () => {
    for (const [pick, word] of [[0, 'burnt us all together'], [1, 'left us lying'], [2, 'gave me water']] as const) {
      const s = state('throne_field'); resolveEvent(s, pick);
      const c = lastWords(s); expect(c.gs).toBe(`${['one', 'ours', 'lamp'][pick]}|the Milvian Bridge`);
      s.pending = [{ eventId: 'exsequiae', ctx: { ...c, n: 's', dead: 'Gaius', py: 1 } }];
      expect(EVENTS.exsequiae.text(s, s.pending[0].ctx)).toContain(word); const said = resolveEvent(s, 0); expect(said + EVENTS.exsequiae.text(s, s.pending[0].ctx)).toContain('a very short name');
    }
  });
  it('is the same road whichever file is loaded first', async () => {
    const entries = [() => import('../src/engine/newgame'), () => import('../src/engine/court'), () => import('../src/engine/acclamatio'), () => import('../src/engine/vitae'), () => import('../src/engine/turn')];
    for (const first of entries) {
      vi.resetModules();
      await first(); await import('../src/engine/game');
      const ev = (await import('../src/engine/events')).EVENTS, all = (await import('../src/engine/throneRoad')).THRONE_SCENES;
      for (const id of all) expect(ev[id]?.stage, `${first} ${id}`).toBeTypeOf('function');
      expect(ev.purple_passes.title({} as GameState, {}), String(first)).toBe('The Watchword');
    }
  }, 60_000);
  it('the record dies with him', () => {
    const s = state('throne_day'); s.sflags.puer_kind = 'mother'; s.sflags.vox_town = 'no'; s.flags.vox_n = 3;
    dropPersonal(s, s.playerId, s.people[s.playerId]);
    expect([...Object.keys(s.sflags), ...Object.keys(s.flags)].filter((k) => /^(thr|puer|vox)_/.test(k))).toEqual([]);
  });
});

describe('the boy on the throne', () => {
  it('has a regent, days of his own and nothing of the ordinary ward', () => {
    const s = state('puer_curia'); s.pending = [];
    expect(boyPrinceps(s)).toBe(true); expect(regentKind(s)).toBe('mother');
    const shown = ACTIONS.filter((a) => actionShown(s, a)).map((a) => a.id);
    expect(shown.filter((x) => x.startsWith('puer_'))).toHaveLength(6);
    expect(shown.filter((x) => /^child_|donative|flatter|proscribe/.test(x))).toEqual([]);
    expect(DECISIONS.filter((d) => d.id.startsWith('child_') && decisionVisible(s, d))).toEqual([]);
    for (const id of ['child_bully', 'child_toga', 'caes_dinner', 'ct_petition', 'purple_passes']) expect(forHim(s, id), id).toBe(false);
    expect(mayMeet(s, 'child_prize')).toBe(false); expect(mayMeet(s, 'omen')).toBe(true); expect(forHim(s, 'puer_night')).toBe(true);
    expect(puerGoals(s).join(' ')).not.toMatch(/canvass|guardian/); expect(puerGoals(s)[0]).toContain('Your mother rules in your name');
    s.player.actionsLeft = 3; expect(performAction(s, 'puer_camp')).toMatch(/loyalty/);
  });
  it('an ordinary ward keeps his own', () => {
    const s = state('child_bully'); s.sflags.ward = s.playerId; s.pending = [];
    expect(ACTIONS.filter((a) => actionShown(s, a) && a.id.startsWith('puer_'))).toEqual([]);
    expect(ACTIONS.some((a) => actionShown(s, a) && a.id === 'child_play')).toBe(true);
  });
  it('meets his scenes in order, takes the toga, and hears of it all again as a man', () => {
    const s = state('puer_ring'); s.flags = { legionLoyalty: 90, senateFavour: 60 }; delete s.sflags.puer_kind; delete s.sflags.puer_regent;
    s.people[s.playerId].birthYear = 93; s.people[s.playerId].birthMonth = 5; s.month = 7;
    s.people[s.playerId].stats.oratory = 14;
    const met: string[] = [];
    for (let m = 0; m < 150 && !s.gameOver; m++) {
      s.pending = m ? [] : s.pending;
      if (m) { s.stats.monthsPlayed++; s.month = (s.month + 1) % 12; if (!s.month) s.year++; puerMonthly(s); }
      if (boyPrinceps(s) && s.month === 1 && s.year - 93 >= 16) s.pending = [{ eventId: 'puer_toga', ctx: {} }];
      while (s.pending.length) { const id = s.pending[0].eventId; met.push(id); resolveEvent(s, id === 'puer_night' ? 2 : 0); }
    }
    expect(met).toEqual(['puer_ring', 'puer_curia', 'puer_order', 'puer_cousin', 'puer_signa', 'puer_night', 'puer_regent', 'puer_toga', 'puer_re_names', 'puer_re_cousin', 'puer_re_master', 'puer_re_regent']);
    expect(boyPrinceps(s)).toBe(false); expect(s.princepsId).toBe(s.playerId);
  });
  it('the toga comes to him by the calendar, and not the ordinary one', () => {
    const s = state('puer_curia'); s.pending = []; s.people[s.playerId].birthYear = s.year - 16; s.people[s.playerId].birthMonth = 0; s.month = 1; s.flags.puer_n = 6;
    endMonth(s);
    expect(ids(s)).toContain('puer_toga'); expect(ids(s)).not.toContain('child_toga');
  });
  it('the night in the passage can cost him the throne, and says so', () => {
    const s = state('puer_night'), o = EVENTS.puer_night.options[0];
    expect(o.hint!(s, {})).toMatch(/^\d+%.*you lose the throne/);
    let lost = false;
    for (let rng = 1; rng < 80 && !lost; rng++) { const t = JSON.parse(JSON.stringify(s)) as GameState; t.rng = rng * 7919; resolveEvent(t, 0); if (t.princepsId !== t.playerId) { lost = true; expect(t.people[t.playerId].alive).toBe(true); expect(t.sflags.puer_kind).toBeUndefined(); expect(t.princepsId).toBeTruthy(); } }
    expect(lost).toBe(true);
  });
});

describe("the emperor's daily voice", () => {
  it('deferring to the Senate three times a month reads three ways, and names men of the save', () => {
    const s = state('caes_dinner'); s.pending = [];
    const told: string[] = [];
    for (let i = 0; i < 12; i++) { s.player.actionsLeft = 3; s.flags.senateFavour = 40; if (i % 3 === 0) s.stats.monthsPlayed++; told.push(performAction(s, 'flatter_senate')); }
    expect(new Set(told.map((t) => t.replace(/\(.*$/, ''))).size).toBe(12);
    for (const t of told) { expect(t).toMatch(/Senate favour \+\d+/); expect(t).not.toMatch(/\b(AA|BB)\b/); }
    const names = Object.values(s.people).filter((p) => p.senator && p.alive).map((p) => p.nomen);
    expect(told.filter((t) => names.some((n) => t.includes(n))).length).toBeGreaterThan(4);
  });
  it('a petition goes on from the answer that was given', () => {
    const texts = [0, 1, 2].map((i) => { const s = state('vox_town_1'); resolveEvent(s, i); return EVENTS.vox_town_2.text(s, {}); });
    expect(new Set(texts).size).toBe(3);
    const s = state('vox_town_1'); expect(optionLabel(s, EVENTS.vox_town_1.options[1], {})).toBe('Two years.');
  });
  it('the favourite grows into a difficulty over years, in a fixed calendar', () => {
    const s = state('vox_fav_1'); for (const k of Object.keys(s.sflags)) if (k.startsWith('vox_')) delete s.sflags[k];
    s.pending = []; const met: [string, number][] = [], from = s.stats.monthsPlayed;
    for (let m = 0; m < 60; m++) { s.stats.monthsPlayed++; s.pending = []; voxMonthly(s); while (s.pending.length) { met.push([s.pending[0].eventId, s.stats.monthsPlayed - from]); resolveEvent(s, 0); } }
    const fav = met.filter(([id]) => id.startsWith('vox_fav')); expect(fav.map((x) => x[0])).toEqual([1, 2, 3, 4, 5].map((n) => `vox_fav_${n}`));
    expect(fav[3][1] - fav[0][1]).toBeGreaterThan(20); expect(met).toHaveLength(14);
  });
});
