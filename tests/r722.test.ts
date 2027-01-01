// R722: the election that is played, from the canvass to the last part called.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { ACTIONS } from '../src/engine/actions';
import { endMonth } from '../src/engine/turn';
import { player, seatsFor } from '../src/engine/util';
import { pollYear, toPolls } from '../src/engine/romanYear';
import { electionEveMonthly } from '../src/engine/electionEve';
import { rivalCandidatesMonthly } from '../src/engine/rivalCands';
import { stageView } from '../src/engine/stage';
import { tallyOf } from '../src/engine/tally';
import { askPact, assemblyOf, callNext, canvassChance, closeDay, dayChance, dayDue, dayOf, errand, foremost, goRound, halfOf, leavePetitio, openDay, openPetitio, partsOf, petitioMonthly, runOut, settleDay, strike, stroke, turned, unitsOf } from '../src/engine/comitia';
import { petitio } from '../src/engine/comitiaState';
import { DAY, HIS, LIKES, PARTS, SAID, WAYS } from '../src/data/comitia';
import { anything, only, playDay, thinking, watching, type Voter } from '../src/sim/comitiaBots';
import type { GameState } from '../src/engine/types';

const LADDER: Record<string, string[]> = { quaestor: ['military_tribune'], aedile: ['military_tribune', 'quaestor'], praetor: ['military_tribune', 'quaestor', 'aedile'], consul: ['military_tribune', 'quaestor', 'aedile', 'praetor'] };
function standing(scenario: string, office: string, months = 0, year?: number): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Volumnius', background: 'novus', seed: 5, scenario }), pc = player(s);
  if (year) s.year = year;
  for (let i = 0; i < 30 && toPolls(s) !== months; i++) { s.month++; if (s.month > 11) { s.month = 0; s.year = s.year === -1 ? 1 : s.year + 1; } }
  pc.birthYear = s.year - (office === 'quaestor' ? 31 : 44);
  pc.offices = LADDER[office].map((o, i) => ({ office: o, year: s.year - 16 + i * 3 }));
  Object.assign(pc, { senator: office !== 'quaestor', currentOffice: undefined, dignitas: 200 });
  Object.assign(pc.stats, { oratory: 9, intrigue: 9 });
  Object.assign(s.player, { popularity: 40, soldier: undefined, inRome: true, money: 60000, influence: 30, clients: 50, actionsLeft: 3 });
  s.pending = [];
  s.player.candidacy = { office, year: pollYear(s), effort: 2, spent: 0, endorsements: [] };
  return s;
}
/** level with the last man in, on the day */
function level(s: GameState): GameState {
  openPetitio(s);
  const t = structuredClone(s); t.rng = 99; openDay(t);
  const b = dayOf(t)!.b, line = [...b.slice(1)].sort((x, y) => y - x)[seatsFor(s, s.player.candidacy!.office) - 1];
  s.player.candidacy!.omen = Math.round(line - b[0]);
  return s;
}
const dice = (n: number) => { let x = n * 7919 + 13; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; };
const wins = (base: GameState, who: Voter, N: number) => { let w = 0; for (let i = 0; i < N; i++) { const s = structuredClone(base); s.rng = i * 7919 + 17; if (playDay(s, who, dice(i))) w++; } return w / N; };
const old = (base: GameState, N: number) => { let w = 0; for (let i = 0; i < N; i++) { const s = structuredClone(base); s.rng = i * 7919 + 17; settleDay(s); if (s.electedNext[base.player.candidacy!.office].includes(s.playerId)) w++; } return w / N; };

describe('who votes', () => {
  it('has 35 tribes, 193 centuries, and eleven or twelve parts to call', () => {
    const sum = (k: keyof typeof PARTS) => PARTS[k].reduce((a, p) => a + p.n, 0);
    expect([sum('tribes'), sum('centuries'), sum('senate'), sum('court')]).toEqual([35, 193, 35, 35]);
  });
  it('is the assembly of the office and the age', () => {
    expect(assemblyOf(standing('hannibal', 'aedile'), 'aedile')).toBe('tribes');
    expect(assemblyOf(standing('gracchi', 'consul'), 'consul')).toBe('centuries');
    expect(assemblyOf(standing('tiberius', 'praetor', 0, 20), 'praetor')).toBe('senate');
    expect(assemblyOf(standing('diocletian', 'consul'), 'consul')).toBe('court');
  });
});

