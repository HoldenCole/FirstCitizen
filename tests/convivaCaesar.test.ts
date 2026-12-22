import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/convivaCaesar';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, optionLabel } from '../src/engine/events';
import { reigningPrinceps } from '../src/engine/court';
import { fmtMoney, shortName } from '../src/engine/util';
import {
  canHost, convivaCaesarMonthly, crystalValue, feastCost, properCost, readOdds,
  CUP, EXPOSE_OP, FARE, GAP, GOLD_CUP, JEST, LAMPREYS, OPENINGS, PLAIN, PLAIN_FX, RICH, SHAMED, SMASH, SMASH_OP, SMASH_READ, SPARED, VITELLIUS_FEAST,
} from '../src/engine/convivaCaesar';
import type { GameState, Person, Servant } from '../src/engine/types';

type Ctx = Record<string, string | number>;
const IDS = ['conviva_crystal', 'conviva_gold', 'conviva_fare'];

/** A senator who has been praetor, in Rome under Trajan, rich, whom Caesar likes. */
const game = (seed: number): GameState => {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed, scenario: 'trajan' });
  s.year = 100; // Trajan stayed with the legions on the Rhine and the Danube until the autumn of 99
  s.pending = []; s.player.inRome = true; s.player.money = 400_000;
  const pc = s.people[s.playerId]; pc.senator = true; pc.dignitas = 100; pc.offices.push({ office: 'praetor', year: s.year - 6 });
  reigningPrinceps(s)!.opinion = 40;
  return s;
};
/** Seat a Caesar of history (or of none) in his years: the reigning Princeps takes his key and nature. */
const reign = (s: GameState, hist: string | undefined, year: number, traits?: string[], month = 3): Person => {
  const pr = reigningPrinceps(s)!;
  pr.hist = hist;
  if (traits) pr.traits = traits;
  s.year = year; s.month = month;
  return pr;
};
/** Run the monthly hook until the wanted dinner comes; any other is cleared, with its marks. */
const drive = (s: GameState, id: string, n = 50000): Ctx => {
  for (let k = 0; k < n; k++) {
    convivaCaesarMonthly(s);
    const pe = s.pending[0];
    if (pe) {
      if (pe.eventId === id) return pe.ctx;
      s.pending = []; delete s.sflags.convivaOf; delete s.flags.convivaAt;
      if (pe.eventId === 'conviva_crystal') delete s.flags.convivaCrystal;
    }
    s.stats.monthsPlayed++;
  }
  throw new Error(`${id} never came`);
};
const months = (s: GameState, n: number) => { for (let k = 0; k < n && !s.pending.length; k++) { convivaCaesarMonthly(s); s.stats.monthsPlayed++; } };
const servant = (s: GameState): Servant => { s.player.household = [{ id: 'sv1', name: 'Eros', role: 'dispensator', skill: 5, loyalty: 60, freed: false, since: 0 }]; return s.player.household[0]; };
const op = (v: number) => Math.max(-100, Math.min(100, v));
const NAMES = '(pick|rand|chance|randInt|shuffle|weightedPick|gauss|roll)';
const DICE = new RegExp(`(?:^|[^\\w.])(?:fx\\.)?${NAMES}\\(s\\b|\\.${NAMES}\\)\\(s\\b|__vite_ssr_import_\\d+__\\.${NAMES}\\(s\\b`);

it('every option is hinted, states its numbers, and no text or hint draws dice', () => {
  const TOUCHES = /\.(money|dignitas|popularity|influence|stress|health|clients|standing)\(/;
  for (const id of IDS) {
    const e = EVENTS[id];
    expect(e, id).toBeTruthy();
    expect(e.valid, id).toBeTruthy();
    for (const fn of [e.title, e.text]) expect(DICE.test(String(fn)), id).toBe(false);
    for (const o of e.options) {
      expect(o.hint, `${id}: ${o.label}`).toBeTruthy();
      for (const fn of [o.hint, o.labelFn, o.blocked, o.hidden]) if (fn) expect(DICE.test(String(fn)), `${id}: ${o.label}`).toBe(false);
      // as tests/hintNumbers does: a fresh Republican game and an empty context still give numbers
      const s = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 1, scenario: 'social' });
      if (TOUCHES.test(o.effect.toString())) expect(o.hint!(s, {}), `${id}: ${o.label}`).toMatch(/\d/);
    }
    // at least one way out is never blocked
    expect(e.options.some((o) => !o.blocked), id).toBe(true);
  }
});

