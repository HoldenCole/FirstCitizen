// The game of words (R718): the debate, the trial and the speech played bench by bench. A man who plays it well does clearly
// better than one who does anything, no single trick wins, and the votes still come out of the numbers the game always used.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { act, aimOf, barred, bell, blow, cannotCall, cannotRise, close, look, moves, open, openContio, openCourt, openCuria, playable, REACH, settleCourt, share, sitDown, stale, standing, unbell, wayOf } from '../src/engine/oratio';
import { benchName, benchSaid } from '../src/engine/oratioNames';
import { hisDeed, meaning, MOVE, yourDeed, HELP, WAY, COST, EAR } from '../src/data/oratioWords';
import { scheduleTrial, trialChance } from '../src/engine/courts';
import { courtKind } from '../src/engine/bench';
import { inHouse } from '../src/engine/curiaDay';
import { projectedVotes } from '../src/engine/senate';
import { player } from '../src/engine/util';
import { anything, only, ownDice, playOut, thinking, TRICKS, type Speaker } from '../src/sim/oratioBots';
import type { GameState, OrKind, Person } from '../src/engine/types';

const born = new Map<string, GameState>();
/** a man of the middle sort: a fair speaker, neither famous nor a fool */
function man(scenario: string, seed: number, gifts = 9): GameState {
  const key = `${scenario}${seed % 4}`;
  if (!born.has(key)) born.set(key, createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: (seed % 4) + 1, scenario } as Parameters<typeof createNewGame>[0]));
  const s = structuredClone(born.get(key)!), pc = player(s);
  s.rng = (s.rng + seed * 104729) >>> 0; s.pending = []; s.player.inRome = true; pc.senator = true; pc.birthYear = s.year - 41;
  for (const k of ['oratory', 'learning', 'intrigue'] as const) pc.stats[k] = gifts;
  s.player.money = 60_000; s.player.influence = 30;
  return s;
}
const other = (s: GameState): Person => Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId && !p.exiled)!;
function court(scenario: string, seed: number, o: { gifts?: number; role?: 'defendant' | 'prosecutor'; charge?: string; p?: number } = {}): GameState {
  const s = man(scenario, seed, o.gifts), foe = other(s), mine = o.role !== 'prosecutor';
  scheduleTrial(s, { charge: o.charge ?? 'vis', prosecutorId: mine ? foe.id : s.playerId, defendantId: mine ? s.playerId : foe.id, playerRole: mine ? 'defendant' : 'prosecutor', strength: 0.5 } as Parameters<typeof scheduleTrial>[1]);
  const t = s.player.trial!; t.prepared = 1; for (let i = 0; i < 9; i++) t.edge = (t.edge ?? 0) + (o.p ?? 0.5) - trialChance(s, 'self');
  s.pending = [{ eventId: 'trial_day', ctx: {} }];
  return s;
}
function house(scenario: string, seed: number, gifts = 9): GameState {
  const s = man(scenario, seed, gifts);
  s.senate.motion = { id: 'm1', lawId: 'lex_agraria', title: 'Lex Agraria', proposerId: other(s).id, support: { optimates: 0.4, moderates: 0.5, populares: 0.6 }, route: 'senate' } as unknown as NonNullable<GameState['senate']['motion']>;
  return s;
}
function stand(seed: number, gifts = 9): GameState { const s = man('gracchi', seed, gifts); s.player.candidacy = { office: 'quaestor', year: s.year, effort: 5, spent: 0, endorsements: [] }; return s; }
const says = (s: GameState, who: Speaker, seed: number) => { const d = ownDice(seed); while (!s.oratio!.over) { const m = who(s, d)!; if (!m || !act(s, m.k, m.at)) throw new Error(`cannot ${JSON.stringify(m)}`); } };
const N = 60;
const chances = (who: Speaker, gifts = 9): number => { let a = 0; for (let i = 0; i < N; i++) { const s = court('gracchi', i, { gifts }); openCourt(s); says(s, who, i); a += standing(s.oratio!); } return a / N; };
const moved = (make: (i: number) => GameState, begin: (s: GameState) => unknown, who: Speaker): number => { let a = 0; for (let i = 0; i < N; i++) { const s = make(i); begin(s); const was = share(s.oratio!); says(s, who, i); a += share(s.oratio!) - was; } return a / N; };

