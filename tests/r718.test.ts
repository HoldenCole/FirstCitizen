// The speech to the people (R718), since R730 a crowd with a temper (engine/turba.ts). A man who plays it well does clearly better
// than one who does anything, no single trick wins, and the canvass still comes out of the numbers the game always used. The
// trial and the debate, which were the same game until R730, are in tests/r730.test.ts.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { cannotCall, canvassOf, close, openContio, REACH, share, sitDown, stale } from '../src/engine/oratio';
import { assemble, carried, COLD, heatAfter, hisCrowd, HOT, lookCrowd, riotAt, sayings, sumOf, THEMES, unheard, utter } from '../src/engine/turba';
import { foremost, openDay, rivalsNear } from '../src/engine/comitia';
import { petitio } from '../src/engine/comitiaState';
import { sampleGame } from '../src/engine/samples';
import { benchName, benchSaid } from '../src/engine/oratioNames';
import * as W from '../src/data/turbaWords';
import { SETTLE } from '../src/data/oratioWords';
import { player } from '../src/engine/util';
import { ownDice } from '../src/sim/oratioBots';
import { anyCry, CRY_TRICKS, cryOut, goodCry, onlyCry, type Crier } from '../src/sim/turbaBots';
import type { CrowdAct, CrowdWill, GameState, Theme } from '../src/engine/types';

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
const shout = (s: GameState, who: Crier, seed: number, seen?: (a: CrowdAct | 'down') => void) => { const d = ownDice(seed); while (!s.oratio!.over) { const m = who(s, d)!; seen?.(m); if (m === 'down') sitDown(s); else if (!utter(s, m)) throw new Error(`cannot ${JSON.stringify(m)}`); } };
const N = 200;
const moved = (who: Crier, gifts = 9): number => { let a = 0; for (let i = 0; i < N; i++) { const s = stand(i, gifts); openContio(s); const was = share(s.oratio!); shout(s, who, i); a += share(s.oratio!) - was; } return a / N; };

describe('playing it well', () => {
  it('is worth more than any one trick', () => { const r = moved(goodCry); expect(r).toBeGreaterThan(0.06); for (const k of CRY_TRICKS) expect(r - moved(onlyCry(k)), k).toBeGreaterThan(0.03); });
  it('beats doing anything, for a poor speaker and a great one', () => { for (const g of [5, 9, 13]) expect(moved(goodCry, g) - moved(anyCry, g), `${g}`).toBeGreaterThan(0.06); });
  it('asks for different things at different times', () => { const used = new Map<string, number>(); let all = 0; for (let i = 0; i < N; i++) { const s = stand(i); openContio(s); shout(s, goodCry, i, (a) => { const k = a === 'down' ? a : a.on ?? a.do; used.set(k, (used.get(k) ?? 0) + 1); all++; }); } expect(used.size).toBeGreaterThanOrEqual(9); expect(Math.max(...used.values()) / all).toBeLessThan(0.3); });
});

describe('the temper of the crowd', () => {
  it('a word does more to the hot than to the cold', () => {
    const s = stand(3), o = openContio(s)!, a: CrowdAct = { do: 'speak', on: o.crowd!.themes[0] }, sum = (h: number) => { o.crowd!.heat = h; return lookCrowd(s, o, a).win.reduce((x, y) => x + Math.max(0, y), 0); };
    expect(sum(70)).toBeGreaterThan(sum(20) * 1.8);
  });
  it('cold they walk off, and it is lost with every part', () => { const s = stand(3), o = openContio(s)!; o.crowd!.heat = 5; o.crowd!.will = { k: 'flutes' }; expect(utter(s, { do: 'speak', on: 'fathers' }) || utter(s, { do: 'speak', on: o.crowd!.themes[0] })).toBe(true); expect(o.crowd!.last!.left).toBe(1); expect(o.crowd!.last!.hd!.every((x) => x < 0)).toBe(true); });
  it('boiling, it turns into a riot as often as it says, and that has its price', () => {
    let riots = 0, told = 0; const n = 200;
    for (let i = 0; i < n; i++) {
      const s = stand(i), o = openContio(s)!; o.crowd!.heat = 78; o.crowd!.will = { k: 'work', at: 0 }; o.benches.forEach((b) => { b.x = Math.min(0.95, b.x + 0.1); });
      const a: CrowdAct = { do: 'story' }, l = lookCrowd(s, o, a); told += l.p * riotAt(heatAfter(s, o, a)) + (1 - l.p) * riotAt(heatAfter(s, o, a, false)); utter(s, a); if (!o.crowd!.riot) continue;
      riots++; const dig = player(s).dignitas = 50, unrest = s.world.plebUnrest = 20, e = close(s)!; expect(e.won).toBe(false); expect(player(s).dignitas).toBe(dig - 4); expect(s.world.plebUnrest).toBe(unrest + 8);
    }
    expect(riots).toBeGreaterThan(20); expect(Math.abs(riots / n - told / n)).toBeLessThan(0.1); expect(riotAt(HOT)).toBe(0); expect(riotAt(COLD)).toBe(0);
  });
  it('he who steps down while they are hot is carried home', () => { const s = stand(2), o = openContio(s)!; o.turn = 3; o.crowd!.heat = 70; const was = share(o); expect(carried(o)).toBe(true); sitDown(s); expect(share(o)).toBeGreaterThan(was); const q = stand(2), r = openContio(q)!; r.turn = 3; r.crowd!.heat = 40; const x = share(r); sitDown(q); expect(share(r)).toBeCloseTo(x, 9); });
});

