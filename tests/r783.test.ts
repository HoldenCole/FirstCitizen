// Moves of the whole line (R783): what a drawn shape says, that every body does its part, that the move costs an order and can be
// called back, that the other side may see it and answers, and that no battle without such a word is changed by any of it.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { clash, giveOrder, newAcies, ordersLeft, takeTurn, type Acies, type Order } from '../src/engine/acies';
import { canMove, costs, FIGURES, partsOf, whole, type Figure } from '../src/engine/ductus';
import { battle } from '../src/engine/conquest/factumWard';
import { taught } from '../src/engine/consuetudo';
import type { GameState } from '../src/engine/types';
import type { Pt } from '../src/ui/drawnOrder';
import { DOES, figureOf, goes, NAMES, onField, readMove } from '../src/ui/lineMoves';
import { planOf } from '../src/ui/fieldArt';

const dice = (n: number) => ({ rng: n }) as unknown as GameState;
const field = (n = 1, style: Acies['style'] = 'romans'): Acies => { const a = newAcies(dice(n), { p: 0.5, style, ground: 'plain', mind: { t: 'careful' } }); a.reserve = true; return a; };
const move = (fig: Figure): Order => ({ lane: -1, act: 'move', fig });
const stroke = (l: Pt[]): Pt[] => l.flatMap((q, i) => (i ? Array.from({ length: 14 }, (_, k) => ({ x: l[i - 1].x + ((q.x - l[i - 1].x) * (k + 1)) / 14, y: l[i - 1].y + ((q.y - l[i - 1].y) * (k + 1)) / 14 })) : [q]));

for (const tall of [false, true]) describe(`a shape, ${tall ? 'on a phone' : 'on a wide page'}`, () => {
  const p = planOf(5, tall), a = field();
  it('is read as the move beside whose name it stands, from either end and by an unsteady hand', () => {
    for (const k of FIGURES) {
      const l = stroke(onField(p, k)); expect(figureOf(p, a, { k: 'line' }, l), k).toBe(k);
      if (!k.startsWith('hook')) expect(figureOf(p, a, { k: 'line' }, [...l].reverse()), `${k} backwards`).toBe(k);
      let r = 11; const die = () => (r = (r * 48271) % 2147483647) / 2147483647 - 0.5; let ok = 0;
      for (let i = 0; i < 40; i++) { const dx = die() * p.bw * 0.3, dy = die() * p.bh * 0.3; if (figureOf(p, a, { k: 'line' }, stroke(onField(p, k).map((q) => ({ x: q.x + dx + die() * p.bw * 0.16, y: q.y + dy + die() * p.bh * 0.2 })))) === k) ok++; }
      expect(ok, `${k}, unsteady`).toBeGreaterThan(35);
    }
  });
  it('leaves the lines of one body to that body', () => {
    const M = (i: number, dy = 0): Pt => ({ x: p.cx(i), y: p.my + dy }), F = (i: number): Pt => ({ x: p.cx(i, true), y: p.fy });
    for (const i of [0, 1, 2, 3, 4]) for (const l of [[M(i), F(i)], [M(i), M(i, p.bh)], [M(i), { x: p.cx(i) + p.bw * 0.6, y: p.my }], ...(i < 4 ? [[M(i), F(i + 1)], [M(i), F(i), F(i + 1)]] : []), ...(i ? [[M(i), F(i - 1)], [M(i), F(i), F(i - 1)]] : [])]) expect(figureOf(p, a, { k: 'body', lane: i }, stroke(l)), `${i}`).toBeUndefined();
    expect(readMove(p, a, { k: 'line' }, stroke(onField(p, 'jaws')), false)).toEqual({ then: [], no: 'Too few are left' }); expect(readMove(p, { ...a, turn: 5 }, { k: 'line' }, stroke(onField(p, 'jaws')), false)?.no).toBe('Too late in the day');
  });
});