describe('playing it well', () => {
  it('beats doing anything, in an even trial, for a poor speaker and a great one', () => {
    for (const gifts of [5, 9, 13]) { const good = chances(thinking, gifts), any = chances(anything, gifts); expect(good - any).toBeGreaterThan(0.18); expect(good).toBeLessThan(0.93); }
    const any = chances(anything); expect(any).toBeGreaterThan(0.3); expect(any).toBeLessThan(0.55);
  });
  it('is worth more than any one trick, in all three places', () => {
    const good = chances(thinking), h = moved((i) => house('gracchi', i), (s) => openCuria(s, 'for'), thinking), r = moved((i) => stand(i), openContio, thinking);
    expect(h).toBeGreaterThan(0.05); expect(r).toBeGreaterThan(0.06);
    for (const k of TRICKS) {
      expect(good - chances(only(k)), k).toBeGreaterThan(0.1);
      expect(h - moved((i) => house('gracchi', i), (s) => openCuria(s, 'for'), only(k)), k).toBeGreaterThan(0.02);
      expect(r - moved((i) => stand(i), openContio, only(k)), k).toBeGreaterThan(0.03);
    }
  });
  it('beats doing anything in the House and on the Rostra', () => {
    expect(moved((i) => house('gracchi', i), (s) => openCuria(s, 'against'), thinking) - moved((i) => house('gracchi', i), (s) => openCuria(s, 'against'), anything)).toBeGreaterThan(0.05);
    expect(moved((i) => stand(i), openContio, thinking) - moved((i) => stand(i), openContio, anything)).toBeGreaterThan(0.06);
  });
  it('asks for more than one or two kinds of move', () => {
    const used = new Map<OrKind, number>(); let all = 0;
    for (let i = 0; i < N; i++) { const s = court('gracchi', i); openCourt(s); const d = ownDice(i); while (!s.oratio!.over) { const m = thinking(s, d)!; used.set(m.k, (used.get(m.k) ?? 0) + 1); all++; act(s, m.k, m.at); } }
    expect(used.size).toBeGreaterThanOrEqual(7); expect(Math.max(...used.values()) / all).toBeLessThan(0.35);
  });
});

describe('the numbers behind it', () => {
  it('begins at the chance the courts work out, and cannot be carried past its reach', () => {
    for (const p of [0.1, 0.35, 0.5, 0.8]) {
      const s = court('gracchi', 3, { p }); openCourt(s); expect(standing(s.oratio!)).toBeCloseTo(p, 1);
      for (let i = 0; i < 12; i++) { const q = court('gracchi', i, { p, gifts: 15 }); openCourt(q); const was = share(q.oratio!); says(q, thinking, i); expect(Math.abs(share(q.oratio!) - was)).toBeLessThan(REACH.court + 0.05); }
    }
    for (const p of [0.05, 0.3, 0.5, 0.95]) expect(bell(unbell(p))).toBeCloseTo(p, 2);
  });
  it('gives the verdict by the chance the benches show, and counts votes that agree with it', () => {
    let won = 0, sum = 0; const n = 160;
    for (let i = 0; i < n; i++) { const s = court('gracchi', i); openCourt(s); says(s, anything, i); sum += standing(s.oratio!); const e = close(s)!; if (e.won) won++; expect(e.won).toBe(e.yours * 2 > e.all); expect(s.player.trial).toBeUndefined(); expect(s.oratio).toBeUndefined(); expect(s.pending.some((p) => /^trial_/.test(p.eventId))).toBe(false); }
    expect(Math.abs(won / n - sum / n)).toBeLessThan(0.1);
  });
  it('leaves the vote in the House to the House: the same count the Senate page shows', () => {
    const s = house('gracchi', 2); expect(cannotRise(s)).toBeNull(); openCuria(s, 'for'); says(s, thinking, 2); const e = close(s)!, m = s.senate.motion!;
    expect(m.playerSpoke).toBe(true); expect(m.playerStance).toBe('for'); expect([e.yours, e.all - e.yours]).toEqual(projectedVotes(s, m)); expect(inHouse(m, projectedVotes(s, m))[0]).toBeGreaterThan(0);
    expect(cannotRise(s)).toMatch(/already/); expect(openCuria(s, 'for')).toBeUndefined();
  });
  it('shows the odds it keeps', () => {
    let hit = 0, told = 0, n = 0;
    for (let i = 0; i < 260; i++) { const s = court('gracchi', i); const o = openCourt(s)!, at = o.benches.findIndex((b) => b.seen); if (at < 0) continue; told += look(s, o, 'law', at).p; act(s, 'law', at); n++; if (s.oratio!.last[0].ok) hit++; }
    expect(Math.abs(hit / n - told / n)).toBeLessThan(0.09);
  });
});

