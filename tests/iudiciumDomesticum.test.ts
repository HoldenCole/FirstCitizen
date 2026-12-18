import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS, cleanPending } from '../src/engine/events';
import { currentHeir } from '../src/engine/family';
import { addYears, fmtMoney, fullName, shortName } from '../src/engine/util';
import { femaleName } from '../src/data/names';
import type { GameState, Person } from '../src/engine/types';
import {
  iudiciumDomesticumMonthly, accusable, cultsFor, customStrength, isPaterfamilias, pursueOdds, despairOdds, convictOdds,
  allowanceCost, restitution, dowryTerms, VERDICT, SENATE_COST, CONDEMNED, ACQUITTED, CAESAR, RELEGATE_YEARS, STAKE,
  MOTHER, HANDED, LOST_WITHOUT_YOU, ABANDONED, LEFT, BANISH_STRESS,
} from '../src/engine/iudiciumDomesticum';

/** A grown head of household in Rome, in the given year. */
function house(year: number, scenario = 'gracchi', seed = 339): GameState {
  const s = createNewGame({ praenomen: 'Titus', nomen: 'Manlius', background: 'nobilis', seed, scenario });
  s.pending = [];
  s.year = year;
  s.player.inRome = true;
  s.player.money = 100_000;
  s.people[s.playerId].dignitas = 50;
  s.people[s.playerId].birthYear = year - 55;
  s.people[s.playerId].birthMonth = 0;
  return s;
}
function son(s: GameState, years: number, opinion = 50): Person {
  const pc = s.people[s.playerId];
  const p = makePerson(s, { familyId: s.playerFamilyId, gender: 'm', birthYear: s.year - years, birthMonth: 0, nomen: pc.nomen, fatherId: pc.id, opinion, traits: [] });
  pc.childrenIds.push(p.id);
  return p;
}
function daughter(s: GameState, years: number, motherId?: string): Person {
  const pc = s.people[s.playerId];
  const d = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - years, birthMonth: 0, nomen: femaleName(pc.nomen), fatherId: pc.id, motherId, opinion: 40, traits: [] });
  pc.childrenIds.push(d.id);
  if (motherId) s.people[motherId].childrenIds.push(d.id);
  return d;
}
function wife(s: GameState): Person {
  const pc = s.people[s.playerId];
  const fam = Object.values(s.families).find((f) => !f.isPlayer && f.prestige >= 20)!;
  const w = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - 40, birthMonth: 0, nomen: femaleName(fam.nomen), opinion: 40, traits: [] });
  pc.spouseId = w.id;
  w.spouseId = pc.id;
  return w;
}
const IDS = ['idom_son_charged', 'idom_son_rumour', 'idom_woman_charged', 'idom_council', 'idom_public'];

it('an accusation comes into the house of a paterfamilias, with a cooldown; never to an exile, a ward, a son whose father lives, or after AD 300', () => {
  const s = house(-120);
  const p = son(s, 30);
  p.offices.push({ office: 'quaestor', year: -124 });
  expect(isPaterfamilias(s)).toBe(true);
  expect(accusable(s).filter((x) => x.p.id === p.id).map((x) => x.kind).sort()).toEqual(['extortion', 'plot']);
  for (let k = 0; k < 5000 && !s.pending.length; k++) iudiciumDomesticumMonthly(s);
  const ev = s.pending[0];
  expect(['idom_son_charged', 'idom_son_rumour']).toContain(ev?.eventId);
  expect(ev.ctx.pid).toBe(p.id);
  expect(s.flags.idomAt).toBe(s.stats.monthsPlayed);
  s.pending = [];
  for (let k = 0; k < 2000; k++) iudiciumDomesticumMonthly(s);
  expect(s.pending.length).toBe(0); // the cooldown holds
  delete s.flags.idomAt;
  s.people[s.playerId].exiled = true;
  for (let k = 0; k < 2000; k++) iudiciumDomesticumMonthly(s);
  expect(s.pending.length).toBe(0);
  s.people[s.playerId].exiled = false;
  s.sflags.ward = s.playerId;
  expect(isPaterfamilias(s)).toBe(false);
  delete s.sflags.ward;
  s.year = 320;
  expect(customStrength(s.year)).toBe(0);
  for (let k = 0; k < 2000; k++) iudiciumDomesticumMonthly(s);
  expect(s.pending.length).toBe(0);
  expect(customStrength(150)).toBeLessThan(customStrength(50));
  // the heir's start: his father lives, and the house is his father's to judge
  const h = createNewGame({ praenomen: 'Decimus', nomen: 'Silanus', background: 'heir', seed: 7, scenario: 'gracchi' });
  h.people[h.playerId].birthYear = h.year - 40;
  expect(isPaterfamilias(h)).toBe(false);
});

