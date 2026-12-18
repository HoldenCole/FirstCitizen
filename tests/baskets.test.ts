import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { EVENTS } from '../src/engine/events';
import { STUFF } from '../src/engine/electionEve';

it('at the ballot baskets: evening the score adds support; the scene needs a live rival', () => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'novus', seed: 37, scenario: 'social' });
  const rv = Object.values(s.people).find((p) => p.alive && p.senator && p.gender === 'm' && p.familyId !== s.playerFamilyId)!;
  s.player.candidacy = { office: 'praetor', year: s.year, effort: 10, spent: 0, endorsements: [], rival: { id: rv.id, push: 0, moves: 0 } };
  const ev = EVENTS.polling_baskets;
  expect(ev.valid?.(s, {})).toBe(true);
  expect(ev.text(s, {})).toContain(rv.nomen);
  ev.options[1].effect(s, {});
  expect(s.player.candidacy.effort).toBe(10 + STUFF);
  s.player.candidacy.rival!.withdrawn = true;
  expect(ev.valid?.(s, {})).toBe(false);
});
