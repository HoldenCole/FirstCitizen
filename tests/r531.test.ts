import { it, expect } from 'vitest';
import '../src/engine/game';
import { createNewGame } from '../src/engine/newgame';
import { ACTIONS, performAction } from '../src/engine/actions';
import { EVENTS } from '../src/engine/events';
import { FESTA } from '../src/engine/festa';
import { RANDOM_EVENT_CHANCE, AFTER_SCENE } from '../src/engine/turn';
import { RITE_GAP } from '../src/engine/religion';

const adult = (seed = 5, scenario = 'social') => {
  const s = createNewGame({ praenomen: 'Marcus', nomen: 'Tullius', background: 'nobilis', seed, scenario });
  s.people[s.playerId].birthYear = s.year - 25; delete s.sflags.ward;
  s.player.inRome = true; s.pending = []; s.player.actionsLeft = 3;
  return s;
};
const visible = (s: ReturnType<typeof adult>, id: string) => { const a = ACTIONS.find((x) => x.id === id)!; return !a.visible || a.visible(s); };

it('each festival can be kept by choice in its own month, as its scene, and only once that year', () => {
  for (const f of FESTA) {
    const s = adult();
    s.month = (f.month + 1) % 12;
    expect(visible(s, f.id)).toBe(false); // not out of its month
    s.month = f.month;
    if (!f.ok(s)) continue; // February offers one of its two rites, by the man's age and birth
    expect(visible(s, f.id)).toBe(true);
    performAction(s, f.id);
    const pe = s.pending[0];
    expect(pe, f.id).toBeTruthy();
    expect(EVENTS[pe.eventId]).toBeTruthy();
    expect(EVENTS[pe.eventId].options.length).toBeGreaterThan(1);
    s.pending = [];
    expect(visible(s, f.id)).toBe(false); // seen as a scene this year
  }
});

it('a festival is kept in Rome, and the Lupercalia is offered only to a young man fit to run', () => {
  const s = adult();
  s.month = 11; s.player.inRome = false;
  expect(performAction(s, 'keep_saturnalia')).toMatch(/Rome/);
  const old = adult(); old.people[old.playerId].birthYear = old.year - 50; old.month = 1;
  expect(visible(old, 'keep_lupercalia')).toBe(false);
  expect(visible(old, 'keep_parentalia')).toBe(true);
});

it('the year\'s rites come unbidden only every tenth year or so, and a random scene seldom follows a scene', () => {
  expect(RITE_GAP.saturnalia).toBe(10);
  expect(RANDOM_EVENT_CHANCE).toBeLessThan(0.45);
  expect(AFTER_SCENE).toBeLessThan(1);
});

it('the routine actions say what they give', () => {
  for (const id of ['receive_callers', 'market_day', ...FESTA.map((f) => f.id)]) {
    const a = ACTIONS.find((x) => x.id === id)!;
    expect(a, id).toBeTruthy();
    expect(a.gain?.(adult()) ?? '').not.toBe('');
  }
});