it('a son accused by the provincials is judged before the Senate in his house; banished, he hangs himself or leaves your power and your line', () => {
  let died = 0;
  let left = 0;
  for (let seed = 1; seed <= 60 && (!died || !left); seed++) {
    const s = house(-120, 'gracchi', 100 + seed);
    const p = son(s, 30);
    p.offices.push({ office: 'quaestor', year: -124 });
    const q = son(s, 24);
    s.player.influence = 20;
    expect(currentHeir(s)?.id).toBe(p.id);
    const ctx = { pid: p.id, kind: 'extortion', prov: 'macedonia' };
    expect(EVENTS.idom_son_charged.valid!(s, ctx)).toBe(true);
    expect(EVENTS.idom_son_charged.text(s, ctx)).toContain('Macedonia');
    expect(EVENTS.idom_son_charged.text(s, ctx)).toContain('Torquatus');
    expect(EVENTS.idom_son_charged.options[2].hidden!(s, ctx)).toBe(true); // no Caesar in the Republic
    expect(EVENTS.idom_son_charged.options[2].blocked!(s, ctx)).toBeTruthy();
    const inf = s.player.influence;
    EVENTS.idom_son_charged.options[0].effect(s, ctx);
    expect(s.player.influence).toBe(inf - SENATE_COST);
    const council = s.pending.pop()!;
    expect(council.eventId).toBe('idom_council');
    expect(council.ctx.council).toBe('senate');
    const hint = EVENTS.idom_council.options[2].hint!(s, council.ctx);
    expect(hint).toContain(`${Math.round(despairOdds(p) * 100)}% he takes his own life`);
    expect(hint).toContain('he is your heir');
    expect(hint).toContain(`stress +${BANISH_STRESS}`);
    const pc = s.people[s.playerId];
    const dig = pc.dignitas;
    const opt = s.player.standing.optimates;
    const out = EVENTS.idom_council.options[2].effect(s, council.ctx);
    expect(pc.dignitas).toBe(dig + VERDICT.senate.condemn);
    expect(s.player.standing.optimates).toBe(Math.min(100, opt + VERDICT.senate.standing));
    expect(currentHeir(s)?.id).toBe(q.id);
    expect(out).toContain('your heir is now');
    if (!p.alive) died++;
    else {
      expect(p.exiled).toBe(true);
      expect(s.flags[`emancipated_${p.id}`]).toBe(1);
      expect(p.opinion).toBe(50 + CONDEMNED);
      left++;
    }
    expect(EVENTS.idom_council.valid!(s, council.ctx)).toBe(false); // he is no longer the house's to judge
  }
  expect(died).toBeGreaterThan(0);
  expect(left).toBeGreaterThan(0);
});

