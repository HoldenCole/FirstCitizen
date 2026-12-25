// R771: a day that is as good as won can be ended there and then; one that only looks well is still a throw of the dice.
import { expect, it } from 'vitest';
import '../src/ui/conquest';
import '../src/engine/conquest/modules';
import { accountOf, packGreat, unpackGreat, newGreat, settleGreat, overOf, dayDone as greatDone, chanceOf, fieldTurn } from '../src/engine/conquest/pugnae';
import { DONE } from '../src/engine/conquest/rules';

it('from the third turn on, and not before, a day at 95 in a hundred is won', () => {
  let ended = 0, early = 0;
  for (let s = 0; s < 40; s++) {
    const g = newGreat('cannae', 1, 'easy', 300 + s); for (const b of g.a!.foe.slice(0, 3)) b.nerve = 9;
    if (chanceOf(g) >= DONE) { expect(greatDone(g)).toBe(false); early++; }
    for (let t = 0; t < 4 && !overOf(g); t++) { fieldTurn(g, []); if (!overOf(g) && greatDone(g)) { expect(g.a!.turn).toBeGreaterThanOrEqual(3); expect(chanceOf(g)).toBeGreaterThanOrEqual(DONE); settleGreat(g); expect(overOf(g)).toBe('won'); expect(accountOf(g).settled).toBe(false); expect(unpackGreat(packGreat(g))).toEqual(g); ended++; } }
  }
  expect(ended + early).toBeGreaterThan(3); expect(ended).toBeGreaterThan(0);
});
