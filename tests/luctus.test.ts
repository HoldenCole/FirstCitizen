import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { killPerson, marry, playerDies } from '../src/engine/family';
import { rel } from '../src/engine/religionState';
import { femaleName } from '../src/data/names';
import type { GameState, Person } from '../src/engine/types';
import { CONSOL, FANUM, FORUM, GAP, PAR_GO, REBUKE, VILLA, closeKin, luctusMonthly } from '../src/engine/luctus';

const IDS = ['luctus_annus', 'luctus_parentalia'];
const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s));

/** A man of forty, in Rome in April, married to a woman of another house. */
function house(o: { seed?: number; scenario?: string; year?: number } = {}): { s: GameState; pc: Person; w: Person } {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: o.seed ?? 338, scenario: o.scenario ?? 'social' });
  if (o.year !== undefined) s.year = o.year;
  s.pending = [];
  s.month = 3;
  s.player.inRome = true;
  delete s.player.soldier;
  s.player.money = 100_000;
  s.player.stress = 50;
  s.player.influence = 0;
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 40;
  pc.birthMonth = 0;
  pc.stats.learning = 10;
  const fam = Object.values(s.families).find((f) => !f.isPlayer)!;
  const w = makePerson(s, { familyId: fam.id, gender: 'f', birthYear: s.year - 35, nomen: femaleName(fam.nomen) });
  marry(s, pc, w, 10_000);
  luctusMonthly(s); // the module meets the house as it is
  // a death the new game began with (a father dead this year) is not these tests' business
  for (const k of ['luctusPid', 'luctusParPid']) delete s.sflags[k];
  for (const k of ['luctusDied', 'luctusParDied']) delete s.flags[k];
  return { s, pc, w };
}
const child = (s: GameState, pc: Person, w: Person, age: number, gender: 'm' | 'f' = 'm') => {
  const k = makePerson(s, { familyId: s.playerFamilyId, gender, birthYear: s.year - age, nomen: pc.nomen, fatherId: pc.id, motherId: w.id });
  pc.childrenIds.push(k.id);
  w.childrenIds.push(k.id);
  return k;
};
/** The death, and the month after it. */
function bury(s: GameState, p: Person): void {
  killPerson(s, p, '', true);
  s.pending = [];
  luctusMonthly(s);
}
/** Months pass until the year-after scene. In its window it is a 20% chance a month, so a run that misses the window
 *  puts the death back into it: the test is of what the scene does, not of the dice. */
function scene(s: GameState, pid: string, n = 600): string | undefined {
  for (let k = 0; k < n && !s.pending.length; k++) {
    s.stats.monthsPlayed++;
    luctusMonthly(s);
    if (!s.pending.length && !s.sflags.luctusPid) { s.sflags.luctusPid = pid; s.flags.luctusDied = s.stats.monthsPlayed - 2; }
  }
  return s.pending[0]?.eventId;
}

