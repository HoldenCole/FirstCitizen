// The roads of the children (R872): choosing one, a teacher of one's own, a man to follow, work for the house, and what
// goes with the one who inherits (engine/via.ts).
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { FAULTS, JOBS, MID, TROUBLE, VIAE, WISH, type JobKey, type ViaKey } from '../src/data/viae';
import { COURSES } from '../src/data/schools';
import { childNext, schoolingCost, speechBonus } from '../src/engine/education';
import { EVENTS } from '../src/engine/events';
import { educationTick, marriageCandidates, playerDies } from '../src/engine/family';
import { createNewGame, makePerson } from '../src/engine/newgame';
import { awayFromRome } from '../src/engine/presence';
import { player, stat } from '../src/engine/util';
import { chooseRoad, dismissTutor, endJob, follow, followBar, hireTutor, jobBar, jobOdds, lessons, mastersFor, setToWork, theYoung, tutorsFor, viaMonthly, viaScene, yoursToRaise } from '../src/engine/via';
import { gain, nameOn, stepOf, viaAway, wishOf } from '../src/engine/viaState';
import type { GameState, Person } from '../src/engine/types';

const game = (scenario = 'gracchi', seed = 5): GameState => { const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', scenario, seed, startAge: 45 }); s.pending = []; s.player.money = 1_000_000; s.player.actionsLeft = 3; s.player.popularity = 40; s.player.influence = 100; player(s).dignitas = 500; return s; };
function child(s: GameState, years: number, gender: 'm' | 'f' = 'm'): Person {
  const p = makePerson(s, { familyId: s.playerFamilyId, gender, birthYear: s.year - years, birthMonth: 0, nomen: gender === 'f' ? 'Vibia' : 'Vibius', praenomen: gender === 'f' ? '' : 'Lucius', fatherId: s.playerId, faction: 'moderates' });
  player(s).childrenIds.push(p.id); p.traits = []; p.stats = { oratory: 5, martial: 5, intrigue: 5, stewardship: 5, learning: 5 }; return p;
}
const months = (s: GameState, n: number): string[] => { const out: string[] = []; for (let i = 0; i < n; i++) { s.stats.monthsPlayed++; if (++s.month > 11) { s.month = 0; s.year++; } viaMonthly(s, out); } return out; };
const roads = Object.keys(VIAE) as ViaKey[], jobs = Object.keys(JOBS) as JobKey[];

describe('the roads', () => {
  it('are whole: every road has a wish, a day with the master, work and real courses', () => {
    for (const k of roads) {
      expect(WISH[k], k).toBeTruthy(); expect(MID.some((x) => x.road === k), k).toBe(true); expect(jobs.some((j) => JOBS[j].roads.includes(k) && JOBS[j].f === VIAE[k].f), k).toBe(true);
      for (const c of VIAE[k].courses) expect(COURSES[c], c).toBeTruthy();
    }
    for (const j of jobs) expect(TROUBLE.some((x) => x.key === j), j).toBe(true);
  });

  it('to be given what he wants pleases him, and to be refused it does not; and only once', () => {
    const s = game(), p = child(s, 15), q = child(s, 15), w = wishOf(s, p), other = roads.find((k) => !VIAE[k].f && k !== wishOf(s, q))!;
    p.opinion = q.opinion = 0;
    expect(chooseRoad(s, p, w)).toContain('+10'); expect(p.opinion).toBe(10);
    expect(chooseRoad(s, q, other)).toContain('−10'); expect(q.opinion).toBe(-10);
    chooseRoad(s, q, wishOf(s, q)); expect(q.opinion).toBe(-10);
  });

  it('another road costs half of the name he has made', () => {
    const s = game(), p = child(s, 12); chooseRoad(s, p, 'forum'); gain(s, p, 30);
    expect(chooseRoad(s, p, 'castra')).toContain('−15'); expect(nameOn(p)).toBe(15);
  });

  it('decides what is taught at home and at school; a daughter goes on past grammar only on hers', () => {
    const s = game(), p = child(s, 12), d = child(s, 16, 'f');
    chooseRoad(s, p, 'castra'); const was = p.stats.martial; educationTick(s); expect(p.stats.martial).toBeGreaterThan(was);
    d.diplomas = ['letters', 'grammar']; expect(childNext(s, d)).toBeUndefined();
    chooseRoad(s, d, 'docta'); expect(childNext(s, d)).toBe('rhetoric');
  });

  it('nobody is arranged for who is not yours to arrange', () => {
    const s = game(), p = child(s, 12), baby = child(s, 3); expect(theYoung(s)).toContain(p); expect(yoursToRaise(s, baby)).toBe(false); expect(yoursToRaise(s, player(s))).toBe(false);
    p.exiled = true; expect(yoursToRaise(s, p)).toBe(false);
  });
});

describe('a teacher of his own', () => {
  it('three come, no two alike; he costs what he says, teaches, and goes when he is done', () => {
    const s = game(), p = child(s, 10), offers = tutorsFor(s, p);
    expect(new Set(offers.map((t) => t.n)).size).toBe(3); expect(new Set(offers.map((t) => t.k)).size).toBe(3);
    for (const t of offers) expect(FAULTS[t.fault as keyof typeof FAULTS]).toBeTruthy();
    const t = { ...offers[0], k: 'oratory' as const, sk: 3, fault: 'harsh' }, before = schoolingCost(s);
    hireTutor(s, p, t); expect(schoolingCost(s) - before).toBe(t.fee);
    const books: string[] = []; expect(viaMonthly(s, books).upkeep).toBe(t.fee);
    p.education = 'martial'; const was = p.stats.oratory; educationTick(s); expect(p.stats.oratory).toBeGreaterThan(was);
    p.opinion = 0; months(s, 12); expect(p.opinion).toBe(-3);
    p.birthYear = s.year - 18; expect(months(s, 1).join()).toContain('nothing left to teach'); expect(p.via!.tutor).toBeUndefined();
  });
  it('a house without money loses him, and he can be sent away', () => {
    const s = game(), p = child(s, 10); hireTutor(s, p, tutorsFor(s, p)[1]); expect(dismissTutor(p)).toBeTruthy(); expect(p.via!.tutor).toBeUndefined();
    hireTutor(s, p, tutorsFor(s, p)[0]); s.player.money = 3; expect(months(s, 1).join()).toContain('no money');
  });
});

describe('a man to follow', () => {
  it('a great man may refuse, and is not asked again for a year; whoever says yes is owed for it', () => {
    let yes = 0, no = 0;
    for (let seed = 1; seed < 30 && (!yes || !no); seed++) {
      const s = game('gracchi', seed), p = child(s, 17); chooseRoad(s, p, 'forum');
      const m = mastersFor(s, p)[0]; expect(m.id).toBeTruthy(); s.people[m.id!].opinion = 0;
      const left = s.player.actionsLeft; follow(s, p, m.id); expect(s.player.actionsLeft).toBe(left - 1);
      if (p.via!.with) { yes++; expect((s.player.bonds ?? []).some((b) => b.pid === m.id && b.kind === 'gratia')).toBe(true); if (m.foe) expect(p.via!.foe).toBe(m.foe.id); }
      else { no++; expect(mastersFor(s, p).find((x) => x.id === m.id)!.why).toMatch(/Ask again in 12/); }
    }
    expect(yes && no).toBeTruthy();
  });
  it('with a general he is really gone, and comes home the better for it', () => {
    const s = game(), p = child(s, 17); chooseRoad(s, p, 'castra'); expect(awayFromRome(s, p)).toBeUndefined();
    follow(s, p, undefined); expect(viaAway(p)).toBe('with the legions'); expect(awayFromRome(s, p)).toBe('with the legions'); expect(followBar(s, p)).toBeTruthy(); expect(jobBar(s, p, 'praedium')).toMatch(/learning/);
    const was = p.stats.martial, said = months(s, 24).join(); expect(said).toContain('comes home'); expect(p.stats.martial).toBe(was + lessons(8)); expect(awayFromRome(s, p)).toBeUndefined(); expect(stepOf(nameOn(p))).toBeGreaterThanOrEqual(0); expect(nameOn(p)).toBeGreaterThan(8);
  });
  it('his coming of age sends him, and what he learnt comes when he is back', () => {
    const s = game(), p = child(s, 16), was = stat(p, 'oratory'), hint = EVENTS.son_toga.options[0].hint!(s, { id: p.id });
    const n = Number(/oratory \+(\d)/.exec(hint)![1]); EVENTS.son_toga.options[0].effect(s, { id: p.id });
    expect(p.via!.k).toBe('forum'); expect(p.via!.with).toBeTruthy(); expect(p.stats.oratory).toBe(was);
    s.people[p.via!.with!.id!].birthYear = s.year - 40; months(s, 18); expect(p.stats.oratory).toBe(was + n);
    const q = child(s, 16); EVENTS.son_toga.options[3].effect(s, { id: q.id }); expect(q.via?.with).toBeUndefined();
  });
  it('comes home before the time if the man dies', () => {
    const s = game(), p = child(s, 17); chooseRoad(s, p, 'forum'); const m = mastersFor(s, p)[0]; follow(s, p, m.id, true); s.people[m.id!].alive = false;
    expect(months(s, 1).join()).toContain('before the time'); expect(p.via!.with).toBeUndefined();
  });
});

describe('work for the house', () => {
  it('every kind of it can go well and badly, and says so in figures', () => {
    for (const k of jobs) {
      let well = 0, badly = 0;
      for (let seed = 1; seed < 40 && (!well || !badly); seed++) {
        const s = game('gracchi', seed), p = child(s, 20, JOBS[k].f ? 'f' : 'm'), said = setToWork(s, p, k); if (k === 'praedium' && /no land/.test(said)) continue;
        expect(p.via!.job, `${k}: ${said}`).toBeTruthy();
        const t = months(s, 6).join(' '); expect(t).toMatch(/went (well|badly): .*\d/); if (/went well/.test(t)) well++; else badly++;
      }
      expect([k, well > 0, badly > 0]).toEqual([k, true, true]);
    }
  });
  it('his own road goes better, and makes his name; money put in comes back in part', () => {
    const s = game(), p = child(s, 20), plain = jobOdds(p, 'negotium'); chooseRoad(s, p, 'res'); expect(jobOdds(p, 'negotium')).toBeGreaterThan(plain);
    const m = s.player.money; setToWork(s, p, 'negotium'); expect(s.player.money).toBe(m - 4000); endJob(s, p); expect(s.player.money).toBe(m - 1200);
    setToWork(s, p, 'causae'); p.currentOffice = 'quaestor'; months(s, 1); expect(p.via!.job).toBeUndefined();
  });
});

describe('the scenes', () => {
  it('each is told once in the life of a house, and its words say what it does', () => {
    const s = game(); let n = 0;
    for (let i = 0; i < 30; i++) { child(s, 14, i % 2 ? 'f' : 'm'); s.stats.monthsPlayed += 8; const e = viaScene(s); if (!e) continue; expect(e.eventId).toBe('via_votum'); n++; expect(EVENTS.via_votum.text(s, e.ctx).length).toBeGreaterThan(100); }
    expect(n).toBeGreaterThan(3); const told = s.sflags.viaSeen.split(' '); expect(new Set(told).size).toBe(told.length);
    s.stats.monthsPlayed += 3; expect(viaScene(s)).toBeUndefined();
  });
  it('every day with a master and every failure can be answered every way', () => {
    for (const [id, keys] of [['via_magister', MID.map((x) => [x.key, x.road, '']) ], ['via_labor', TROUBLE.map((x) => [x.key, JOBS[x.key].roads[0], x.key])]] as [string, string[][]][]) for (const [k, r, job] of keys) for (let i = 0; i < 3; i++) for (const church of [false, true]) {
      const s = game(church ? 'constantine' : 'gracchi', i + 3), p = child(s, 20, VIAE[r as ViaKey].f || (job && JOBS[job as JobKey].f) ? 'f' : 'm'); if (church) p.creed = 'christ';
      p.via = { k: r, n: 30, ...(job ? { job: { k: job, at: 0, next: 9 } } : {}) };
      const c = { pid: p.id, k }, o = EVENTS[id].options[i], text = `${EVENTS[id].title(s, c)} ${EVENTS[id].text(s, c)} ${o.labelFn ? o.labelFn(s, c) : o.label} ${o.hint?.(s, c)}`; expect(text).not.toMatch(/undefined|NaN|\$\{/);
      const out = o.effect(s, c); expect(out).not.toMatch(/undefined|NaN/);
      if (/gives? it up|leaves the staff|comes home|closed|stops|does not open/.test(o.hint?.(s, c) ?? '')) expect(p.via.job).toBeUndefined();
    }
  });
});

describe('the house is his', () => {
  it('he brings his name, the man who taught him and the man who minded', () => {
    const s = game(), p = child(s, 25), base = speechBonus(s); chooseRoad(s, p, 'forum'); gain(s, p, 80);
    const [m, foe] = Object.values(s.people).filter((x) => x.alive && x.senator && x.familyId !== s.playerFamilyId); m.opinion = foe.opinion = 0;
    p.via!.ties = [m.id]; p.via!.foe = foe.id; s.player.heirId = p.id; s.player.diplomas = [];
    playerDies(s, 'of a fever');
    expect(s.playerId).toBe(p.id); expect(s.sflags.via).toBe('forum'); s.player.diplomas = []; expect(speechBonus(s)).toBeCloseTo(0.05); expect(base).toBeLessThan(1);
    expect((s.player.bonds ?? []).some((b) => b.pid === m.id && b.kind === 'amicitia')).toBe(true); expect(m.opinion).toBeGreaterThan(foe.opinion);
  });
  it('a name of his own helps a match', () => {
    const s = game(), p = child(s, 22), a = marriageCandidates(s, p.id); if (!a.length) return;
    chooseRoad(s, p, 'forum'); gain(s, p, 60); const b = marriageCandidates(s, p.id).find((x) => x.person.id === a[0].person.id)!; expect(b.acceptChance).toBeGreaterThanOrEqual(a[0].acceptChance); expect(b.why).toContain('own name');
  });
});
