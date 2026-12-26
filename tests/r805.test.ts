import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { herdsAt } from '../src/ui/warField';

describe('R805: elephants are drawn where they were put', () => {
  it('every one waits behind its own body', () => {
    expect(herdsAt([0, 0, 1, 2, 0])).toEqual([{ i: 2, many: 1 }, { i: 3, many: 2 }]);
    expect(herdsAt([0, 0, 0, 0, 0])).toEqual([]);
  });
  it('one goes in where it was let loose, and the others stay', () => {
    expect(herdsAt([0, 0, 1, 2, 0], 3)).toEqual([{ i: 2, many: 1 }, { i: 3, many: 1 }, { i: 3, many: 1, goes: true }]);
    expect(herdsAt([0, 0, 1, 2, 0], 2)).toEqual([{ i: 2, many: 1, goes: true }, { i: 3, many: 2 }]);
    expect(herdsAt([0, 0, 1, 2, 0], 0)).toHaveLength(2);
  });
});