it('in the months after his wife dies the widower is asked how he will mourn; the Forum, a consolation, a shrine or the country', () => {
  const { s, w } = house();
  expect(s.sflags.luctusPid).toBeUndefined(); // alive: nothing to mourn
  bury(s, w);
  expect(closeKin(s, w)).toBe('wife');
  expect(s.sflags.luctusPid).toBe(w.id);
  expect(s.flags.luctusDied).toBe(s.stats.monthsPlayed);
  // not in the first month after the funeral
  s.stats.monthsPlayed++; luctusMonthly(s);
  expect(s.pending.length).toBe(0);
  expect(scene(s, w.id)).toBe('luctus_annus');
  const c = s.pending.shift()!.ctx;
  expect(c.rel).toBe('wife');
  const ev = EVENTS.luctus_annus;
  expect(ev.valid!(s, c)).toBe(true);
  const text = ev.text(s, c);
  expect(text).toContain('widow ten months');
  expect(text).toContain('dark toga');
  expect(text).not.toContain('Cicero'); // 91 BC: Tullia is not yet born
  expect(s.flags.luctusAt).toBe(s.stats.monthsPlayed);

  const forum = clone(s);
  const d0 = forum.people[forum.playerId].dignitas;
  ev.options[0].effect(forum, c);
  expect(forum.player.influence).toBeGreaterThan(0);
  expect(forum.player.influence).toBeLessThanOrEqual(FORUM.influence);
  expect(forum.people[forum.playerId].dignitas).toBe(d0 + FORUM.dignitas);
  expect(forum.player.stress).toBeGreaterThan(50);

  const consol = clone(s);
  ev.options[1].effect(consol, c);
  expect(consol.people[consol.playerId].stats.learning).toBe(10 + CONSOL.learning);
  expect(consol.player.stress).toBe(50 + CONSOL.stress);

  const shrine = clone(s);
  expect(ev.options[2].blocked!(shrine, c)).toBeNull();
  expect(ev.options[2].labelFn!(shrine, c)).toContain('Build her a shrine');
  const p0 = rel(shrine).pietas, sd = shrine.people[shrine.playerId].dignitas, m0 = shrine.player.money;
  ev.options[2].effect(shrine, c);
  expect(shrine.player.money).toBe(m0 - FANUM.cost);
  expect(rel(shrine).pietas).toBe(Math.min(100, p0 + FANUM.pietas));
  expect(shrine.people[shrine.playerId].dignitas).toBe(Math.max(0, sd + FANUM.dignitas));
  expect(shrine.flags.luctusFanum).toBe(FANUM.months);
  // the shrine's comfort: a little each month for a year, then it ends
  for (let k = 0; k < FANUM.months; k++) { shrine.stats.monthsPlayed++; luctusMonthly(shrine); shrine.pending = []; }
  expect(shrine.player.stress).toBe(50 - FANUM.months);
  expect(shrine.flags.luctusFanum).toBeUndefined();
  // a man without the money cannot build it
  const poor = clone(s);
  poor.player.money = 100;
  expect(ev.options[2].blocked!(poor, c)).toContain('8,000');

  const villa = clone(s);
  villa.player.influence = 20;
  const pop = villa.player.popularity;
  ev.options[3].effect(villa, c);
  expect(villa.player.stress).toBe(50 + VILLA.stress);
  expect(villa.player.popularity).toBe(Math.max(0, pop + VILLA.popularity));
  expect(villa.flags.luctusVilla).toBe(VILLA.months);
  for (let k = 0; k < VILLA.months + 2; k++) { villa.stats.monthsPlayed++; luctusMonthly(villa); villa.pending = []; }
  expect(villa.player.influence).toBe(20 + VILLA.months * VILLA.influence);
  expect(villa.flags.luctusVilla).toBeUndefined();
});

it('after Tullia the choices are Cicero\'s; a Christian hears the Church instead of building a shrine, as the age allows', () => {
  const { s, w } = house({ seed: 339, scenario: 'nero' }); // AD 68
  bury(s, w);
  expect(scene(s, w.id)).toBe('luctus_annus');
  const c = s.pending.shift()!.ctx;
  const ev = EVENTS.luctus_annus;
  expect(ev.text(s, c)).toContain('Cicero');
  expect(ev.options[0].effect(clone(s), c)).toContain('corpses of cities');
  expect(ev.options[1].effect(clone(s), c)).toContain('Astura');
  expect(ev.options[2].effect(clone(s), c)).toContain('fanum');
  // the same scene for a Christian of each age
  const words: [number, string][] = [[100, 'Thessalonians'], [300, 'Cyprian'], [390, 'Jerome']];
  for (const [year, who] of words) {
    const t = clone(s);
    t.year = year;
    rel(t).cults.push('christ');
    t.flags.churchMerit = 10;
    expect(ev.options[2].labelFn!(t, c)).toContain('Church');
    expect(ev.options[2].blocked!(t, c)).toBeNull();
    expect(ev.options[2].hint!(t, c)).toContain(`Standing in the Church +${REBUKE.merit}`);
    const out = ev.options[2].effect(t, c);
    expect(out).toContain(who);
    expect(t.flags.churchMerit).toBe(10 + REBUKE.merit);
    expect(t.player.money).toBe(s.player.money); // no shrine was bought
    expect(t.flags.luctusFanum).toBeUndefined();
  }
  // a pagan after Theodosius may not build one
  const late = clone(s);
  late.year = 395;
  expect(ev.options[2].blocked!(late, c)).toContain('Theodosius');
  expect(ev.options[0].blocked).toBeUndefined();
});

