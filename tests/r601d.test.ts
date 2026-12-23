// R601d: the rules and the state (cycle 6, tester D): the emperor put to death for the plot against him, the volunteer called a
// condemned man, the legion sold to a man with no army, the heir on the throne, prisoners with a free man's scenes, empty purses.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ACTIONS } from '../src/engine/actions';
import { settleExile } from '../src/engine/exsiliumState';
import { withdraw } from '../src/engine/arcs';
import { takeCaptive } from '../src/engine/captivitas';
import { civilWarMonthly } from '../src/engine/civilwar';
import { ISSUES, PETITIONS } from '../src/engine/courtiers';
import { DECISIONS, decisionVisible } from '../src/engine/decisions';
import { cleanPending, EVENTS, heldScenesMonthly, resolveEvent } from '../src/engine/events';
import { createNewGame } from '../src/engine/game';
import { heirScene } from '../src/engine/heres';
import { placeOf } from '../src/engine/place';
import { player } from '../src/engine/util';
import { forHim } from '../src/engine/whoNow';
import { LIFE_SCENES } from '../src/data/captivi';
import { build, type Recipe } from './fixtures/eventStates';
import type { Background, GameState } from '../src/engine/types';

const game = (scenario: string, background: Background = 'nobilis', seed = 5): GameState => { const s = createNewGame({ seed, scenario, background, praenomen: 'Marcus', nomen: 'Vibius' }); s.pending = []; return s; };
const RECIPES = JSON.parse(readFileSync(new URL('./fixtures/allEvents.json', import.meta.url), 'utf8')) as Recipe[];
const recipe = (id: string) => { const r = RECIPES.find((x) => x.id === id)!; return { s: build(r), c: r.c as Record<string, string | number> }; };
const shut = (id: string, i: number, money: number): string | null => { const { s, c } = recipe(id); s.player.money = money; return EVENTS[id].options[i].blocked?.(s, c) ?? null; };
const captive = (hw = 'hannibal', scenario = 'hannibal'): GameState => { const s = game(scenario); s.world.wars.push({ id: 'w', hist: hw, name: 'x' } as never); takeCaptive(s, hw, 'staff', 'trebia'); s.pending = []; return s; };

describe('R601d: the state and the man in it', () => {
  it('the emperor does not die for the plot against himself', () => {
    const s0 = game('tiberius'), pid = s0.princepsId!;
    expect(pid).toBeTruthy();
    for (let k = 1; k <= 60; k++) {
      const s = structuredClone(s0); s.rng = k * 7919;
      // nobody else in the city has anything against you
      for (const p of Object.values(s.people)) p.opinion = p.id === pid ? -90 : 10;
      EVENTS.court_plot.options[1].effect(s, {});
      expect(s.people[pid].alive).toBe(true);
    }
  });
  it('a man who went to the war is with the army, not in exile', () => {
    for (const [town, line] of [['the camp of Pompey', /^With the army, in the camp of Pompey/], ['the hills of Samnium', /^With the army of Italia, in the hills/]] as const) {
      const s = game('catiline'); withdraw(s, 3, `town:${town}`); s.pending = [];
      expect(player(s).exiled).toBe(true);
      expect(placeOf(s).text).toMatch(line);
      for (const id of ['beg_recall', 'teach_in_exile']) expect(decisionVisible(s, DECISIONS.find((d) => d.id === id)!), id).toBe(false);
      for (let o = 0; o < 40; o++) expect(EVENTS.omen.text(s, EVENTS.omen.ctx!(s) ?? {})).not.toMatch(/exile|you rent/);
    }
    const s = game('catiline'); player(s).exiled = true; s.player.inRome = false; settleExile(s, 'massilia');
    expect(placeOf(s).text).toMatch(/^In exile/);
    expect(decisionVisible(s, DECISIONS.find((d) => d.id === 'beg_recall')!)).toBe(true);
  });
  it('a legion is for sale to a man with an army or a fortune, and not every month', () => {
    const war = (o: (s: GameState) => void): number => {
      const s = game('catiline'); s.era = 'civil_war'; s.sflags.cwSide = 'rebel'; s.sflags.cwRebel = 'nobody'; player(s).birthYear = s.year - 40; o(s);
      let n = 0;
      for (let m = 0; m < 120; m++) { s.stats.monthsPlayed++; s.pending = []; civilWarMonthly(s); n += s.pending.filter((e) => e.eventId === 'cw_defector').length; }
      return n;
    };
    expect(war((s) => { withdraw(s, 9, 'town:the camp of Pompey'); s.player.money = 900; s.era = 'civil_war'; })).toBe(0);
    const sold = war((s) => { player(s).senator = true; s.player.money = 500_000; });
    expect(sold).toBeGreaterThan(0); expect(sold).toBeLessThanOrEqual(10);
  });
  it('the heir who has the throne is not a private heir', () => {
    const s = game('tiberius'); player(s).birthYear = s.year - 30; s.princepsId = s.playerId; s.flags.heresAt = s.stats.monthsPlayed; s.stats.monthsPlayed += 3;
    expect(heirScene(s)).toBeUndefined();
    expect(forHim(s, 'heres_novus')).toBe(false);
  });
});