describe('the canvass', () => {
  it('takes the place of the old windows and actions, and gives them back when it is left', () => {
    const s = standing('gracchi', 'praetor', 1);
    const seen = (id: string) => ACTIONS.find((a) => a.id === id)!.visible!(s);
    expect(seen('canvass')).toBe(true);
    expect(openPetitio(s)).toBe(true);
    expect(seen('canvass') || seen('largitio')).toBe(false);
    for (let i = 0; i < 12; i++) { electionEveMonthly(s); rivalCandidatesMonthly(s); }
    expect(s.pending).toEqual([]);
    leavePetitio(s);
    expect(petitio(s)).toBeUndefined();
    expect(openPetitio(s)).toBe(false);
    expect(seen('canvass')).toBe(true);
  });
  it('never begins by itself: a bot has the windows', () => { const s = standing('gracchi', 'praetor', 2); endMonth(s, 'abstain'); expect(petitio(s)).toBeUndefined(); });
  it('does not let one errand, done again and again, do it all', () => {
    const run = (parts: number[]) => { const s = standing('gracchi', 'praetor', 3); openPetitio(s); s.player.candidacy!.effort = 0; const g = petitio(s)!; g.like.fill('hand'); for (const at of parts) { s.player.actionsLeft = 1; g.went = []; expect(goRound(s, 'hand', at)).toBe(true); } s.player.candidacy!.omen = 25; return s; };
    const same = run([2, 2, 2, 2, 2, 2]), round = run([1, 2, 3, 4, 7, 8]), once = run([2]);
    expect(petitio(same)!.mine[2]).toBeLessThan(3 * petitio(once)!.mine[2]);
    expect(canvassChance(round)).toBeGreaterThan(canvassChance(same));
  });
  it('shows where the rivals go, and stops them where he goes himself', () => {
    const s = standing('gracchi', 'praetor', 3); openPetitio(s);
    const g = petitio(s)!, [a, b] = g.marks;
    expect(a && b).toBeTruthy();
    expect(goRound(s, 'hand', a.at)).toBe(true);
    petitioMonthly(s);
    expect(g.his[a.id]?.[a.at] ?? 0).toBe(0);
    expect(g.his[b.id][b.at]).toBeGreaterThan(0);
  });
  it('costs an action each time, and no more than there are', () => {
    const s = standing('gracchi', 'praetor', 3); openPetitio(s);
    goRound(s, 'hand', 1); goRound(s, 'hand', 2); askPact(s, foremost(s)[0].id);
    expect(s.player.actionsLeft).toBe(0);
    expect(goRound(s, 'hand', 3)).toBe(false);
    expect(errand(s, 'hand', 3).why).toMatch(/Not enough action points/);
  });
});