it('Augustus at your table: the lampreys bring Vedius Pollio\'s ending, the crystal broken and the pond filled in', () => {
  const s = game(3);
  const pr = reign(s, 'octavian', -10, ['ambitious', 'deceitful']);
  const sv = servant(s);
  const c = drive(s, 'conviva_crystal');
  expect(c.pid).toBe(pr.id);
  expect(s.sflags.convivaOf).toBe(pr.id);
  expect(s.flags.convivaCrystal).toBe(1);
  const text = EVENTS.conviva_crystal.text(s, c);
  expect(text.startsWith(OPENINGS[Number(c.v)]('Augustus'))).toBe(true);
  expect(text).toContain('Vedius Pollio');
  const pc = s.people[s.playerId];
  const m = s.player.money, v = crystalValue(s), before = pr.opinion, dig = pc.dignitas, trad = s.player.standing.optimates;
  const hint = EVENTS.conviva_crystal.options[0].hint!(s, c);
  for (const n of [fmtMoney(-v), `−${-CUP.augustus.lampreys}`, `dignitas −${-LAMPREYS.dignitas}`, `−${-LAMPREYS.trad}`, `loyalty −${-LAMPREYS.loyalty}`]) expect(hint).toContain(n);
  const out = EVENTS.conviva_crystal.options[0].effect(s, c);
  expect(out).toContain('fishpond filled in');
  expect(v).toBeGreaterThan(0);
  expect(s.player.money).toBe(m - v);
  expect(pr.opinion).toBe(before + CUP.augustus.lampreys);
  expect(pc.dignitas).toBe(dig + LAMPREYS.dignitas);
  expect(s.player.standing.optimates).toBe(trad + LAMPREYS.trad);
  expect(sv.loyalty).toBe(60 + LAMPREYS.loyalty);
  expect(s.player.houseHistory[s.player.houseHistory.length - 1]).toContain('fishpond');
  // breaking his own crystal first is Augustus' own answer, and pleases him most
  const t = game(3);
  const tp = reign(t, 'octavian', -10, ['ambitious', 'deceitful']);
  const tc = drive(t, 'conviva_crystal');
  const tm = t.player.money, tv = crystalValue(t), tb = tp.opinion, tt = t.player.standing.optimates;
  EVENTS.conviva_crystal.options[3].effect(t, tc);
  expect(tp.opinion).toBe(tb + SMASH_OP.augustus);
  expect(t.player.money).toBe(tm - tv);
  expect(t.player.standing.optimates).toBe(tt + SMASH.trad);
});

