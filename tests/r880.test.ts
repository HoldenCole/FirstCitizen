// R880: a battle that a new player can understand and win. The three rules are taught before anything is asked, the officers can be asked, and
// whoever does what the page says is good wins about as often as it told him. It was 20 in 100 where the page said 60.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { ANSWERS, giveOrder, met, newAcies, ordersFor, ordersLeft, OWN_SENSE, takeTurn, type Acies, type Order, type Style } from '../src/engine/acies';
import { foretold, plainMoves, plainOrders, plainSignals } from '../src/engine/conquest/augur';
import { fairFight, usualFor, wordsIn, type Dice } from '../src/engine/conquest/drill';
import { goalOf, mostOf, RULES, taughtField, taughtWords } from '../src/engine/conquest/school';
import { layOf } from '../src/engine/acies';
import { takeTurn as wallTurn, type Obsidio } from '../src/engine/obsidio';
import { takeTurn as seaTurn, type Navalia } from '../src/engine/navalia';
import { goodFor } from '../src/engine/signa';
import type { GameState } from '../src/engine/types';

const dice = (n: number) => ({ rng: n }) as GameState;
/** he goes by the table of signs, from the left to the right, and knows nothing else */
const byTable = (a: Acies): Order[] => { let l: Order[] = []; for (let i = 0; i < a.mine.length && ordersLeft(a, l) > 0; i++) { const o = ordersFor(a, i).find((x) => x.act === usualFor('field', a.mind?.sign[i] ?? '')); if (o) l = giveOrder(a, l, o); } return l; };
const always = (act: string) => (a: Acies): Order[] => { let l: Order[] = []; for (const i of [1, 2, 0, 3, 4]) { if (ordersLeft(a, l) <= 0) break; const o = i < a.mine.length ? ordersFor(a, i).find((x) => x.act === act) : undefined; if (o) l = giveOrder(a, l, o); } return l; };
const play = (x0: Acies, n: number, f: (a: Acies) => Order[]): boolean => { const a = JSON.parse(JSON.stringify(x0)) as Acies, s = dice(n); let g = 0; while (!a.over && g++ < 20) takeTurn(s, a, f(a)); return a.over === 'won'; };

describe('the three rules', () => {
  it('each is true on its own field: the order that it names costs them more, or him far less, than the others', () => {
    for (const r of RULES) {
      const by = (act: string) => { let me = 0, he = 0; for (let k = 0; k < 20; k++) { const a = taughtField(r); takeTurn(dice(k * 77 + 3), a, ordersFor(a, 1).filter((o) => o.act === act)); me += a.last!.mine[1]; he += a.last!.foe[1]; } return he - me; };
      const right = by(r.act); for (const act of ['hold', 'press', 'give']) if (act !== r.act) expect(right, `${r.his}: ${r.act} over ${act}`).toBeGreaterThan(by(act));
      expect(met(r.act, r.his)).toBe(true); expect(goodFor('field', r.act)).toMatch(/^beats/);
    }
    expect(Object.keys(ANSWERS).sort()).toEqual(['give', 'hold', 'press']);
  });
  it('only the middle takes orders; the wrong one is told again, the right one with its reason, in short lines', () => {
    for (const r of RULES) { const a = taughtField(r); expect(ordersFor(a, 0)).toHaveLength(0); expect(ordersFor(a, 1).map((o) => o.act).sort()).toEqual(['give', 'hold', 'press']); takeTurn(dice(9), a, [{ lane: 1, act: r.act }]);
      expect(taughtWords(r, a, r.act).good).toBe(true); expect(taughtWords(r, a, 'none')).toMatchObject({ good: false }); for (const t of [r.line, r.why]) for (const q of t.split(/(?<=[.:]) /)) expect(wordsIn(q), q).toBeLessThanOrEqual(12); }
  });
  it('how it is won is said, and is how it is won', () => {
    const a = newAcies(dice(4), { p: 0.5, style: 'host', ground: 'plain' }); expect(goalOf(a)).toMatch(/three of their five/); expect(mostOf(3)).toBe(2);
    const b = newAcies(dice(4), { p: 0.5, style: 'host', ground: 'plain', small: true }); b.foe[0].nerve = b.foe[1].nerve = 1; for (const x of b.foe) x.q = 0.2; takeTurn(dice(1), b, [{ lane: 1, act: 'press' }]); if (b.foe.filter((x) => !x.up).length >= 2) expect(b.over).toBe('won');
  });
});

describe('Practice can be won', () => {
  it('on a field: by the table of signs, and by the officers, about as often as the page says; and no one order does it', () => {
    for (const large of [false, true]) {
      let told = 0, table = 0, staff = 0, hold = 0, press = 0; const N = 40; for (let k = 0; k < N; k++) { const a = fairFight({ rng: k * 7919 + 13 } as Dice, 'field', large) as Acies; told += foretold('field', a, 24); if (play(a, k, byTable)) table++; if (play(a, k, plainOrders)) staff++; if (play(a, k, always('hold'))) hold++; if (play(a, k, always('press'))) press++; }
      expect(told / N).toBeGreaterThan(0.66); expect(staff / N, 'officers').toBeGreaterThan(0.6); expect(table / N, 'table').toBeGreaterThan(large ? 0.42 : 0.55);
      for (const n of [hold, press]) expect(n / N).toBeLessThan(told / N);
    }
  }, 120_000);
  it('at a wall and at sea: by the officers', () => {
    for (const k of ['out', 'in', 'sea'] as const) { let won = 0; const N = 24; for (let i = 0; i < N; i++) { const s = { rng: i * 7919 + 13 } as Dice, x = fairFight(s, k); let g = 0; while (!x.over && g++ < 30) { if (k === 'sea') seaTurn(s, x as Navalia, plainSignals(x as Navalia)); else wallTurn(s, x as Obsidio, plainMoves(x as Obsidio)); } if (x.over === 'won') won++; } expect(won / N, k).toBeGreaterThan(0.55); }
  }, 120_000);
});

describe('a life\'s battles', () => {
  it('the same man wins about what the staff told him, and the two habits do not', () => {
    for (const small of [true, false]) for (const p of [0.5, 0.75]) {
      const n: Record<string, number> = { staff: 0, table: 0, hold: 0, press: 0 }, N = 60, q = 1 / (1 + Math.exp(-(Math.log(p / (1 - p)) + (small ? -0.2 : 0.2))));
      for (let k = 0; k < N; k++) { const st = (['punic', 'host', 'pikes', 'romans', 'hillmen', 'riders'] as Style[])[k % 6], ground = (['plain', 'hills', 'river', 'forest'] as const)[k % 4], a = newAcies(dice(k * 7919 + 13), { style: st, ground, eye: false, voice: 9, p: q, mind: { w: 0.6, lie: 0.04 }, lay: layOf(st, ground, small), ...(small ? { small: true } : {}) }); a.own = OWN_SENSE; a.keen = true; if (play(a, k, plainOrders)) n.staff++; if (play(a, k, byTable)) n.table++; if (play(a, k, always('hold'))) n.hold++; if (play(a, k, always('press'))) n.press++; }
      expect(n.staff / N, `staff ${small} ${p}`).toBeGreaterThan(p - 0.1); expect(n.table / N, `table ${small} ${p}`).toBeGreaterThan(p - 0.25); for (const h of ['hold', 'press']) expect(n[h] / N, `${h} ${small} ${p}`).toBeLessThan(p + 0.15);
    }
  }, 120_000);
});