describe('the day', () => {
  it.each([['hannibal', 'aedile'], ['gracchi', 'praetor'], ['catiline', 'consul'], ['tiberius', 'praetor', 20], ['diocletian', 'consul']] as [string, string, number?][])('is held and kept: %s, %s', (scenario, office, year) => {
    const s = level(standing(scenario, office, 0, year));
    expect(dayDue(s)).toBe(true);
    expect(openDay(s)).toBe(true);
    const d = dayOf(s)!, seats = seatsFor(s, office);
    callNext(s); callNext(s);
    const again = JSON.parse(JSON.stringify(s)) as GameState;
    runOut(s); runOut(again);
    expect(again.player.candidacy).toEqual(s.player.candidacy);
    expect(d.over).toBe(1);
    expect(d.in.length).toBe(Math.min(seats, d.ids.length));
    expect(new Set(d.in).size).toBe(d.in.length);
    const inn = [...d.in], won = inn.includes(s.playerId);
    turned(s, petitio(s)!);
    expect(closeDay(s)).toBe(true);
    expect([...s.electedNext[office]].sort()).toEqual(inn.sort());
    expect(s.player.candidacy).toBeUndefined();
    expect(s.pending[0].eventId).toBe(won ? 'election_won' : 'election_lost');
    expect(stageView(s, s.pending[0])?.groups ?? []).toEqual([]);
    expect(tallyOf(s, s.pending[0].eventId, s.pending[0].ctx)).toBeUndefined(); // the count is not told him twice
    const names = Object.values(s.electedNext).flat();
    expect(new Set(names).size).toBe(names.length);
  });
  it('counts no unit twice, and gives nobody more than there are', () => {
    const s = level(standing('gracchi', 'consul')); openDay(s);
    const g = petitio(s)!, d = g.day!;
    while (!d.over) { callNext(s); expect(Math.max(...d.last!.got)).toBeLessThanOrEqual(partsOf(g)[d.last!.at].n); }
    expect(Math.max(...d.n)).toBeLessThanOrEqual(unitsOf(g));
    expect(halfOf(g)).toBe(97);
  });
  it('gives him three strokes and no more, each at the odds shown', () => {
    const s = level(standing('hannibal', 'aedile')); openDay(s);
    const at = (i: number) => dayOf(s)!.order[i];
    expect(stroke(s, 'friends', at(3)).p).toBeLessThan(1);
    expect(strike(s, 'friends', at(3)) && strike(s, 'silver', at(4)) && strike(s, 'word')).toBe(true);
    expect(strike(s, 'friends', at(5))).toBe(false);
    callNext(s);
    expect(stroke(s, 'friends', at(0)).why).toBeTruthy();
  });
  it('moves no dice of the game when it only reckons the chance', () => { const s = level(standing('gracchi', 'praetor')); openDay(s); const was = JSON.stringify(s); dayChance(s); expect(JSON.stringify(s)).toBe(was); });
  it('has no thunder where there is no field, and no emperor where there is none', () => {
    const a = level(standing('tiberius', 'praetor', 0, 20)), b = level(standing('gracchi', 'praetor'));
    openDay(a); openDay(b); callNext(a); callNext(b);
    expect(strike(a, 'omen')).toBe(false);
    expect(strike(b, 'nod')).toBe(false);
  });
});

describe('the chances', () => {
  const bases = [['hannibal', 'aedile'], ['gracchi', 'praetor'], ['catiline', 'consul'], ['trajan', 'quaestor']].map(([a, b]) => level(standing(a, b)));
  const mean = (f: (b: GameState) => number) => bases.reduce((a, b) => a + f(b), 0) / bases.length;
  it('stay near the old dice, better for a man who thinks, and no one trick is the best', () => {
    const N = 50, was = mean((b) => old(b, N)), idle = mean((b) => wins(b, watching, N)), any = mean((b) => wins(b, anything, N)), good = mean((b) => wins(b, thinking, N));
    expect(Math.abs(any - was)).toBeLessThan(0.13);
    expect(idle).toBeGreaterThan(was - 0.2);
    expect(idle).toBeLessThan(was + 0.08);
    expect(good).toBeGreaterThan(idle + 0.08);
    expect(good).toBeLessThan(was + 0.28);
    for (const k of ['friends', 'silver', 'word', 'pact', 'omen'] as const) expect(mean((b) => wins(b, only(k), N)), k).toBeLessThan(good + 0.02);
  }, 60_000);
});

describe('the words', () => {
  it('are single lines of twelve words at most', () => {
    const all = [...Object.values(DAY).flatMap((d) => [...Object.values(d.name), d.use]), ...Object.values(HIS).flatMap((h) => [h.will, h.did]), ...Object.values(SAID).flat(), ...Object.values(LIKES), ...Object.values(WAYS).flatMap((w) => Object.values(w)), ...Object.values(PARTS).flat().map((p) => p.name)];
    for (const t of all) { expect(t.split(/\s+/).length, t).toBeLessThanOrEqual(12); expect(t).not.toMatch(/[—–]/); }
  });
});