it('a cruel Caesar enjoys the lampreys and takes your broken crystal as a rebuke; a humane one asks for the boy', () => {
  const s = game(11);
  const pr = reign(s, 'caligula', 38, ['wrathful', 'deceitful']); // 38: he spent 39 in Gaul (data/itinera.ts CAESAR_YEARS)
  const c = drive(s, 'conviva_crystal');
  expect(EVENTS.conviva_crystal.options[0].hint!(s, c)).toContain(`+${CUP.cruel.lampreys}`);
  expect(EVENTS.conviva_crystal.options[3].hint!(s, c)).toContain(`${SMASH_OP.cruel}`.replace('-', '−'));
  const t = structuredClone(s);
  const before = pr.opinion, m = s.player.money;
  EVENTS.conviva_crystal.options[0].effect(s, c);
  expect(pr.opinion).toBe(before + CUP.cruel.lampreys);
  expect(s.player.money).toBe(m);
  const tp = reigningPrinceps(t)!, tm = t.player.money, tv = crystalValue(t), tb = tp.opinion;
  EVENTS.conviva_crystal.options[3].effect(t, c);
  expect(tp.opinion).toBe(tb + SMASH_OP.cruel);
  expect(t.player.money).toBe(tm - tv);
  // Trajan, the best of princes, asks for the boy's life: no crystal is broken, but he does not forget
  const h = game(13);
  const hp = reigningPrinceps(h)!;
  expect(hp.hist).toBe('trajan_f');
  const hc = drive(h, 'conviva_crystal');
  expect(EVENTS.conviva_crystal.options[0].hint!(h, hc)).toContain('life');
  const hb = hp.opinion, hm = h.player.money;
  EVENTS.conviva_crystal.options[0].effect(h, hc);
  expect(hp.opinion).toBe(hb + CUP.humane.lampreys);
  expect(h.player.money).toBe(hm);
  // pardon: the household is glad of it
  const g = game(13);
  const gp = reigningPrinceps(g)!;
  const gv = servant(g);
  const gc = drive(g, 'conviva_crystal');
  const gb = gp.opinion;
  EVENTS.conviva_crystal.options[2].effect(g, gc);
  expect(gp.opinion).toBe(gb + CUP.humane.pardon);
  expect(gv.loyalty).toBe(60 + SPARED);
});

it('Tiberius keeps his counsel: your broken crystal is grace or a lesson read to him, on the stated intrigue odds', () => {
  const s = game(17);
  reign(s, 'tiberius_c', 20);
  const pc = s.people[s.playerId]; pc.traits = []; pc.stats.intrigue = 10;
  const c = drive(s, 'conviva_crystal');
  expect(EVENTS.conviva_crystal.text(s, c)).toContain('Tiberius');
  expect(EVENTS.conviva_crystal.options[3].hint!(s, c)).toContain(`${Math.round(readOdds(s) * 100)}%`);
  const seen = new Set<number>();
  for (let seed = 0; seed < 40; seed++) {
    const t = structuredClone(s); t.rng = seed * 7919 + 1;
    const tp = reigningPrinceps(t)!, b = tp.opinion, m = t.player.money, v = crystalValue(t);
    EVENTS.conviva_crystal.options[3].effect(t, c);
    expect(t.player.money).toBe(m - v);
    seen.add(tp.opinion - b);
  }
  expect([...seen].sort((a, b) => a - b)).toEqual([SMASH_READ.rebuke, SMASH_READ.grace]);
  // flogging a slave does not move him either way
  const f = structuredClone(s);
  const fp = reigningPrinceps(f)!, fb = fp.opinion;
  expect(EVENTS.conviva_crystal.options[1].hint!(f, c)).toContain('does not change');
  EVENTS.conviva_crystal.options[1].effect(f, c);
  expect(fp.opinion).toBe(fb);
});

it('Claudius loves the earthenware cup; a cruel Caesar enjoys the thief shamed at table', () => {
  const s = game(19);
  const pr = reign(s, 'claudius_e', 45, ['craven', 'honest']);
  const c = drive(s, 'conviva_gold');
  const th = s.people[String(c.tid)];
  expect(th.senator && th.alive && th.id !== pr.id && th.familyId !== s.playerFamilyId).toBe(true);
  expect(EVENTS.conviva_gold.text(s, c)).toContain(shortName(th));
  expect(EVENTS.conviva_gold.options[2].hint!(s, c)).toContain(`+${JEST.claudius}`);
  const m = s.player.money, b = pr.opinion, tb = th.opinion, dig = s.people[s.playerId].dignitas;
  const out = EVENTS.conviva_gold.options[2].effect(s, c);
  expect(out).toContain('Claudius');
  expect(s.player.money).toBe(m - GOLD_CUP);
  expect(pr.opinion).toBe(b + JEST.claudius);
  expect(th.opinion).toBe(op(tb + JEST.thief));
  expect(s.people[s.playerId].dignitas).toBe(dig + JEST.dignitas);
  // Domitian watches the thief squirm, and likes it; the old houses do not
  const d = game(23);
  const dp = reign(d, 'domitian', 90, ['wrathful', 'deceitful']);
  const dc = drive(d, 'conviva_gold');
  const dt = d.people[String(dc.tid)];
  const rel = d.families[dt.familyId].relation, dto = dt.opinion, dop = dp.opinion, trad = d.player.standing.optimates, dm = d.player.money;
  EVENTS.conviva_gold.options[0].effect(d, dc);
  expect(dp.opinion).toBe(dop + EXPOSE_OP.cruel);
  expect(dt.opinion).toBe(op(dto + SHAMED.thief));
  expect(d.families[dt.familyId].relation).toBe(Math.max(-100, rel + SHAMED.house));
  expect(d.player.standing.optimates).toBe(trad + SHAMED.trad);
  expect(d.player.money).toBe(dm);
  // a dead thief takes the scene with him
  dt.alive = false;
  expect(EVENTS.conviva_gold.valid!(d, dc)).toBe(false);
});

