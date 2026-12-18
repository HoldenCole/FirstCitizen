import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/decimatio';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { fightBattle } from '../src/engine/military';
import { absMonth } from '../src/engine/courts';
import { currentHeir } from '../src/engine/family';
import { NO_HEIR_NOTE } from '../src/engine/heirNote';
import { HIST_WARS } from '../src/data/histwars';
import {
  decimatioMonthly, freshRout, freshLostChapter, generalDecimates, harshRisk, pleaOdds, softRisk, unitName,
  BARLEY_DIGNITAS, BARLEY_LOYALTY, BARLEY_OPTIMATES, CENTURIONS_DIGNITAS, CENTURIONS_LOYALTY, COOLDOWN, DRAW_BOND, DRAW_REGARD, DRAW_STRESS, LOT,
  LOT_DIGNITAS, LOT_LOYALTY, LOT_OPTIMATES, LOT_POPULARITY, PARDON_DIGNITAS, PARDON_LOYALTY, PARDON_OPTIMATES, PARDON_POPULARITY, PLEA_BOND,
  PLEA_REGARD, REFUSED_LOYALTY, WINDOW,
} from '../src/engine/decimatio';
import type { GameState } from '../src/engine/types';

type Ctx = Record<string, string | number>;

const general = (seed: number, scenario = 'social') => {
  const s = createNewGame({ praenomen: 'Lucius', nomen: 'Apronius', background: 'nobilis', seed, scenario });
  s.people[s.playerId].birthYear = s.year - 40; s.pending = [];
  s.world.wars = [{ id: 'wd', name: 'the Cherusci', province: 'macedonia', enemyStrength: 95, startedYear: s.year, progress: 0, severity: 2 }];
  s.player.command = { province: 'macedonia', legions: 2, loyalty: 50, untilYear: s.year + 2, extorted: 0, war: 'wd', months: 6, campaign: { supply: 60, advance: 30 } } as unknown as GameState['player']['command'];
  return s;
};
/** Fight until the legions lose (the odds are poor against a strong enemy). */
const lose = (s: GameState) => { for (let k = 0; k < 60; k++) { if (!fightBattle(s, 'aggressive', -0.5).won) return; } throw new Error('never lost'); };
const win = (s: GameState) => { for (let k = 0; k < 60; k++) { if (fightBattle(s, 'cautious', 0.9).won) return; } throw new Error('never won'); };
/** The calendar moves on (the turn's own bookkeeping, without the rest of the month). */
const later = (s: GameState, n = 1) => { for (let i = 0; i < n; i++) { s.stats.monthsPlayed++; if (++s.month > 11) { s.month = 0; s.year = s.year === -1 ? 1 : s.year + 1; } } };
const drive = (s: GameState, n = 300) => { for (let k = 0; k < n && !s.pending.length; k++) decimatioMonthly(s); return s.pending[0]; };
const copy = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
/** Run an option on copies of the game with different dice, and keep one copy for each outcome seen. */
function outcomes(s: GameState, id: string, i: number, ctx: Ctx, kind: (t: GameState, out: string) => string) {
  const seen = new Map<string, { t: GameState; out: string }>();
  for (let k = 1; k <= 400; k++) {
    const t = copy(s); t.rng = k * 7919;
    const out = EVENTS[id].options[i].effect(t, ctx);
    const key = kind(t, out);
    if (!seen.has(key)) seen.set(key, { t, out });
  }
  return seen;
}
const routed = (seed: number, scenario = 'social') => {
  const s = general(seed, scenario);
  lose(s); later(s);
  const ev = drive(s);
  if (ev?.eventId !== 'decimatio_camp') throw new Error(`no scene: ${ev?.eventId}`);
  s.pending = [];
  return { s, c: ev.ctx };
};

