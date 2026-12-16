import { it, expect } from 'vitest';
import '../src/engine/game';
import { resolveEvent } from '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { LAWS } from '../src/data/laws';
import { lawBacklash, radicalness, vetoChance } from '../src/engine/backlashState';
import { backlashMonthly } from '../src/engine/backlash';
import { EVENTS } from '../src/engine/events';
import type { GameState } from '../src/engine/types';

function man(seed = 3): GameState {
  const s = createNewGame({ praenomen: 'Gaius', nomen: 'Vibius', background: 'nobilis', seed, scenario: 'gracchi' });
  s.people[s.playerId].birthYear = s.year - 35;
  s.pending = [];
  s.player.inRome = true;
  return s;
}
const radical = Object.values(LAWS).filter((l) => radicalness(l.id) >= 0.6).map((l) => l.id);
const mild = Object.values(LAWS).filter((l) => radicalness(l.id) < 0.4).map((l) => l.id);

it('only a bill some bloc hates draws a veto, and the odds are shown before you propose', () => {
  const s = man();
  expect(radical.length).toBeGreaterThan(0);
  expect(mild.length).toBeGreaterThan(0);
  expect(vetoChance(s, radical[0])).toBeGreaterThan(0);
  expect(vetoChance(s, mild[0])).toBe(0);
});

it('a vetoed bill lapses if you let it; the deposing of a tribune needs a tribune', () => {
  const s = man();
  s.senate.motion = { id: 'm1', title: 'Test', kind: 'law', lawId: radical[0], proposerId: s.playerId, support: { optimates: 0.2, moderates: 0.5, populares: 0.8 }, route: 'senate' } as unknown as GameState['senate']['motion'];
  s.pending = [{ eventId: 'tribune_veto', ctx: { law: radical[0] } }];
  expect(EVENTS.tribune_veto.options[3].blocked!(s, {})).toBeTruthy();
  resolveEvent(s, 0);
  expect(s.senate.motion!.vetoed).toBe(true);
});

it('a radical law leaves heat, and heat brings trouble that resolves', () => {
  const s = man(5);
  lawBacklash(s, radical[0], false);
  expect(s.flags.backlashHeat).toBeGreaterThan(0);
  s.flags.backlashHeat = 30;
  let seen = 0;
  for (let i = 0; i < 40 && s.flags.backlashHeat > 0; i++) {
    backlashMonthly(s);
    if (s.pending.length) { seen++; s.player.money = 50_000; s.player.clients = 100; resolveEvent(s, 0); s.pending = []; }
  }
  expect(seen).toBeGreaterThan(0);
});

it('every backlash scene resolves on every option', () => {
  for (const id of ['backlash_riot', 'backlash_plot', 'backlash_charge']) for (let i = 0; i < EVENTS[id].options.length; i++) {
    const s = man(7);
    s.player.money = 50_000; s.player.clients = 100;
    s.pending = [{ eventId: id, ctx: {} }];
    resolveEvent(s, i);
    expect(s.pending.length).toBe(0);
  }
});