it('Vitellius asks himself to dinner, from anyone who can pay, at four hundred thousand sesterces', () => {
  const s = game(29);
  const pr = reign(s, 'vitellius', 69, ['epicurean', 'greedy'], 6);
  pr.opinion = 5;
  expect(canHost(s)).toBe(true);
  const c = drive(s, 'conviva_fare');
  expect(EVENTS.conviva_fare.text(s, c)).toContain('four hundred thousand sesterces');
  expect(EVENTS.conviva_fare.title(s, c)).toBe('Vitellius Comes to Dinner');
  expect(feastCost(s, c)).toBe(VITELLIUS_FEAST);
  expect(optionLabel(s, EVENTS.conviva_fare.options[0], c)).toContain('four hundred thousand');
  const m = s.player.money, b = pr.opinion;
  EVENTS.conviva_fare.options[0].effect(s, c);
  expect(s.player.money).toBe(m - VITELLIUS_FEAST);
  expect(pr.opinion).toBe(b + FARE.glutton.feast);
  // only the bill of fare comes under Vitellius
  const t = game(31);
  reign(t, 'vitellius', 69, ['epicurean', 'greedy'], 6);
  for (let i = 0; i < 8; i++) {
    months(t, 2000);
    expect(t.pending[0]?.eventId).toBe('conviva_fare');
    t.pending = []; delete t.sflags.convivaOf; delete t.flags.convivaAt;
  }
});

it('the bill of fare follows the Caesar: Augustus wants his measure, Tiberius his half boar', () => {
  const s = game(37);
  const pr = reign(s, 'octavian', -12, ['ambitious', 'deceitful']);
  const c = drive(s, 'conviva_fare');
  expect(EVENTS.conviva_fare.text(s, c)).toContain('three courses, or six');
  const b = pr.opinion, m = s.player.money, dig = s.people[s.playerId].dignitas;
  const out = EVENTS.conviva_fare.options[2].effect(s, c);
  expect(out).toContain('close friend of yours');
  expect(pr.opinion).toBe(b + FARE.measure.plain);
  expect(s.player.money).toBe(m - PLAIN);
  expect(s.people[s.playerId].dignitas).toBe(dig + PLAIN_FX.dignitas);
  const t = game(41);
  const tp = reign(t, 'tiberius_c', 20);
  const tc = drive(t, 'conviva_fare');
  expect(optionLabel(t, EVENTS.conviva_fare.options[2], tc)).toContain('half a boar');
  const tb = tp.opinion, trad = t.player.standing.optimates;
  EVENTS.conviva_fare.options[2].effect(t, tc);
  expect(tp.opinion).toBe(tb + FARE.thrift.plain);
  expect(t.player.standing.optimates).toBe(trad + PLAIN_FX.trad);
  // a proper dinner costs a fiftieth of what you have, and is closed to a man who cannot pay; the ordinary dinner never is
  const p = game(43);
  const pc = drive(p, 'conviva_fare');
  const pm = p.player.money, cost = properCost(p);
  EVENTS.conviva_fare.options[1].effect(p, pc);
  expect(p.player.money).toBe(pm - cost);
  p.player.money = 100;
  expect(EVENTS.conviva_fare.options[0].blocked!(p, pc)).toBeTruthy();
  expect(EVENTS.conviva_fare.options[1].blocked!(p, pc)).toBeTruthy();
  expect(EVENTS.conviva_fare.options[2].blocked).toBeUndefined();
});