it('a month after a lost battle the army waits on its general; the same defeat is answered once, and the scene keeps its distance', () => {
  const s = general(31);
  for (let k = 0; k < 100; k++) decimatioMonthly(s);
  expect(s.pending.length).toBe(0); // no defeat, nothing to answer
  lose(s);
  for (let k = 0; k < 100; k++) decimatioMonthly(s);
  expect(s.pending.length).toBe(0); // not in the month of the battle: a month or so later
  later(s);
  expect(freshRout(s)).toBe(absMonth(s) - 1);
  const ev = drive(s)!;
  expect(ev.eventId).toBe('decimatio_camp');
  expect(ev.ctx.age).toBe('cohort');
  expect(ev.ctx.ago).toBe(1);
  expect(EVENTS.decimatio_camp.title(s, ev.ctx)).toBe('The Cohort That Ran');
  const text = EVENTS.decimatio_camp.text(s, ev.ctx);
  expect(text).toContain(unitName(s, ev.ctx));
  expect(unitName(s, ev.ctx)).toMatch(/^the (second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth) cohort of the Legio /);
  expect(text).toContain('long been out of use'); // 91 BC: before Crassus revived it
  expect(freshRout(s)).toBeUndefined(); // answered
  s.pending = [];
  // barley and the tents outside the rampart: a middle way without risk
  const cmd = s.player.command!;
  const loy = cmd.loyalty, dig = s.people[s.playerId].dignitas, opt = s.player.standing.optimates;
  const out = EVENTS.decimatio_camp.options[1].effect(s, ev.ctx);
  expect(cmd.loyalty).toBe(loy + BARLEY_LOYALTY);
  expect(s.people[s.playerId].dignitas).toBe(dig + BARLEY_DIGNITAS);
  expect(s.player.standing.optimates).toBe(opt + BARLEY_OPTIMATES);
  expect(out).toContain(`legion loyalty +${BARLEY_LOYALTY}`);
  expect(out).toContain('barley');
  expect(s.pending.length).toBe(0);
  // within the cooldown a new defeat brings no new scene
  lose(s); later(s);
  for (let k = 0; k < 100; k++) decimatioMonthly(s);
  expect(s.pending.length).toBe(0);
  // after it, the next one opens differently
  s.stats.monthsPlayed += COOLDOWN;
  lose(s); later(s);
  const again = drive(s)!;
  expect(again.eventId).toBe('decimatio_camp');
  expect(again.ctx.v).not.toBe(ev.ctx.v);
  // the scene is dropped if the command ends before it is read
  s.player.command = undefined;
  expect(EVENTS.decimatio_camp.valid!(s, again.ctx)).toBe(false);
});

it('the lot: discipline and the old senators\' praise, or a camp that will not draw it and mutinies', () => {
  const { s, c } = routed(32);
  s.player.command!.loyalty = 50;
  expect(harshRisk(s)).toBeCloseTo(0.05);
  s.player.command!.loyalty = 20;
  expect(harshRisk(s)).toBeCloseTo(0.35);
  const hint = EVENTS.decimatio_camp.options[0].hint!(s, c);
  expect(hint).toContain(`${Math.round(harshRisk(s) * 100)}% the men refuse the lot and mutiny`);
  expect(hint).toContain(`legion loyalty +${LOT_LOYALTY}, dignitas +${LOT_DIGNITAS}, standing with the Optimates +${LOT_OPTIMATES}, popularity −${LOT_POPULARITY}`);
  s.player.popularity = 50;
  const dig = s.people[s.playerId].dignitas, opt = s.player.standing.optimates;
  const seen = outcomes(s, 'decimatio_camp', 0, c, (t) => (t.pending.some((e) => e.eventId === 'mutiny') ? 'refused' : 'done'));
  expect([...seen.keys()].sort()).toEqual(['done', 'refused']);
  const r = seen.get('refused')!;
  expect(r.t.player.command!.loyalty).toBe(20 - REFUSED_LOYALTY);
  expect(r.t.people[r.t.playerId].dignitas).toBe(dig);
  expect(r.out).toContain(`legion loyalty −${REFUSED_LOYALTY}`);
  const d = seen.get('done')!;
  expect(d.t.player.command!.loyalty).toBe(20 + LOT_LOYALTY);
  expect(d.t.people[d.t.playerId].dignitas).toBe(dig + LOT_DIGNITAS);
  expect(d.t.player.standing.optimates).toBe(opt + LOT_OPTIMATES);
  expect(d.t.player.popularity).toBe(50 - LOT_POPULARITY);
  expect(d.t.player.houseHistory.at(-1)).toContain('decimated');
  expect(d.out).toContain('cudgel');
});