it('a child is mourned by Numa\'s rule; an infant under three is not; a second death inside two years brings no second scene', () => {
  const { s, pc, w } = house({ seed: 340 });
  const baby = child(s, pc, w, 1);
  bury(s, baby);
  expect(closeKin(s, baby)).toBeUndefined();
  expect(s.sflags.luctusPid).toBeUndefined();
  const boy = child(s, pc, w, 6);
  bury(s, boy);
  expect(closeKin(s, boy)).toBe('son');
  expect(scene(s, boy.id)).toBe('luctus_annus');
  const c = s.pending.shift()!.ctx;
  expect(c.rel).toBe('son');
  expect(EVENTS.luctus_annus.text(s, c)).toContain(', 6 months. But');
  // his daughter dies within the two years: no second scene until they are out
  const girl = child(s, pc, w, 12, 'f');
  bury(s, girl);
  expect(s.sflags.luctusPid).toBe(girl.id);
  for (let k = 0; k < GAP - 3; k++) { s.stats.monthsPlayed++; luctusMonthly(s); }
  expect(s.pending.length).toBe(0);
});

it('the first Parentalia after the death comes in February, once, for a man of the old gods in Rome', () => {
  const { s, w } = house({ seed: 341 });
  bury(s, w);
  expect(s.sflags.luctusParPid).toBe(w.id);
  // February is asked in January, before the calendar turns
  const t = clone(s);
  t.month = 0;
  luctusMonthly(t);
  expect(t.pending[0]?.eventId).toBe('luctus_parentalia');
  const c = t.pending.shift()!.ctx;
  const ev = EVENTS.luctus_parentalia;
  expect(ev.valid!(t, c)).toBe(true);
  const text = ev.text(t, c);
  expect(text).toContain('violets');
  expect(text).toContain('for the first time');
  const p0 = rel(t).pietas;
  ev.options[0].effect(t, c);
  expect(rel(t).pietas).toBe(Math.min(100, p0 + PAR_GO.pietas));
  expect(t.player.stress).toBe(50 + PAR_GO.stress);
  expect(t.sflags.luctusParPid).toBeUndefined();
  // only the first: the next January brings none
  t.stats.monthsPlayed += 12;
  luctusMonthly(t);
  expect(t.pending.find((e) => e.eventId === 'luctus_parentalia')).toBeUndefined();
  // when the year's own Parentalia scene already came this month, it carries the day, and the first one is spent
  const busy = clone(s);
  busy.month = 0;
  busy.pending = [{ eventId: 'fest_parentalia', ctx: {} }];
  luctusMonthly(busy);
  expect(busy.pending.map((e) => e.eventId)).toEqual(['fest_parentalia']);
  expect(busy.sflags.luctusParPid).toBeUndefined();
  // a Christian keeps no Parentalia; nor does anyone after Theodosius' law, nor a man away from Rome
  for (const change of [(x: GameState) => { rel(x).cults.push('christ'); }, (x: GameState) => { x.year = 393; }, (x: GameState) => { x.player.inRome = false; }]) {
    const u = clone(s);
    u.month = 0;
    change(u);
    luctusMonthly(u);
    expect(u.pending.find((e) => e.eventId === 'luctus_parentalia')).toBeUndefined();
    expect(u.sflags.luctusParPid).toBeUndefined();
  }
});

