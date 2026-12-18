import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { ACTIONS } from '../src/engine/actions';
import { dreamsMonthly, DREAM_VOTES, healChance } from '../src/engine/dreams';

it('a dream before an election can be believed, and counts in the canvass', () => {
  let tested = false;
  for (let seed = 1; seed < 400 && !tested; seed++) {
    const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed, scenario: 'social' });
    s.player.candidacy = { office: 'quaestor', year: s.year } as never;
    s.player.trial = undefined; s.player.command = undefined; s.pending = [];
    dreamsMonthly(s);
    const e = s.pending.find((x) => x.eventId === 'dream');
    if (!e) continue;
    tested = true;
    expect(e.ctx.kind).toBe('election');
    expect(EVENTS.dream.text(s, e.ctx)).toContain('two ways');
    EVENTS.dream.options[0].effect(s, e.ctx);
    expect(s.flags.dreamVotes).toBe(DREAM_VOTES);
    expect(s.flags.dreamVotesYear).toBe(s.year);
    s.pending = []; dreamsMonthly(s);
    expect(s.pending.some((x) => x.eventId === 'dream')).toBe(false); // 18-month gap
  }
  expect(tested).toBe(true);
});

it('incubation is offered to the sick in Rome and its odds follow piety', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 5, scenario: 'social' });
  const a = ACTIONS.find((x) => x.id === 'incubation')!;
  s.people[s.playerId].health = 90;
  expect(a.visible!(s)).toBe(false);
  s.people[s.playerId].health = 40;
  expect(a.visible!(s)).toBe(true);
  expect(healChance(s)).toBeGreaterThanOrEqual(0.3);
  expect(healChance(s)).toBeLessThanOrEqual(0.8);
  const before = s.people[s.playerId].health;
  s.player.money = 1000;
  a.run(s, undefined);
  expect(s.people[s.playerId].health).toBeGreaterThan(before);
});