it('shaming the centurions spares the men; a pardon wins their love and may be taken for weakness', () => {
  const { s, c } = routed(33);
  const cmd = s.player.command!;
  expect(EVENTS.decimatio_camp.options[2].labelFn!(s, c)).toBe('Spare the men, and shame their centurions.');
  const t = copy(s);
  const loy = cmd.loyalty, dig = s.people[s.playerId].dignitas;
  const out = EVENTS.decimatio_camp.options[2].effect(t, c);
  expect(t.player.command!.loyalty).toBe(loy + CENTURIONS_LOYALTY);
  expect(t.people[t.playerId].dignitas).toBe(dig + CENTURIONS_DIGNITAS);
  expect(out).toContain('drawn swords'); // the Republic: Marcellus' way (Livy 27.13)
  // mercy: the better a soldier, the smaller the risk
  s.people[s.playerId].stats.martial = 0;
  const weak = softRisk(s);
  s.people[s.playerId].stats.martial = 20;
  expect(softRisk(s)).toBeLessThan(weak);
  expect(softRisk(s)).toBeCloseTo(0.05);
  s.people[s.playerId].stats.martial = 0;
  expect(EVENTS.decimatio_camp.options[3].hint!(s, c)).toContain(`${Math.round(softRisk(s) * 100)}% the men take it for weakness and mutiny`);
  s.player.popularity = 50;
  s.people[s.playerId].dignitas = 40;
  const opt = s.player.standing.optimates;
  const seen = outcomes(s, 'decimatio_camp', 3, c, (x) => (x.pending.some((e) => e.eventId === 'mutiny') ? 'mutiny' : 'quiet'));
  expect([...seen.keys()].sort()).toEqual(['mutiny', 'quiet']);
  for (const { t: x } of seen.values()) {
    expect(x.player.command!.loyalty).toBe(Math.min(100, loy + PARDON_LOYALTY));
    expect(x.player.popularity).toBe(50 + PARDON_POPULARITY);
    expect(x.people[x.playerId].dignitas).toBe(40 - PARDON_DIGNITAS);
    expect(x.player.standing.optimates).toBe(opt - PARDON_OPTIMATES);
  }
  expect(seen.get('mutiny')!.out).toContain('refuses an order');
});

it('the words of each age: maniples of hastati before 107 BC, cohorts after, regiments and a rare old punishment from AD 284', () => {
  const m = routed(34, 'hannibal');
  expect(m.c.age).toBe('manipular');
  expect(EVENTS.decimatio_camp.title(m.s, m.c)).toBe('The Maniple That Ran');
  expect(unitName(m.s, m.c)).toMatch(/maniple of hastati in the Legio /);
  expect(EVENTS.decimatio_camp.text(m.s, m.c)).toContain('The law of the camp is old and plain');
  const n = routed(35, 'nero');
  expect(n.c.age).toBe('cohort');
  expect(EVENTS.decimatio_camp.text(n.s, n.c)).toContain('Apronius');
  const nOut = EVENTS.decimatio_camp.options[2].effect(copy(n.s), n.c);
  expect(nOut).toContain('ten-foot rods');
  expect(nOut).toContain('the Deified Augustus');
  expect(EVENTS.decimatio_camp.options[0].hint!(n.s, n.c)).toContain('standing with the Traditionalists');
  const l = routed(36, 'diocletian');
  expect(l.c.age).toBe('late');
  expect(EVENTS.decimatio_camp.title(l.s, l.c)).toBe('The Regiment That Ran');
  expect(EVENTS.decimatio_camp.text(l.s, l.c)).toContain('rarely used');
  expect(EVENTS.decimatio_camp.options[2].labelFn!(l.s, l.c)).toBe('Spare the men, and shame their officers.');
  expect(EVENTS.decimatio_camp.options[2].effect(copy(l.s), l.c)).toContain('without their belts');
  // the precedents a general could have heard of, by year
  const p = copy(n.s);
  const said = (y: number) => { p.year = y; return EVENTS.decimatio_camp.text(p, n.c); };
  expect(said(-50)).toContain('Crassus');
  expect(said(-30)).toContain('Antony');
  expect(said(-10)).toContain('Augustus himself');
  expect(said(17)).toContain('Deified Augustus');
  expect(said(25)).toContain('Apronius');
  for (const y of [-200, -90, -50, -30]) expect(said(y)).not.toContain('Augustus');
});

