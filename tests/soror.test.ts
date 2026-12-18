import { it, expect } from 'vitest';
import '../src/engine/game';
import '../src/engine/soror';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS, optionLabel, resolveEvent } from '../src/engine/events';
import { dowryOf } from '../src/engine/rivalDeals';
import { killPerson, marry } from '../src/engine/family';
import { femaleName } from '../src/data/names';
import { age, fmtMoney } from '../src/engine/util';
import { FAMA_UNTIL, KEEP_CHILD, KEEP_HER, KEEP_KIDS_YEARLY, KEEP_SHORT, LATE_MAX, WAIT_YEARS, adoptableSon, defendOdds, headsHouse, hushCost, keepCost, lateHusband, mediateOdds, sisters, sororMonthly } from '../src/engine/soror';
import type { Family, GameState, Person } from '../src/engine/types';

/** A grown head of a citizen house in 91 BC, his father dead, with one sister of the given age (any others are put away). */
function house(sisterAge = 16, seed = 71, background: 'nobilis' | 'heir' = 'nobilis') {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Octavius', background, seed, scenario: 'social' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 30;
  pc.dignitas = 50;
  s.pending = []; s.player.money = 100_000; s.player.inRome = true; s.player.influence = 10; s.player.popularity = 40;
  const mother = s.people[pc.motherId!];
  for (const id of mother.childrenIds) { const p = s.people[id]; if (p && p.id !== pc.id && p.gender === 'f') p.alive = false; }
  const w = makePerson(s, { familyId: s.playerFamilyId, gender: 'f', birthYear: s.year - sisterAge, birthMonth: 0, nomen: femaleName(pc.nomen), cognomen: 'Minor', motherId: mother.id, opinion: 60 });
  mother.childrenIds.push(w.id);
  return { s, pc, w };
}

const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
const freeMen = (s: GameState, f: Family) => Object.values(s.people).filter((p) => p.alive && p.gender === 'm' && p.familyId === f.id && !p.spouseId && !p.betrothedTo && !p.exiled && !p.hist);

/** Run the monthly hook, the gap between scenes waived, until the scene comes. */
function drive(s: GameState, id: string) {
  for (let i = 0; i < 4000 && !s.pending.some((e) => e.eventId === id); i++) { s.pending = []; delete s.flags.sororAt; sororMonthly(s); }
  return s.pending.find((e) => e.eventId === id);
}
/** Run the hook for n months and list the scenes it queued. */
function run(s: GameState, n: number): string[] {
  const seen: string[] = [];
  for (let i = 0; i < n; i++) { s.pending = []; delete s.flags.sororAt; sororMonthly(s); seen.push(...s.pending.map((e) => e.eventId)); }
  return seen;
}

/** A house that hates yours, working against you, with a young man free to marry. */
function setRival(s: GameState): Family {
  const f = Object.values(s.families).find((x) => !x.isPlayer && x.id !== s.sflags.nemesis && freeMen(s, x).some((p) => age(s, p) >= 18 && age(s, p) <= 45))!;
  f.relation = -30;
  s.rivals = [{ famId: f.id, plan: 'coalition', progress: 20, since: 0, memory: [], tags: [] }];
  return f;
}
/** An unmarried consular of fifty-two in a friendly house. */
function makeConsular(s: GameState, not: string[]): Person {
  const f = Object.values(s.families).find((x) => !x.isPlayer && x.id !== s.sflags.nemesis && !not.includes(x.id) && x.relation > -10)!;
  const g = makePerson(s, { familyId: f.id, gender: 'm', birthYear: s.year - 52, nomen: f.nomen, cognomen: f.cognomen });
  g.offices.push({ office: 'consul', year: s.year - 9 });
  g.senator = true; g.dignitas = 900;
  return g;
}
/** Marry her into another house (not the feud) to a man who does not head it; then set his house's feeling for yours. */
function wed(s: GameState, w: Person, relation: number) {
  const ok = (x: Family, p: Person) => age(s, p) >= 22 && age(s, p) <= 50 && p.id !== x.headId;
  const f = Object.values(s.families).find((x) => !x.isPlayer && x.id !== s.sflags.nemesis && freeMen(s, x).some((p) => ok(x, p)))!;
  const h = freeMen(s, f).find((p) => ok(f, p))!;
  marry(s, w, h, 0);
  s.player.money = 100_000;
  f.relation = relation;
  return { f, h };
}

