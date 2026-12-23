// The game of words (R718): the speech to the people (the trial and the debate are games of their own since R730, tests/r730.test.ts) played bench by bench. A man who plays it well does clearly
// better than one who does anything, no single trick wins, and the votes still come out of the numbers the game always used.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { act, aimOf, barred, blow, cannotCall, look, open, openContio, share, wayOf } from '../src/engine/oratio';
import { benchName, benchSaid } from '../src/engine/oratioNames';
import { hisDeed, meaning, MOVE, yourDeed, HELP, WAY, COST, EAR } from '../src/data/oratioWords';
import { player } from '../src/engine/util';
import { anything, only, ownDice, playOut, thinking, TRICKS, type Speaker } from '../src/sim/oratioBots';
import type { GameState, OrKind } from '../src/engine/types';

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
function stand(seed: number, gifts = 9): GameState { const s = man('gracchi', seed, gifts); s.player.candidacy = { office: 'quaestor', year: s.year, effort: 5, spent: 0, endorsements: [] }; return s; }
const says = (s: GameState, who: Speaker, seed: number) => { const d = ownDice(seed); while (!s.oratio!.over) { const m = who(s, d)!; if (!m || !act(s, m.k, m.at)) throw new Error(`cannot ${JSON.stringify(m)}`); } };
const N = 60;
const moved = (make: (i: number) => GameState, begin: (s: GameState) => unknown, who: Speaker): number => { let a = 0; for (let i = 0; i < N; i++) { const s = make(i); begin(s); const was = share(s.oratio!); says(s, who, i); a += share(s.oratio!) - was; } return a / N; };

describe('playing it well', () => {
  it('is worth more than any one trick, on the Rostra', () => {
    const r = moved((i) => stand(i), openContio, thinking);
    expect(r).toBeGreaterThan(0.06);
    for (const k of TRICKS) {
      expect(r - moved((i) => stand(i), openContio, only(k)), k).toBeGreaterThan(0.03);
    }
  });
  it('beats doing anything', () => {
    expect(moved((i) => stand(i), openContio, thinking) - moved((i) => stand(i), openContio, anything)).toBeGreaterThan(0.06);
  });
});

describe('the numbers behind it', () => {
  it('shows the odds it keeps', () => {
    let hit = 0, told = 0, n = 0;
    for (let i = 0; i < 260; i++) { const s = stand(i); const o = openContio(s)!, at = o.benches.findIndex((b) => b.seen); if (at < 0) continue; told += look(s, o, 'law', at).p; act(s, 'law', at); n++; if (s.oratio!.last[0].ok) hit++; }
    expect(Math.abs(hit / n - told / n)).toBeLessThan(0.09);
  });
});

describe('his turn and yours', () => {
  it('does what it showed, to the man', () => {
    for (let i = 0; i < 30; i++) { const s = stand(i), o = openContio(s)!; const at = 0; act(s, 'hold', at); const b = s.oratio!.last[0]; expect(b.his).toBeTruthy(); if (b.his!.at === 0) expect(b.hd![0]).toBeCloseTo(0, 6); expect(o.next).toBeTruthy(); }
  });
  it('stops him when he is answered, and is told what it would have cost', () => {
    let seen = 0;
    for (let i = 0; i < 60; i++) { const s = stand(i, 14), o = openContio(s)!; if (barred(s, o, 'answer')) continue; expect(Math.min(...blow(s, o))).toBeLessThan(0); act(s, 'answer'); const l = s.oratio!.last[0]; if (!l.ok) continue; seen++; expect(l.stopped).toBe(1); expect(l.hd!.every((x) => x === 0)).toBe(true); }
    expect(seen).toBeGreaterThan(10);
  });
  it('spends the voice, and gives none of it away for nothing', () => {
    const s = stand(5), o = openContio(s)!; o.voice = 1; expect(barred(s, o, 'heart')).toMatch(/voice/); expect(barred(s, o, 'law')).toBeNull(); act(s, 'hold', 1); expect(s.oratio!.voice).toBe(2);
  });
  it('wins a man only in his own way, and it is remembered', () => {
    const s = stand(4), o = openContio(s)!, i = o.benches.findIndex((b) => b.man), m = o.benches[i].man!, p = s.people[m.id];
    m.seen = 1; m.way = 'point'; expect(barred(s, o, 'man', i)).toMatch(/law/);
    m.way = 'price'; const owed = s.player.favours.length; act(s, 'man', i); expect(m.st).toBe('won'); expect(s.player.favours.length).toBe(owed + 1); expect(s.player.favours.at(-1)).toMatchObject({ personId: p.id, dir: 'owed' });
    const q = stand(4), r = openContio(q)!, n = r.benches[i].man!; q.player.favours.push({ personId: n.id, dir: 'due', year: q.year, reason: 'x' }); expect(wayOf(q, q.people[n.id])).toBe('debt'); n.way = 'debt'; n.seen = 1; act(q, 'man', i); expect(q.player.favours.some((f) => f.personId === n.id && f.dir === 'due')).toBe(false);
    n.st = 'open'; n.way = 'fear'; const was = q.people[n.id].opinion; act(q, 'man', i); expect(q.people[n.id].opinion).toBeLessThan(was);
  });
});

describe('every age and both sides', () => {
  it('calls the people only for a man who stands, once, while they still choose', () => {
    const s = stand(1), was = s.player.candidacy!.effort; expect(cannotCall(s)).toBeNull(); openContio(s); playOut(s, thinking, 1); expect(s.player.candidacy!.effort).toBeGreaterThanOrEqual(was - 1); expect(s.player.candidacy!.effort).toBeLessThanOrEqual(was + 3);
    expect(openContio(s)).toBeUndefined(); const e = man('trajan', 1); e.player.candidacy = { office: 'quaestor', year: e.year, effort: 0, spent: 0, endorsements: [] }; expect(openContio(e)).toBeUndefined();
  });
});

describe('few words', () => {
  it('twelve at the most on any line', () => {
    const lines: string[] = [...HELP, ...Object.values(WAY), ...Object.values(COST), ...Object.values(EAR).flatMap((x) => Object.values(x)), ...Object.values(MOVE).flatMap((m) => [m.use, ...Object.values(m.name)])];
    for (const s of [stand(1), stand(2), stand(3)]) {
      const o = openContio(s); if (!o) continue;
      for (const b of o.benches) {
        const at = benchSaid(s, b); lines.push(benchName(s, b));
        for (const k of ['woo', 'name', 'noise', 'guard', 'storm', 'witness', 'sprung'] as const) for (const x of [true, false]) lines.push(meaning({ k, d: 0 }, o.k, at), hisDeed({ k, d: 0 }, at, x, x));
        for (const k of Object.keys(MOVE) as OrKind[]) for (const x of [true, false]) for (const w of ['debt', 'fear', 'price', 'proud'] as const) lines.push(yourDeed(k, x, o.k, at, 'P. Cornelius Scipio', false, w), yourDeed(k, x, o.k, at, 'P. Cornelius Scipio', true, w));
      }
    }
    for (const l of lines) expect(l.split(/\s+/).length, l).toBeLessThanOrEqual(12);
    for (const l of lines) expect(l).not.toMatch(/[—–]/);
  });
  it('has a mark for every move', () => { const s = stand(1), o = openContio(s)!; for (const m of open(s, o)) expect(m.at === undefined).toBe(['foe', 'room'].includes(aimOf(m.k))); });
});
