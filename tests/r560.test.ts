import { expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { takeSide } from '../src/engine/arcs';
import { quotedMonthly, stands } from '../src/engine/quoted';

const man = (seed: number) => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario: 'gracchi' });
  const pc = s.people[s.playerId];
  pc.birthYear = s.year - 40; pc.senator = true; delete s.sflags.ward; s.player.inRome = true;
  s.year -= 3; takeSide(s, 'gracchi', 2, 'Spoke for the land bill of Tiberius Gracchus'); takeSide(s, 'gracchi', 0, 'Barred the door the day Tiberius Gracchus was killed'); s.year += 3;
  s.pending = [];
  return s;
};

it('a stand is quoted once, in one of four places, and a day he hid is not a stand', () => {
  const ways = new Set<string>();
  for (let seed = 1; seed <= 12; seed++) {
    const s = man(seed);
    expect(stands(s)).toHaveLength(1);
    s.flags.quotedOff = seed % 4;
    for (let i = 0; i < 200 && !s.pending.length; i++) quotedMonthly(s);
    expect(s.pending.map((p) => p.eventId)).toEqual(['quoted']);
    const c = s.pending[0].ctx, e = EVENTS.quoted;
    ways.add(String(c.way));
    expect(e.text(s, c)).toContain('land bill of Tiberius Gracchus');
    e.options.forEach((o) => { if (!o.hidden?.(s, c)) expect(o.hint!(s, c)).not.toMatch(/undefined|NaN/); });
    const out = resolveEvent(s, c.way === 'house' ? 3 : seed % 3);
    expect(out).not.toMatch(/undefined|NaN/);
    s.pending = []; s.flags.quotedNext = -999999;
    for (let i = 0; i < 200; i++) quotedMonthly(s);
    expect(s.pending).toEqual([]);
  }
  expect(ways.size).toBe(4);
});
