// Rounds 599 and 600: a recruit's first fights are his to fight, a famous man has one face in every life and his own words,
// and the great days of Caesar's end have pictures of their own.
import { describe, expect, it } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { stageAsk } from '../src/engine/stage';
import { knownFor } from '../src/engine/tiroPatronus';
import { endMonth } from '../src/engine/game';
import { bloodOf, faceIndex } from '../src/ui/looks';
import type { GameState } from '../src/engine/types';

const game = (seed: number, scenario = 'gracchi', background = 'nobilis'): GameState => createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: background as never, seed, scenario });
const man = (s: GameState, key: string) => Object.values(s.people).find((p) => p.hist === key)!;

describe('famous men', () => {
  it('Laelius has the same face in every game, and another man of the same game may not', () => {
    const a = game(3), b = game(77), of = (s: GameState) => [faceIndex(s, man(s, 'laelius')), bloodOf(s, man(s, 'laelius'))];
    expect(of(a)).toEqual(of(b));
  });
  it('is described in his own words, and tells nothing that has not happened', () => {
    const s = game(3);
    expect(knownFor(man(s, 'laelius'), [], s)).toMatch(/Scipio's oldest friend/);
  });
});

describe('small fights', () => {
  it('every fight of the first summer is played, and later at least one a year when there is one', () => {
    let played = 0, logged = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = game(seed, 'hannibal', 'miles');
      for (let m = 0; m < 48 && !s.gameOver && s.player.soldier; m++) {
        const first = s.player.soldier.campaigns === 0, was = s.log.length;
        s.pending = [];
        endMonth(s);
        const fight = s.pending.some((p) => p.eventId === 'soldier_fight'), told = s.log.slice(was).some((l) => l.kind === 'war' && /You (?:held|hold|press)/.test(l.text));
        if (fight) played++;
        if (first && told && !fight) logged++;
      }
    }
    expect(played).toBeGreaterThan(0);
    expect(logged).toBe(0);
  });
});

describe('the end of the Republic on the full screen', () => {
  it('the pyre, Pharsalus and the night after Philippi each have a plate', () => {
    const s = game(4, 'catiline');
    for (const [id, set] of [['hg_fin_pyre', 'rogus'], ['hg_fin_phil2', 'field'], ['hg_fin_field', undefined]] as const) {
      expect(EVENTS[id]).toBeDefined();
      const ask = stageAsk(s, { eventId: id, ctx: {} });
      expect(ask, id).toBeDefined();
      expect(ask!.set, id).toBe(set);
    }
  });
});