it('once a reign: the same Caesar never dines twice; the next may come after the gap', () => {
  const s = game(47);
  const pr = reigningPrinceps(s)!;
  months(s, 5000);
  expect(IDS).toContain(s.pending[0]?.eventId);
  s.pending = [];
  months(s, 3000);
  expect(s.pending.length).toBe(0);
  const next = Object.values(s.people).find((p) => p.alive && p.gender === 'm' && p.id !== s.playerId && p.id !== pr.id && p.familyId !== s.playerFamilyId)!;
  s.princepsId = next.id; next.hist = undefined; next.traits = ['honest']; next.opinion = 40;
  s.flags.convivaAt = s.stats.monthsPlayed;
  for (let k = 0; k < GAP - 1; k++) { convivaCaesarMonthly(s); s.stats.monthsPlayed++; }
  expect(s.pending.length).toBe(0);
  months(s, 5000);
  expect(s.pending[0]?.ctx.pid).toBe(next.id);
});

it('only a rich praetorian senator in Rome whom Caesar likes, with Caesar in Rome, and never in the Republic', () => {
  const cases: [string, (s: GameState) => void][] = [
    ['poor', (s) => { s.player.money = RICH - 1; }],
    ['never praetor', (s) => { s.people[s.playerId].offices = []; }],
    ['Caesar is cool to him', (s) => { reigningPrinceps(s)!.opinion = 10; }],
    ['out of Rome', (s) => { s.player.inRome = false; }],
    ['Tiberius on Capri', (s) => { reign(s, 'tiberius_c', 30); }],
    ['Trajan in the East', (s) => { reign(s, 'trajan_f', 115); }],
    ['Maximinus never came', (s) => { reign(s, 'maximinus', 236, ['brave', 'wrathful']); }],
    ['the court at Nicomedia', (s) => { reign(s, undefined, 300, ['shrewd']); }],
    ['Galba on the road from Spain', (s) => { reign(s, undefined, 68, ['stoic'], 6).cognomen = 'Galba'; }],
  ];
  for (const [why, f] of cases) {
    const s = game(53); f(s);
    expect(canHost(s), why).toBe(false);
    months(s, 2000);
    expect(s.pending.length, why).toBe(0);
  }
  // his friendship stands in for his regard; Maxentius held Rome itself
  const a = game(53);
  const apr = reigningPrinceps(a)!; apr.opinion = 10; a.flags.amicus = 1; a.sflags.amicusOf = apr.id;
  expect(canHost(a)).toBe(true);
  const x = game(53); reign(x, 'maxentius', 310, ['epicurean']);
  expect(canHost(x)).toBe(true);
  // the Republic has no Caesar to dine
  const r = createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 59, scenario: 'social' });
  r.pending = []; r.player.inRome = true; r.player.money = 400_000;
  const rp = r.people[r.playerId]; rp.senator = true; rp.offices.push({ office: 'praetor', year: r.year - 6 });
  expect(canHost(r)).toBe(false);
  months(r, 2000);
  expect(r.pending.length).toBe(0);
});

it('the evening never opens the same way twice running', () => {
  const s = game(61);
  let last = -1;
  for (let i = 0; i < 12; i++) {
    months(s, 5000);
    const pe = s.pending[0];
    expect(pe).toBeTruthy();
    const v = Number(pe.ctx.v);
    expect(v).not.toBe(last);
    expect(v >= 0 && v < OPENINGS.length).toBe(true);
    expect(EVENTS[pe.eventId].text(s, pe.ctx).startsWith(OPENINGS[v]('Trajan'))).toBe(true);
    last = v;
    s.pending = []; delete s.sflags.convivaOf; delete s.flags.convivaAt;
  }
});