describe('a move of the whole line', () => {
  it('takes one order on every turn, and gives it back when it is called off', () => {
    const a = field(), s = dice(4); expect(ordersLeft(a, [])).toBe(2); expect(ordersLeft(a, [move('wedge')])).toBe(1);
    takeTurn(s, a, [move('wedge')]); expect(a.man?.k).toBe('wedge'); expect(canMove(a)).toBe(false); expect(ordersLeft(a, [])).toBe(1);
    const l = giveOrder(a, [], { lane: -1, act: 'recall' }); expect(ordersLeft(a, l)).toBe(2); expect(whole(a, l)).toEqual(l);
    takeTurn(s, a, l); expect(a.man).toBeUndefined(); expect(a.moves).toBe(1);
  });
  it('gives every body its part, and what was ordered by name comes first', () => {
    const a = field();
    for (const k of FIGURES) { const l = whole(a, [move(k)]).filter((o) => o.lane >= 0); expect(l.map((o) => o.lane).sort(), k).toEqual([0, 1, 2, 3, 4]); for (const o of l) if (o.act === 'wheel') expect(a.foe[o.to!].up).toBe(true); }
    const own: Order = { lane: 2, act: 'press' }; expect(whole(a, [move('jaws'), own]).filter((o) => o.lane === 2)).toEqual([own]);
  });
  it('strikes from both sides when they follow into the hollow, and not before', () => {
    const a = field(); a.man = { k: 'jaws', on: 1 }; a.turn = 2; expect(partsOf(a).filter((o) => o.act === 'wheel' && o.to === 2)).toHaveLength(0);
    a.mine[2].pos = -1; a.foe[2].pos = 1; const l = partsOf(a).filter((o) => o.act === 'wheel' && o.to === 2); expect(l.map((o) => o.lane).sort()).toEqual([1, 3]);
    const one = clash(a, [], true).foe[2], plain = clash({ ...a, man: undefined }, l, true).foe[2]; expect(one).toBeGreaterThan(plain * 1.2);
  });
  it('is seen sometimes and not always, and is answered then', () => {
    let seen = 0, n = 0; for (let i = 1; i <= 80; i++) { const a = field(i), s = dice(i * 7919); takeTurn(s, a, [move('hook0')]); let saw = false; for (let t = 0; t < 4 && !a.over && a.man; t++) { takeTurn(s, a, []); saw ||= !!a.man?.seen; } n++; if (saw) seen++; }
    expect(seen).toBeGreaterThan(n * 0.15); expect(seen).toBeLessThan(n * 0.85);
  });
  it('is seen sooner by whoever has heard of it', () => {
    const saw = (ways?: { n: number; k: Record<string, number> }) => { let n = 0; for (let i = 1; i <= 60; i++) { const a = field(i), s = dice(i * 104729); if (ways) a.mind!.ways = ways; takeTurn(s, a, [move('jaws')]); if (a.man?.seen) n++; } return n; };
    expect(saw({ n: 4, k: { mjaws: 1 } })).toBeGreaterThan(saw({ n: 4, k: {} }) + 20);
    const a = field(3), s = dice(5); takeTurn(s, a, [move('hook4')]); for (let t = 0; t < 3 && !a.over; t++) takeTurn(s, a, []); expect(taught(undefined, 'field', a).field!.k.mhook).toBe(1);
  });
  it('is kept in a save, and a save that was written by hand is refused', () => {
    const a = field(), s = dice(4); takeTurn(s, a, [move('wide')]); const b = JSON.parse(JSON.stringify(a)) as Record<string, unknown>; expect(battle(b)).toBe(true);
    expect(battle({ ...b, man: { k: 'storm', on: 1 } })).toBe(false); expect(battle({ ...b, man: { k: 'jaws', on: 'now' } })).toBe(false); expect(battle({ ...b, moves: -3 })).toBe(false);
  });
  it('changes nothing for whoever gives no such word', () => {
    const run = (extra: boolean) => { const a = field(9), s = dice(33); while (!a.over) takeTurn(s, a, [{ lane: a.turn % 5, act: 'hold' }]); if (extra) canMove(a); return JSON.stringify(a); };
    expect(run(true)).toBe(run(false)); expect(run(false)).not.toMatch(/"man"|"moves"/);
  });
  it('needs three turns: on the last ones it was five orders for the price of one', () => { const a = field(); expect([1, 4, 5, 7].map((turn) => canMove({ ...a, turn }))).toEqual([true, true, false, false]); });
  it('is not to be had on a small field; on a famous day it is, for all the orders of the turn (R829)', () => { const a = field(); expect(canMove(a)).toBe(true); expect(canMove({ ...a, small: true })).toBe(false); expect(canMove({ ...a, rule: 'cannae1' })).toBe(true); expect(costs(a)).toBe(1); expect(costs({ ...a, rule: 'cannae1' })).toBe(2); });
  it('says how it goes, and only what can be seen', () => {
    const a = field(); expect(goes(a)).toBe(''); a.man = { k: 'jaws', on: 1 }; a.turn = 3; a.mine[2].pos = -2; expect(goes(a)).toBe('and nobody follows'); a.foe[2].pos = 1; expect(goes(a)).toBe('and they are in it'); a.man = { k: 'wide', on: 1, seen: 2 }; expect(goes(a)).toBe('and they see it');
  });
  it('is told in few words', () => { for (const k of FIGURES) for (const t of [NAMES[k], ...DOES[k]]) for (const q of t.split(/(?<=\.) /)) expect(q.split(' ').length, q).toBeLessThanOrEqual(12); });
});
