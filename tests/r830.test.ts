// R830: faults that the last price buyer met (26 December), so that they do not come back.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { lostCase } from '../src/engine/casusState';
import { allOffers } from '../src/engine/certamen';
import { before, yearTold } from '../src/engine/annus';
import { newConquest, say } from '../src/engine/conquest/rules';
import { wearsPurple } from '../src/engine/util';
import type { GameState } from '../src/engine/types';

const game = (seed: number, scenario = 'gracchi', background = 'nobilis', startAge = 25): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', background, seed, scenario, startAge } as never);

describe('what the last buyer met', () => {
  it('a lost case is lost in its first words', () => { expect(lostCase(game(1))).toMatch(/^You lose the case for /); });
  it('a general without a name of his own is written small in the middle of a line, and a place keeps its capital', () => {
    const c = newConquest('hannibal', 0, 'even', 7);
    say(c, { at: 'x', by: 1, kind: 'word', text: 'Men who ran come back to The raider chief' }); expect(c.news.at(-1)!.text).toBe('Men who ran come back to the raider chief');
    say(c, { at: 'x', by: 1, kind: 'word', text: 'The raider chief falls back on The Trebia' }); expect(c.news.at(-1)!.text).toBe('The raider chief falls back on The Trebia');
  });
  it('a death whose scene is waiting is not told first by a line', () => {
    const s = game(3), was = before(s), at = { year: s.year, month: s.month };
    s.log.push({ ...at, kind: 'family', text: 'Your uncle Marcus has died of a fever.' } as never);
    s.pending = [{ eventId: 'death_in_family', ctx: {} }]; expect(yearTold(s, 4, was, {}, [])).not.toMatch(/uncle Marcus/);
    s.pending = []; expect(yearTold(s, 4, was, {}, [])).toMatch(/uncle Marcus/);
  });
  it('a poor boy is not sent to win the ear of an emperor', () => {
    for (let seed = 1; seed <= 6; seed++) for (const o of allOffers(game(seed, 'diocletian', 'plebs', 17))) if (o.key === 'ear') { const s = game(seed, 'diocletian', 'plebs', 17); expect(wearsPurple(s, s.people[o.aim!])).toBe(false); }
  });
});
