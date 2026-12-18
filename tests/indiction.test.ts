import { it, expect } from 'vitest';
import { indiction } from '../src/engine/fasti';

it('the indiction counts fifteen-year cycles from 1 September 312', () => {
  expect(indiction({ year: 300, month: 0 })).toBe(0);
  expect(indiction({ year: 312, month: 7 })).toBe(0);
  expect(indiction({ year: 312, month: 8 })).toBe(1);
  expect(indiction({ year: 313, month: 7 })).toBe(1);
  expect(indiction({ year: 313, month: 8 })).toBe(2);
  expect(indiction({ year: 326, month: 8 })).toBe(15);
  expect(indiction({ year: 327, month: 8 })).toBe(1);
});