it('no scene after a victory since, after the window, under a new command, or in the war that tells its own decimation', () => {
  const v = general(37);
  lose(v); win(v); later(v);
  expect(freshRout(v)).toBeUndefined(); // the day is avenged
  const w = general(38);
  lose(w); later(w, WINDOW + 1);
  expect(freshRout(w)).toBeUndefined();
  const c = general(39);
  lose(c); later(c);
  expect(freshRout(c)).toBeDefined();
  c.player.command!.months = 0; // a new command since the defeat
  expect(freshRout(c)).toBeUndefined();
  const sp = general(40);
  sp.world.wars[0].hist = 'spartacus'; sp.world.wars[0].chapter = 0;
  lose(sp); later(sp);
  expect(freshRout(sp)).toBeUndefined(); // Crassus' decimation is a chapter of that war (data/histwars.ts)
  for (let k = 0; k < 100; k++) decimatioMonthly(sp);
  expect(sp.pending.length).toBe(0);
});

const soldier = (seed: number, scenario = 'gracchi') => {
  const s = createNewGame({ praenomen: 'Aulus', nomen: 'Helvius', background: 'miles', seed, scenario });
  s.pending = [];
  const sol = s.player.soldier!;
  sol.rank = 0; sol.regard = 50; sol.bond = 40;
  const def = HIST_WARS.find((d) => d.id === 'numantia')!;
  s.world.wars = [{ id: 'wn', name: def.name, province: sol.province, enemyStrength: 60, startedYear: s.year, progress: 0, severity: 2, hist: def.id, chapter: 1, chapterAt: absMonth(s) - 1 }];
  s.sflags[`hwc_${def.id}_${def.chapters[0].id}`] = 'lost';
  return s;
};

it('a soldier whose maniple ran on a lost day draws the lot, one in ten to die under his comrades\' clubs', () => {
  const s = soldier(41);
  expect(freshLostChapter(s)?.id).toBe('wn');
  const ev = drive(s)!;
  expect(ev.eventId).toBe('decimatio_lot');
  expect(ev.ctx.age).toBe('manipular'); // 140 BC
  const text = EVENTS.decimatio_lot.text(s, ev.ctx);
  expect(text).toContain('maniple');
  expect(text).toContain('old law of the camp');
  expect(freshLostChapter(s)).toBeUndefined(); // answered
  s.pending = [];
  const hint = EVENTS.decimatio_lot.options[0].hint!(s, ev.ctx);
  expect(hint).toContain(`${Math.round(LOT * 100)}% the lot falls on you`);
  expect(hint.includes(NO_HEIR_NOTE)).toBe(!currentHeir(s));
  const sol = s.player.soldier!;
  const stress = s.player.stress, first = s.playerId;
  const seen = outcomes(s, 'decimatio_lot', 0, ev.ctx, (t) => (!t.people[first].alive ? 'died' : 'lived'));
  expect([...seen.keys()].sort()).toEqual(['died', 'lived']);
  const d = seen.get('died')!;
  expect(d.t.log.some((e) => e.text.includes('under the clubs of his own comrades'))).toBe(true);
  const l = seen.get('lived')!.t;
  expect(l.player.soldier!.regard).toBe(sol.regard - DRAW_REGARD);
  expect(l.player.soldier!.bond).toBe(sol.bond + DRAW_BOND);
  expect(l.player.stress).toBe(Math.min(100, stress + DRAW_STRESS));
  expect(l.player.houseHistory.at(-1)).toContain('drew the lot');
});