/** Every option of the queued scene renders: a label, a hint with a number in it, and no "undefined" or "NaN". */
function readable(s: GameState, ev: { eventId: string; ctx: Record<string, string | number> }) {
  const def = EVENTS[ev.eventId];
  const all = [def.title(s, ev.ctx), def.text(s, ev.ctx)];
  for (const o of def.options) {
    if (o.hidden?.(s, ev.ctx)) continue;
    const h = o.hint!(s, ev.ctx);
    expect(h, `${ev.eventId}: ${o.label}`).toMatch(/\d/);
    all.push(optionLabel(s, o, ev.ctx), h);
  }
  for (const t of all) expect(t).not.toMatch(/undefined|NaN/);
}

it('the head of the house is sent suitors for his sister: a rich house, a rival house, a consular, and the man she loves', () => {
  const { s, w } = house(16);
  const rf = setRival(s);
  const cons = makeConsular(s, [rf.id]);
  expect(headsHouse(s)).toBe(true);
  expect(sisters(s).map((p) => p.id)).toEqual([w.id]);
  const ev = drive(s, 'soror_sponsalia')!;
  expect(ev?.ctx.sid).toBe(w.id);
  const rich = s.people[String(ev.ctx.rich)]; const rival = s.people[String(ev.ctx.rival)]; const love = s.people[String(ev.ctx.love)];
  expect(rival.familyId).toBe(rf.id);
  expect(ev.ctx.cons).toBe(cons.id);
  expect(new Set([rich.familyId, rival.familyId, cons.familyId, love.familyId]).size).toBe(4); // one man to a house
  readable(s, ev);
  expect(EVENTS.soror_sponsalia.options[0].hint!(s, ev.ctx)).toContain(`Dowry −${fmtMoney(dowryOf(s))} denarii`);

  // the rival house: a peace, and its plans against you dropped
  const t = clone(s);
  const tw = t.people[w.id];
  resolveEvent(t, 1);
  expect(tw.spouseId).toBe(rival.id);
  expect(t.families[rf.id].relation).toBe(-30 + 30 + 15);
  expect(t.rivals?.some((r) => r.famId === rf.id)).toBe(false);
  expect(tw.opinion).toBe(50);

  // the consular: dignitas, and an unhappy bride
  const u = clone(s);
  resolveEvent(u, 2);
  expect(u.people[w.id].spouseId).toBe(cons.id);
  expect(u.people[u.playerId].dignitas).toBe(53);
  expect(u.people[w.id].opinion).toBe(45);

  // for love: a happy sister, and Rome thinks you soft
  const v = clone(s);
  resolveEvent(v, 3);
  expect(v.people[w.id].spouseId).toBe(love.id);
  expect(v.people[w.id].opinion).toBe(85);
  expect(v.people[v.playerId].dignitas).toBe(49);

  // not yet: every house that asked is slighted, and the go-betweens come back when the two years are out
  const x = clone(s);
  const rels = [rich, rival, cons].map((p) => x.families[p.familyId].relation);
  expect(optionLabel(x, EVENTS.soror_sponsalia.options[4], ev.ctx)).toBe('Not yet: she stays at home a while.');
  expect(EVENTS.soror_sponsalia.options[4].hint!(x, ev.ctx)).toContain(`the houses may send again in ${WAIT_YEARS} years`);
  expect(resolveEvent(x, 4)).toContain('come back in two years');
  expect(x.people[w.id].spouseId).toBeUndefined();
  expect(x.people[w.id].opinion).toBe(65);
  expect([rich, rival, cons].map((p) => x.families[p.familyId].relation)).toEqual(rels.map((r) => r - 3));
  expect(run(x, 2000)).not.toContain('soror_sponsalia'); // the months stand still: the two years are not out
  x.stats.monthsPlayed += WAIT_YEARS * 12;
  expect(drive(x, 'soror_sponsalia')?.ctx.sid).toBe(w.id);
  // kept at home until it is too late, "not yet" is a refusal for good, and says so
  const y = clone(s);
  y.people[w.id].birthYear = y.year - (LATE_MAX - 1);
  expect(optionLabel(y, EVENTS.soror_sponsalia.options[4], ev.ctx)).toBe('Refuse them all: she stays at home, and will not marry.');
  expect(EVENTS.soror_sponsalia.options[4].hint!(y, ev.ctx)).toContain('No match, now or later');
  expect(resolveEvent(y, 4)).toContain('no house sends to ask for her again');
  y.stats.monthsPlayed += 120;
  expect(run(y, 2000)).not.toContain('soror_sponsalia');

  // the rich house: she goes into its family, the dowry is paid from the estate, and she is still your sister
  const money = s.player.money; const dowry = dowryOf(s); const rel = s.families[rich.familyId].relation;
  resolveEvent(s, 0);
  expect(w.spouseId).toBe(rich.id);
  expect(rich.spouseId).toBe(w.id);
  expect(w.familyId).toBe(rich.familyId);
  expect(s.player.money).toBe(money - dowry);
  expect(s.families[rich.familyId].relation).toBe(Math.min(100, rel + 30));
  expect(s.families[rich.familyId].alliance).toBe(true);
  expect(s.player.influence).toBe(13);
  expect(w.opinion).toBe(55);
  expect(sisters(s).map((p) => p.id)).toContain(w.id);
});

