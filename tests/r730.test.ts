// R730: the court, the Senate and the Rostra are three different games. In each a man who thinks does clearly better than one
// who does anything, no single trick wins, and what comes of it is still the number the game always used.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { bell, close, foregone, openCourt, playable, REACH, settleCourt, share, sitDown, stale, standing, unbell } from '../src/engine/oratio';
import { BREAKS, held, hisBlow, laid, lookAt, OPEN_FOR, plead, proofsOf, refused, strokes, sumOf, TURNS } from '../src/engine/causa';
import { benchName } from '../src/engine/oratioNames';
import { BREAKS_WORD, DEED, DEED_FOR, didDo, GOES_BY, HELP, PROOF, willDo, youDid } from '../src/data/causaWords';
import { scheduleTrial, trialChance } from '../src/engine/courts';
import { courtKind } from '../src/engine/bench';
import { player } from '../src/engine/util';
import { ownDice } from '../src/sim/oratioBots';
import { anyPlea, goodPlea, onlyPlea, PLEA_TRICKS, pleadOut, type Pleader } from '../src/sim/causaBots';
import type { GameState, Person, Proof, ProofAct } from '../src/engine/types';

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
function court(scenario: string, seed: number, o: { gifts?: number; role?: 'defendant' | 'prosecutor'; charge?: string; p?: number; ready?: number } = {}): GameState {
  const s = man(scenario, seed, o.gifts), foe = other(s), mine = o.role !== 'prosecutor';
  scheduleTrial(s, { charge: o.charge ?? 'vis', prosecutorId: mine ? foe.id : s.playerId, defendantId: mine ? s.playerId : foe.id, playerRole: mine ? 'defendant' : 'prosecutor', strength: 0.5 } as Parameters<typeof scheduleTrial>[1]);
  const t = s.player.trial!; t.prepared = o.ready ?? 1; for (let i = 0; i < 9; i++) t.edge = (t.edge ?? 0) + (o.p ?? 0.5) - trialChance(s, 'self');
  s.pending = [{ eventId: 'trial_day', ctx: {} }];
  return s;
}
const N = 80;
const argue = (s: GameState, who: Pleader, seed: number, seen?: (a: ProofAct) => void) => { const d = ownDice(seed); while (!s.oratio!.over) { const m = who(s, d)!; seen?.(m); if (!m || !plead(s, m)) throw new Error(`cannot ${JSON.stringify(m)}`); } };
const chances = (who: Pleader, gifts = 9): number => { let a = 0; for (let i = 0; i < N; i++) { const s = court('gracchi', i, { gifts }); openCourt(s); argue(s, who, i); a += standing(s.oratio!); } return a / N; };

describe('the court: thinking tells', () => {
  it('beats doing anything, for a poor speaker and a great one, and no one is sure of it', () => {
    for (const gifts of [5, 9, 13]) { const good = chances(goodPlea, gifts), any = chances(anyPlea, gifts); expect(good - any, String(gifts)).toBeGreaterThan(0.18); expect(good).toBeLessThan(0.93); expect(good).toBeGreaterThan(0.55); }
  });
  it('is worth more than any one trick', () => { const good = chances(goodPlea); for (const k of PLEA_TRICKS) expect(good - chances(onlyPlea(k)), k).toBeGreaterThan(0.1); });
  it('asks for different things in different turns', () => {
    const used = new Map<string, number>(), his = new Map<string, number>(); let all = 0;
    for (let i = 0; i < N; i++) { const s = court('gracchi', i); openCourt(s); argue(s, goodPlea, i, (a) => { used.set(a.do, (used.get(a.do) ?? 0) + 1); his.set(s.oratio!.it!.do, 1); all++; }); }
    expect(used.size).toBeGreaterThanOrEqual(4); expect(Math.max(...used.values()) / all).toBeLessThan(0.6); for (const k of ['lay', 'answer', 'question']) expect(his.has(k), k).toBe(true);
  });
});

