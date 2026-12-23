import { describe, expect, it } from 'vitest';
import { simulate, type Persona, type SimResult } from '../src/sim/bots';
import type { Background } from '../src/engine/types';

const PERSONAS: Persona[] = ['careerist', 'demagogue', 'merchant', 'warlord', 'random'];
const BGS: Background[] = ['patrician', 'nobilis', 'novus', 'plebs'];

function summarize(rs: SimResult[]) {
  const n = rs.length;
  const avg = (f: (r: SimResult) => number | undefined) => {
    const v = rs.map(f).filter((x): x is number => x !== undefined);
    return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : NaN;
  };
  const share = (f: (r: SimResult) => boolean) => Math.round((rs.filter(f).length / n) * 100);
  return {
    n,
    maxRank: avg((r) => r.maxRank),
    pctQuaestor: share((r) => r.quaestorAge !== undefined),
    pctPraetor: share((r) => r.praetorAge !== undefined),
    pctConsul: share((r) => r.consulAge !== undefined),
    consulAge: avg((r) => r.consulAge),
    money: avg((r) => r.money),
    gens: avg((r) => r.generations),
    over: share((r) => r.gameOver),
    laws: avg((r) => r.lawsPassed),
    princeps: share((r) => r.princeps),
    civilWarEra: share((r) => r.era === 'principate'),
    triumphs: avg((r) => r.triumphs),
    stability: avg((r) => r.stability),
    elecWin: avg((r) => r.electionsWon),
    elecLoss: avg((r) => r.electionsLost),
  };
}

describe('balance simulation', () => {
  it('runs many full games without crashing and reports progression per persona', () => {
    const table: Record<string, ReturnType<typeof summarize>> = {};
    const N = Number(process.env.SIM_N ?? 6);
    for (const p of PERSONAS) {
      const rs: SimResult[] = [];
      for (const bg of BGS) for (let i = 0; i < N; i++) rs.push(simulate(p, bg, 1000 + i * 7919 + bg.length * 31));
      table[p] = summarize(rs);
    }
    for (const bg of BGS) {
      const rs: SimResult[] = [];
      for (let i = 0; i < N; i++) rs.push(simulate('careerist', bg, 5000 + i * 104729));
      table[`careerist/${bg}`] = summarize(rs);
    }
    // a boyhood start: the same sixty adult years, after a wardship from seven
    {
      const rs: SimResult[] = [];
      for (let i = 0; i < N * 2; i++) rs.push(simulate('careerist', BGS[i % BGS.length], 7000 + i * 15485863 % 100000, 12 * 69, undefined, 7));
      table['careerist/from age 7'] = summarize(rs);
    }
    console.table(table);
    expect(table.careerist.pctQuaestor).toBeGreaterThan(30);
  }, Math.max(1_800_000, Number(process.env.SIM_N ?? 6) * 900_000)); // about 290 s of games per SIM_N on this machine; a GitHub runner has needed over 400
});