it('no match while your father lives, and no scenes for a boy, an exile or a crowded month', () => {
  const heir = house(16, 71, 'heir');
  expect(headsHouse(heir.s)).toBe(false);
  expect(run(heir.s, 1500)).not.toContain('soror_sponsalia');

  const boy = house(16);
  boy.pc.birthYear = boy.s.year - 16;
  expect(run(boy.s, 1500)).toEqual([]);

  const exile = house(16);
  exile.pc.exiled = true;
  expect(run(exile.s, 1500)).toEqual([]);

  const busy = house(16);
  for (let i = 0; i < 1500; i++) { busy.s.pending = [{ eventId: 'contio_called', ctx: {} }]; delete busy.s.flags.sororAt; sororMonthly(busy.s); }
  expect(busy.s.pending.map((e) => e.eventId)).toEqual(['contio_called']);
});

it('when her husband turns against you she offers to go between you; or you can call her home and make his house your enemy', () => {
  const { s, pc, w } = house(24);
  const { f, h } = wed(s, w, -30);
  h.opinion = -20;
  const kid = makePerson(s, { familyId: f.id, gender: 'm', birthYear: s.year - 3, nomen: f.nomen, fatherId: h.id, motherId: w.id });
  h.childrenIds.push(kid.id); w.childrenIds.push(kid.id);
  const ev = drive(s, 'soror_internuntia')!;
  expect(ev?.ctx).toEqual({ sid: w.id, hid: h.id });
  readable(s, ev);
  const p = mediateOdds(w, h);
  expect(p).toBeCloseTo(0.4 + 40 / 300);
  expect(EVENTS.soror_internuntia.options[0].hint!(s, ev.ctx)).toContain(`${Math.round(p * 100)}%`);

  // she carries the words: he is reconciled, or he is not
  const outcomes = new Set<string>();
  for (let r = 0; r < 60; r++) {
    const t = clone(s); t.rng = r * 7919 + 13;
    resolveEvent(t, 0);
    const dh = t.people[h.id].opinion - h.opinion; const dw = t.people[w.id].opinion - w.opinion; const df = t.families[f.id].relation - f.relation;
    expect([[20, 10, 15], [-5, 5, 0]]).toContainEqual([dh, dw, df]);
    outcomes.add(String(dh));
  }
  expect(outcomes.size).toBe(2);

  // refused
  const u = clone(s);
  resolveEvent(u, 1);
  expect(u.people[w.id].opinion).toBe(w.opinion - 10);

  // with your father alive, only he can call her home
  const v = clone(s);
  const father = makePerson(v, { familyId: v.playerFamilyId, gender: 'm', birthYear: v.year - 60, nomen: 'Octavius' });
  v.people[v.playerId].fatherId = father.id;
  expect(EVENTS.soror_internuntia.options[2].blocked!(v, ev.ctx)).toMatch(/father/);

  // she leaves him: home to your house, the children stay with their father, his house hates yours and remembers why
  const hint = EVENTS.soror_internuntia.options[2].hint!(s, ev.ctx);
  expect(hint).toContain('break faith'); // the head of his house was sworn to you at the wedding
  const rel = f.relation; const dig = pc.dignitas; const op = w.opinion;
  expect(EVENTS.soror_internuntia.options[2].blocked!(s, ev.ctx)).toBeNull();
  resolveEvent(s, 2);
  expect(w.familyId).toBe(s.playerFamilyId);
  expect(w.spouseId).toBeUndefined();
  expect(h.spouseId).toBeUndefined();
  expect(kid.familyId).toBe(f.id);
  expect(f.relation).toBe(rel - 35 - 15);
  expect(f.alliance).toBe(false);
  expect(s.flags[`alliance_${f.id}`]).toBeUndefined();
  expect(s.sflags[`grudge_${f.id}`]).toMatch(/insult:.*took your sister/);
  expect(pc.dignitas).toBe(dig - 4);
  expect(w.opinion).toBe(op - 15);
  expect(s.player.bonds?.every((b) => b.broken !== undefined || !b.why.includes(w.nomen))).toBe(true);
  // Constantine's law
  const late = clone(s); late.year = 340;
  expect(EVENTS.soror_internuntia.options[2].blocked!(late, ev.ctx)).toMatch(/Constantine/);
});

