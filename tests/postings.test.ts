import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { ACTIONS, actionShown, performAction } from '../src/engine/actions';
import { EVENTS, resolveEvent } from '../src/engine/events';
import { postingsMonthly } from '../src/engine/postings';
import { npcGovernors } from '../src/engine/provstate';

const POST_ACTIONS = ['ride_frontier', 'court_provincials', 'write_to_rome'];

function game() {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed: 11, scenario: 'gracchi' });
  s.people[s.playerId].birthYear = s.year - 25;
  return s;
}

it('the posting actions open only on a staff post, and all of them run', () => {
  const s = game();
  for (const id of POST_ACTIONS) expect(actionShown(s, ACTIONS.find((a) => a.id === id)!)).toBe(false);
  const [prov, g] = Object.entries(npcGovernors(s))[0];
  s.player.staffPost = { governorId: g.id, province: prov, role: 'legate', untilYear: s.year };
  s.player.inRome = false;
  for (const id of POST_ACTIONS) {
    const a = ACTIONS.find((x) => x.id === id)!;
    expect(actionShown(s, a)).toBe(true);
    s.player.actionsLeft = 3;
    const arg = a.arg ? a.arg.options(s)[0]?.value : undefined;
    const out = performAction(s, id, arg);
    expect(typeof out).toBe('string');
  }
  // the chief's son given for the peace is engine/hostage.ts' war_hostage now (R484; tests/r484.test.ts)
  for (const id of ['post_embassy', 'post_governor_ill', 'post_ambush']) {
    expect(EVENTS[id].weight!(s)).toBeGreaterThanOrEqual(0);
    s.pending = [{ eventId: id, ctx: {} }];
    resolveEvent(s, 0);
  }
});

it('a military tribune in a war year is offered a posting with the legions', () => {
  const s = game();
  const govs = npcGovernors(s);
  const prov = Object.keys(govs)[0];
  if (!s.world.wars.some((w) => govs[w.province])) s.world.wars.push({ ...s.world.wars[0], id: 'w_test', province: prov } as never);
  s.people[s.playerId].currentOffice = 'military_tribune';
  s.month = 0; s.pending = [];
  postingsMonthly(s);
  expect(s.pending[0]?.eventId).toBe('tribune_general');
  resolveEvent(s, 0);
  expect(s.player.staffPost?.role).toBe('tribune');
  expect(s.player.inRome).toBe(false);
  postingsMonthly(s); // not twice
  expect(s.pending.some((p) => p.eventId === 'tribune_general')).toBe(false);
});
