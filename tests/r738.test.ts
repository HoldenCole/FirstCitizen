// R738: the great battles of Conquest: one day by itself, from either side, with a rule of its own.
import { describe, expect, it } from 'vitest';
import { BATTLES, battleOf } from '../src/data/conquest/battles';
import * as Field from '../src/engine/acies';
import * as Wall from '../src/engine/obsidio';
import * as Sea from '../src/engine/navalia';
import * as G from '../src/engine/conquest/pugnae';
import { WARS } from '../src/data/conquest';
import { outOfYear } from '../src/data/datedThings';
import type { GameState } from '../src/engine/types';
import { planOf } from '../src/ui/fieldArt';
import { wordsOf } from '../src/ui/conquestBattlesArt';

type Side = 0 | 1;
const SIDES = BATTLES.flatMap((b) => ([0, 1] as Side[]).map((me) => [b, me] as const));
const share = (id: G.BattleId, me: Side, head: 'wise' | 'rash' | 'blind', n: number, level: 'easy' | 'even' | 'hard' = 'even', s0 = 4001): number => { let w = 0; for (let i = 0; i < n; i++) if (G.overOf(G.playGreat(G.newGreat(id, me, level, s0 + i * 7), head)) === 'won') w++; return w / n; };
const words = (t: string): number => t.trim().split(/\s+/).length;
const sentences = (t: string): string[] => t.split(/(?<=[.!?])\s+/).filter(Boolean);
const mean = (l: number[]): number => l.reduce((a, b) => a + b, 0) / l.length;

describe('the great battles as they are set out', () => {
  it('sixteen of them, in the order of years, on land, at walls and at sea', () => {
    expect(BATTLES.length).toBe(16); expect(new Set(BATTLES.map((b) => b.id)).size).toBe(16);
    expect(BATTLES.map((b) => b.year)).toEqual(BATTLES.map((b) => b.year).slice().sort((a, b) => a - b));
    for (const k of ['field', 'siege', 'sea']) expect(BATTLES.filter((b) => b.kind === k).length, k).toBeGreaterThan(1);
    expect(BATTLES.filter((b) => b.first).map((b) => b.id)).toEqual(['cannae']); // Cannae since R770: the battle that newcomers know
  });
  it('whoever won then is the one that is said to have won', () => {
    const LOST_BY_ROME = ['lilybaeum', 'cannae', 'carrhae', 'teutoburg'];
    for (const b of BATTLES) if (b.hosts.some((h) => h.look !== 'romans')) expect(b.hosts[b.winner].look === 'romans', b.id).toBe(!LOST_BY_ROME.includes(b.id));
    expect(battleOf('pharsalus')!.hosts[battleOf('pharsalus')!.winner].chief).toContain('Caesar'); expect(battleOf('milvius')!.hosts[battleOf('milvius')!.winner].chief).toContain('Constantine');
  });
  it('every battle names who tells of it', () => { for (const b of BATTLES) expect(b.from, b.id).toMatch(/^(Polybius|Livy|Plutarch|Caesar himself|Cassius Dio|Tacitus|Zosimus|Lactantius), /); });
  it('a battle that names its war belongs to one that Conquest has', () => { for (const b of BATTLES) if (b.war) expect(WARS.map((w) => w.id as string), b.id).toContain(b.war); });
  it('nothing is named out of its year', () => {
    for (const b of BATTLES) for (const t of [b.name, b.place, b.then, ...b.hosts.flatMap((h) => [h.name, h.chief, h.men, h.say, h.cost, ...h.line.flatMap((l) => [l.tag, l.long, l.who ?? ''])])]) {
      expect(outOfYear(t, b.year).map((d) => d.re.source), `${b.id}: ${t}`).toEqual([]);
      if (b.year > -100) expect(t).not.toMatch(/maniples?|triarii|hastati|velites/i); if (b.year < -31) expect(t).not.toMatch(/emperor|praetorian/i);
    }
  });
  it('every line is short and plain, and none is said twice', () => {
    const all = BATTLES.flatMap((b) => [b.then, ...b.hosts.flatMap((h) => [h.say, h.cost])]);
    for (const t of all) { for (const p of sentences(t)) expect(words(p), t).toBeLessThanOrEqual(12); expect(t).not.toMatch(/[—–]|\s-\s|!/); }
    const say = BATTLES.flatMap((b) => b.hosts.map((h) => h.say)); for (const t of say) expect(words(t), t).toBeLessThanOrEqual(12); expect(new Set(say).size).toBe(say.length);
  });
});