describe('his turn and yours', () => {
  it('does what it showed, to the man', () => {
    for (let i = 0; i < 30; i++) { const s = court('gracchi', i), o = openCourt(s)!; const at = 0; act(s, 'hold', at); const b = s.oratio!.last[0]; expect(b.his).toBeTruthy(); if (b.his!.at === 0) expect(b.hd![0]).toBeCloseTo(0, 6); expect(o.next).toBeTruthy(); }
  });
  it('stops him when he is answered, and is told what it would have cost', () => {
    let seen = 0;
    for (let i = 0; i < 60; i++) { const s = court('gracchi', i, { gifts: 14 }), o = openCourt(s)!; if (barred(s, o, 'answer')) continue; expect(Math.min(...blow(s, o))).toBeLessThan(0); act(s, 'answer'); const l = s.oratio!.last[0]; if (!l.ok) continue; seen++; expect(l.stopped).toBe(1); expect(l.hd!.every((x) => x === 0)).toBe(true); }
    expect(seen).toBeGreaterThan(10);
  });
  it('spends the voice, and gives none of it away for nothing', () => {
    const s = court('gracchi', 5), o = openCourt(s)!; o.voice = 1; expect(barred(s, o, 'heart')).toMatch(/voice/); expect(barred(s, o, 'law')).toBeNull(); act(s, 'hold', 1); expect(s.oratio!.voice).toBe(2);
  });
  it('wins a man only in his own way, and it is remembered', () => {
    const s = court('gracchi', 4), o = openCourt(s)!, i = o.benches.findIndex((b) => b.man), m = o.benches[i].man!, p = s.people[m.id];
    m.seen = 1; m.way = 'point'; expect(barred(s, o, 'man', i)).toMatch(/law/);
    m.way = 'price'; const owed = s.player.favours.length; act(s, 'man', i); expect(m.st).toBe('won'); expect(s.player.favours.length).toBe(owed + 1); expect(s.player.favours.at(-1)).toMatchObject({ personId: p.id, dir: 'owed' });
    const q = court('gracchi', 4), r = openCourt(q)!, n = r.benches[i].man!; q.player.favours.push({ personId: n.id, dir: 'due', year: q.year, reason: 'x' }); expect(wayOf(q, q.people[n.id])).toBe('debt'); n.way = 'debt'; n.seen = 1; act(q, 'man', i); expect(q.player.favours.some((f) => f.personId === n.id && f.dir === 'due')).toBe(false);
    n.st = 'open'; n.way = 'fear'; const was = q.people[n.id].opinion; act(q, 'man', i); expect(q.people[n.id].opinion).toBeLessThan(was);
  });
  it('pays for what it buys', () => {
    const s = court('gracchi', 6), o = openCourt(s)!; o.hand = ['purse', 'calls']; const money = s.player.money, inf = s.player.influence, risk = s.player.bribeRisk;
    act(s, 'purse', 0); act(s, 'calls', 1); expect(s.player.money).toBeLessThan(money); expect(s.player.influence).toBe(inf - 10); expect(s.player.bribeRisk).toBeGreaterThan(risk); expect(barred(s, o, 'purse')).toMatch(/already/);
  });
});

