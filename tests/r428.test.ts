// R428: the House by letter, for a man abroad (engine/litteraeCuriae.ts), the loosely dated days held for a senator,
// and endings told only after their starts.
import { expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { SCENARIOS } from '../src/data/scenarios';
import { EVENTS } from '../src/engine/events';
import { FOREIGN_NEWS } from '../src/data/foreignNews';
import { foreignMonthly } from '../src/engine/foreign';
import { histWarsMonthly } from '../src/engine/histwars';
import { foreignOf } from '../src/engine/foreignState';
import { CURIA, HEARINGS, curiaMonthly } from '../src/engine/curiaGentium';
import { CAUSAE, WILLS, testamentaMonthly } from '../src/engine/testamenta';
import { PATRES, patresMonthly } from '../src/engine/patresGentes';
import { DAYS, LETTERS, letterRisk, litteraeMonthly } from '../src/engine/litteraeCuriae';
import { living } from '../src/engine/arcs';
import { player } from '../src/engine/util';
import type { GameState, Person } from '../src/engine/types';

const L = LETTERS;
const scenarioFor = (year: number) => [...SCENARIOS].filter((x) => x.year <= year).sort((a, b) => b.year - a.year)[0].id;
/** A rich senator of 45 in the day's year, before its month: in his seat, or away with an army. */
function senator(year: number, scenario: string, away = false, seed = 5): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario } as never);
  s.year = year; s.month = 0; s.pending = []; s.log = []; s.world.wars = [];
  const pc = player(s);
  pc.birthYear = year - 45; pc.senator = true; pc.exiled = false; pc.alive = true; pc.dignitas = 40;
  s.player.money = 100_000; s.player.influence = 50; s.player.post = undefined; s.player.staffPost = undefined;
  s.player.inRome = !away;
  s.player.command = away ? { province: 'gallia', legions: 2, loyalty: 60, untilYear: year + 2, extorted: 0 } : undefined;
  return s;
}
/** A senator who likes the player: the friend who writes. */
function friend(s: GameState): Person {
  const ok = (x: Person) => x.alive && !x.exiled && x.gender === 'm' && x.familyId !== s.playerFamilyId && x.id !== s.princepsId && x.id !== s.playerId && !x.hist;
  const p = Object.values(s.people).find((x) => ok(x) && s.year - x.birthYear >= 30 && s.year - x.birthYear < 60) ?? Object.values(s.people).find(ok)!;
  p.senator = true; p.opinion = 90; p.birthYear = s.year - 45;
  return p;
}
/** A day of the Principate under its Caesar. */
function imperial(id: string, away: boolean): GameState {
  const h = HEARINGS.find((x) => x.id === id)!;
  const s = senator(h.year, scenarioFor(h.year), away, 7);
  const pr = s.people[s.princepsId!];
  pr.hist = h.caesar; pr.alive = true; pr.opinion = 0;
  if (h.after) s.sflags[`hwc_${h.after.war}_${h.after.chapter}`] = 'won';
  return s;
}
const runTo = (s: GameState, f: (s: GameState) => void, month: number) => { for (let m = s.month; m <= month; m++) { s.month = m; f(s); } };
const letterOf = (s: GameState) => s.pending.find((p) => p.eventId === 'lc_letter');
const choose = (s: GameState, i: number) => { const ev = letterOf(s)!; s.pending = s.pending.filter((p) => p !== ev); return EVENTS.lc_letter.options[i].effect(s, ev.ctx); };
/** Months pass until the answer comes; returns the month it came in (months after the choice) and its text. */
function await_(s: GameState, f: (s: GameState) => void): { after: number; text: string } {
  const start = s.year * 12 + s.month;
  const before = s.log.length;
  for (let i = 1; i <= 6; i++) {
    s.month++; if (s.month > 11) { s.month = 0; s.year++; }
    f(s);
    const got = s.log.slice(before).find((l) => /A letter from Rome|Your freedman writes/.test(l.text));
    if (got) return { after: s.year * 12 + s.month - start, text: got.text };
  }
  return { after: -1, text: '' };
}

