import { describe, expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { VISIT, VISITS, visitorsMonthly } from '../src/engine/romeVisitors';
import { foreignOf } from '../src/engine/foreignState';
import { EVENTS } from '../src/engine/events';
import type { GameState } from '../src/engine/types';

/** A senator in Rome in a year, with that year's Caesar given the right name. */
function inRome(year: number, caesar?: string): GameState {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 5, scenario: year > 0 ? 'nero' : 'gracchi' } as never);
  s.year = year; s.pending = [];
  const pc = s.people[s.playerId];
  pc.senator = true; pc.exiled = false;
  pc.birthYear = year - 40; // a grown man in that year (R465: the kings' sons come to men of twenty and more)
  s.player.inRome = true;
  if (caesar && s.princepsId) s.people[s.princepsId].hist = caesar;
  // the world's news a visit follows has been told by its year (R465: Herod's day waits for the news of Jerusalem)
  for (const v of VISITS) if (v.news && v.year <= year) s.flags[`fn_${v.news}`] = v.year;
  return s;
}
const runYear = (s: GameState) => { for (let m = 0; m < 12; m++) { s.month = m; visitorsMonthly(s); } };

describe('Round 399: the world comes to Rome', () => {
  it('each visit comes once, in its year, to a senator in Rome while its Caesar reigns', () => {
    for (const v of VISITS) {
      const s = inRome(v.year, v.caesar);
      if (v.year > 0 && !s.princepsId) continue;
      runYear(s);
      expect(s.pending.map((p) => p.eventId), v.id).toContain(v.id);
      s.pending = [];
      runYear(s);
      expect(s.pending.length, `${v.id} twice`).toBe(0);
    }
  });

  it('a man away from Rome hears of it in a line, and no visit comes under another Caesar', () => {
    const s = inRome(58, 'nero_f');
    s.player.inRome = false;
    runYear(s);
    expect(s.pending.length).toBe(0);
    expect(s.log.some((l) => l.text.includes('Verritus and Malorix') && l.kind === 'world')).toBe(true);
    const t = inRome(58, 'galba');
    runYear(t);
    expect(t.pending.length).toBe(0);
  });

  it('a choice moves that people\'s regard for you by what its hint says, and a seat is a senator\'s only', () => {
    const s = inRome(58, 'nero_f');
    const ev = EVENTS.vis_frisii;
    const f = foreignOf(s, 'germans');
    f.you = 0;
    expect(ev.options[0].hint!(s, {})).toContain(`+${VISIT.friRoom}`);
    ev.options[0].effect(s, {});
    expect(f.you).toBe(VISIT.friRoom);
    s.people[s.playerId].senator = false;
    expect(ev.options[0].blocked!(s, {})).toBe('Only a senator has a seat there.');
    expect(ev.options[2].blocked).toBeUndefined();
  });
});
