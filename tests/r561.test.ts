import { expect, it } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { arcsMonthly } from '../src/engine/arcs';
import { DAYS, daysMonthly, tellDay } from '../src/engine/dayTold';

const life = (scenario: string, years: number, inRome = true) => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed: 7, scenario: scenario as never });
  s.people[s.playerId].birthYear = s.year - years; s.people[s.playerId].senator = false; s.player.inRome = inRome; s.pending = [];
  if (years >= 16) delete s.sflags.ward;
  return s;
};

it('every day has both tellings, three answers each, and every answer says what it gives', () => {
  for (const [day, d] of Object.entries(DAYS)) for (const way of ['boy', 'letter'] as const) {
    expect(d[way], `${day} ${way}`).toBeTruthy();
    for (let i = 0; i < 3; i++) {
      const s = life('gracchi', way === 'boy' ? 10 : 30, way === 'boy');
      const w = Object.values(s.people).find((p) => p.senator && p.alive && p.id !== s.playerId)!.id;
      const c = { day, way, ...(way === 'letter' ? { w } : {}) }, e = EVENTS.day_told;
      expect(`${e.title(s, c)} ${e.text(s, c)} ${e.options[i].hint!(s, c)}`).not.toMatch(/undefined|NaN/);
      s.pending = [{ eventId: 'day_told', ctx: c }]; s.player.money = 50_000;
      expect(resolveEvent(s, i)).not.toMatch(/undefined|NaN/);
    }
  }
});

it('a boy in Rome sees the Capitol, and a man in Spain has a letter about it, once', () => {
  for (const [years, home] of [[10, true], [30, false]] as const) {
    const s = life('gracchi', years, home);
    s.year = -133; s.people[s.playerId].birthYear = -133 - years; s.arcs = { gracchi: { stage: 4, tally: 0, stances: [] } } as never;
    s.month = 6; arcsMonthly(s);
    expect(s.pending.map((p) => `${p.eventId}:${p.ctx.day}:${p.ctx.way}`)).toEqual([`day_told:gr_capitol:${home ? 'boy' : 'letter'}`]);
    s.pending = [];
    expect(tellDay(s, 'gr_capitol')).toBe(false);
  }
});

it('the night of 6 July 83 BC is seen by everyone in Rome', () => {
  for (const years of [9, 40]) {
    const s = life('social', years);
    s.year = -83; s.people[s.playerId].birthYear = -83 - years; s.month = 6; daysMonthly(s); daysMonthly(s);
    expect(s.pending.filter((p) => p.ctx.day === 'su_capitol')).toHaveLength(1);
  }
});