describe('the numbers behind it', () => {
  it('shows the odds it keeps', () => { let hit = 0, told = 0; const n = 260; for (let i = 0; i < n; i++) { const s = stand(i), o = openContio(s)!, a: CrowdAct = { do: 'speak', on: o.crowd!.themes[0] }; told += lookCrowd(s, o, a).p; utter(s, a); if (o.crowd!.last!.ok) hit++; } expect(Math.abs(hit / n - told / n)).toBeLessThan(0.09); });
  it('cannot be carried past its reach', () => { for (let i = 0; i < 30; i++) { const s = stand(i, 15); openContio(s); const was = share(s.oratio!); shout(s, goodCry, i); expect(Math.abs(share(s.oratio!) - was)).toBeLessThan(REACH.contio + 0.08); expect(canvassOf(s.oratio!)).toBeLessThanOrEqual(3); } });
  it('each part wants a thing that can be said, or says so by its noise', () => {
    for (let i = 0; i < 30; i++) {
      const s = stand(i), o = openContio(s)!; o.crowd!.wish.forEach((t, j) => expect(THEMES[t].likes).toContain(j));
      const j = o.benches.findIndex((b, k) => b.seen && o.crowd!.themes.includes(o.crowd!.wish[k])); if (j < 0) continue;
      const on = o.crowd!.wish[j], good = lookCrowd(s, o, { do: 'speak', on }).win[j]; delete o.benches[j].seen; expect(good).toBeGreaterThan(lookCrowd(s, o, { do: 'speak', on }).win[j] * 1.4);
    }
  });
});

describe('his men and yours', () => {
  it('do what was shown, and nothing else', () => { for (let i = 0; i < 60; i++) { const s = stand(i), o = openContio(s)!, w = structuredClone(o.crowd!.will!), hit = hisCrowd(s, o); utter(s, { do: 'story' }); const b = o.crowd!.last!; expect(b.him).toEqual(w); if (w.k === 'heckle') expect(o.crowd!.heckler).toBe(w.at); if (w.k === 'work') expect(hit[w.at!]).toBeLessThan(0); } });
  it('a heckler takes his part away until he is answered, or thrown out for a price', () => {
    let quiet = 0, thrown = 0;
    for (let i = 0; i < 40; i++) {
      const s = stand(i, 12), o = openContio(s)!; expect(unheard(o, { do: 'answer' })).toMatch(/Nobody/); o.crowd!.heckler = 2; o.crowd!.will = { k: 'flutes' };
      expect(lookCrowd(s, o, { do: 'speak', on: 'land' }).win[2]).toBe(0);
      if (i % 2) { const h = o.crowd!.heat; utter(s, { do: 'throw' }); expect(o.crowd!.heckler).toBeUndefined(); expect(o.crowd!.last!.d[2]).toBeLessThan(0); expect(o.crowd!.last!.heat).toBeGreaterThan(0); if (h) thrown++; }
      else { utter(s, { do: 'answer' }); if (o.crowd!.last!.ok) { quiet++; expect(o.crowd!.heckler).toBeUndefined(); expect(o.crowd!.last!.d[2]).toBeGreaterThan(0); } else expect(o.crowd!.last!.hd![2]).toBeLessThan(0); }
    }
    expect(quiet).toBeGreaterThan(8); expect(thrown).toBe(20);
  });
  it('a man speaks of what he has: his scars, and a father who was praetor', () => { const s = stand(1); s.player.decorations = ['civica']; openContio(s); expect(s.oratio!.crowd!.themes).toContain('scars'); const q = stand(1); delete q.player.decorations; player(q).traits = player(q).traits.filter((t) => t !== 'scarred'); openContio(q); expect(q.oratio!.crowd!.themes).not.toContain('scars'); });
  it('says each thing once', () => { const s = stand(1), o = openContio(s)!, on = o.crowd!.themes[0]; utter(s, { do: 'speak', on }); expect(unheard(o, { do: 'speak', on })).toMatch(/heard/); expect(utter(s, { do: 'speak', on })).toBe(false); expect(sayings(o).some((a) => a.on === on)).toBe(false); expect(sumOf(o, o.benches.map(() => 1))).toBeCloseTo(1, 9); });
});

