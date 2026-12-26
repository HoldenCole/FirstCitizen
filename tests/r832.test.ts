// R832: the second clean-up round. The day-book, once full, lost count of its own lines.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { ACTION_WORDS, CALLING_WORDS } from '../src/data/periodWords';
import { consulsLine } from '../src/engine/annals';
import { createNewGame } from '../src/engine/newgame';
import { endMonth } from '../src/engine/turn';
import type { GameState } from '../src/engine/types';
import { log, trimLog } from '../src/engine/util';

const game = (seed: number, scenario = 'gracchi'): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Valerius', background: 'nobilis', seed, scenario, startAge: 30 } as never);

describe('a day-book that is full', () => {
  it('keeps the consuls of the year in which the game began', () => {
    const s = game(3), was = consulsLine(s, s.year), y = s.year;
    expect(was).toMatch(/consulship/);
    s.year += 1; for (let i = 0; i < 700; i++) log(s, `Day ${i}.`); trimLog(s); for (let i = 0; i < 5; i++) log(s, `More ${i}.`); trimLog(s);
    expect(s.log.length).toBeLessThanOrEqual(601); expect(consulsLine(s, y)).toBe(was);
  });
  it('is not cut while a scene is being told, only as a month begins', () => {
    const s = game(4); while (s.log.length < 600) log(s, 'A day.');
    const first = s.log[0], days = () => s.log.filter((x) => x.text === 'A day.').length, was = days();
    log(s, 'One line more.'); expect(s.log[0]).toBe(first); expect(s.log.length).toBeGreaterThan(600);
    s.pending = []; endMonth(s); expect(days()).toBeLessThan(was);
  });
});
describe('prices', () => {
  it('no edict of 301 is quoted in 250', () => {
    for (const w of [ACTION_WORDS.study_rhetoric.tetrarchy, CALLING_WORDS.teacher.tetrarchy, CALLING_WORDS.advocate.tetrarchy]) expect(JSON.stringify(w)).not.toMatch(/301/);
  });
});