it('an acquittal stakes your dignitas: it stands, or the accusers carry the case to a public court anyway', () => {
  let stood = 0;
  let pursued = 0;
  for (let seed = 1; seed <= 60 && (!stood || !pursued); seed++) {
    const s = house(-60, 'gracchi', 200 + seed);
    const p = son(s, 25);
    const ctx = { pid: p.id, kind: 'plot', council: 'kin' };
    expect(EVENTS.idom_council.options[0].hint!(s, ctx)).toContain(`${Math.round(pursueOdds('plot', 'kin') * 100)}% the accusers`);
    const pc = s.people[s.playerId];
    const dig = pc.dignitas;
    EVENTS.idom_council.options[0].effect(s, ctx);
    expect(p.opinion).toBe(50 + ACQUITTED);
    if (s.pending.length) {
      expect(s.pending[0].eventId).toBe('idom_public');
      expect(s.pending[0].ctx.why).toBe('pursued');
      expect(pc.dignitas).toBe(dig - STAKE);
      pursued++;
    } else {
      expect(pc.dignitas).toBe(dig + VERDICT.kin.acquit);
      stood++;
    }
  }
  expect(stood).toBeGreaterThan(0);
  expect(pursued).toBeGreaterThan(0);
  // the weightier the council, the fewer accusers dare go on
  expect(pursueOdds('extortion', 'caesar')).toBeLessThan(pursueOdds('extortion', 'senate'));
  expect(pursueOdds('extortion', 'senate')).toBeLessThan(pursueOdds('extortion', 'kin'));
});

it('under an emperor, a man in favour may ask Caesar to sit on his council; exile on an allowance keeps the son his heir and pleases Caesar', () => {
  const s = house(98, 'trajan', 341);
  const caesar = s.people[s.princepsId!];
  const p = son(s, 30);
  const ctx = { pid: p.id, kind: 'plot' };
  expect(EVENTS.idom_son_rumour.options[2].hidden!(s, ctx)).toBe(false);
  caesar.opinion = 0;
  expect(EVENTS.idom_son_rumour.options[2].blocked!(s, ctx)).toContain('30');
  caesar.opinion = 50;
  expect(EVENTS.idom_son_rumour.options[2].blocked!(s, ctx)).toBeNull();
  expect(EVENTS.idom_son_rumour.text(s, ctx)).toContain('Tarius');
  EVENTS.idom_son_rumour.options[2].effect(s, ctx);
  const council = s.pending.pop()!;
  expect(council.ctx.council).toBe('caesar');
  const relegate = EVENTS.idom_council.options[1];
  expect(relegate.hidden!(s, council.ctx)).toBe(false);
  expect(relegate.blocked!(s, council.ctx)).toBeNull();
  const cost = allowanceCost(s);
  expect(relegate.hint!(s, council.ctx)).toContain(`−${fmtMoney(cost)} denarii`);
  const money = s.player.money;
  relegate.effect(s, council.ctx);
  expect(s.player.money).toBe(money - cost);
  expect(p.exiled).toBe(true);
  expect(p.exiledUntil).toBe(addYears(s.year, RELEGATE_YEARS));
  expect(s.flags[`emancipated_${p.id}`]).toBeUndefined();
  expect(currentHeir(s)?.id).toBe(p.id);
  expect(caesar.opinion).toBe(50 + CAESAR);
});

it('foreign rites change with the age; a wife condemned is put away, and her house claims back the dowry less the law\'s share', () => {
  const s = house(-150);
  expect(cultsFor(s)).toEqual(['bacchus']);
  s.year = -50;
  expect(cultsFor(s)).toEqual(['isis', 'sabbath']);
  s.year = 70;
  expect(cultsFor(s)).toEqual(['sabbath', 'christ']);
  s.year = 320;
  expect(cultsFor(s)).toEqual([]);
  s.year = -150;
  const w = wife(s);
  const d1 = daughter(s, 12, w.id);
  daughter(s, 9, w.id);
  expect(accusable(s).some((x) => x.kind === 'rites' && x.p.id === w.id)).toBe(true);
  expect(accusable(s).some((x) => x.p.id === d1.id)).toBe(false); // too young to be accused
  const ctx = { pid: w.id, kind: 'rites', cult: 'bacchus' };
  expect(EVENTS.idom_woman_charged.text(s, ctx)).toContain('186 BC');
  EVENTS.idom_woman_charged.options[1].effect(s, ctx);
  const council = s.pending.pop()!;
  expect(council.ctx.council).toBe('kin');
  expect(EVENTS.idom_council.options[1].hidden!(s, council.ctx)).toBe(true); // a woman is not sent away on an allowance
  expect(EVENTS.idom_council.options[1].blocked!(s, council.ctx)).toBeTruthy();
  const terms = dowryTerms(s, w, 'lesser');
  expect(terms.keep).toBeGreaterThan(0);
  expect(EVENTS.idom_council.options[2].hint!(s, council.ctx)).toContain(`${fmtMoney(terms.sum - terms.keep)} denarii`);
  const pc = s.people[s.playerId];
  // the bond her marriage made with the head of her house ends by her fault, not as a breach of faith on yours
  const head = Object.values(s.families).find((f) => !f.isPlayer && femaleName(f.nomen) === w.nomen)!.headId!;
  s.player.bonds = [{ kind: 'amicitia', pid: head, since: 0, why: `the marriage of ${fullName(pc)} and ${fullName(w)}` }];
  const dig = pc.dignitas;
  EVENTS.idom_council.options[2].effect(s, council.ctx);
  expect(s.player.bonds).toEqual([]);
  expect(pc.spouseId).toBeUndefined();
  expect(w.opinion).toBe(40 + CONDEMNED);
  expect(pc.dignitas).toBe(dig + VERDICT.kin.condemn);
  expect(s.sflags.dosClaim?.startsWith(`divorce|${w.id}|`)).toBe(true);
  expect(s.flags.dosClaimSum).toBe(terms.sum);
});