it('a senator with an army gets a friend\'s letter for a nations\' day, a will and a sententia, and no line', () => {
  const cases: [GameState, (s: GameState) => void, string, string][] = [
    [imperial('cg_arabia', true), curiaMonthly, 'cg_arabia', HEARINGS.find((h) => h.id === 'cg_arabia')!.away],
    [senator(-96, 'gracchi', true), testamentaMonthly, 'tst_cyrene', CAUSAE.find((c) => c.id === 'tst_cyrene')!.away],
    [senator(-151, 'hannibal', true, 3), patresMonthly, 'pg_carthage', 'Carthage must be destroyed'],
  ];
  for (const [s, f, id, away] of cases) {
    const fr = friend(s);
    runTo(s, f, 11);
    const ev = letterOf(s);
    expect(ev, id).toBeDefined();
    expect(ev!.ctx.d, id).toBe(id);
    expect(ev!.ctx.f, id).toBe(fr.id);
    expect(s.pending.some((p) => p.eventId === id), id).toBe(false);
    expect(s.log.some((l) => l.text.includes(away)), id).toBe(false);
    expect(EVENTS.lc_letter.valid!(s, ev!.ctx), id).toBe(true);
    const text = EVENTS.lc_letter.text(s, ev!.ctx);
    expect(text, id).toContain(DAYS[id].motion(s));
    for (const para of text.split('\n\n')) expect(para.charAt(0), id).toMatch(/[A-Z"]/);
    expect(s.flags[id], id).toBe(s.year); // spent: once only
  }
  // the Arabian letter tells the Nabataeans' end, as the scene and the line do
  expect(foreignOf(cases[0][0], 'nabataeans').gone).toBe(true);
});

it('each choice does what its hint says, and the answer comes 2–4 months later naming his part', () => {
  // the Gabinian law: a letter for the motion (half), the freedman's round and the friend's speech (in full)
  for (const [i, full] of [[0, false], [2, true], [3, true]] as const) {
    const s = senator(-67, 'social', true, 11 + i);
    const fr = friend(s);
    testamentaMonthly(s);
    expect(letterOf(s)).toBeDefined();
    const pom = living(s, 'pompey') ?? living(s, 'pompey_m');
    expect(pom).toBeDefined();
    pom!.opinion = 0;
    const want = full ? WILLS.gabFor : Math.round(WILLS.gabFor / 2);
    const hint = EVENTS.lc_letter.options[i].hint!(s, letterOf(s)!.ctx);
    expect(hint).toContain(`Pompey's opinion of you +${want}`);
    expect(hint).toContain(`in ${L.from}–${L.to} months`);
    const inf = s.player.influence; const money = s.player.money; const op = fr.opinion; const g0 = s.world.grain;
    const r = choose(s, i);
    if (i === 0) { expect(s.player.influence).toBe(inf - L.writeInf); expect(hint).toMatch(/^Influence −2/); expect(r).toContain(`−${L.writeInf} Influence`); }
    if (i === 2) { expect(s.player.money).toBe(money - L.canvass); expect(hint).toContain(`−${L.canvass.toLocaleString('en-US')} denarii`); }
    if (i === 3) { expect(fr.opinion).toBe(op - L.friendCost); expect(hint).toContain(`opinion of you −${L.friendCost}`); }
    expect(pom!.opinion).toBe(0); // nothing yet: the answer is on the road
    const { after, text } = await_(s, testamentaMonthly);
    expect(after).toBeGreaterThanOrEqual(L.from);
    expect(after).toBeLessThanOrEqual(L.to);
    expect(pom!.opinion).toBe(want);
    expect(s.world.grain - g0).toBe(full ? WILLS.gabForGrain : Math.round(WILLS.gabForGrain / 2));
    // the Gabinian law is a tribune's law: the House debates it, the tribes vote it in the Forum (consultant 33, H10)
    expect(text).toMatch(i === 0 ? /the consul read your letter in the House when the fathers debated the law, and your name went round the Forum before the tribes voted; you were for it/ : i === 2 ? /went round the senators' doors in your name, morning after morning, and then round the men who carry the votes of the tribes/ : /spoke for the law in your name, in the House and at the tribune's meeting in the Forum/);
    expect(text).not.toMatch(/read in the House before the vote/);
    expect(text).toContain(`Pompey's opinion of you +${want}`);
  }
  // against the motion: the con side at half; and a sententia keeps what the house said for its echoes
  const s = senator(-151, 'hannibal', true, 3);
  friend(s);
  runTo(s, patresMonthly, 1);
  const cato = living(s, 'cato_e')!;
  cato.opinion = 0;
  const hint = EVENTS.lc_letter.options[1].hint!(s, letterOf(s)!.ctx);
  expect(hint).toContain(`Cato's opinion of you −${Math.abs(Math.round(PATRES.caStandCato / 2))}`);
  choose(s, 1);
  const { text } = await_(s, patresMonthly);
  expect(text).toMatch(/your letter to the consul was read in the House before the vote, against the motion/); // a decree of the House, not a plebiscite
  expect(text).not.toMatch(/tribes voted/);
  expect(cato.opinion).toBe(Math.round(PATRES.caStandCato / 2));
  expect(s.sflags.pgCarthage).toBe(`s|${s.playerId}`);
  // leaving it to the House changes nothing, but the news comes
  const q = senator(-96, 'gracchi', true);
  runTo(q, testamentaMonthly, 3);
  const d0 = player(q).dignitas;
  expect(EVENTS.lc_letter.options[4].hint!(q, letterOf(q)!.ctx)).toMatch(/^Nothing changes/);
  choose(q, 4);
  const left = await_(q, testamentaMonthly);
  expect(left.text).toMatch(/the House decided without you/);
  expect(player(q).dignitas).toBe(d0);
});

it('a letter against Caesar states its halved odds, the friend\'s choice needs a senator, and a cost needs the means', () => {
  const s = imperial('cg_euphrates', true);
  runTo(s, curiaMonthly, 6);
  const ctx = letterOf(s)!.ctx;
  const h = EVENTS.lc_letter.options[1].hint!(s, ctx);
  expect(h).toContain(`at a ${Math.round(letterRisk(CURIA.eupRisk) * 100)}% chance`);
  expect(letterRisk(CURIA.eupRisk)).toBeLessThan(CURIA.eupRisk);
  // a freedman's letter: nobody to speak in the House
  const f = imperial('cg_dacia', true);
  for (const p of Object.values(f.people)) if (p.familyId !== f.playerFamilyId) p.opinion = Math.min(p.opinion, 0);
  for (const p of Object.values(f.people)) if (p.familyId === f.playerFamilyId && p.id !== f.playerId) p.alive = false;
  runTo(f, curiaMonthly, 8);
  const c2 = letterOf(f)!.ctx;
  expect(['freed', 'client']).toContain(c2.w);
  expect(EVENTS.lc_letter.options[3].blocked!(f, c2)).toMatch(/no seat in the House/);
  f.player.money = 10; f.player.influence = 0;
  expect(EVENTS.lc_letter.options[2].blocked!(f, c2)).toMatch(/Needs/);
  expect(EVENTS.lc_letter.options[0].blocked!(f, c2)).toMatch(/Needs/);
});

it('one in his seat still gets the scene; a non-senator still gets the line; one letter at a time', () => {
  const seat = imperial('cg_arabia', false);
  runTo(seat, curiaMonthly, 11);
  expect(seat.pending.map((p) => p.eventId)).toContain('cg_arabia');
  expect(letterOf(seat)).toBeUndefined();
  const plain = senator(-96, 'gracchi', false);
  player(plain).senator = false;
  runTo(plain, testamentaMonthly, 11);
  expect(plain.pending).toHaveLength(0);
  expect(plain.log.filter((l) => l.text === CAUSAE.find((c) => c.id === 'tst_cyrene')!.away)).toHaveLength(1);
  // a letter already waits: the next day is held a few months, then told in its line
  const busy = imperial('cg_alans', true);
  busy.pending.push({ eventId: 'lc_letter', ctx: { d: 'cg_chatti', w: 'client' } });
  runTo(busy, curiaMonthly, 4 + L.wait - 1);
  expect(busy.log.some((l) => l.text === HEARINGS.find((h) => h.id === 'cg_alans')!.away)).toBe(false);
  busy.month++; curiaMonthly(busy);
  expect(busy.log.filter((l) => l.text === HEARINGS.find((h) => h.id === 'cg_alans')!.away)).toHaveLength(1);
});

it('the Gabinian law reaches a senator in Rome as a scene though January is crowded, and one abroad as a letter', () => {
  const s = senator(-67, 'social', false);
  s.pending = [{ eventId: 'x1', ctx: {} }, { eventId: 'x2', ctx: {} }, { eventId: 'x3', ctx: {} }];
  testamentaMonthly(s);
  expect(s.pending.some((p) => p.eventId === 'tst_gabinia')).toBe(false);
  expect(s.log.some((l) => l.text.includes('Gabinius'))).toBe(false);
  s.pending = []; s.month = 1; testamentaMonthly(s);
  expect(s.pending.map((p) => p.eventId)).toContain('tst_gabinia');
  // out of Rome in January, back in his seat in March: the scene
  const back = senator(-67, 'social', false);
  back.player.inRome = false;
  testamentaMonthly(back); back.month = 1; testamentaMonthly(back);
  back.player.inRome = true; back.month = 2; testamentaMonthly(back);
  expect(back.pending.map((p) => p.eventId)).toContain('tst_gabinia');
  // abroad: the letter in January
  const abroad = senator(-67, 'social', true);
  testamentaMonthly(abroad);
  expect(letterOf(abroad)?.ctx.d).toBe('tst_gabinia');
  // the Manilian law likewise
  const man = senator(-66, 'social', true);
  man.world.wars.push({ id: 'w_t', name: 'Mithridates and Tigranes', province: 'asia', enemyStrength: 80, startedYear: -73, progress: 20, severity: 3, hist: 'lucullus', chapter: 5 });
  testamentaMonthly(man);
  expect(letterOf(man)?.ctx.d).toBe('tst_manilia');
});

it('Nicomedes\' will is read before Mithridates\' war breaks out (G13)', () => {
  for (const seed of [1, 2, 3, 4]) {
    const s = senator(-75, 'social', false, seed);
    let willAt: number | null = null; let warAt: number | null = null; // absolute months (negative before Christ)
    for (const y of [-75, -74, -73]) {
      s.year = y;
      for (let m = 0; m < 12; m++) {
        s.month = m;
        testamentaMonthly(s); histWarsMonthly(s);
        const at = y * 12 + m;
        if (willAt === null && s.pending.some((p) => p.eventId === 'tst_bithynia')) willAt = at;
        if (warAt === null && s.log.some((l) => /WAR: The War with Mithridates/.test(l.text))) warAt = at;
        s.pending = s.pending.filter((p) => p.eventId === 'tst_bithynia');
      }
    }
    expect(willAt, String(seed)).toBe(-75 * 12 + 11);
    expect(warAt, String(seed)).not.toBeNull();
    expect(warAt!, String(seed)).toBeGreaterThan(willAt!);
  }
});

it('no Cato\'s return after a silenced Cyprus law; told when the law was told', () => {
  const news = FOREIGN_NEWS.find((n) => n.id === 'cato_cyprus')!;
  const run = (s: GameState) => { s.year = -56; s.log = []; for (let m = 0; m < 12; m++) { s.month = m; foreignMonthly(s); } return s.log.filter((l) => l.text === news.text).length; };
  const silenced = senator(-58, 'catiline', false);
  silenced.era = 'civil_war';
  runTo(silenced, testamentaMonthly, 11);
  expect(silenced.pending).toHaveLength(0);
  silenced.era = 'republic' as never;
  expect(run(silenced)).toBe(0);
  const told = senator(-58, 'catiline', false);
  player(told).senator = false;
  runTo(told, testamentaMonthly, 11);
  expect(told.log.some((l) => l.text === CAUSAE.find((c) => c.id === 'tst_cyprus')!.away)).toBe(true);
  expect(run(told)).toBe(1);
  // the Manilian law tells the pirates' war as its own start when the Gabinian law was silenced
  const m = senator(-66, 'social', false);
  m.flags.tstHush_tst_gabinia = -67;
  expect(EVENTS.tst_manilia.text(m, {})).toMatch(/^Pompey has cleared the sea of pirates/);
  m.flags.tstHush_tst_gabinia = undefined as never; delete m.flags.tstHush_tst_gabinia;
  expect(EVENTS.tst_manilia.text(m, {})).toMatch(/^The pirates are gone from the sea/);
});

it('every day of the three modules has a letter, and the letter needs a senator on a post', () => {
  for (const id of [...HEARINGS.map((h) => h.id), ...CAUSAE.map((c) => c.id), 'pg_philip', 'pg_rhodes', 'pg_athens', 'pg_carthage', 'pg_galba']) {
    expect(DAYS[id], id).toBeDefined();
    expect(DAYS[id].pro.length + DAYS[id].con.length, id).toBeGreaterThan(0);
  }
  // the Euphrates letter makes the AD 98 legate of 118 meet the day (R412's count, by letter)
  const s = imperial('cg_euphrates', false);
  s.player.inRome = false; s.player.staffPost = { governorId: 'x', province: 'syria', role: 'legate', untilYear: 120 };
  runTo(s, curiaMonthly, 11);
  expect(letterOf(s)?.ctx.d).toBe('cg_euphrates');
  // exile is not a post
  const ex = imperial('cg_probus', true);
  player(ex).exiled = true;
  runTo(ex, curiaMonthly, 11);
  expect(letterOf(ex)).toBeUndefined();
  litteraeMonthly(ex);
});

it('Hadrian gives up nothing Trajan never won: silent when the war never broke out or won no province', () => {
  const lineOf = (s: GameState) => s.log.some((l) => /beyond the Euphrates/.test(l.text));
  const base = () => { const s = imperial('cg_euphrates', false); player(s).senator = false; return s; };
  const missed = base(); missed.sflags.hw_parthia2 = 'missed';
  runTo(missed, curiaMonthly, 11);
  expect(lineOf(missed)).toBe(false);
  const lost = base(); lost.sflags.hw_parthia2 = '114'; lost.sflags.hwc_parthia2_armenia = 'lost'; lost.sflags.hwc_parthia2_ctesiphon = 'lost';
  runTo(lost, curiaMonthly, 11);
  expect(lineOf(lost)).toBe(false);
  const won = base(); won.sflags.hw_parthia2 = '114'; won.sflags.hwc_parthia2_ctesiphon = 'won';
  runTo(won, curiaMonthly, 11);
  expect(lineOf(won)).toBe(true);
});

it('R412\'s count: the imperial days a first life meets at a senator\'s age, by scene or by letter', () => {
  // a senator from 25 (the least age for the quaestorship under the Principate, Dio 52.20.1) to 58; born 16 years
  // before the start. AD 98 has Trajan's triumphs over the peoples without names (116, when this game's Trajan took
  // Ctesiphon: R434) and Hadrian's Euphrates; Arabia (106) falls at 24, before any man is a senator.
  const born = (y: number) => y - 16;
  const seated = (start: number) => HEARINGS.filter((h) => h.year - born(start) >= 25 && h.year - born(start) <= 58).map((h) => h.id);
  expect(seated(68)).toEqual(['cg_chatti', 'cg_arabia']);
  expect(seated(98)).toEqual(['cg_parthicus', 'cg_euphrates']);
  expect(seated(250)).toEqual(['cg_dacia', 'cg_probus']);
  expect(seated(303)).toEqual(['cg_goths', 'cg_sarmatians']);
  expect(seated(312)).toEqual(['cg_goths', 'cg_sarmatians']);
  // and a legate away from Rome meets each of them by letter
  for (const id of ['cg_chatti', 'cg_arabia', 'cg_parthicus', 'cg_euphrates', 'cg_dacia', 'cg_probus', 'cg_goths', 'cg_sarmatians']) {
    const s = imperial(id, true);
    runTo(s, curiaMonthly, 11);
    expect(letterOf(s)?.ctx.d, id).toBe(id);
  }
});