describe('the court: the numbers behind it', () => {
  it('begins at the chance the courts work out, and cannot be carried past its reach', () => {
    for (const p of [0.1, 0.35, 0.5, 0.8]) {
      const s = court('gracchi', 3, { p }); openCourt(s); expect(standing(s.oratio!)).toBeCloseTo(p, 1);
      for (let i = 0; i < 12; i++) { const q = court('gracchi', i, { p, gifts: 15, ready: 3 }); openCourt(q); const was = share(q.oratio!); argue(q, goodPlea, i); expect(Math.abs(share(q.oratio!) - was)).toBeLessThan(REACH.court + 0.05); }
    }
    for (const p of [0.05, 0.3, 0.5, 0.95]) expect(bell(unbell(p))).toBeCloseTo(p, 2);
  });
  it('gives the verdict by the chance the benches show, and counts votes that agree with it', () => {
    let won = 0, sum = 0; const n = 160;
    for (let i = 0; i < n; i++) { const s = court('gracchi', i); openCourt(s); argue(s, i % 2 ? anyPlea : goodPlea, i); sum += standing(s.oratio!); const e = close(s)!; if (e.won) won++; expect(e.won).toBe(e.yours * 2 > e.all); expect(s.player.trial).toBeUndefined(); expect(s.oratio).toBeUndefined(); expect(s.pending.some((p) => /^trial_/.test(p.eventId))).toBe(false); }
    expect(Math.abs(won / n - sum / n)).toBeLessThan(0.1);
  });
  it('shows the odds it keeps, for a proof and for questions', () => {
    let hit = 0, told = 0, n = 0, ask = 0, asked = 0, m = 0;
    for (let i = 0; i < 260; i++) { const s = court('gracchi', i), o = openCourt(s)!, c = o.mine!.findIndex((x) => x.k === 'plea'); told += lookAt(s, o, { do: 'lay', c }).p; plead(s, { do: 'lay', c }); n++; if (o.said!.ok) hit++; const on = laid(o.his!)[0]; if (on === undefined || refused(s, o, { do: 'question', on })) continue; asked += lookAt(s, o, { do: 'question', on }).p; plead(s, { do: 'question', on }); m++; if (o.said!.ok) ask++; }
    expect(Math.abs(hit / n - told / n)).toBeLessThan(0.09); expect(m).toBeGreaterThan(60); expect(Math.abs(ask / m - asked / m)).toBeLessThan(0.11);
  });
  it('settles by the old three steps, with the odds they had', () => {
    let won = 0; for (let i = 0; i < 120; i++) { const s = court('gracchi', i); const e = settleCourt(s)!; if (e.won) won++; expect(e.text).toBeTruthy(); expect(s.player.trial).toBeUndefined(); expect(s.pending.some((p) => /^trial_/.test(p.eventId))).toBe(false); }
    expect(won / 120).toBeGreaterThan(0.38); expect(won / 120).toBeLessThan(0.72);
  });
  it('is not played when it cannot well be lost', () => { expect(foregone(court('gracchi', 1, { p: 0.96 }))).toBe(true); expect(foregone(court('gracchi', 1, { p: 0.9 }))).toBe(false); });
});

describe('the court: proofs', () => {
  it('goes round: a writing breaks a witness, a witness tears, tears a writing', () => { expect(BREAKS.paper).toBe('oath'); expect(BREAKS.oath).toBe('tears'); expect(BREAKS.tears).toBe('paper'); expect(BREAKS.quiet).toBeUndefined(); });
  it('turns the tablets back when a proof is broken, and not once it is believed', () => {
    let broke = 0, sank = 0;
    for (let i = 0; i < 60; i++) {
      const s = court('gracchi', i), o = openCourt(s)!; argue(s, (g) => { const it = g.oratio!.it!, y = it.on === undefined ? undefined : g.oratio!.mine![it.on]; if (y) { expect(y.st).toBe('laid'); expect(y.firm).toBeUndefined(); expect(g.oratio!.turn - y.at!).toBeLessThanOrEqual(OPEN_FOR); } return onlyPlea('biggest')(g, () => 0); }, i, () => {});
      for (const x of [...o.mine!, ...o.his!]) { if (x.st === 'laid' && x.at! <= TURNS - OPEN_FOR) { expect(x.firm).toBe(1); sank++; } if (x.st === 'broken' && x.at) broke++; }
    }
    expect(broke).toBeGreaterThan(10); expect(sank).toBeGreaterThan(20);
  });
  it('does what he showed, and is stopped by an objection', () => {
    let stopped = 0;
    for (let i = 0; i < 60; i++) { const s = court('gracchi', i, { gifts: 13 }), o = openCourt(s)!, it = structuredClone(o.it!), blow = hisBlow(s, o); if (it.do === 'listen') continue; const n = held(o.his!).length; expect(sumOf(o, blow)).toBeLessThan(0); plead(s, { do: 'object' }); expect(o.said!.him).toEqual(it); if (o.said!.stopped) { stopped++; expect(held(o.his!).length).toBe(n); expect(o.said!.hd).toBeUndefined(); } else expect(o.his![it.c!].st).toBe('laid'); }
    expect(stopped).toBeGreaterThan(15);
  });
  it('comes from the life: what he did before the day, whom he knows, what he has', () => {
    const has = (s: GameState) => proofsOf(s, { foe: s.player.trial!.prosecutorId, benches: [], k: 'court' }).map((x) => x.k);
    const s = court('gracchi', 2, { ready: 0 }); expect(has(s)).not.toContain('witness'); s.player.trial!.prepared = 2; expect(has(s)).toEqual(expect.arrayContaining(['witness', 'accounts']));
    expect(has(s)).not.toContain('letters'); s.sflags.dirtOn = s.people[s.player.trial!.prosecutorId].familyId; expect(has(s)).toContain('letters');
    player(s).traits.push('scarred'); expect(has(s)).toContain('scars'); player(s).traits.push('honest'); expect(has(s)).not.toContain('purse');
  });
  it('pays for what it uses, and a letter is read once', () => {
    const s = court('gracchi', 6), o = openCourt(s)!, P = (k: Proof['k']): Proof => ({ k, of: k === 'letters' ? 'paper' : 'quiet', f: 4, p: 1 }); s.sflags.dirtOn = s.people[o.foe].familyId; o.mine = [P('purse'), P('calls'), P('letters')];
    const money = s.player.money, inf = s.player.influence, risk = s.player.bribeRisk; for (const c of [0, 1, 2]) expect(plead(s, { do: 'lay', c })).toBe(true);
    expect(s.player.money).toBeLessThan(money); expect(s.player.influence).toBe(inf - 10); expect(s.player.bribeRisk).toBeGreaterThan(risk); expect(s.sflags.dirtOn).toBeUndefined(); expect(plead(s, { do: 'lay', c: 0 })).toBe(false);
  });
  it('his unplayed proofs are known only where they were learnt of, and listening shows one', () => { let more = 0; for (let i = 0; i < 40; i++) { const s = court('gracchi', i), o = openCourt(s)!, n = o.his!.filter((x) => x.seen).length; plead(s, { do: 'listen' }); if (o.his!.filter((x) => x.seen && !x.st).length + (o.his!.some((x) => x.st) ? 1 : 0) > n) more++; expect(o.his!.some((x) => x.k === 'sprung' && x.seen && !x.st)).toBe(false); } expect(more).toBeGreaterThan(20); });
});