describe('the one thing of each', () => {
  it('both sides of every battle have a rule of their own, in the file of the great battles only', () => {
    for (const [b, me] of SIDES) { const r = `${b.id}${me}`, t = b.kind === 'field' ? Field.OWN[r] : b.kind === 'siege' ? Wall.OWN[r] : Sea.OWN[r]; expect(t, r).toBeTruthy(); }
    expect([Field.OWN, Wall.OWN, Sea.OWN].flatMap((o) => Object.keys(o)).filter((r) => SIDES.some(([b, me]) => r === `${b.id}${me}`)).length).toBe(32); // the lessons have rules of their own in the same books
  });
  it('a life and a war know nothing of them', () => {
    const s = { rng: 5 }; expect(Field.newAcies(s as GameState, { p: 0.5, style: 'romans', ground: 'plain', eye: true, voice: 8 }).rule).toBeUndefined();
    expect(Wall.newObsidio(s, { p: 0.5, side: 'out', way: 'bold' }).rule).toBeUndefined(); expect(Sea.newNavalia(s, { p: 0.5, way: 'rowers' }).rule).toBeUndefined();
  });
  it('Zama: the lanes take the elephants, and on standing men Hannibal has little of them', () => {
    const g = G.newGreat('zama', 0, 'even', 11), a = g.a!; let i = a.plan.findIndex((p) => p.act === 'beasts'); if (i < 0) i = 2;
    const own = Field.ordersFor(a, i).some((o) => o.act === 'own'); expect(own).toBe(true);
  });
  it('the Teutoburg Forest is won by coming out of it, not by breaking them', () => {
    let out = 0, broke = 0; for (let k = 0; k < 30; k++) { const g = G.playGreat(G.newGreat('teutoburg', 0, 'easy', 900 + k)); if (G.overOf(g) !== 'won') continue; if (G.out3(g.a!) >= 3) out++; else broke++; }
    expect(out).toBeGreaterThan(3); expect(out).toBeGreaterThan(broke);
  });
  it('who follows their middle at Cannae, or their light horse at Immae, does not come back', () => {
    const chase = (id: G.BattleId, me: Side, lanes: number[]): number => { let w = 0; for (let i = 0; i < 20; i++) { const g = G.newGreat(id, me, 'even', 5000 + i * 7); while (!G.overOf(g)) { const a = g.a!, go = lanes.map((j) => Field.ordersFor(a, j).find((o) => o.act === 'press')).filter((o): o is Field.Order => !!o); G.fieldTurn(g, [...go, ...Field.wiseOrders(a).filter((o) => !lanes.includes(o.lane))].slice(0, 2)); } if (G.overOf(g) === 'won') w++; } return w / 20; };
    expect(chase('cannae', 0, [2])).toBeLessThan(0.16); expect(chase('immae', 1, [0, 4])).toBeLessThan(0.16); // one day in ten since the odds are a man's (R765), and the rest of the line is ordered by the machine
  }, 600_000);
  it('Actium: nobody sails before noon', () => { const g = G.newGreat('actium', 1, 'even', 3); g.n!.foe[0].up = false; g.n!.foe[1].up = false; expect(G.canSail(g.n!)).toBe(false); g.n!.turn = G.NOON; expect(G.canSail(g.n!)).toBe(true); });
});

describe('how they come out', () => {
  const wise = new Map<string, number>();
  it('a sound general wins the side that won as a rule, and the side that lost now and then', () => {
    for (const [b, me] of SIDES) wise.set(b.id + me, share(b.id, me, 'wise', 40));
    const won = SIDES.filter(([b, me]) => b.winner === me).map(([b, me]) => wise.get(b.id + me)!), lost = SIDES.filter(([b, me]) => b.winner !== me).map(([b, me]) => wise.get(b.id + me)!);
    expect(mean(won)).toBeGreaterThan(0.65); expect(mean(won)).toBeLessThan(0.85); expect(mean(lost)).toBeGreaterThan(0.25); expect(mean(lost)).toBeLessThan(0.58); // since R765 the odds are those of a man, and the machine that weighs every order does better than they say
    for (const [b, me] of SIDES) { const p0 = wise.get(b.id + me)!, [lo, hi] = b.winner === me ? [0.5, 0.97] : [0.12, 0.7], p = p0 < lo + 0.08 || p0 > hi - 0.08 ? share(b.id, me, 'wise', 240, 'even', 9001) : p0; /* forty days tell a share to eight in the hundred: near a limit it is counted over more */ expect(p, `${b.id}${me}`).toBeGreaterThan(lo); expect(p, `${b.id}${me}`).toBeLessThan(hi); }
  }, 600_000);
  it('orders without a thought do much less', () => { const l = SIDES.map(([b, me]) => share(b.id, me, 'rash', 6)); expect(mean(l)).toBeLessThan(0.08); }, 600_000);
  it('who fights it like any other battle does worse', () => {
    for (const [id, me] of [['zama', 0], ['zama', 1], ['cannae', 1], ['carrhae', 0], ['pharsalus', 0], ['actium', 0], ['teutoburg', 0], ['alesia', 0], ['aquae', 0], ['metaurus', 1]] as [G.BattleId, Side][]) expect(share(id, me, 'blind', 60), `${id}${me}`).toBeLessThan(share(id, me, 'wise', 60) - 0.1);
  }, 600_000);
  it('easy is easier and hard is harder', () => {
    const some: [G.BattleId, Side][] = [['cannae', 1], ['pharsalus', 1], ['syracusae', 0], ['actium', 0], ['immae', 1]], at = (l: 'easy' | 'hard') => mean(some.map(([id, me]) => share(id, me, 'wise', 12, l)));
    expect(at('easy')).toBeGreaterThan(at('hard') + 0.15);
  }, 600_000);
});

