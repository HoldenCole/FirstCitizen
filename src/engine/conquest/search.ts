// Conquest: the enemy on the hardest level (R735). He has no more silver than you: he thinks further. For the few things that
// look best to him he plays the next two turns out in his head, a few times each, with both sides thinking as they usually do
// and every battle rolled at its odds, and does what leaves him best off. He does not know what your armies are waiting for.
import { act, choices, handOver, spendWell, type Choice } from './foe';
import { might } from './ask';
import { doDeed, wary } from './mind';
import { march, nextTurn, seatOf, settleFight, storm } from './rules';
import { armiesOf, held, other, placeOf, type Army, type Conquest, type Who } from './state';

const TRIES = 4, LOOK = 4;
const stood = (c: Conquest, side: Who): number => held(c, side).reduce((n, k) => n + 1.2 + placeOf(c, k).worth * 0.35 + (placeOf(c, k).gives ? 0.4 : 0), 0) + (c.towns[seatOf(c, other(side))].owner === side ? 5 : 0) + might(c, side) * 0.4 + c.silver[side] * 0.08;
const score = (c: Conquest, side: Who): number => (c.phase === 'over' ? (c.won === side ? 60 : -60) : 0) + stood(c, side) - stood(c, other(side));
const all = (c: Conquest): void => { if (c.fight) settleFight(c); };
/** Your side, played by the head that he thinks you have. */
function reply(c: Conquest): void {
  delete c.asks; spendWell(c, c.me, 'even');
  for (const a of [...armiesOf(c, c.me)]) for (let k = 0; k < 2 && c.phase === 'mine' && c.armies.includes(a); k++) { const did = act(c, a, 'even'); all(c); if (!did || a.steps <= 0) break; }
}
function finishHis(c: Conquest): void { for (let k = 0; k < 20 && c.phase === 'his'; k++) { const a = c.armies.find((x) => x.id === c.queue[0]); if (!a) { if (c.queue.length) { c.queue.shift(); continue; } nextTurn(c); return; } const did = act(c, a, 'even'); all(c); if (!did || a.steps <= 0) c.queue.shift(); } }
/** The best of what an army can do, thought through. `keep` is what he has let you see. */
export function think(c: Conquest, a: Army, keep?: string): Choice {
  const l = choices(c, a, 'hard').sort((x, y) => y.v - x.v), few = l.filter((x, i) => i < LOOK && x.v > l[0].v - 5); if (few.length < 2) return l[0];
  const side = a.side, was = JSON.stringify({ ...c, news: [], asks: undefined, tale: undefined, plan: [], level: 'even' }); let best = l[0], top = -1e9;
  for (const x of few) {
    let sum = 0;
    for (let r = 0; r < TRIES; r++) {
      const d = JSON.parse(was) as Conquest, b = d.armies.find((q) => q.id === a.id)!; d.rng = (c.rng ^ ((r + 1) * 40503)) | 0; for (const q of d.armies) if (q.side !== side) delete q.watch;
      if (x.storm) storm(d, b); else if (x.deed) doDeed(d, b, x.deed, x.to); else if (x.to) march(d, b, x.to);
      all(d); if (d.queue[0] === a.id && b.steps <= 0) d.queue.shift();
      finishHis(d); if (d.phase === 'mine') { reply(d); if ((d.phase as string) === 'mine') { handOver(d); all(d); finishHis(d); } }
      sum += score(d, side);
    }
    const v = sum / TRIES + x.v * 0.25 + (keep && x.to === keep ? 0.8 : 0) - (x.to && !x.deed ? wary(c, a, x.to, 'hard') * 2 : 0);
    if (v > top) { top = v; best = x; }
  }
  return best;
}
