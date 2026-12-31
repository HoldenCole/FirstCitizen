import { it, expect } from 'vitest';
import { markup } from '../src/ui/marks';
const cls = (t: string, n: string) => markup(t).find((p) => p.t === n)?.cls;
it('colours gains green and losses red, stress the other way, and leaves ranges alone', () => {
  expect(cls('−500 denarii. Pietas +3.', '−500')).toBe('down');
  expect(cls('−500 denarii. Pietas +3.', '+3')).toBe('up');
  expect(cls('A long rest. Stress −5.', '−5')).toBe('up');
  expect(cls('Stress +4.', '+4')).toBe('down');
  expect(markup('health +10-20 in 63 BC').map((p) => p.cls).filter(Boolean)).toEqual(['up']);
  expect(markup('No numbers here').length).toBe(1);
  expect(cls('He leaves to jeers (his dignitas −15).', '−15')).toBe('up');
  expect(cls('Your dignitas −3.', '−3')).toBe('down');
  expect(cls('Dignitas +3, his opinion of you +6, his name +5.', '+5')).toBe('up'); // your own son, on his road
  expect(cls('It went badly: her name −2.', '−2')).toBe('down');
  expect(markup('+3 Martial, −2 Oratory').map((p) => p.t).join('')).toBe('+3 Martial, −2 Oratory');
});
