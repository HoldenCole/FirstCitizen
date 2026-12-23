import { describe, it, expect } from 'vitest';
import { createNewGame } from '../src/engine/newgame';
import { ACTIONS } from '../src/engine/actions';
import { performAction } from '../src/engine/game';

describe('R595: a master is chosen by what he is like', () => {
  it('five men lead the list, told apart, and the one he follows first', () => {
    for (const scenario of ['gracchi', 'catiline', 'trajan', 'decius']) {
      const s = createNewGame({ seed: 7, scenario, background: 'nobilis', praenomen: 'Marcus', nomen: 'Vibius' } as never); s.pending = [];
      s.people[s.playerId].birthYear = s.year - 17; s.player.actionsLeft = 5;
      const a = ACTIONS.find((x) => x.id === 'tirocinium')!, l = a.arg!.options(s);
      expect(l.length).toBeGreaterThan(1); const five = l.slice(0, 5);
      expect(a.arg!.lead).toBe(5); expect(new Set(five.map((x) => x.detail)).size).toBe(five.length);
      expect(five.filter((x) => (x.detail ?? '').length > 60).length).toBeGreaterThanOrEqual(five.length - 1);
      const last = l[l.length - 1].value; performAction(s, 'tirocinium', last);
      expect(a.arg!.options(s)[0].value).toBe(last);
    }
  });
});