describe('R601d: a prisoner of war', () => {
  it('takes no vows and meets no plot, and his letters wait for him', () => {
    const s = captive();
    expect(forHim(s, 'imperial_vows')).toBe(false);
    expect(forHim(s, 'insidiae')).toBe(false);
    const valid = EVENTS.vidua_litterae.valid; EVENTS.vidua_litterae.valid = () => true;
    try {
      s.pending = [{ eventId: 'vidua_litterae', ctx: {} }]; cleanPending(s);
      expect(s.pending).toEqual([]); expect(s.held?.map((h) => h.eventId)).toEqual(['vidua_litterae']);
      delete s.sflags.capt; s.player.inRome = true; s.stats.monthsPlayed += 30; heldScenesMonthly(s);
      expect(s.pending.map((e) => e.eventId)).toEqual(['vidua_litterae']);
      // a free man abroad has them where he is
      s.player.inRome = false; cleanPending(s);
      expect(s.pending.length).toBe(1);
    } finally { EVENTS.vidua_litterae.valid = valid; }
  });
  it('cannot send for a priest, and is far from Rome at Merv', () => {
    const s = captive();
    expect(EVENTS.omen.options[0].blocked!(s, {})).toMatch(/prisoner/); expect(EVENTS.omen.options[1].blocked!(s, {})).toMatch(/guards/);
    expect(EVENTS.omen.options[2].blocked?.(s, {}) ?? null).toBeNull();
    const h = { name: 'x', who: 'x', staff: false, pansa: '', colt: '', wall: '', sick: '', wife: '', steward: 'x', escape: 0.5 };
    expect(LIFE_SCENES.wall({ ...h, far: true }).opts[0].then).not.toMatch(/four nights/); expect(LIFE_SCENES.wall(h).opts[0].then).toMatch(/four nights/);
    expect(LIFE_SCENES.dead({ ...h, far: true }).text).not.toMatch(/He was in Rome/);
    const m = captive('carrhae', 'catiline');
    expect(EVENTS.capt_life.text(m, { k: 'dead' })).toMatch(/taken on the Euphrates/);
  });
});