it('no year-after scene for an exile, a ward, a man abroad or under arms; the scene lapses if the dead is no longer his kin', () => {
  const quiet = (change: (s: GameState) => void) => { const { s, w } = house({ seed: 342 }); bury(s, w); change(s); return scene(s, w.id, 300); };
  expect(quiet(() => undefined)).toBe('luctus_annus');
  expect(quiet((s) => { s.people[s.playerId].exiled = true; })).toBeUndefined();
  expect(quiet((s) => { s.sflags.ward = s.playerId; })).toBeUndefined();
  expect(quiet((s) => { s.player.inRome = false; })).toBeUndefined();
  expect(quiet((s) => { s.people[s.playerId].birthYear = s.year - 15; })).toBeUndefined();
  // a wife divorced before she died is no longer mourned as a wife
  const { s, w } = house({ seed: 343 });
  bury(s, w);
  expect(scene(s, w.id)).toBe('luctus_annus');
  const c = s.pending[0].ctx;
  w.spouseId = undefined;
  expect(EVENTS.luctus_annus.valid!(s, c)).toBe(false);
});

it('at a succession the heir mourns the father who has just died, and the father\'s own griefs and comforts end with him', () => {
  const { s, pc, w } = house({ seed: 344 });
  const heir = child(s, pc, w, 22);
  s.player.heirId = heir.id;
  // the old head was still keeping a shrine for his own dead, and was away from the Forum
  s.flags.luctusFanum = 5;
  s.flags.luctusVilla = 2;
  playerDies(s, 'of a fever');
  expect(s.playerId).toBe(heir.id);
  s.pending = [];
  s.player.inRome = true;
  luctusMonthly(s);
  expect(s.sflags.luctusOf).toBe(heir.id);
  expect(s.sflags.luctusPid).toBe(pc.id);
  expect(closeKin(s, pc)).toBe('father');
  expect(s.flags.luctusFanum).toBeUndefined();
  expect(s.flags.luctusVilla).toBeUndefined();
  expect(scene(s, pc.id)).toBe('luctus_annus');
  const c = s.pending.shift()!.ctx;
  expect(c.rel).toBe('father');
  expect(EVENTS.luctus_annus.text(s, c)).toContain('a year');
});

it('when mother and father die in one year, the heir mourns the father who died last', () => {
  const { s, pc, w } = house({ seed: 345 });
  const heir = child(s, pc, w, 25);
  s.player.heirId = heir.id;
  bury(s, w);
  expect(s.sflags.luctusPid).toBe(w.id); // the old head mourns his wife
  playerDies(s, 'of grief');
  s.pending = [];
  s.player.inRome = true;
  luctusMonthly(s);
  expect(closeKin(s, w)).toBe('mother');
  expect(s.sflags.luctusPid).toBe(pc.id);
});

it('every option states its effect with numbers, hidden options can be blocked, and no text draws dice', () => {
  const DICE = /(?:^|[^\w.])(?:fx\.)?(pick|rand|chance|randInt|shuffle|weightedPick|gauss|roll)\(s\b/;
  const TOUCHES = /\.(money|dignitas|popularity|influence|stress|health|clients|standing)\(/;
  const bad: string[] = [];
  for (const id of IDS) {
    const ev = EVENTS[id];
    expect(ev?.id).toBe(id);
    expect(ev.valid).toBeDefined();
    const parts: [string, unknown][] = [['title', ev.title], ['text', ev.text]];
    ev.options.forEach((o, i) => {
      if (!o.hint) bad.push(`${id}[${i}]: no hint`);
      if (o.hidden && !o.blocked) bad.push(`${id}[${i}]: hidden but never blocked`);
      parts.push([`${i} hint`, o.hint], [`${i} labelFn`, o.labelFn], [`${i} blocked`, o.blocked], [`${i} hidden`, o.hidden]);
      if (!o.hint || !TOUCHES.test(String(o.effect))) return;
      let text: string | undefined;
      try { text = String(o.hint(createNewGame({ praenomen: 'Gaius', nomen: 'Plinius', background: 'nobilis', seed: 1, scenario: 'social' }), {})); } catch { text = undefined; }
      if (text !== undefined && !/\d/.test(text)) bad.push(`${id}[${i}]: hint without a number: ${text}`);
    });
    for (const [where, fn] of parts) if (typeof fn === 'function' && DICE.test(String(fn))) bad.push(`${id}: ${where} draws dice`);
  }
  expect(bad).toEqual([]);
});