it('a prosecutor or a poet drags her name through the Forum: answer him in court, buy silence, or disown her', () => {
  const { s, pc, w } = house(25);
  const { h } = wed(s, w, 10);
  h.opinion = 30;
  const ev = drive(s, 'soror_fama')!;
  expect(ev?.ctx.sid).toBe(w.id);
  expect(['prosecutor', 'poet']).toContain(ev.ctx.kind);
  readable(s, ev);
  expect(EVENTS.soror_fama.options[0].hint!(s, ev.ctx)).toContain(`${Math.round(defendOdds(s) * 100)}%`);

  const outcomes = new Set<number>();
  for (let r = 0; r < 60; r++) {
    const t = clone(s); t.rng = r * 7919 + 5;
    resolveEvent(t, 0);
    const dd = t.people[t.playerId].dignitas - pc.dignitas; const dw = t.people[w.id].opinion - w.opinion;
    expect([[3, 20], [-3, 10]]).toContainEqual([dd, dw]);
    outcomes.add(dd);
  }
  expect(outcomes.size).toBe(2);

  const u = clone(s);
  const cost = hushCost(u);
  expect(EVENTS.soror_fama.options[1].hint!(u, ev.ctx)).toContain(fmtMoney(cost));
  resolveEvent(u, 1);
  expect(u.player.money).toBe(100_000 - cost);
  expect(u.people[w.id].opinion).toBe(w.opinion + 5);

  resolveEvent(s, 2);
  expect(w.opinion).toBe(30);
  expect(pc.dignitas).toBe(51);
  expect(s.player.popularity).toBe(37);

  // once in her life; and not in the late empire
  expect(run(s, 1500)).not.toContain('soror_fama');
  const later = house(25, 72);
  wed(later.s, later.w, 10);
  later.s.year = FAMA_UNTIL + 10;
  expect(run(later.s, 2500)).not.toContain('soror_fama');
});

