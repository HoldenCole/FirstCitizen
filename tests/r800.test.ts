// R800: each thing is told once. An evening with one of the family writes itself down once, with what it was worth.
import { describe, expect, it } from 'vitest';
import '../src/engine/conquest/modules';
import { createNewGame } from '../src/engine/newgame';
import { performAction } from '../src/engine/actions';
import { resolveEvent } from '../src/engine/events';
import { player } from '../src/engine/util';
import { store } from '../src/ui/store';

const life = (seed: number) => { const s = createNewGame({ praenomen: 'Marcus', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' }); s.pending = []; s.player.actionsLeft = 3; return s; };

describe('told once', () => {
  it('an evening with his mother is one entry in the day-book, with what it was worth', () => {
    let met = 0;
    for (let seed = 1; seed < 12; seed++) {
      const s = life(seed), mum = player(s).motherId; if (!mum || !s.people[mum]?.alive) continue;
      const n = s.log.length, was = s.people[mum].opinion, out = performAction(s, 'near_talk', mum);
      if (s.pending[0]?.eventId !== 'sessio') continue;
      met++; expect(s.log.slice(n)).toHaveLength(0); expect(String(s.pending[0].ctx.tail)).toMatch(/opinion \+3/); expect(out).toMatch(/opinion \+3/);
      resolveEvent(s, 0);
      // one figure for the talk and the answer together, and it is the true one (R832)
      const told = s.log.slice(n).flatMap((l) => l.text.match(/[Hh]er opinion [+−]\d+/g) ?? []); expect(told).toHaveLength(1);
      expect(Number(told[0].replace('−', '-').split(' ')[2])).toBe(Math.round(s.people[mum].opinion - was));
    }
    expect(met).toBeGreaterThan(3);
  });
  it('the side column leaves out what a scene has told, and nothing that happened elsewhere', () => {
    const s = life(3); store.setGame(s); store.prefs = { ...store.prefs, events: 'window' };
    s.log.push({ year: s.year, month: s.month, text: 'A ship has come in.', kind: 'info' });
    store.toldHere(s, () => s.log.push({ year: s.year, month: s.month, text: 'You have won the case.', kind: 'good' }));
    expect(s.log.slice(-2).map((l) => store.readAlready(l))).toEqual([false, true]);
    store.report('The Wax', 'You read it twice.\n\nHe goes away.', 'event');
    expect(store.readAlready({ text: 'The Wax: Read it. — You read it twice. He goes away.' })).toBe(true);
    store.setGame(undefined); expect(store.answered).toEqual([]);
  });
});
