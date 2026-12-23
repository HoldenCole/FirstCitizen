// R606: each great man history knows has one hour that only he could give you.
import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { EVENTS } from '../src/engine/events';
import { createNewGame } from '../src/engine/newgame';
import { figureByKey } from '../src/data/contemporaries';
import { HIS_HOUR } from '../src/data/horaSua';
import { hisHour, hourWaits } from '../src/engine/horaSua';
import { sourceOf } from '../src/data/sources';

describe('an hour that only he could give', () => {
  it('belongs to a man of the lists, says where it is told, and every answer is remembered in its own words', () => {
    for (const [k, h] of Object.entries(HIS_HOUR)) {
      expect(figureByKey(k), k).toBeDefined();
      expect(EVENTS[`hora_${k}`], k).toBeDefined();
      expect(sourceOf(`hora_${k}`), k).toBeDefined();
      expect(h.opts.length).toBe(3);
      expect(new Set(h.opts.map((o) => o.g?.said)).size, k).toBe(3);
    }
  });
  it('comes once, and the shells wait for both friends', () => {
    const s = createNewGame({ seed: 4, scenario: 'gracchi', background: 'nobilis', praenomen: 'Marcus', nomen: 'Vibius' });
    const man = (k: string) => Object.values(s.people).find((p) => p.hist === k && p.alive)!;
    s.pending = []; s.month = 5;
    expect(hisHour(s, man('laelius'))).toBe(true);
    expect(s.pending[0].eventId).toBe('hora_laelius');
    expect(hisHour(s, man('laelius'))).toBe(false);
    delete s.sflags.horaSua;
    man('aemilianus').alive = false;
    expect(hourWaits(s, man('laelius'))).toBe(false);
  });
});