it('when she is widowed you can bring her home with her children, at a yearly cost, and adopt her son if you have none', () => {
  const { s, pc, w } = house(32);
  const { f, h } = wed(s, w, 10);
  const son = makePerson(s, { familyId: f.id, gender: 'm', birthYear: s.year - 15, birthMonth: 0, nomen: f.nomen, cognomen: f.cognomen, fatherId: h.id, motherId: w.id });
  const girl = makePerson(s, { familyId: f.id, gender: 'f', birthYear: s.year - 10, birthMonth: 0, nomen: femaleName(f.nomen), fatherId: h.id, motherId: w.id });
  for (const k of [son, girl]) { h.childrenIds.push(k.id); w.childrenIds.push(k.id); }
  expect(run(clone(s), 300)).not.toContain('soror_vidua');
  killPerson(s, h);
  s.pending = [];
  expect(w.spouseId).toBeUndefined();
  expect(lateHusband(s, w)?.id).toBe(h.id);
  expect(adoptableSon(s, w)?.id).toBe(son.id);
  expect(keepCost(s, w)).toBe(KEEP_HER + 2 * KEEP_CHILD);
  // an old widowhood is not news
  const old = clone(s); old.people[h.id].deathYear = s.year - 5;
  expect(run(old, 1500)).not.toContain('soror_vidua');

  const ev = drive(s, 'soror_vidua')!;
  expect(ev?.ctx).toEqual({ sid: w.id, hid: h.id });
  readable(s, ev);

  // home, with the children; the keep falls due each year on the month she came, and stops when she marries again
  const t = clone(s);
  const keep = keepCost(t, t.people[w.id]);
  resolveEvent(t, 0);
  const tw = t.people[w.id];
  expect(t.player.money).toBe(100_000 - keep);
  expect(tw.familyId).toBe(t.playerFamilyId);
  expect(t.people[son.id].familyId).toBe(f.id); // in law the children stay of their father's house
  expect(tw.opinion).toBe(w.opinion + 25);
  expect(t.people[son.id].opinion).toBe(son.opinion + 15);
  t.stats.monthsPlayed += 6; t.pending = []; sororMonthly(t);
  expect(t.player.money).toBe(100_000 - keep);
  t.stats.monthsPlayed += 6; t.pending = []; sororMonthly(t);
  expect(t.player.money).toBe(100_000 - 2 * keep);
  expect(t.people[girl.id].opinion).toBe(girl.opinion + 15 + KEEP_KIDS_YEARLY);
  // a year the house cannot find the whole keep: it pays what it has, never into debt, and she goes short
  const sh = clone(t); sh.player.money = 100;
  sh.stats.monthsPlayed += 12; sh.pending = []; sororMonthly(sh);
  expect(sh.player.money).toBe(0);
  expect(sh.people[w.id].opinion).toBe(t.people[w.id].opinion - KEEP_SHORT);
  expect(sh.people[girl.id].opinion).toBe(t.people[girl.id].opinion);
  const g2 = Object.values(t.people).find((p) => p.alive && p.gender === 'm' && !p.spouseId && !p.hist && age(t, p) >= 30 && age(t, p) <= 50 && !t.families[p.familyId].isPlayer)!;
  marry(t, tw, g2, 0);
  t.stats.monthsPlayed += 12; t.pending = []; sororMonthly(t);
  expect(t.flags[`sorKeep_${w.id}`]).toBeUndefined();
  expect(t.sflags.sororKept).toBeUndefined();

  // home, and her son adopted as your heir
  const u = clone(s);
  const relF = u.families[f.id].relation;
  resolveEvent(u, 1);
  const us = u.people[son.id];
  expect(us.familyId).toBe(u.playerFamilyId);
  expect(us.nomen).toBe('Octavius');
  expect(u.player.heirId).toBe(son.id);
  expect(u.people[u.playerId].childrenIds).toContain(son.id);
  expect(us.opinion).toBe(70);
  expect(u.families[f.id].relation).toBe(relF + 15);

  // left with his house
  const v = clone(s);
  resolveEvent(v, 2);
  expect(v.people[w.id].opinion).toBe(w.opinion - 10);
  expect(v.families[f.id].relation).toBe(f.relation + 5);
  expect(v.people[w.id].familyId).toBe(f.id);

  // a man with a son of his own is not offered hers
  const x = clone(s);
  const mine = makePerson(x, { familyId: x.playerFamilyId, gender: 'm', birthYear: x.year - 2, nomen: 'Octavius', fatherId: pc.id });
  x.people[x.playerId].childrenIds.push(mine.id);
  expect(EVENTS.soror_vidua.options[1].hidden!(x, ev.ctx)).toBe(true);
  expect(EVENTS.soror_vidua.options[1].blocked!(x, ev.ctx)).toMatch(/son of your own/);
});

it('the sister\'s scenes follow the house rules: hints on every option, hidden options blockable, no dice in the text', () => {
  const ids = Object.keys(EVENTS).filter((k) => k.startsWith('soror_'));
  expect(ids.sort()).toEqual(['soror_fama', 'soror_internuntia', 'soror_sponsalia', 'soror_vidua']);
  const DICE = /(?:^|[^\w.])(?:fx\.)?(pick|rand|chance|randInt|shuffle|weightedPick|gauss|roll)\(s\b/;
  for (const id of ids) {
    const ev = EVENTS[id];
    expect(ev.id).toBe(id);
    expect(ev.valid).toBeDefined();
    const fns: unknown[] = [ev.title, ev.text];
    for (const o of ev.options) {
      expect(o.hint, `${id}: ${o.label}`).toBeDefined();
      if (o.hidden) expect(o.blocked, `${id}: ${o.label}`).toBeDefined();
      fns.push(o.hint, o.labelFn, o.blocked, o.hidden);
    }
    for (const fn of fns) if (typeof fn === 'function') expect(DICE.test(String(fn)), `${id}: ${String(fn).slice(0, 60)}`).toBe(false);
    // at least one option is never blocked
    expect(ev.options.some((o) => !o.blocked)).toBe(true);
  }
});