it('a wife\'s adultery is the house\'s to judge only before the Julian law of 18 BC', () => {
  const s = house(-60);
  const w = wife(s);
  expect(accusable(s).some((x) => x.kind === 'adultery' && x.p.id === w.id)).toBe(true);
  expect(EVENTS.idom_woman_charged.text(s, { pid: w.id, kind: 'adultery' })).toContain('aediles');
  s.year = -10;
  expect(accusable(s).some((x) => x.kind === 'adultery')).toBe(false);
});

it('a daughter condemned for the rites goes to the farm; her mother never forgives it', () => {
  const s = house(-50);
  const w = wife(s);
  const d = daughter(s, 17, w.id);
  const ctx = { pid: d.id, kind: 'rites', cult: 'isis', council: 'kin' };
  expect(accusable(s).some((x) => x.kind === 'rites' && x.p.id === d.id)).toBe(true);
  expect(EVENTS.idom_council.options[2].hint!(s, ctx)).toContain(`${shortName(w)} −${Math.abs(MOTHER)}`);
  EVENTS.idom_council.options[2].effect(s, ctx);
  expect(d.opinion).toBe(40 + CONDEMNED);
  expect(w.opinion).toBe(40 + MOTHER);
  expect(d.exiled).toBeFalsy();
  expect(s.people[s.playerId].spouseId).toBe(w.id);
});

it('handed to the public court and left to it, a son convicted of extortion is exiled and leaves the line, and his father repays the provincials', () => {
  let convicted = 0;
  let cleared = 0;
  for (let seed = 1; seed <= 60 && (!convicted || !cleared); seed++) {
    const s = house(-120, 'gracchi', 300 + seed);
    const p = son(s, 30);
    p.offices.push({ office: 'quaestor', year: -124 });
    const ctx = { pid: p.id, kind: 'extortion', prov: 'asia' };
    expect(EVENTS.idom_son_charged.options[3].hint!(s, ctx)).toContain(`you repay the provincials ${fmtMoney(restitution(s))} denarii`);
    EVENTS.idom_son_charged.options[3].effect(s, ctx);
    expect(p.opinion).toBe(50 + HANDED);
    const pub = s.pending.pop()!;
    expect(pub.eventId).toBe('idom_public');
    expect(pub.ctx.why).toBe('handed');
    expect(convictOdds(s, pub.ctx)).toBe(0.5);
    const pc = s.people[s.playerId];
    const dig = pc.dignitas;
    const money = s.player.money;
    const owed = restitution(s);
    EVENTS.idom_public.options[1].effect(s, pub.ctx);
    if (p.exiled) {
      expect(s.flags[`emancipated_${p.id}`]).toBe(1);
      expect(s.player.money).toBe(money - owed);
      expect(pc.dignitas).toBe(dig + LOST_WITHOUT_YOU);
      expect(p.opinion).toBe(50 + HANDED + ABANDONED);
      convicted++;
    } else {
      expect(p.opinion).toBe(50 + HANDED + LEFT);
      expect(s.player.money).toBe(money);
      cleared++;
    }
  }
  expect(convicted).toBeGreaterThan(0);
  expect(cleared).toBeGreaterThan(0);
});

