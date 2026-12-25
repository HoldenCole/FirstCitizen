import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { newOrdo, doDeed, type Ordo } from '../src/engine/ordo';
import { hourOf, taleOf, type Teller } from '../src/engine/conquest/tale';
import { butLine } from '../src/ui/readMark';
import type { GameState } from '../src/engine/types';

// What the action buyer of the sixth round named (R784): the reason of a win, an elephant that was a man, scolding for orders that nobody had.
const words = (t: string): number => t.split(/\s+/).length;
describe('what won the day', () => {
  const told = (a: number, b: number): Teller => ({ told: [{ t: 3, a, b, well: ['your left horse stood'], ill: [] }] as unknown as Teller['told'] });
  it('is his own hour in the line, if that did more than any turn', () => {
    const f = told(50, 60); hourOf(f, 0.4, 0.84); hourOf(f, 0.6, 0.7); expect(f.hour).toEqual({ a: 40, b: 84 });
    const t = taleOf(f, true, 0.4)!; expect(t).toBe('Your hour in the line won it: 40% before, 84% after.'); expect(words(t)).toBeLessThanOrEqual(12);
  });
  it('is the turn, if that did more; and a lost day is not put down to it', () => {
    const f = told(30, 80); hourOf(f, 0.4, 0.5); expect(taleOf(f, true, 0.4)).toContain('Turn 3'); const g = told(60, 20); hourOf(g, 0.4, 0.84); expect(taleOf(g, false, 0.4)).not.toContain('hour');
    const h: Teller = {}; hourOf(h, 0.6, 0.5); hourOf(h, undefined, 0.9); expect(h.hour).toBeUndefined();
  });
});
describe('an elephant', () => {
  it('has no shield and does not step back, and a shield is broken once in a line', () => {
    const seen = new Set<string>(); let twice = 0;
    for (let i = 1; i <= 300; i++) {
      const s = { rng: i * 7919 } as GameState, o: Ordo = newOrdo(s, { sword: 0.6, pull: 0.5, lead: 0.5, health: 100, tide: 0, names: ['Aulus', 'Titus', 'Gaius', 'Marcus'], aim: 'break', eyes: true, of: 9, rival: { k: 'elephant', on: 1 } });
      for (let t = 0; t < 8 && !o.over; t++) { o.says = []; const at = o.rival?.at; doDeed(s, o, at === undefined ? 'shield' : t % 3 ? 'foe1' : 'shield'); if (o.last === 'foe1' && at === 1) for (const x of o.says) seen.add(x); if (o.says.filter((x) => x === 'A piece of your shield goes').length > 1) twice++; }
    }
    expect(seen.has('You cut its trunk, and it screams')).toBe(true); expect(seen.has('It slides off the hide')).toBe(true); expect(seen.has('It goes into his shield')).toBe(false); expect(seen.has('You cut him, and he steps back')).toBe(false); expect(twice).toBe(0);
  });
});
describe('where no order went', () => {
  it('is said of one place or two, and not of a whole line that nobody could have ordered', () => {
    const N = ['Left', 'Middle', 'Right', 'Shore', 'Seaward'], went = (n: number) => ({ fell: true, l: N.slice(0, n).map((_x, i) => [i, 0, undefined, true]) }) as unknown as Parameters<typeof butLine>[1];
    expect(butLine([[4, true]], went(2), N)).toEqual(['But no order went to', 'Left, Middle']); expect(butLine([[4, true]], went(3), N)).toEqual(['Still they had the better of it.']);
  });
});