describe('settling, telling and keeping', () => {
  it('what the staff give is what is rolled', () => {
    for (const [id, me] of [['zama', 0], ['cannae', 0], ['actium', 1]] as [G.BattleId, Side][]) {
      const p = G.chanceOf(G.newGreat(id, me, 'even', 1)); let w = 0; const n = 1500; expect(p).toBeCloseTo(G.oddsOf(battleOf(id)!, me, 'even'), 5);
      for (let i = 0; i < n; i++) { const g = G.newGreat(id, me, 'even', 50 + i); G.settleGreat(g); if (G.overOf(g) === 'won') w++; } expect(Math.abs(w / n - p), id).toBeLessThan(0.05);
    }
  }, 600_000);
  it('the end says what it cost beside what it was, with a medal only for him who won', () => {
    const seen = new Set<string>();
    for (const [b, me] of SIDES) for (let k = 0; k < 6; k++) {
      const g = G.newGreat(b.id, me, 'even', 300 + k); if (k % 2) G.playGreat(g); else G.settleGreat(g); const a = G.accountOf(g), r = G.recordOf(g), l = G.tellings(g);
      expect(!!r).toBe(a.won); if (a.medal) seen.add(a.medal); if (a.won) expect(a.medal === 'turned').toBe(b.winner !== me);
      expect(l.length).toBeGreaterThan(1); for (const t of l) { expect(t).not.toMatch(/undefined|NaN|[—–]/); for (const p of sentences(t)) expect(words(p), t).toBeLessThanOrEqual(12); }
      if (a.menMine && a.medal === 'turned') expect(a.menMine, b.id).toBeLessThan(b.hosts[me].lost! * 0.5);
      if (a.menMine && !a.won && b.winner === me) expect(a.menMine, b.id).toBeGreaterThan(b.hosts[me].lost!);
    }
    expect([...seen].sort()).toEqual(['better', 'turned', 'was']);
  }, 600_000);
  it('the same seed gives the same day, and a day put by goes on where it was', () => {
    for (const id of ['metaurus', 'alesia', 'mylae'] as G.BattleId[]) {
      const go = () => G.packGreat(G.playGreat(G.newGreat(id, 1, 'even', 77))); expect(go()).toBe(go());
      const g = G.newGreat(id, 1, 'even', 78), back = G.unpackGreat(G.packGreat(g))!; expect(G.packGreat(G.playGreat(back))).toBe(G.packGreat(G.playGreat(g)));
    }
    for (const t of ['', 'PUGNA1:', 'PUGNA1:{}', 'CONQ1:{"v":1}']) expect(G.unpackGreat(t)).toBeUndefined();
  });
  it('the best is the better medal, then the harder level, then the smaller cost', () => {
    const r = (medal: G.Medal, level: 'easy' | 'even' | 'hard', share: number): G.Record1 => ({ id: 'zama', me: 0, level, medal, turn: 5, share }), all = [r('was', 'hard', 0.1), r('better', 'easy', 0.3), r('better', 'even', 0.4), r('better', 'even', 0.2)];
    expect(G.bestOf(all, 'zama', 0)).toEqual(all[3]); expect(G.bestOf(all, 'zama', 1)).toBeUndefined();
  });
});

describe('the words and the pictures on the field', () => {
  it('each turn of each side has numbers beside its orders and nothing broken in its pictures', () => {
    for (const [b, me] of SIDES) for (const tall of [false, true]) {
      const g = G.newGreat(b.id, me, 'even', 21), look = { foe: b.hosts[me ? 0 : 1].look, ground: b.ground, age: b.age, year: b.year, folk: undefined, winter: false } as unknown as Parameters<typeof wordsOf>[1], p = planOf(b.kind === 'siege' ? 3 : 5, tall);
      for (let n = 0; n < 12 && !G.overOf(g); n++) {
        const w = wordsOf(g, look), lanes = b.kind === 'siege' ? [0, 1, 2] : [0, 1, 2, 3, 4]; if (n === 0) { expect(w.line, b.id).toBeTruthy(); expect(words(w.line!), w.line).toBeLessThanOrEqual(12); }
        const said = [...(w.note?.() ?? []).flat(), ...lanes.flatMap((i) => [w.verb?.('own', i), w.cost?.('own', i), w.does?.(i), w.state?.(i)])].filter((t): t is string => !!t);
        for (const t of said) { expect(t, b.id + me).not.toMatch(/undefined|NaN|[—–]/); expect(words(t), t).toBeLessThanOrEqual(12); }
        expect((w.under?.(p) ?? '') + (w.over?.(p, [] as never) ?? ''), b.id + me).not.toMatch(/undefined|NaN/);
        if (g.a) G.fieldTurn(g, Field.wiseOrders(g.a)); else if (g.b) G.wallTurn(g, Wall.wiseMoves(g.b)); else G.seaTurn(g, Sea.wiseSignals(g.n!));
        for (const t of (G.partOf(g) as { says?: string[] }).says ?? []) expect(words(t), t).toBeLessThanOrEqual(14);
      }
    }
  }, 600_000);
});