it('or he tells the tribune he held his place: believed as far as his officers think well of him', () => {
  const s = soldier(42);
  const ev = drive(s)!;
  s.pending = [];
  const sol = s.player.soldier!;
  expect(pleaOdds(s)).toBeCloseTo(0.5);
  const hint = EVENTS.decimatio_lot.options[1].hint!(s, ev.ctx);
  expect(hint).toContain('50% your name is struck from the list');
  expect(hint).toContain('10% you are beaten to death, 5% in all');
  expect(hint.includes(NO_HEIR_NOTE)).toBe(!currentHeir(s));
  expect(EVENTS.decimatio_lot.options[1].labelFn!(s, ev.ctx)).toContain('your centurion');
  const first = s.playerId;
  const seen = outcomes(s, 'decimatio_lot', 1, ev.ctx, (t) => (!t.people[first].alive ? 'died' : t.player.soldier!.bond < sol.bond ? 'struck' : 'drew'));
  expect([...seen.keys()].sort()).toEqual(['died', 'drew', 'struck']);
  const st = seen.get('struck')!.t.player.soldier!;
  expect(st.bond).toBe(sol.bond - PLEA_BOND);
  expect(st.regard).toBe(sol.regard);
  const dr = seen.get('drew')!.t.player.soldier!;
  expect(dr.regard).toBe(sol.regard - PLEA_REGARD - DRAW_REGARD);
  expect(dr.bond).toBe(sol.bond + DRAW_BOND);
  s.player.soldier!.regard = 0;
  expect(pleaOdds(s)).toBeCloseTo(0.15);
});

it('only a man in the ranks of a legion faces it; generals of later ages seldom use it', () => {
  const c = soldier(43);
  c.player.soldier!.rank = 3; // a centurion
  for (let k = 0; k < 200; k++) decimatioMonthly(c);
  expect(c.pending.length).toBe(0);
  const a = soldier(44);
  a.player.soldier!.unit = 'auxilia';
  for (let k = 0; k < 200; k++) decimatioMonthly(a);
  expect(a.pending.length).toBe(0);
  const w = soldier(45);
  w.sflags[`hwc_numantia_${HIST_WARS.find((d) => d.id === 'numantia')!.chapters[0].id}`] = 'won';
  expect(freshLostChapter(w)).toBeUndefined(); // the day went Rome's way
  const y = (year: number) => { const t = soldier(46); t.year = year; return generalDecimates(t); };
  expect(y(-140)).toBe(1);
  expect(y(-90)).toBeLessThan(1); // long out of use before Crassus
  expect(y(-71)).toBe(1);
  expect(y(50)).toBeLessThan(1);
  expect(y(300)).toBeLessThan(y(50));
});

it('every choice states its numbers and leaves an open way; the openings never repeat twice running', () => {
  const { s, c } = routed(47);
  const sol = soldier(48);
  const lot = drive(sol)!;
  for (const [st, id, ctx] of [[s, 'decimatio_camp', c], [sol, 'decimatio_lot', lot.ctx]] as [GameState, string, Ctx][]) {
    const e = EVENTS[id];
    for (const o of e.options) expect(/\d/.test(o.hint!(st, ctx)), `${id}: ${o.label}`).toBe(true);
    expect(e.options.some((o) => !o.blocked?.(st, ctx)), id).toBe(true);
  }
  const g = general(49);
  const vs: number[] = [];
  for (let k = 0; k < 6; k++) {
    g.pending = []; delete g.flags.decimAt;
    lose(g); later(g);
    const ev = drive(g)!;
    expect(ev.eventId).toBe('decimatio_camp');
    vs.push(Number(ev.ctx.v));
  }
  for (let k = 1; k < vs.length; k++) expect(vs[k]).not.toBe(vs[k - 1]);
});