it('a pending scene is dropped when the accused dies, is emancipated or goes abroad', () => {
  const s = house(-120);
  const p = son(s, 30);
  s.pending.push({ eventId: 'idom_son_rumour', ctx: { pid: p.id, kind: 'plot' } });
  cleanPending(s);
  expect(s.pending.length).toBe(1);
  s.flags[`emancipated_${p.id}`] = 1;
  cleanPending(s);
  expect(s.pending.length).toBe(0);
  delete s.flags[`emancipated_${p.id}`];
  s.pending.push({ eventId: 'idom_council', ctx: { pid: p.id, kind: 'plot', council: 'kin' } });
  p.alive = false;
  cleanPending(s);
  expect(s.pending.length).toBe(0);
});

it('every choice states its numbers, draws no dice while it is read, and an option that can be hidden can be blocked', () => {
  // tests/textDice.test.ts's pattern, also catching the form vitest rewrites an imported call into: (0,__vite_ssr_import_1__.chance)(s, ...)
  const DICE = /(?:^|[^\w.]|__\.)(?:fx\.)?(pick|rand|chance|randInt|shuffle|weightedPick|gauss|roll)\)?\(s\b/;
  expect(DICE.test(String(EVENTS.idom_public.options[1].effect))).toBe(true); // the pattern does see a roll
  const s = house(-120);
  const p = son(s, 30);
  p.offices.push({ office: 'quaestor', year: -124 });
  const w = wife(s);
  const ctxs: Record<string, Record<string, string | number>[]> = {
    idom_son_charged: [{ pid: p.id, kind: 'extortion', prov: 'asia' }],
    idom_son_rumour: [{ pid: p.id, kind: 'plot' }],
    idom_woman_charged: [{ pid: w.id, kind: 'rites', cult: 'bacchus' }, { pid: w.id, kind: 'adultery' }],
    idom_council: [{ pid: p.id, kind: 'extortion', prov: 'asia', council: 'senate' }, { pid: w.id, kind: 'adultery', council: 'kin' }],
    idom_public: [{ pid: p.id, kind: 'plot', why: 'handed' }, { pid: w.id, kind: 'rites', cult: 'isis', why: 'pursued', council: 'senate' }],
  };
  for (const id of IDS) {
    const ev = EVENTS[id];
    expect(ev, id).toBeDefined();
    expect(ev.valid, id).toBeDefined();
    for (const f of [ev.title, ev.text]) expect(DICE.test(String(f)), id).toBe(false);
    for (const c of ctxs[id]) {
      expect(ev.title(s, c)).not.toMatch(/undefined|NaN/);
      expect(ev.text(s, c)).not.toMatch(/undefined|NaN/);
      expect(ev.options.some((o) => !o.blocked?.(s, c)), id).toBe(true);
    }
    ev.options.forEach((o, i) => {
      expect(o.hint, `${id}[${i}]`).toBeDefined();
      expect(/\d/.test(o.hint!(s, {})), `${id}[${i}] with no context`).toBe(true);
      for (const c of ctxs[id]) {
        const h = o.hint!(s, c);
        expect(/\d/.test(h) && !/undefined|NaN/.test(h), `${id}[${i}]: ${h}`).toBe(true);
        if (o.labelFn) expect(o.labelFn(s, c)).not.toMatch(/undefined|NaN/);
      }
      for (const f of [o.hint, o.labelFn, o.blocked, o.hidden]) if (f) expect(DICE.test(String(f)), `${id}[${i}]`).toBe(false);
      if (o.hidden) expect(o.blocked, `${id}[${i}]`).toBeDefined();
    });
  }
});