describe('the court: every age and both sides', () => {
  it('opens and closes everywhere, by the same dice each time', () => {
    const kinds = new Set<string>();
    for (const [i, sc] of ['hannibal', 'gracchi', 'catiline', 'tiberius', 'trajan', 'decius', 'constantine'].entries()) for (const role of ['defendant', 'prosecutor'] as const) for (const charge of ['repetundae', 'civil', 'vis']) {
      const s = court(sc, i, { role, charge }); kinds.add(courtKind(s)); expect(playable(s)).toBe(true);
      const o = openCourt(s)!; expect(o.benches.length).toBe(5); expect(new Set(o.benches.map((b) => b.weighs)).size).toBe(3); expect(o.of).toBeLessThanOrEqual(7); expect(o.mine!.length).toBeLessThanOrEqual(6); expect(strokes(s, o).length).toBeGreaterThan(3);
      const twin = JSON.parse(JSON.stringify(s)) as GameState; // as a save does
      const a = pleadOut(s, goodPlea, i), b = pleadOut(twin, goodPlea, i); expect(b).toEqual(a); expect(twin.rng).toBe(s.rng); expect(a!.text).toBeTruthy();
    }
    expect(kinds.size).toBeGreaterThanOrEqual(4);
  });
  it('can be left, and a day whose man is dead, or of the older rules, is dropped', () => {
    const s = court('gracchi', 8); openCourt(s); plead(s, { do: 'lay', c: 0 }); sitDown(s); expect(s.oratio!.over).toBe(1); expect(close(s)!.all).toBe(50);
    const q = court('gracchi', 8); openCourt(q); expect(stale(q)).toBe(false); q.people[q.oratio!.foe].alive = false; expect(stale(q)).toBe(true);
    const r = court('gracchi', 8); openCourt(r); delete r.oratio!.mine; expect(stale(r)).toBe(true);
  });
});

const short = (lines: string[]) => { for (const l of lines) { expect(l.split(/\s+/).length, l).toBeLessThanOrEqual(12); expect(l).not.toMatch(/[—–]/); } };
describe('few words', () => {
  it('twelve at the most on any line of the court', () => {
    const lines: string[] = [...HELP, ...Object.values(BREAKS_WORD), ...Object.values(GOES_BY), ...Object.values(DEED), ...Object.values(DEED_FOR), ...Object.values(PROOF).flatMap((x) => [x.name.defendant, x.name.prosecutor, x.short, x.fails ?? ''])];
    const all = (Object.keys(PROOF) as Proof['k'][]).flatMap((k) => (['oath', 'paper', 'tears', 'quiet'] as const).map((of): Proof => ({ k, of, f: 3, p: 1, st: 'broken', tale: 'liar' })));
    for (const x of all) for (const y of all.filter((_v, i) => i % 7 === 0)) for (const d of ['lay', 'answer', 'question', 'object', 'listen'] as const) { const a: ProofAct = { do: d }; lines.push(willDo(a, x, y)); for (const b of [true, false]) lines.push(didDo(a, b, x, y, b), didDo(a, b, x, { ...y, st: 'laid' }, false), youDid(a, b, x, y, 'defendant'), youDid(a, b, x, y, 'prosecutor')); }
    for (const sc of ['gracchi', 'trajan', 'hannibal']) { const s = court(sc, 1); for (const b of openCourt(s)!.benches) lines.push(benchName(s, b)); }
    short([...new Set(lines)]);
  });
});
