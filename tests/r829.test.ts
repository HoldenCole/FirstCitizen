// R829: the moves of the whole line can be given on the famous days too. They take every order of the turn, their shape earns no
// bonus beside the day's own rule, and drawing one is not better play than any other.
import { expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { ordersLeft, type Order } from '../src/engine/acies';
import { newGreat, overOf, fieldTurn, hollow } from '../src/engine/conquest/pugnae';
import { canMove, costs, FIGURES, shape, type Figure } from '../src/engine/ductus';

const move = (fig: Figure): Order => ({ lane: -1, act: 'move', fig });
it('Hannibal can draw his enclosure at Cannae, for all the orders of the turn', () => {
  const g = newGreat('cannae', 1, 'even', 7), a = g.a!; expect(canMove(a)).toBe(true); expect(costs(a)).toBe(2);
  const before = ordersLeft(a, []); expect(ordersLeft(a, [move('jaws')])).toBe(before - 2);
  fieldTurn(g, [move('jaws')]); expect(a.man?.k).toBe('jaws'); expect(ordersLeft(a, [])).toBeLessThanOrEqual(0); expect(ordersLeft(a, [{ lane: -1, act: 'recall' }])).toBeGreaterThan(0);
  for (const i of [0, 1, 2, 3, 4]) expect(shape(a, i)).toEqual([1, 1]);
  let deep = 0; while (!overOf(g)) { deep = Math.max(deep, hollow(a)); fieldTurn(g, []); } expect(deep).toBeGreaterThanOrEqual(2);
});
it('it wins there more often than any other move, and not always', () => {
  const won = (fig: Figure, n = 40): number => { let w = 0; for (let k = 0; k < n; k++) { const g = newGreat('cannae', 1, 'hard', k * 131 + 5); for (let t = 0; t < 30 && !overOf(g); t++) fieldTurn(g, t ? [] : [move(fig)]); if (overOf(g) === 'won') w++; } return w / n; };
  const jaws = won('jaws'); expect(jaws).toBeGreaterThan(0.2); expect(jaws).toBeLessThan(0.8);
  for (const f of FIGURES) if (f !== 'jaws') expect(won(f, 20), f).toBeLessThan(jaws);
});
