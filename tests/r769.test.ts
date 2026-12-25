// R769: every battle of the known world can be drawn: the line before it was described by dice that could be less than nothing, and
// then the whole page went blank.
import { expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { hostsOf, newOrbis, stage, waysOf } from '../src/engine/conquest/orbis';
import '../src/ui/conquest';
import { clueOf } from '../src/ui/conquestLineup';

it('how he stands can be said before every battle of the known world', () => {
  let n = 0;
  for (let s = 0; s < 40; s++) for (let me = 0; me < 5; me++) { const o = newOrbis('five', me, 'easy', s * 991 + me), h = hostsOf(o, me)[0]; for (const { to } of waysOf(o, h)) { const c = stage(o, h, to)?.c, f = c?.fight; if (!c || !f?.his) continue; n++; expect(c.seed).toBeGreaterThanOrEqual(0); for (const seed of [c.seed, -7, -8, -9]) expect(clueOf({ ...c, seed }, f, f.his).length).toBeGreaterThan(10); } }
  expect(n).toBeGreaterThan(100);
});
