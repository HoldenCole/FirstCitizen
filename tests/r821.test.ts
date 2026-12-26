// Round 821: a contest is over in half a year, and no month in it is like the last.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { begin, certamenAuto, certamenTurn, strike, strokes, turnWords } from '../src/engine/certamen';
import { certamenOf } from '../src/engine/certamenState';
import { CERTAMINA, MONTH_TURNS, TURNS_ON, type CertKey, type MonthTurn } from '../src/data/certamina';
import type { GameState } from '../src/engine/types';

const man = (seed = 1): GameState => { const s = createNewGame({ praenomen: 'Gaius', nomen: 'Rufius', background: 'nobilis', seed, scenario: 'gracchi', startAge: 35 } as never); s.player.actionsLeft = 3; s.player.money = 20_000; return s; };
const took = (s: GameState, key: CertKey): GameState => { const foe = Object.values(s.people).find((p) => p.alive && p.senator && p.familyId !== s.playerFamilyId && !p.hist)!, big = Object.values(s.people).find((p) => p.alive && p.senator && p.id !== foe.id)!; begin(s, { key, foe: foe.id, aim: key === 'ear' ? big.id : undefined, about: '', until: s.stats.monthsPlayed + CERTAMINA[key].months - 1, serves: false, score: 0 }); return s; };
const pass = (s: GameState): void => { certamenTurn(s); s.stats.monthsPlayed++; s.month = (s.month + 1) % 12; s.player.actionsLeft = 3; };

describe('contests', () => {
  it('are over in seven months at the most', () => { for (const [k, d] of Object.entries(CERTAMINA)) expect(d.months, k).toBeLessThanOrEqual(7); });
  it('bring something in most months, and never the same twice running', () => {
    let with_ = 0, all = 0; const seen = new Set<string>();
    for (const key of ['ruin', 'ear', 'fortune', 'street'] as CertKey[]) for (let seed = 1; seed <= 6; seed++) {
      const s = took(man(seed), key); let was: string | undefined;
      while (certamenOf(s)) { pass(s); const c = certamenOf(s); if (!c) break; all++; if (c.turn) { with_++; seen.add(c.turn); expect(c.turn).not.toBe(was); expect(TURNS_ON[c.b.t]).toContain(c.turn); const w = turnWords(s, c); expect(w).not.toMatch(/\{f\}|undefined/); expect(w.split(/\s+/).length, w).toBeLessThanOrEqual(20); } was = c.turn; }
    }
    expect(with_ / all).toBeGreaterThan(0.5); expect(with_ / all).toBeLessThan(0.85); expect([...seen].sort()).toEqual(Object.keys(MONTH_TURNS).sort());
  });
  it('each of them does what it says', () => {
    const at = (key: CertKey, turn: MonthTurn): GameState => { const s = took(man(2), key); certamenOf(s)!.turn = turn; return s; };
    const ear = (s: GameState) => { const b = certamenOf(s)!.b; if (b.t !== 'stair') throw new Error(); return b; };
    for (const [t, n] of [['ill', 0], ['haste', 2], ['fair', 1]] as const) { const s = at('ear', t); ear(s).plan = 1; const was = ear(s).him; pass(s); expect(ear(s).him, t).toBe(was + n); }
    const p = (t?: MonthTurn) => { const s = took(man(2), 'ear'); certamenOf(s)!.turn = t; return strokes(s).find((x) => x.id === 'climb')!.p; };
    expect(p('fair')).toBeCloseTo(Math.min(0.95, p() + 0.15), 5);
    const free = at('ear', 'friend'); free.player.actionsLeft = 0; expect(strokes(free).find((x) => x.id === 'climb')!.why).toBeFalsy(); strike(free, 'climb'); expect(free.player.actionsLeft).toBe(0); expect(strokes(free).find((x) => x.id === 'climb')!.why).toBeTruthy();
    const cost = (t?: MonthTurn) => { const s = took(man(2), 'ruin'); certamenOf(s)!.turn = t; const was = s.player.money; strike(s, 'buy', 0); return was - s.player.money; };
    expect(cost('cheap')).toBe(Math.round(cost() / 2));
    const hurt = (t: MonthTurn) => { const s = at('ruin', t), b = certamenOf(s)!.b; if (b.t !== 'props') throw new Error(); b.blow = 'crowd'; s.player.popularity = 40; pass(s); return s.player.popularity; };
    expect(hurt('ill')).toBe(40); expect(hurt('haste')).toBeLessThan(hurt('fair'));
  });
  it('can be won and lost by a man who lets his friends see to it', () => {
    for (const key of ['ruin', 'ear', 'fortune', 'street'] as CertKey[]) { let won = 0; const n = 30; for (let seed = 1; seed <= n; seed++) { const s = took(man(1 + (seed % 5)), key); s.rng = seed * 7919; while (certamenOf(s)) { s.player.actionsLeft = seed % 2 ? 3 : 1; certamenAuto(s); if (certamenOf(s)) pass(s); } won += s.player.certPast?.won ?? 0; } console.log(key, won, '/', n); expect(won, key).toBeGreaterThan(2); expect(won, key).toBeLessThan(28); }
  });
});