describe('the days it can be done', () => {
  it('calls the people only for a man who stands, once, while they still choose', () => {
    const s = stand(1), was = s.player.candidacy!.effort; expect(cannotCall(s)).toBeNull(); openContio(s); cryOut(s, goodCry, 1); expect(s.oratio).toBeUndefined(); expect(s.player.candidacy!.effort).toBeGreaterThanOrEqual(was - 1); expect(s.player.candidacy!.effort).toBeLessThanOrEqual(was + 3);
    expect(openContio(s)).toBeUndefined(); const e = man('trajan', 1); e.player.candidacy = { office: 'quaestor', year: e.year, effort: 0, spent: 0, endorsements: [] }; expect(openContio(e)).toBeUndefined();
  });
  it('twice alike, and a speech of the old kind is dropped', () => { const s = stand(5); openContio(s); const twin = JSON.parse(JSON.stringify(s)) as GameState; expect(cryOut(s, anyCry, 3)).toEqual(cryOut(twin, anyCry, 3)); const old = stand(5); openContio(old); expect(stale(old)).toBe(false); delete old.oratio!.crowd; expect(stale(old)).toBe(true); expect(typeof assemble).toBe('function'); });
});

describe('the man against you', () => {
  it('stands for the same place, and is still on the board on polling day', () => {
    let seen = 0;
    for (let i = 1; i <= 6; i++) {
      const s = sampleGame('poll', i)!; delete s.player.candidacy!.contio; delete s.player.candidacy!.rival; const o = openContio(s); if (!o) continue;
      const g = petitio(s)!; delete s.oratio; delete g.day; expect(openDay(s)).toBe(true); const d = g.day!; /* the speech comes first, and the day after it */ expect(s.player.candidacy!.face).toBe(o.foe); expect(d.ids).toContain(o.foe); expect(foremost(s).map((r) => r.id)).toContain(o.foe);
      for (const n of [3, 4, 7]) expect(rivalsNear(s, d, n)).toContain(d.ids.indexOf(o.foe)); seen++;
    }
    expect(seen).toBeGreaterThan(3);
  });
});

describe('few words', () => {
  it('twelve at the most on any line', () => {
    const s = stand(1), o = openContio(s)!, lines: string[] = [...W.HELP, W.DOWN, W.LEAVE, W.RIOT, SETTLE, ...Object.values(W.MOOD), ...W.SCALE, ...Object.values(W.SPEAK).flatMap((x) => [x.name, x.want, x.said]), ...Object.values(W.DO).flatMap((x) => [x.name, x.use])];
    for (const b of o.benches) { const at = benchSaid(s, b); lines.push(benchName(s, b)); for (const k of ['heckle', 'work', 'stir', 'flutes'] as CrowdWill['k'][]) lines.push(W.willShout({ k }, at), W.hisNoise({ k }, at)); }
    for (const k of ['story', 'hush', 'answer', 'throw'] as const) for (const x of [true, false]) lines.push(W.youSaid({ do: k }, x)); for (const on of Object.keys(THEMES) as Theme[]) lines.push(W.youSaid({ do: 'speak', on }, false));
    for (const l of lines) { expect(l.split(/\s+/).length, l).toBeLessThanOrEqual(12); expect(l).not.toMatch(/[—–]/); }
  });
});