describe('every age and both sides', () => {
  it('opens and closes everywhere, by the same dice each time', () => {
    const kinds = new Set<string>();
    for (const [i, sc] of ['hannibal', 'gracchi', 'catiline', 'tiberius', 'trajan', 'decius', 'constantine'].entries()) for (const role of ['defendant', 'prosecutor'] as const) for (const charge of ['repetundae', 'civil', 'vis']) {
      const s = court(sc, i, { role, charge }); kinds.add(courtKind(s)); expect(playable(s)).toBe(true);
      const o = openCourt(s)!; expect(o.benches.length).toBe(5); expect(o.of).toBeLessThanOrEqual(7); expect(moves(o).length).toBeLessThanOrEqual(10);
      const twin = JSON.parse(JSON.stringify(s)) as GameState; // as a save does
      const a = playOut(s, thinking, i), b = playOut(twin, thinking, i); expect(b).toEqual(a); expect(twin.rng).toBe(s.rng); expect(a!.text).toBeTruthy();
    }
    expect(kinds.size).toBeGreaterThanOrEqual(4);
    for (const sc of ['hannibal', 'catiline', 'tiberius', 'trajan', 'constantine']) for (const side of ['for', 'against'] as const) { const s = house(sc, 1); if (cannotRise(s)) continue; expect(openCuria(s, side)!.benches.length).toBe(6); expect(playOut(s, anything, 3)!.all).toBeGreaterThan(50); }
  });
  it('calls the people only for a man who stands, once, while they still choose', () => {
    const s = stand(1), was = s.player.candidacy!.effort; expect(cannotCall(s)).toBeNull(); openContio(s); playOut(s, thinking, 1); expect(s.player.candidacy!.effort).toBeGreaterThanOrEqual(was - 1); expect(s.player.candidacy!.effort).toBeLessThanOrEqual(was + 3);
    expect(openContio(s)).toBeUndefined(); const e = man('trajan', 1); e.player.candidacy = { office: 'quaestor', year: e.year, effort: 0, spent: 0, endorsements: [] }; expect(openContio(e)).toBeUndefined();
  });
  it('can be left, and a day whose man is dead is dropped', () => {
    const s = court('gracchi', 8); openCourt(s); act(s, 'hold', 0); sitDown(s); expect(s.oratio!.over).toBe(1); expect(close(s)!.all).toBe(50);
    const q = court('gracchi', 8); openCourt(q); expect(stale(q)).toBe(false); q.people[q.oratio!.foe].alive = false; expect(stale(q)).toBe(true);
  });
  it('settles by the old three steps, with the odds they had', () => {
    let won = 0; for (let i = 0; i < 120; i++) { const s = court('gracchi', i); const e = settleCourt(s)!; if (e.won) won++; expect(e.text).toBeTruthy(); expect(s.player.trial).toBeUndefined(); expect(s.pending.some((p) => /^trial_/.test(p.eventId))).toBe(false); }
    expect(won / 120).toBeGreaterThan(0.38); expect(won / 120).toBeLessThan(0.72);
  });
});

describe('few words', () => {
  it('twelve at the most on any line', () => {
    const lines: string[] = [...HELP, ...Object.values(WAY), ...Object.values(COST), ...Object.values(EAR).flatMap((x) => Object.values(x)), ...Object.values(MOVE).flatMap((m) => [m.use, ...Object.values(m.name)])];
    for (const sc of ['gracchi', 'trajan', 'hannibal']) for (const s of [court(sc, 1), house(sc, 1)]) {
      const o = s.senate.motion ? openCuria(s, 'for') : openCourt(s); if (!o) continue;
      for (const b of o.benches) {
        const at = benchSaid(s, b); lines.push(benchName(s, b));
        for (const k of ['woo', 'name', 'noise', 'guard', 'storm', 'witness', 'sprung'] as const) for (const x of [true, false]) lines.push(meaning({ k, d: 0 }, o.k, at), hisDeed({ k, d: 0 }, at, x, x));
        for (const k of Object.keys(MOVE) as OrKind[]) for (const x of [true, false]) for (const w of ['debt', 'fear', 'price', 'proud'] as const) lines.push(yourDeed(k, x, o.k, at, 'P. Cornelius Scipio', false, w), yourDeed(k, x, o.k, at, 'P. Cornelius Scipio', true, w));
      }
    }
    for (const l of lines) expect(l.split(/\s+/).length, l).toBeLessThanOrEqual(12);
    for (const l of lines) expect(l).not.toMatch(/[—–]/);
  });
  it('has a mark for every move', () => { const s = court('gracchi', 1), o = openCourt(s)!; for (const m of open(s, o)) expect(m.at === undefined).toBe(['foe', 'room'].includes(aimOf(m.k))); });
});
