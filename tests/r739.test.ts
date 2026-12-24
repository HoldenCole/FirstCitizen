// Conquest, from the first player's report: a battle between him and a people of neither side is not yours, your sea battles
// count, and the map knows how near the end is.
import { describe, expect, it } from 'vitest';
import { WARS } from '../src/data/conquest';
import { hisStep, handOver, spendWell, act } from '../src/engine/conquest/foe';
import { held, armiesOf, placeOf, type Conquest, type Who } from '../src/engine/conquest/state';
import { TWISTS } from '../src/engine/conquest/twists';
import { FIRM, masters, newConquest, nextTurn, oneMore, seatOf, settleFight, take, toWin } from '../src/engine/conquest/rules';

/** plays a war with the same head on both sides, and looks at every battle that he fights without you */
function watch(id: (typeof WARS)[number]['id'], me: Who, seed: number): { thirds: number; mine: number; c: Conquest } {
  const c = newConquest(id, me, 'even', seed); let thirds = 0, mine = 0;
  for (let k = 0; k < 900 && c.phase !== 'over'; k++) {
    if (c.fight) { const own = c.fight, before = c.tally.won + c.tally.lost, sea = own.kind === 'sea'; settleFight(c); mine++; expect(c.tally.won + c.tally.lost, `${own.kind} at ${own.at}${sea ? ', at sea' : ''}`).toBe(before + 1); continue; }
    if (c.phase === 'mine') { spendWell(c, me, 'even'); for (const a of armiesOf(c, me)) { if (!c.armies.includes(a) || c.fight || (c.phase as string) === 'over') continue; act(c, a, 'even'); } if (!c.fight && (c.phase as string) === 'mine') handOver(c); continue; }
    const was = { w: c.tally.won, l: c.tally.lost, silver: c.silver[me], n: c.news.length, free: held(c, 2).length };
    if (!hisStep(c) || c.fight || c.phase !== 'his') continue;
    const said = c.news.slice(was.n).filter((x) => x.kind === 'battle');
    for (const x of said) { thirds++; expect(x.text).not.toMatch(/^You /); expect([c.tally.won, c.tally.lost, c.silver[me]]).toEqual([was.w, was.l, was.silver]); }
  }
  return { thirds, mine, c };
}

describe('Conquest: whose battle it was', () => {
  it('counts each of yours once, and none that he fights with others', () => {
    let thirds = 0, mine = 0;
    for (const w of WARS) for (const me of [0, 1] as const) for (const seed of [5, 91, 303]) { const x = watch(w.id, me, seed); thirds += x.thirds; mine += x.mine; }
    expect(mine).toBeGreaterThan(60); expect(thirds).toBeGreaterThan(0);
  });
  it('says when one place more ends the war, and is right about it', () => {
    // Spartacus' war has an end of its own (tests/r734.test.ts)
    for (const w of WARS.filter((x) => !TWISTS[x.id]?.masters)) for (const me of [0, 1] as const) {
      const c = newConquest(w.id, me, 'even', 7), seat = seatOf(c, me === 0 ? 1 : 0);
      // the Gauls hold nearly all of Gaul when Caesar comes: they need only Narbo, from the first day
      expect(oneMore(c, me)).toBe(held(c, me).length >= toWin(c) - 1 ? seat : undefined);
      for (const k of Object.keys(c.towns)) { if (held(c, me).length >= toWin(c) - 1) break; if (c.towns[k].owner !== me && k !== seat) c.towns[k].owner = me; }
      expect(oneMore(c, me)).toBe(seat); expect(masters(c, me)).toBe(false);
      // no war is over before turn 7 (R735): until then the place must also be held
      const early = JSON.parse(JSON.stringify(c)) as Conquest; early.turn = FIRM - 1; take(early, me, seat);
      expect(early.phase, `${w.name}: too early`).not.toBe('over'); expect(masters(early, me)).toBe(true);
      nextTurn(early); expect([early.turn, early.phase, early.won], `${w.name}: held until turn ${FIRM}`).toEqual([FIRM, 'over', me]);
      c.turn = FIRM; take(c, me, seat); expect([c.phase, c.won], `${w.name}: ${placeOf(c, seat).name}`).toEqual(['over', me]);
    }
  });
});