describe('R601d: what it costs', () => {
  it('Caesar\'s council cannot spend what the purse has not got', () => {
    for (const x of ISSUES) for (const [i, hint] of [x.hintA, x.hintB].entries()) {
      const { s } = recipe('ct_consilium'); const cost = Number(/−([\d,]+) denarii/.exec(hint)?.[1].replace(/,/g, '') ?? 0);
      s.player.money = 5_000;
      const b = EVENTS.ct_consilium.options[i].blocked!(s, { issue: x.id });
      if (cost) expect(b, x.id).toContain(cost.toLocaleString('en-US')); else expect(b, x.id).toBeNull();
      s.player.money = 100_000; expect(EVENTS.ct_consilium.options[i].blocked!(s, { issue: x.id })).toBeNull();
      // the hint is what is taken
      const before = s.player.money; (i ? x.doB : x.doA)(s);
      if (cost) expect(before - s.player.money, x.id).toBe(cost);
    }
    const { s } = recipe('ct_petition'); s.player.money = 100;
    for (const [role, l] of Object.entries(PETITIONS)) for (const p of l) expect(!!EVENTS.ct_petition.options[0].blocked!(s, { role, kind: p.id }), p.id).toBe(/−[\d,]+ denarii/.test(p.grantHint));
  });
  it('a gift is shut to an empty purse while a free answer is open', () => {
    for (const [id, i, sum] of [['salutatio', 1, 20], ['servus_widow', 0, 300], ['slave_runs', 0, 800], ['fire_insula', 0, 3000], ['christian_denounced', 1, 5000], ['vox_fav_1', 1, 2000], ['vox_widow_1', 2, 3000],
      ['colq_bridge', 2, 2000], ['comes_isthmus', 1, 1500], ['comes_invitatio', 0, 1000], ['hwc_lucullus_mutiny', 0, 20_000]] as const) {
      expect(shut(id, i, sum - 1), id).toContain(sum.toLocaleString('en-US')); expect(shut(id, i, sum), id).toBeNull();
    }
  });
  it('freeing a slave names its price', () => {
    const s = game('trajan'); s.player.household = [{ id: 'v1', name: 'Eros', role: 'vilicus', skill: 5, loyalty: 60, freed: false, since: 0 }]; s.player.money = 10_000;
    const act = ACTIONS.find((a) => a.id === 'free_servant')!, o = () => act.arg!.options(s)[0];
    const tax = Number(/−(\d+) denarii/.exec(o().detail!)![1]);
    expect(o().disabled).toBeUndefined();
    act.run(s, 'v1'); expect(s.player.money).toBe(10_000 - tax);
    s.player.household[0].freed = false; s.player.money = tax - 1; expect(o().disabled).toContain(String(tax));
  });
  it('the hints name the crown, the savings and the ease of a triumph', () => {
    const l = recipe('hwc_lucullus_mutiny');
    expect(EVENTS.hwc_lucullus_mutiny.options[1].hint!(l.s, l.c)).toMatch(/grass crown( again)? \(dignitas \+\d+\)/);
    const a = recipe('clades_arausio_3'); a.s.player.money = 500;
    for (const o of EVENTS.clades_arausio_3.options) { expect(o.hint!(a.s, {})).toMatch(/−100 denarii/); expect(o.hint!(a.s, { sent: 1 })).not.toMatch(/denarii/); }
    for (const o of EVENTS.triumph.options) expect(o.hint!(a.s, {})).toMatch(/stress −20/);
  });
});

it('R601d: a scene of the Forum does not follow a man out of Rome, nor a threat a man it cannot touch', () => {
  const s = game('gracchi'); player(s).birthYear = s.year - 18; s.sflags.insKind = 'fama';
  expect(EVENTS.tiro_pick.valid!(s, {})).toBe(true); expect(EVENTS.insidiae.valid!(s, { n: 0 })).toBe(true);
  player(s).exiled = true; s.player.inRome = false;
  expect(EVENTS.tiro_pick.valid!(s, {})).toBe(false); expect(EVENTS.insidiae.valid!(s, { n: 0 })).toBe(false);
  player(s).exiled = false; s.player.inRome = true; s.sflags.insDid = 'a b';
  expect(EVENTS.insidiae.options[0].hint!(s, { n: 2 })).toMatch(/no great man/);
  s.flags.peregrinus = 1; expect(EVENTS.insidiae.options[0].hint!(s, { n: 2 })).not.toMatch(/no great man/);
  const c = captive(); c.flags.captFrom! -= 30; c.pending = [{ eventId: 'capt_home', ctx: { how: 'peace' } }];
  expect(EVENTS.capt_home.text(c, { how: 'peace' })).toMatch(/two and a half years/);
  expect(resolveEvent(c, 0)).toBeTruthy();
});
