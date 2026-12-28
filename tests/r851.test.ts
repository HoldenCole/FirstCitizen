// R851: the buyers' twenty-second list, the first of three.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import '../src/engine/game';
import { readFileSync } from 'node:fs';
import { EVENTS } from '../src/engine/events';
import { plotScene } from '../src/engine/insidiae';
import { createNewGame } from '../src/engine/newgame';
import { tallPlate, type Company } from '../src/ui/placeTall';

const soldier = (rank: number, seed: number) => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'miles', seed, scenario: 'social' }); s.pending = []; s.player.soldier!.rank = rank; return s; };

describe('a centurion is nobody\'s recruit', () => {
  it('the tale of the centurion who accuses you is told to a man of the ranks, and never to a centurion', () => {
    let men = 0;
    for (let seed = 1; seed <= 120; seed++) for (const rank of [0, 3, 5]) {
      const s = soldier(rank, seed); s.stats.monthsPlayed = 8; const e = plotScene(s);
      if (rank === 0) men += e?.eventId === 'insidiae' ? 1 : 0; else expect(e, `rank ${rank}`).toBeUndefined();
    }
    expect(men).toBeGreaterThan(10);
  });
  it('it stops when he is given the vine-stick', () => {
    for (let seed = 1; seed <= 120; seed++) {
      const s = soldier(0, seed); s.stats.monthsPlayed = 8; if (!plotScene(s)) continue;
      expect(EVENTS.insidiae.valid!(s, { n: 0 })).toBe(true); s.player.soldier!.rank = 3; s.stats.monthsPlayed += 12;
      expect(plotScene(s)).toBeUndefined(); expect(s.sflags.insKind).toBeUndefined(); return;
    }
    throw new Error('no such tale in 120 lives');
  });
});

it('a question on the map of a war is shown before the turn is ended', () => {
  expect(readFileSync('src/ui/conquest.tsx', 'utf8')).toMatch(/if \(aim && asked\(c\)\) \{ setAim\(undefined\)/);
});
it('how many months a change took is said once, by the money', () => {
  const t = readFileSync('src/ui/App.tsx', 'utf8'); expect(t.match(/months<\/small>/g)).toHaveLength(1); expect(t).toMatch(/k === 'money' && over > 1/);
});
it('an officer stands in his tent in armour, and a man of the city in his toga', () => {
  const me = { hair: 'short', beard: 'none', skin: [200, 160, 120], hairRgb: [60, 40, 30], beardRgb: [60, 40, 30], rank: 'border' as const };
  const at = (place: 'tent' | 'atrium', self: Company['self']) => tallPlate({ place, land: 'plain', season: 'summer', night: false, home: 'domus', border: true, year: -90 } as never, { self, me });
  expect(at('tent', 'soldier')).not.toBe(at('tent', 'man'));
  expect(at('atrium', 'soldier')).toBe(at('atrium', 'man'));
});
